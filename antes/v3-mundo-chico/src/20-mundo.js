// El mundo: seis pisos-anillo con pozos, regiones, lugares, portales; todo desde una semilla.
'use strict';

// ═══════════════════════════════════════════════════════════ el mundo
// Una sola biblioteca: seis pisos (galerías) de 31 filas, cada uno un anillo de 180 columnas que
// se cierra sobre sí mismo, separados por losas de roca con pozos. La pantalla es la luz de la
// lámpara: 45×32 celdas del mundo, con la paleta en su fila 30.
const WS = 60, WC = WS * 3, GAL = 6, HM = 2 + GAL * 33, VW = 45, VH = 32, FP = 30, RANURAS = 15;
const mod = (a, n) => ((a % n) + n) % n;
const galTop = (gt) => 2 + gt * 33;
const galDe = (row) => clamp(Math.floor((row - 2) / 33), 0, GAL - 1);
const pisoDe = (row) => GAL - 1 - galDe(row);
const anillo = (a, b, n) => { const d = Math.abs(mod(a, n) - mod(b, n)); return Math.min(d, n - d); };
const difX = (a, b) => mod(a - b + WC / 2, WC) - WC / 2;   // a − b por el lado corto del anillo
let M = null;
function ix(c, r) { return r * WC + mod(c, WC); }
function rocaEn(c, r) { return r < 0 || r >= HM ? 1 : M.roca[ix(c, r)]; }
function ladrilloEn(c, r) { if (r < 0 || r >= HM) return null; const i = M.occ[ix(c, r)]; return i ? M.B[i - 1] : null; }
const ROCA = { roca: true };
function solidoCel(c, r) {
  const ro = rocaEn(c, r);
  if (ro) return ro === 3 ? { roca: true, hueco: true, i: ix(c, r) } : ROCA;
  const L = ladrilloEn(c, r);
  return L && !L.pasa ? L : null;
}
function paraPaleta(c, r) { return solidoCel(c, r) || M.rejas.has(ix(c, r)); }
function solidoEn(x, y) { return solidoCel(Math.floor(x / 2), Math.floor(y / 4)); }
function enCelda(x, y) { return ladrilloEn(Math.floor(x / 2), Math.floor(y / 4)); }
function regionEn(c, r) { return REGS[M.reg[galDe(r) * WS + mod(Math.floor(c / 3), WS)]]; }
function celda(x, y) { return Math.floor(y / 4) * WC + mod(Math.floor(x / 2), WC); }

// ruido de valor con semilla, periódico en x (el anillo no tiene costura)
function vruido(s, x, y, px) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const h = (a, b) => (hash(s, mod(a, px), b) & 0xffff) / 65535;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(s, x, y, px) {
  let v = 0, amp = .5, tot = 0, f = 1;
  for (let o = 0; o < 3; o++) { v += amp * vruido(s + o * 977, x * f, y * f, px * f); tot += amp; amp *= .5; f *= 2; }
  return v / tot;
}

