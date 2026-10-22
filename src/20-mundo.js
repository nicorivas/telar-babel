// El mundo: una biblioteca de diez pisos-anillo. Cada piso tiene tres pantallas de alto y ochenta
// de vuelta, y se divide en zonas de tres a nueve pantallas de ancho, cada una con forma propia
// (estanterías, hexágonos, cuevas, dédalos, raíces…, en 25-zonas.js). Entre piso y piso hay una
// losa con pozos; bajo cada pozo, una chimenea: el único lugar por donde sube el nido. Abajo de
// cada piso corre el andén, por donde el nido anda de lado.
// Todo sale de una semilla, pero no se genera entero: aquí está el plan (dónde va cada zona, cada
// pozo, cada lugar), y el detalle se genera de a trozos cuando la luz se acerca (22-trozos.js).
'use strict';

// ═══════════════════════════════════════════════════════════ la forma del mundo
// La pantalla es la luz de la lámpara: 45×32 celdas del mundo, con el nido en su fila 30.
const VW = 45, VH = 32, FP = 30, RANURAS = 15;
// diez pisos de 96 filas: 94 de galería (las 6 de abajo son el andén) y 2 de losa
const GAL = 10, PER = 96, LOSA = 2, GH = PER - LOSA, ANDEN = 6;
// cada piso es un anillo de 3600 columnas; el mundo se genera en trozos de 60 columnas por un piso
const WC = 3600, WS = WC / 3, TW = 60, NTX = WC / TW, HM = 2 + GAL * PER;
const mod = (a, n) => ((a % n) + n) % n;
const galTop = (g) => 2 + g * PER;
const galDe = (row) => clamp(Math.floor((row - 2) / PER), 0, GAL - 1);
const pisoDe = (row) => GAL - 1 - galDe(row);
const filaAnden = (g) => galTop(g) + GH - 1;      // la fila del nido en el andén
const finZona = (g) => filaAnden(g) - ANDEN;      // la última fila de las zonas: debajo, el andén
const enLosa = (row) => row < 2 || row >= HM || (row - 2) % PER >= GH;
const esAnden = (row) => !enLosa(row) && (row - 2) % PER === GH - 1;
const anillo = (a, b, n) => { const d = Math.abs(mod(a, n) - mod(b, n)); return Math.min(d, n - d); };
const difX = (a, b) => mod(a - b + WC / 2, WC) - WC / 2;   // a − b por el lado corto del anillo
let M = null;
function ix(c, r) { return r * WC + mod(c, WC); }
// el trozo de una celda; lo que se lee del mundo pasa por aquí, y si el trozo no existe, se genera
const trozoDe = (c, r) => galDe(r) * NTX + Math.floor(mod(c, WC) / TW);
function asegurar(c, r) { const k = trozoDe(c, r); if (!M.hecho[k]) generarTrozo(k); }
function rocaEn(c, r) { if (r < 0 || r >= HM) return 1; asegurar(c, r); return M.roca[ix(c, r)]; }
function ladrilloEn(c, r) { if (r < 0 || r >= HM) return null; asegurar(c, r); const i = M.occ[ix(c, r)]; return i ? M.B[i - 1] : null; }
const ROCA = { roca: true };
function solidoCel(c, r) {
  if (r < 0 || r >= HM) return ROCA;
  asegurar(c, r);
  const i = ix(c, r), ro = M.roca[i];
  if (ro) return ro === 3 ? { roca: true, hueco: true, i } : ROCA;
  const o = M.occ[i], L = o ? M.B[o - 1] : null;
  return L && !L.pasa ? L : null;
}
function paraPaleta(c, r) { return solidoCel(c, r) || M.rejas.has(ix(c, r)); }
function solidoEn(x, y) { return solidoCel(Math.floor(x / 2), Math.floor(y / 4)); }
function enCelda(x, y) { return ladrilloEn(Math.floor(x / 2), Math.floor(y / 4)); }
function zonaEn(c, r) { return M.zonas[M.zcol[galDe(r) * WC + mod(Math.floor(c), WC)]]; }
function regionEn(c, r) { return zonaEn(c, r).reg; }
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
// arriba y en los abismos, y se corre de a poco en el tiempo (ráfagas). Devuelve de −1 a 1
// (izquierda a derecha); 0 en la calma, en las losas y en la cámara del libro.
const CALMA = .12;
function vientoEn(c, r) {
  if (bloqueo || r < 2 || r >= HM - 2 || (r - 2) % PER >= GH) return 0;
  const g = galDe(r);
  // pocas corrientes grandes y parejas: una capa suave a ~36 celdas por ~14 filas, con un
  // matiz leve encima; se corren despacio con el tiempo
  const n = vruido(M.sv + g * 131, c / 36, r / 14 + reloj * .015, WC / 36) * .85 + vruido(M.sv + g * 977, c / 18, r / 7, WC / 18) * .15;
  let w = (n - .5) * 3;
  if (Math.abs(w) < CALMA) return 0;
  w = Math.sign(w) * Math.min(1, (Math.abs(w) - CALMA) / (1 - CALMA));
  return clamp(w * (.55 + (GAL - 1 - g) * .05) * zonaEn(c, r).viento, -1, 1);
}