// El viento de los respiraderos: empuja de lado, con zonas de calma, más fuerte en los pisos de
// arriba, y se corre de a poco en el tiempo (ráfagas). Devuelve de −1 a 1 (izquierda a derecha);
// 0 en la calma, en las losas y en la cámara del libro.
const CALMA = .12;
function vientoEn(c, r) {
  if (bloqueo || r < 2 || r >= HM - 2 || (r - 2) % 33 >= 31) return 0;
  const gt = galDe(r);
  // pocas corrientes grandes y parejas: una capa suave a ~36 celdas por ~14 filas, con un
  // matiz leve encima; se corren despacio con el tiempo
  const n = vruido(M.sv + gt * 131, c / 36, r / 14 + reloj * .015, 5) * .85 + vruido(M.sv + gt * 977, c / 18, r / 7, 10) * .15;
  let w = (n - .5) * 3;
  if (Math.abs(w) < CALMA) return 0;
  w = Math.sign(w) * Math.min(1, (Math.abs(w) - CALMA) / (1 - CALMA));
  return w * (.55 + (GAL - 1 - gt) * .09);
}
function nuevoL(t, x, y, w, extra) { return Object.assign({ t, x: mod(x, WC), y, w, hp: 1, mx: 1, c: P.text, g: '', vivo: true, fl: 0, cara: 0, cd: 2 }, extra); }
function ponerOcc(L, on) {
  for (let k = 0; k < L.w; k++) {
    const i = ix(L.x + k, L.y);
    if (on) M.occ[i] = L.i + 1; else if (M.occ[i] === L.i + 1) M.occ[i] = 0;
  }
}
function agregar(L, din) {
  L.i = M.B.length; L.din = !!din; M.B.push(L);
  if (L.t === 'hron') M.hrons.push(L);
  if (L.vivo) ponerOcc(L, true);
  return L;
}
// vaciar un rectángulo del mundo: 'roca', 'lad' (ladrillos) o 'todo'
function quitarArea(c0, c1, r0, r1, que) {
  for (let r = Math.max(0, r0); r <= Math.min(HM - 1, r1); r++) for (let c = c0; c <= c1; c++) {
    const i = ix(c, r);
    if (que !== 'lad' && M.roca[i] === 1 && !M.protegido.has(i)) { M.roca[i] = 0; M.glifos.delete(i); }
    // lo que pertenece a un lugar (artículos, guardias de una bóveda) no se despeja
    if (que !== 'roca' && M.occ[i]) { const L = M.B[M.occ[i] - 1]; if (L.grupo === undefined) { L.vivo = false; ponerOcc(L, false); } }
  }
}
function libreRango(c0, c1, r) { for (let c = c0; c <= c1; c++) if (rocaEn(c, r) || M.occ[ix(c, r)]) return false; return true; }
function muro(c, r, g) { const i = ix(c, r); M.roca[i] = 2; M.glifos.set(i, g); }

function colorPal(pal, fr) { const x = clamp(fr, 0, 1) * (pal.length - 1), i = Math.min(pal.length - 2, Math.floor(x)); return mez(pal[i], pal[i + 1], x - i); }
function glifosDe(r, estilo) {
  if (estilo === 'cajas') return r.p(CAJAS);
  const pool = GLIFOS[estilo];
  let s = ''; for (let i = 0; i < 3; i++) s += pool[Math.floor(r.f() * pool.length)];
  return s;
}
function ladrillo(r, B, piso, x, y, fr, elite) {
  let t = 'comun', hp = 1;
  const pA = (piso >= 1 ? .02 + piso * .008 : 0) + (B.estilo === 'cajas' ? .04 : 0);
  const pD = .08 + piso * .045 + (elite ? .12 : 0);
  const pH = B.estilo === 'runas' ? .14 : 0, pDa = B.estilo === 'naipes' ? .10 : 0;
  const pF = (B.estilo === 'letras' && piso >= 1) || B.estilo === 'griego' ? .05 : 0;
  const pO = piso >= 2 ? .006 + piso * .003 : 0, pZ = .012 + piso * .012;
  let u = r.f();
  if ((u -= pA) < 0) t = 'acero';
  else if ((u -= pD) < 0) { t = 'duro'; hp = clamp(2 + Math.floor(r.f() * (1 + piso / 3)), 2, 4); }
  else if ((u -= .035) < 0) t = 'explosivo';
  else if ((u -= .03) < 0) t = 'capsula';
  else if ((u -= .02) < 0) t = 'tinta';
  else if ((u -= pH) < 0) t = 'hron';
  else if ((u -= pDa) < 0) t = 'dado';
  else if ((u -= pF) < 0) t = 'fantasma';
  else if ((u -= pO) < 0) { t = 'torreta'; hp = 3; }
  else if ((u -= pZ) < 0) { t = 'espina'; hp = 2; }
  const L = nuevoL(t, x, y, 3, { hp, mx: hp, c: colorPal(B.pal, fr), g: glifosDe(r, B.estilo), est: B.estilo, cara: t === 'dado' ? r.i(0, 5) : 0, cd: 1 + r.f() * 3 });
  if (t === 'acero') { L.g = '▬▬▬'; L.c = P.ov1; }
  if (t === 'torreta') { L.g = '«◉»'; L.c = P.red; }
  if (t === 'espina') { L.g = '✹✹✹'; L.c = P.maroon; }
  return L;
}

function generarMundo(run) {
  const seed = run.seed, r = rnd(hash(seed, 1));
  M = {
    roca: new Uint8Array(WC * HM), occ: new Int32Array(WC * HM), B: [], est: [], deco: [], pozos: [], hrons: [], portales: [],
    reg: new Uint8Array(WS * GAL), glifos: new Map(), huecos: new Map(), ocultos: new Map(), rejas: new Set(),
    protegido: new Set(), ocupado: Array.from({ length: GAL }, () => []),
    explorado: new Uint8Array(WS * (HM >> 1)), jefe: null, inicio: null, sv: hash(seed, 9),
  };
  const especiales = ['tlon', 'espejos', 'laberinto', 'loteria'];
  // regiones: cada piso, en tres o cuatro sectores del anillo
  for (let gt = 0; gt < GAL; gt++) {
    let pool;
    if (gt === GAL - 1) pool = ['biblioteca', 'biblioteca', r.p(especiales)];
    else if (gt === 0) pool = ['arena', r.p(especiales), r.p(especiales)];
    else pool = r.mez(especiales.concat(['biblioteca'])).slice(0, r.i(3, 4));
    const n = pool.length, rot = r.i(0, WS - 1);
    const cortes = pool.map((_, k) => Math.floor(k * WS / n) + (k ? r.i(-3, 3) : 0));
    for (let si = 0; si < WS; si++) {
      const s = mod(si - rot, WS); let k = 0;
      while (k + 1 < n && s >= cortes[k + 1]) k++;
      M.reg[gt * WS + si] = REGS.indexOf(pool[k]);
    }
  }
  // techo, losas y piso
  for (let row = 0; row < HM; row++) if (row < 2 || row >= HM - 2 || (row - 2) % 33 >= 31) M.roca.fill(1, row * WC, (row + 1) * WC);
  // los pozos entre pisos; bajo la cámara del libro hay uno siempre
  const jefeSi = r.i(0, WS - 1);
  for (let gt = 0; gt < GAL - 1; gt++) {
    const xs = gt === 0 ? [mod(jefeSi + 5, WS)] : [];
    const n = r.i(2, 3);
    for (let k = 0; k < 300 && xs.length < n; k++) { const s = r.i(0, WS - 1); if (xs.every(x => anillo(x, s, WS) >= 16)) xs.push(s); }
    for (const s of xs) {
      const w = gt === 0 && s === xs[0] ? 5 : r.i(4, 5), fila = galTop(gt) + 31;
      for (let c = s * 3; c < (s + w) * 3; c++) { M.roca[ix(c, fila)] = 0; M.roca[ix(c, fila + 1)] = 0; }
      M.pozos.push({ gt, si: s, w, tapado: gt !== 0 && r.c(.45) });
    }
  }
  // las galerías: pilares de roca colgando y creciendo, y formaciones de ladrillos arriba
  const sA = hash(seed, 2), sB = hash(seed, 3), sC = hash(seed, 4);
  for (let gt = 0; gt < GAL; gt++) {
    const top = galTop(gt), piso = GAL - 1 - gt;
    for (let lr = 0; lr <= 30; lr++) {
      const row = top + lr;
      for (let si = 0; si < WS; si++) {
        const B = BIOMAS[REGS[M.reg[gt * WS + si]]];
        const p = fbm(sA, si / 4, row / 6, 15);
        if (((lr < 5 || lr > 25) && p > .66) || p > .8) { M.roca.fill(1, row * WC + si * 3, row * WC + si * 3 + 3); continue; }
        if (lr > 22) continue;
        const d = fbm(sB, si / 3, row / 3.2, 20);
        const umbral = .57 - piso * .015 + Math.max(0, lr - 10) * .012;   // el ruido de fondo, algo ralo: las formaciones mandan
        if (d > umbral) agregar(ladrillo(r, B, piso, si * 3, row, lr / 22, false));
        else if (B.estilo === 'cajas' && lr % 4 === 2 && lr <= 18 && fbm(sC, si / 2, row, 30) > .5) agregar(nuevoL('acero', si * 3, row, 3, { g: '▬▬▬', c: P.ov1, est: 'cajas' }));
      }
    }
    for (let si = 0; si < WS; si++) {
      if (REGS[M.reg[gt * WS + si]] !== 'espejos') continue;
      for (let lr = 12; lr <= 24; lr += 3) {
        if (!r.c(.06)) continue;
        const c = si * 3 + 1, row = top + lr, dir = r.i(1, 2);
        if (!M.roca[ix(c, row)] && !M.occ[ix(c, row)]) agregar(nuevoL('espejo', c, row, 1, { dir, g: dir === 1 ? '╱' : '╲', c: P.teal, pasa: true }));
      }
    }
  }
  // alrededor de los pozos no hay roca: la paleta tiene que poder pasar
  const despejarPozos = () => { for (const p of M.pozos) {
    const c0 = p.si * 3, c1 = (p.si + p.w) * 3 - 1;   // el ancho exacto del pozo: le cabe el nido
    quitarArea(c0, c1, galTop(p.gt + 1), galTop(p.gt + 1) + 30, 'roca');
    quitarArea(c0, c1, galTop(p.gt) + 18, galTop(p.gt) + 30, 'roca');
  } };
  despejarPozos();
  // los lugares
  // dos reservas por piso: arriba cuelgan las alcobas; abajo, gabinetes y portales
  const arriba = Array.from({ length: GAL }, () => []), abajo = Array.from({ length: GAL }, () => []);
  camaraJefe(jefeSi); arriba[0].push([jefeSi - 1, 17]); abajo[0].push([jefeSi - 1, 17]);
  const iniSi = mod(jefeSi + 30 + r.i(-6, 6), WS);
  vestibulo(iniSi, r); arriba[GAL - 1].push([iniSi - 9, 19]); abajo[GAL - 1].push([iniSi - 9, 19]);
  const PLAN = [['descanso', 'misterio', 'secreta'], ['tienda', 'elite', 'descanso', 'secreta'], ['altar', 'misterio', 'elite', 'secreta'],
    ['tienda', 'descanso', 'misterio', 'secreta'], ['altar', 'misterio', 'elite', 'tienda'], ['tienda', 'misterio', 'secreta', 'altar']];
  const TAM = { tienda: [9, 15], altar: [9, 13], descanso: [7, 8], misterio: [9, 11], elite: [9, 14], secreta: [9, 0] };
  PLAN.forEach((tipos, gt) => tipos.forEach(tipo => {
    const [ws, h] = TAM[tipo], si = tipo === 'secreta' ? lugarLibre(r, gt, ws, abajo[gt], false, arriba[gt]) : lugarLibre(r, gt, ws, arriba[gt], true);
    if (si >= 0) construir(tipo, gt, si, ws, h, r);
  }));
  // portales: la lámpara entera salta de un piso a otro
  for (const [ga, gb] of [[5, 3], [4, 1]]) {
    const a = sitioPortal(r, ga, abajo[ga]), b = sitioPortal(r, gb, abajo[gb]);
    if (!a || !b) continue;
    const A = agregar(nuevoL('portal', a[0], a[1], 1, { g: '◐', c: P.mauve, pasa: true }));
    const Bp = agregar(nuevoL('portal', b[0], b[1], 1, { g: '◑', c: P.pink, pasa: true }));
    A.par = Bp.i; Bp.par = A.i; M.portales.push(A, Bp);
  }
  // las formaciones (25-formaciones.js): después de los lugares, que ya anotaron su rectángulo
  // en M.ocupado y las formaciones esquivan; y otra vez los pozos, por si una formación los tapó
  formaciones(r);
  despejarPozos();
  // los pozos tapados, con tomos
  for (const p of M.pozos) {
    if (!p.tapado) continue;
    const fila = galTop(p.gt) + 31, B = BIOMAS[REGS[M.reg[(p.gt + 1) * WS + p.si]]];
    for (let k = 0; k < p.w; k++) for (let q = 0; q < 2; q++) agregar(nuevoL('duro', (p.si + k) * 3, fila + q, 3, { hp: 3, mx: 3, c: colorPal(B.pal, .2), g: glifosDe(r, B.estilo), est: B.estilo }));
  }
  // palabras verdaderas entre el ruido
  for (let gt = 0; gt < GAL - 1; gt++) {
    if (!r.c(.7)) continue;
    const w = r.p(Object.keys(PALABRAS)), n = largo(w), row = galTop(gt) + r.i(4, 14), x = r.i(0, WC - 1);
    let roca = false; for (let c = x; c < x + n; c++) if (rocaEn(c, row)) roca = true;
    if (roca) continue;
    quitarArea(x, x + n - 1, row, row, 'lad');
    agregar(nuevoL('palabra', x, row, n, { hp: n, mx: n, g: w, c: P.pink }));
  }
  // lo escrito en las paredes
  for (const ins of INSCRIPCIONES) {
    const n = largo(ins.s);
    for (let t = 0; t < 80; t++) {
      const row = galTop(ins.g) + r.i(23, 25), x = r.i(0, WC - 1);
      if (libreRango(x, x + n - 1, row)) { M.deco.push({ x, y: row, s: ins.s, c: P.ov0, insc: ins.k }); break; }
    }
  }
  return M;
}
function lugarLibre(r, gt, ws, ocup, evitarTecho, tambien) {
  const choca = (lista) => lista.some(([a, w]) => anillo(si + ws / 2, a + w / 2, WS) < (ws + w) / 2 + 1);
  let si;
  for (let k = 0; k < 400; k++) {
    si = r.i(0, WS - 1);
    if (choca(ocup) || (tambien && choca(tambien))) continue;
    if (evitarTecho && gt > 0 && M.pozos.some(p => p.gt === gt - 1 && anillo(si + ws / 2, p.si + p.w / 2, WS) < (ws + p.w) / 2 + 1)) continue;
    ocup.push([si, ws]);
    return si;
  }
  return -1;
}
// lo que ocupa cada lugar, para que las formaciones lo esquiven
function ocupar(gt, x, w, y, h) { M.ocupado[gt].push([x, w, y, h]); }
function alcoba(gt, si, ws, h) {
  const top = galTop(gt), x0 = si * 3, x1 = x0 + ws * 3 - 1;
  ocupar(gt, x0, ws * 3, top, h + 2);
  quitarArea(x0, x1, top, top + h + 1, 'todo');   // solo la alcoba y su reja: lo de abajo se rompe a golpes
  for (let c = x0; c <= x1; c++) muro(c, top, c === x0 ? '╔' : c === x1 ? '╗' : '═');
  for (let row = top + 1; row < top + h; row++) { const g = row === top + h - 1 ? '╨' : '║'; muro(x0, row, g); muro(x1, row, g); }
  for (let c = x0; c <= x1; c++) M.rejas.add(ix(c, top + h));
  return { x0, x1, top, cx: x0 + Math.floor((x1 - x0) / 2) };
}
function vitrina(items, cx, y0, paso, grupo, ancho) {
  items.forEach((it, i) => {
    const lab = ' ' + it.label + (it.precio ? '  ' + it.precio + '¶' : '') + ' ';
    const w = largo(lab), y = y0 + i * paso;
    const L = agregar(nuevoL(it.t, cx - Math.floor(w / 2), y, w, { g: lab, c: it.c || P.yellow, item: it, grupo }));
    const d = largo(it.d) > ancho ? [...it.d].slice(0, ancho - 1).join('') + '…' : it.d;
    M.deco.push({ x: mod(cx - Math.floor(largo(d) / 2), WC), y: y + 1, s: d, c: P.ov0, grupo, de: L.i });
  });
}
function titulo(cx, y, s, c, grupo) { M.deco.push({ x: mod(cx - Math.floor(largo(s) / 2), WC), y, s, c, grupo }); }
function poolTier(tier) { return RELIQUIAS.filter(x => x.t <= tier); }
function itemsReliquia(r, n, tier, t, conPrecio, piso) {
  return r.mez(poolTier(tier).slice()).slice(0, n).map(x => ({
    t, tipo: 'reliquia', k: x.k, d: x.d, c: t === 'altar' ? P.mauve : P.yellow,
    label: t === 'altar' ? '✦ ' + x.g + ' ' + x.n + ' ✦' : x.g + ' ' + x.n, precio: conPrecio ? Math.round((38 + x.t * 12) * (1 + piso * .15)) : 0,
  }));
}
function construir(tipo, gt, si, ws, h, r) {
  const id = M.est.length, top = galTop(gt), piso = GAL - 1 - gt;
  if (tipo === 'secreta') return gabinete(gt, si, r, id);
  const a = alcoba(gt, si, ws, h), ancho = ws * 3 - 4;
  M.est.push({ id, tipo, gt, cx: a.cx, cy: top + 3, visto: false });
  switch (tipo) {
    case 'tienda': {
      titulo(a.cx, top + 1, '· la librería ·', P.yellow, id);
      const items = itemsReliquia(r, 2, run.tier, 'tienda', true, piso);
      items.push({ t: 'tienda', tipo: 'vida', label: '◉ una vida', precio: Math.round(30 * (1 + piso * .15)), d: 'una vida más, hasta el máximo.' });
      items.push({ t: 'tienda', tipo: 'catalogo', label: '☰ el catálogo', precio: Math.round(20 * (1 + piso * .15)), d: 'identifica todas las cápsulas.' });
      vitrina(items, a.cx, top + 3, 3, id, ancho);
      break;
    }
    case 'altar': titulo(a.cx, top + 1, '· elige una ·', P.mauve, id); vitrina(itemsReliquia(r, 3, run.tier, 'altar'), a.cx, top + 3, 3, id, ancho); break;
    case 'descanso':
      titulo(a.cx, top + 1, '· la fuente ·', P.sky, id);
      agregar(nuevoL('fuente', a.cx - 7, top + 4, 15, { g: '♥ ≈≈≈≋≈≈≋≈≈≈ ♥', c: P.sky, grupo: id }));
      M.deco.push({ x: mod(a.cx - 8, WC), y: top + 6, s: '≈≋∽~≈≋∽~≈≋∽~≈≋∽~', c: P.sky, agua: true, grupo: id });
      break;
    case 'misterio': {
      const ev = EVENTOS[r.i(0, EVENTOS.length - 1)];
      titulo(a.cx, top + 2, ev.t[0], P.lavender, id); titulo(a.cx, top + 3, ev.t[1], P.lavender, id);
      ev.o.forEach(([l, f], i) => { const lab = ' ' + l + ' '; agregar(nuevoL('opcion', a.cx - Math.floor(largo(lab) / 2), top + 5 + i * 2, largo(lab), { g: lab, c: P.lavender, op: f, grupo: id })); });
      break;
    }
    case 'elite': {
      titulo(a.cx, top + 1, '· la bóveda ·', P.red, id);
      vitrina(itemsReliquia(r, 2, run.tier, 'altar').map(x => Object.assign(x, { boveda: true })), a.cx, top + 3, 3, id, ancho);
      const B = BIOMAS[REGS[M.reg[gt * WS + mod(si + 5, WS)]]];
      for (let row = top + 9; row <= top + 12; row++) for (let k = 0; k < 8; k++) {
        const ojo = row === top + 10 && (k === 1 || k === 6);
        agregar(nuevoL(ojo ? 'torreta' : 'duro', a.x0 + 1 + k * 3, row, 3, ojo ? { hp: 3, mx: 3, g: '«◉»', c: P.red, cd: 1 + r.f() * 2, grupo: id }
          : { hp: 3, mx: 3, c: colorPal(B.pal, (row - top - 9) / 3), g: glifosDe(r, B.estilo), est: B.estilo, grupo: id }));
      }
      break;
    }
  }
}
function gabinete(gt, si, r, id) {
  const top = galTop(gt), x0 = si * 3, x1 = x0 + 26, y0 = top + 12, y1 = top + 19, cx = x0 + 13;
  ocupar(gt, x0 - 3, 33, y0 - 1, 10);
  quitarArea(x0 - 3, x1 + 3, y0 - 1, y1 + 2, 'todo');
  const e = { id, tipo: 'secreta', gt, cx, cy: y0 + 2, golpes: 0, abierto: false, visto: false, fl: 0, celdas: [] };
  M.est.push(e);
  for (let c = x0; c <= x1; c++) for (let row = y0; row <= y1; row++) {
    if (c === x0 || c === x1 || row === y0 || row === y1) { M.roca[ix(c, row)] = 1; M.protegido.add(ix(c, row)); }
    else M.ocultos.set(ix(c, row), id);
  }
  for (let c = cx - 1; c <= cx + 1; c++) { M.roca[ix(c, y1)] = 3; M.huecos.set(ix(c, y1), id); e.celdas.push(ix(c, y1)); }
  const desde = M.B.length;
  vitrina(itemsReliquia(r, 1, 3, 'altar'), cx, y0 + 2, 3, id, 23);
  for (let k = 0; k < 4; k++) agregar(nuevoL('tinta', x0 + 3 + k * 6, y0 + 5, 3, { g: '¤¶¤', c: P.yellow }));
  agregar(nuevoL('capsula', x0 + 2, y0 + 6, 3, { g: '‹?›', c: P.mauve })); agregar(nuevoL('capsula', x1 - 4, y0 + 6, 3, { g: '‹?›', c: P.mauve }));
  for (let i = desde; i < M.B.length; i++) M.B[i].sec = id;
  for (const d of M.deco) if (d.grupo === id) d.sec = id;
}
function camaraJefe(si) {
  const top = galTop(0), X = si * 3;
  ocupar(0, X - 3, 51, top, 31);
  quitarArea(X - 3, X + 47, top, top + 30, 'todo');
  for (let row = top; row <= top + 18; row++) { const g = row === top + 18 ? '╨' : '║'; muro(X - 1, row, g); muro(X + 45, row, g); }
  for (let s = si - 1; s <= si + 15; s++) M.reg[mod(s, WS)] = REGS.indexOf('arena');
  const arte = ['╔════════════╦════════════╗', '║ ∴∵ ∴ ∵∴ ∴∵ ║ ∵∴ ∴ ∴∵∴ ∵ ║', '║  ∵∴ ∴∵ ∵∴  ║  ∴∵∴ ∵ ∴∵  ║',
    '║     Ω      ║   arena    ║', '║ ∴ ∵∴∵ ∴ ∵∴ ║ ∵ ∴∵ ∴∵ ∴∵ ║', '╚════════════╩════════════╝'];
  arte.forEach((s, k) => M.deco.push({ x: mod(X + 22 - Math.floor(largo(s) / 2), WC), y: top + 6 + k, s, c: mez(P.yellow, P.crust, .35), grupo: 'jefe' }));
  M.jefe = { X, top, si };
  M.est.push({ id: M.est.length, tipo: 'jefe', gt: 0, cx: X + 22, cy: top + 8, visto: false });
}
function vestibulo(si, r) {
  const gt = GAL - 1, top = galTop(gt), B = BIOMAS.biblioteca, cx = si * 3 + 1;
  ocupar(gt, (si - 9) * 3, 57, top + 3, 28);
  quitarArea((si - 9) * 3, (si + 10) * 3 - 1, top + 3, top + 30, 'todo');
  for (let lr = 4; lr <= 9; lr++) {
    let s = si - 7 + r.i(0, 1);
    while (s <= si + 7) {
      const w = r.i(2, 4);
      for (let q = 0; q < w && s <= si + 7; q++, s++) {
        const L = ladrillo(r, B, 0, s * 3, top + lr, (lr - 4) / 5, false);
        if (L.t === 'acero' || L.t === 'fantasma' || L.t === 'torreta' || L.t === 'espina') { L.t = 'comun'; L.hp = L.mx = 1; L.g = glifosDe(r, 'letras'); L.c = colorPal(B.pal, (lr - 4) / 5); }
        agregar(L);
      }
      s++;
    }
  }
  M.inicio = { si, cx, top };
  M.est.push({ id: M.est.length, tipo: 'inicio', gt, cx, cy: top + 6, visto: false });
}
function sitioPortal(r, gt, ocup) {
  const si = lugarLibre(r, gt, 14, ocup, false);   // lo que reserva es lo que despeja
  if (si < 0) return null;
  const top = galTop(gt);
  ocupar(gt, si * 3, 42, top + 12, 19);
  quitarArea(si * 3, (si + 14) * 3 - 1, top + 12, top + 30, 'todo');
  return [si * 3 + 21, top + 22];
}