// ═══════════════════════════════════════════════════════════ ladrillos
function nuevoL(t, x, y, w, extra) { return Object.assign({ t, x: mod(x, WC), y, w, hp: 1, mx: 1, c: P.text, g: '', vivo: true, fl: 0, cara: 0, cd: 2 }, extra); }
function ponerOcc(L, on) {
  for (let k = 0; k < L.w; k++) {
    const i = ix(L.x + k, L.y);
    if (on) M.occ[i] = L.i + 1; else if (M.occ[i] === L.i + 1) M.occ[i] = 0;
  }
}
// un ladrillo que aparece jugando (los del dado, el libro de arena): se guarda entero
function agregar(L, din) {
  asegurar(L.x, L.y);
  L.i = M.B.length; L.din = !!din; M.B.push(L);
  if (din) M.din.add(L);
  if (L.vivo) ponerOcc(L, true);
  return L;
}
function libreRango(c0, c1, r) { for (let c = c0; c <= c1; c++) if (rocaEn(c, r) || ladrilloEn(c, r)) return false; return true; }
function colorPal(pal, fr) { const x = clamp(fr, 0, 1) * (pal.length - 1), i = Math.min(pal.length - 2, Math.floor(x)); return mez(pal[i], pal[i + 1], x - i); }
function glifosDe(r, estilo) {
  if (estilo === 'cajas') return r.p(CAJAS);
  const pool = GLIFOS[estilo];
  let s = ''; for (let i = 0; i < 3; i++) s += pool[Math.floor(r.f() * pool.length)];
  return s;
}
function ladrillo(r, B, piso, x, y, fr, elite) {
  let t = 'comun', hp = 1;
  const pA = (piso >= 1 ? .02 + piso * .006 : 0) + (B.estilo === 'cajas' ? .04 : 0);
  const pD = .08 + piso * .03 + (elite ? .12 : 0);
  const pH = B.estilo === 'runas' ? .14 : 0, pDa = B.estilo === 'naipes' ? .10 : 0;
  const pF = (B.estilo === 'letras' && piso >= 1) || B.estilo === 'griego' ? .05 : 0;
  const pO = piso >= 2 ? .004 + piso * .002 : 0, pZ = .012 + piso * .008;
  let u = r.f();
  if ((u -= pA) < 0) t = 'acero';
  else if ((u -= pD) < 0) { t = 'duro'; hp = clamp(2 + Math.floor(r.f() * (1 + piso / 4)), 2, 4); }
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

// ═══════════════════════════════════════════════════════════ el plan
// Lo que se decide al empezar la lectura, entero y barato: las zonas de cada piso y su región,
// los pozos, los lugares, los portales, las palabras. El detalle de cada celda, después.
function generarMundo(run) {
  const seed = run.seed, r = rnd(hash(seed, 1));
  M = {
    seed, sv: hash(seed, 9),
    roca: new Uint8Array(WC * HM), gl: new Uint8Array(WC * HM), occ: new Int32Array(WC * HM), B: [],
    hecho: new Uint8Array(NTX * GAL), decoT: new Array(NTX * GAL), pend: {}, porTrozo: new Array(NTX * GAL),
    zonas: [], zcol: new Uint16Array(GAL * WC),
    est: [], pozos: [], portales: [], palabras: [], insc: [], puertas: [], reservas: Array.from({ length: GAL }, () => []),
    grupos: {}, huecos: new Map(), ocultos: new Map(), rejas: new Set(), brotes: [], din: new Set(),
    explorado: new Uint8Array(WS * (HM >> 1)), expG: new Uint8Array(CARTA_NX * CARTA_NY), expT: new Uint8Array(NTX * GAL),
    jefe: null, inicio: null,
  };
  // el libro de arena arriba de todo; el vestíbulo abajo, en otra parte del anillo
  const txJ = r.i(0, NTX - 1), txI = mod(txJ + Math.floor(NTX / 2) + r.i(-8, 8), NTX);
  const X = txJ * TW + 3 * r.i(1, 4), cxI = txI * TW + 30;
  planZonas(r);
  forzarZona(0, X + 22, 'arena', 'dunas');
  forzarZona(GAL - 1, cxI, 'biblioteca', 'estanteria');
  planPozos(r, X, cxI);
  planLugares(r, X, cxI);   // 24-lugares.js: el libro, el vestíbulo, las salas, portales, palabras
  indexarTrozos();
  return M;
}
function planZonas(r) {
  for (let g = 0; g < GAL; g++) {
    // el anillo en zonas de 150 a 390 columnas (de tres a nueve pantallas)
    const anchos = [];
    let tot = 0;
    while (tot < WC) { const w = r.i(50, 130) * 3; anchos.push(w); tot += w; }
    anchos[anchos.length - 1] -= tot - WC;
    if (anchos[anchos.length - 1] < 150) { const w = anchos.pop(); anchos[anchos.length - 1] += w; }
    let x = r.i(0, WS - 1) * 3, prev = '';
    for (const w of anchos) {
      const reg = regionDe(x + w / 2, g), tipo = elegirZona(r, reg, prev);
      const Z = { i: M.zonas.length, g, x0: x, w, top: galTop(g), fin: finZona(g), piso: GAL - 1 - g, s: hash(M.seed, 70, M.zonas.length), visto: false };
      ponerRegion(Z, reg, tipo);
      M.zonas.push(Z);
      for (let k = 0; k < w; k++) M.zcol[g * WC + mod(x + k, WC)] = Z.i;
      x += w; prev = tipo;
    }
  }
}
function ponerRegion(Z, reg, tipo) {
  Z.reg = reg; Z.B = BIOMAS[reg]; Z.tipo = tipo; Z.viento = tipo === 'puente' ? 1.5 : 1;
  Z.p = null; Z.objs = null;
}
function forzarZona(g, c, reg, tipo) { ponerRegion(M.zonas[M.zcol[g * WC + mod(c, WC)]], reg, tipo); }
// las regiones son manchas grandes que cruzan pisos: el libro de arena arriba, la biblioteca abajo
function regionDe(x, g) {
  let mejor = 'biblioteca', v = -9;
  REGS.forEach((reg, k) => {
    let n = vruido(hash(M.seed, 60 + k), x / 600, g / 2.2, WC / 600);
    if (reg === 'arena') n += g <= 1 ? .35 : g <= 3 ? 0 : -.6;
    if (reg === 'biblioteca') n += g >= GAL - 2 ? .3 : 0;
    if (n > v) { v = n; mejor = reg; }
  });
  return mejor;
}
// el tipo de zona, sorteado según lo que prefiere cada región; nunca dos iguales seguidas
function elegirZona(r, reg, prev) {
  const nombres = Object.keys(ZONAS).filter(k => k !== prev);
  const pesos = nombres.map(k => { const z = ZONAS[k]; return z.regiones ? (z.regiones[reg] || 0) : (z.peso || 1); });
  let u = r.f() * pesos.reduce((a, b) => a + b, 0), k = 0;
  while ((u -= pesos[k]) > 0 && k < nombres.length - 1) k++;
  return nombres[k];
}
// Los pozos: seis a ocho por losa, separados. Bajo el libro de arena hay uno siempre, y cerca del
// vestíbulo, otro: la primera subida no debería ser una travesía.
function planPozos(r, X, cxI) {
  for (let g = 0; g < GAL - 1; g++) {
    const xs = [];
    if (g === 0) xs.push(X + 9);
    if (g === GAL - 2) xs.push(cxI + (r.c(.5) ? 1 : -1) * r.i(40, 70) * 3);
    const n = r.i(6, 8);
    for (let k = 0; k < 600 && xs.length < n; k++) { const x = r.i(0, WS - 1) * 3; if (xs.every(o => anillo(o, x, WC) >= 300)) xs.push(x); }
    xs.forEach((x, k) => {
      const p = { i: M.pozos.length, g, x0: mod(x, WC), w: 27, tapado: k > 0 && g < GAL - 2 && r.c(.35), s: hash(M.seed, 80, M.pozos.length), visto: false };
      M.pozos.push(p);
      M.reservas[g + 1].push([p.x0 - 4, p.w + 8, galTop(g + 1), GH]);   // la chimenea, debajo
    });
  }
}
// El pozo por donde puede subir el nido en la fila f, si sus columnas caben en uno: el de la losa
// de arriba de su piso (o el de la losa donde está, si ya va pasando).
function pozoSobre(c0, c1, f) {
  const gUp = enLosa(f) ? galDe(f) : galDe(f) - 1;
  if (gUp < 0) return null;
  for (const p of M.pozos) if (p.g === gUp && mod(c0 - p.x0, WC) < p.w && mod(c1 - p.x0, WC) < p.w && mod(c1 - c0, WC) < p.w) return p;
  return null;
}
