// Los lugares y lo que no es de ninguna zona: el libro de arena, el vestíbulo, las salas (tiendas,
// altares, fuentes, misterios, bóvedas, gabinetes), los portales, las palabras, las puertas del
// andén y lo escrito en las paredes. Aquí se planean (al empezar la lectura) y se estampan (cuando
// se genera su trozo). Cada sala cabe entera en un trozo, y debajo tiene un pozo de acceso sin
// piedra hasta el andén: la bola siempre puede llegar rompiendo.
'use strict';

// ═══════════════════════════════════════════════════════════ el plan
// las salas de cada piso, sin bóvedas en el de abajo
const CUANTAS = { tienda: 2, altar: 2, descanso: 2, misterio: 3, elite: 2, secreta: 3 };
const TAM = { tienda: [27, 15], altar: [27, 13], descanso: [21, 8], misterio: [27, 11], elite: [27, 14], secreta: [27, 8] };
function libreEn(g, x, w, y, h, m) {
  return M.reservas[g].every(([a, b, c, d]) => Math.abs(difX(x + w / 2, a + b / 2)) >= (w + b) / 2 + m || Math.abs((y + h / 2) - (c + d / 2)) >= (h + d) / 2 + m);
}
function libreAnden(g, x, w) { return M.andenRes[g].every(([a, b]) => Math.abs(difX(x + w / 2, a + b / 2)) >= (w + b) / 2 + 4); }
// un sitio para algo de w×h que quepa en un trozo, en las filas de las zonas de su piso
function sitio(r, g, w, h, abajo) {
  for (let t = 0; t < 400; t++) {
    const x = r.i(0, NTX - 1) * TW + r.i(3, TW - w - 3), y = r.i(galTop(g) + 3, finZona(g) - h - (abajo ? 4 : 12));
    if (libreEn(g, x - 2, w + 4, y - 2, finZona(g) - y + 3, 2)) { M.reservas[g].push([x - 2, w + 4, y - 2, finZona(g) - y + 3]); return { x, y }; }
  }
  return null;
}
function nuevaSala(tipo, g, x, y, w, h) {
  const e = { id: M.est.length, tipo, g, x, y, w, h, cx: x + Math.floor(w / 2), cy: y + 3, visto: false, abierto: false, usado: false, golpes: 0, fl: 0, celdas: [] };
  e.k = trozoDe(e.cx, y);
  M.est.push(e);
  return e;
}
function planLugares(r, X, cxI) {
  M.andenRes = Array.from({ length: GAL }, () => []);
  // el libro de arena, en la última pantalla del piso de arriba
  const jt = filaAnden(0) - FP;
  M.jefe = { X, top: jt };
  M.reservas[0].push([X - 4, 53, galTop(0), GH]); M.andenRes[0].push([X - 4, 53]);
  M.est.push({ id: M.est.length, tipo: 'jefe', g: 0, x: X, y: jt, cx: X + 22, cy: jt + 8, visto: false, k: trozoDe(X + 22, jt) });
  // el vestíbulo, abajo de todo
  const gI = GAL - 1;
  M.inicio = { cx: cxI, an: filaAnden(gI) };
  M.reservas[gI].push([cxI - 30, 60, galTop(gI), GH]); M.andenRes[gI].push([cxI - 30, 60]);
  M.est.push({ id: M.est.length, tipo: 'inicio', g: gI, x: cxI - 28, y: filaAnden(gI) - 27, cx: cxI, cy: filaAnden(gI) - 15, visto: false, k: trozoDe(cxI, filaAnden(gI)) });
  // los pozos en el andén: donde llega el nido y donde está la chimenea, que nada los tape
  for (const p of M.pozos) { M.andenRes[p.g].push([p.x0 - 6, p.w + 12]); M.andenRes[p.g + 1].push([p.x0 - 6, p.w + 12]); }
  // las salas
  for (let g = 0; g < GAL; g++) for (const [tipo, n] of Object.entries(CUANTAS)) {
    const cuantas = g === GAL - 1 ? (tipo === 'elite' ? 0 : Math.max(1, n - 1)) : n;
    for (let q = 0; q < cuantas; q++) {
      const [w, h] = TAM[tipo], s = sitio(r, g, tipo === 'secreta' ? w + 6 : w, tipo === 'secreta' ? h + 3 : h, tipo === 'secreta');
      if (s) nuevaSala(tipo, g, s.x + (tipo === 'secreta' ? 3 : 0), s.y, w, h);
    }
  }
  // los portales: ◐ en un piso, ◑ dos o tres más arriba (nunca en el del libro)
  for (let q = 0; q < 5; q++) {
    const ga = r.i(2, GAL - 1), gb = Math.max(1, ga - r.i(2, 3));
    const a = sitio(r, ga, 21, 9);
    let b = null;
    for (let t = 0; t < 200 && !b; t++) { const x = r.i(0, NTX - 1) * TW + r.i(12, TW - 12); if (libreAnden(gb, x - 10, 21)) b = x; }
    if (!a || b === null) continue;
    M.andenRes[gb].push([b - 10, 21]);
    const A = { i: M.portales.length, x: a.x + 10, y: a.y + 4, g: ga, e: true, visto: false };
    const Bp = { i: M.portales.length + 1, x: b, y: filaAnden(gb) - 4, g: gb, e: false, visto: false };
    A.par = Bp.i; Bp.par = A.i; M.portales.push(A, Bp);
  }
  // las puertas: tomos que cierran el andén en algunos bordes de zona
  for (const Z of M.zonas) {
    if (!r.c(.35) || !libreAnden(Z.g, Z.x0 - 30, 63)) continue;
    M.andenRes[Z.g].push([Z.x0, 3]); M.puertas.push({ x: Z.x0, g: Z.g });
  }
  // palabras verdaderas entre el ruido
  const nombres = Object.keys(PALABRAS);
  for (let g = 0; g < GAL; g++) for (let q = r.i(4, 6); q > 0; q--) {
    const w = r.p(nombres), n = largo(w), s = sitio(r, g, n + 2, 3);
    if (s) M.palabras.push({ x: s.x + 1, y: s.y + 1, w, n, g });
  }
  // lo escrito en las paredes: a la altura del andén, donde se lee al pasar
  for (const ins of INSCRIPCIONES) {
    const g = Math.round(ins.g * (GAL - 1) / 5), n = largo(ins.s);
    for (let t = 0; t < 200; t++) {
      const x = r.i(0, NTX - 1) * TW + r.i(1, Math.max(1, TW - n - 1));
      if (!libreAnden(g, x, n)) continue;
      M.andenRes[g].push([x, n]); M.insc.push({ k: ins.k, x, y: filaAnden(g) - 3, s: ins.s, g });
      break;
    }
  }
}
// cada cosa del plan, anotada en los trozos que toca, en el orden en que se estampa
function indexarTrozos() {
  const lista = [];
  const poner = (tipo, g, a, b, o) => lista.push(Object.assign({ tipo, g, a, b, n: lista.length }, o));
  for (const p of M.pozos) { poner('chimenea', p.g + 1, p.x0 - 1, p.x0 + p.w, { p }); poner('pozo', p.g, p.x0, p.x0 + p.w - 1, { p }); }
  for (const q of M.puertas) poner('puerta', q.g, q.x, q.x + 2, q);
  poner('jefe', 0, M.jefe.X - 3, M.jefe.X + 47, {});
  poner('inicio', GAL - 1, M.inicio.cx - 30, M.inicio.cx + 30, {});
  for (const e of M.est) if (e.tipo !== 'jefe' && e.tipo !== 'inicio') poner('lugar', e.g, e.x - 4, e.x + e.w + 3, { e });
  for (const P_ of M.portales) poner('portal', P_.g, P_.x - 10, P_.x + 10, { P: P_ });
  for (const w of M.palabras) poner('palabra', w.g, w.x - 1, w.x + w.n, { w });
  for (const s of M.insc) poner('insc', s.g, s.x, s.x + largo(s.s) - 1, { s });
  const ORDEN = { chimenea: 0, pozo: 1, puerta: 2, jefe: 3, inicio: 3, lugar: 4, portal: 5, palabra: 6, insc: 7 };
  lista.sort((a, b) => ORDEN[a.tipo] - ORDEN[b.tipo] || a.n - b.n);
  for (const f of lista) for (let t = Math.floor(f.a / TW); t <= Math.floor(f.b / TW); t++) {
    const k = f.g * NTX + mod(t, NTX);
    (M.porTrozo[k] || (M.porTrozo[k] = [])).push(f);
  }
}

// ═══════════════════════════════════════════════════════════ estampar
const ESTAMPAR = {
  // la chimenea: un corredor sin piedra bajo el pozo, con barandas y huecos para la bola, y dos o
  // tres tapones de tomos que hay que romper para subir
  chimenea(f) {
    const p = f.p, g = p.g + 1, top = galTop(g), fin = finZona(g), r = rnd(p.s), B = zonaEn(p.x0 + 13, top).B;
    quitarArea(p.x0, p.x0 + p.w - 1, top, fin);
    for (let row = top; row <= fin; row++) {
      if ((row - top) % 12 >= 9) { vaciar(p.x0 - 1, row); vaciar(p.x0 + p.w, row); }
      else { piedra(p.x0 - 1, row, '┃'); piedra(p.x0 + p.w, row, '┃'); }
    }
    for (let n = r.i(2, 3); n > 0; n--) {
      const row = r.i(top + 6, fin - 8);
      for (let k = 0; k < p.w; k += 3) lad('duro', p.x0 + k, row, 3, { hp: 2, mx: 2, c: colorPal(B.pal, .3), g: glifosDe(r, B.estilo), est: B.estilo });
    }
  },
  pozo(f) {
    const p = f.p, fila = galTop(p.g) + GH;
    for (let c = p.x0; c < p.x0 + p.w; c++) { vaciar(c, fila); vaciar(c, fila + 1); }
    if (!p.tapado) return;
    const r = rnd(p.s + 1), B = zonaEn(p.x0 + 13, fila - 3).B;
    for (let k = 0; k < p.w; k += 3) for (let q = 0; q < 2; q++) lad('duro', p.x0 + k, fila + q, 3, { hp: 3, mx: 3, c: colorPal(B.pal, .2), g: glifosDe(r, B.estilo), est: B.estilo });
  },
  puerta(f, r) {
    const an = filaAnden(f.g), Z = zonaEn(f.x, an), hp = 3 + Math.floor(Z.piso / 3);
    for (let q = 0; q < 3; q++) lad('duro', f.x, an - q, 3, { hp, mx: hp, c: colorPal(Z.B.pal, q / 3), g: glifosDe(r, Z.B.estilo), est: Z.B.estilo, puerta: true });
  },
  jefe() {
    const { X, top } = M.jefe, an = filaAnden(0);
    quitarArea(X - 3, X + 47, top - 1, an);
    for (let c = X - 3; c <= X + 47; c++) piedra(c, top - 1, '▄');
    for (let row = top; row <= top + 18; row++) { const g = row === top + 18 ? '╨' : '║'; muro(X - 1, row, g); muro(X + 45, row, g); }
    const arte = ['╔════════════╦════════════╗', '║ ∴∵ ∴ ∵∴ ∴∵ ║ ∵∴ ∴ ∴∵∴ ∵ ║', '║  ∵∴ ∴∵ ∵∴  ║  ∴∵∴ ∵ ∴∵  ║',
      '║     Ω      ║   arena    ║', '║ ∴ ∵∴∵ ∴ ∵∴ ║ ∵ ∴∵ ∴∵ ∴∵ ║', '╚════════════╩════════════╝'];
    if (!run.jefe) arte.forEach((s, k) => deco({ x: X + 22 - Math.floor(largo(s) / 2), y: top + 6 + k, s, c: mez(P.yellow, P.crust, .35), grupo: 'jefe' }));
  },
  inicio() {
    const cx = M.inicio.cx, an = M.inicio.an, B = BIOMAS.biblioteca, r = rnd(hash(M.seed, 500));
    quitarArea(cx - 28, cx + 28, an - 27, an);
    for (let lr = 0; lr < 6; lr++) {
      let s = r.i(0, 1);
      while (s < 15) {
        const w = r.i(2, 4);
        for (let q = 0; q < w && s < 15; q++, s++) {
          const L = ladrillo(r, B, 0, cx - 21 + s * 3, an - 18 + lr, lr / 5, false);
          if (L.t === 'acero' || L.t === 'fantasma' || L.t === 'torreta' || L.t === 'espina') { L.t = 'comun'; L.hp = L.mx = 1; L.g = glifosDe(r, 'letras'); L.c = colorPal(B.pal, lr / 5); }
          ponerL(L);
        }
        s++;
      }
    }
  },
  lugar(f) { construir(f.e, rnd(hash(M.seed, 300, f.e.id))); },
  portal(f) {
    const P_ = f.P;
    if (P_.e) { quitarArea(P_.x - 10, P_.x + 10, P_.y - 4, P_.y + 4); pozoDeAcceso(P_.x, P_.y + 5, finZona(P_.g)); }
    else quitarArea(P_.x - 10, P_.x + 10, P_.y - 3, P_.y + 1);
    lad('portal', P_.x, P_.y, 1, { g: P_.e ? '◐' : '◑', c: P_.e ? P.mauve : P.pink, pasa: true, portal: P_.i });
  },
  palabra(f) {
    const w = f.w;
    quitarArea(w.x - 1, w.x + w.n, w.y - 1, w.y + 1);
    lad('palabra', w.x, w.y, w.n, { hp: w.n, mx: w.n, g: w.w, c: P.pink });
  },
  insc(f) { const s = f.s; deco({ x: s.x, y: s.y, s: s.s, c: P.ov0, insc: s.k }); },
};
// desde abajo de una sala hasta el andén, sin piedra: los ladrillos se rompen, la piedra no
function pozoDeAcceso(cx, desde, hasta) { for (let r = desde; r <= hasta; r++) for (let c = cx - 3; c <= cx + 3; c++) if (esPiedra(c, r)) vaciar(c, r); }

// ═══════════════════════════════════════════════════════════ las salas
function alcoba(e) {
  const x0 = e.x, x1 = e.x + e.w - 1, top = e.y, h = e.h;
  quitarArea(x0 - 2, x1 + 2, top - 1, top + h + 2);   // la alcoba y un margen: que se lea como un cuarto
  for (let c = x0; c <= x1; c++) muro(c, top, c === x0 ? '╔' : c === x1 ? '╗' : '═');
  for (let row = top + 1; row < top + h; row++) { const g = row === top + h - 1 ? '╨' : '║'; muro(x0, row, g); muro(x1, row, g); }
  for (let c = x0; c <= x1; c++) M.rejas.add(ix(c, top + h));
  pozoDeAcceso(e.cx, top + h + 3, finZona(e.g));
}
function vitrina(items, cx, y0, paso, grupo, ancho) {
  items.forEach((it, i) => {
    const lab = ' ' + it.label + (it.precio ? '  ' + it.precio + '¶' : '') + ' ';
    const w = largo(lab), y = y0 + i * paso;
    const L = lad(it.t, cx - Math.floor(w / 2), y, w, { g: lab, c: it.c || P.yellow, item: it, grupo });
    const d = largo(it.d) > ancho ? [...it.d].slice(0, ancho - 1).join('') + '…' : it.d;
    deco({ x: cx - Math.floor(largo(d) / 2), y: y + 1, s: d, c: P.ov0, grupo, de: L });
  });
}
function titulo(cx, y, s, c, grupo, efimera) { deco({ x: cx - Math.floor(largo(s) / 2), y, s, c, grupo, efimera }); }
function poolTier(tier) { return RELIQUIAS.filter(x => x.t <= tier); }
function itemsReliquia(r, n, tier, t, conPrecio, piso) {
  return r.mez(poolTier(tier).slice()).slice(0, n).map(x => ({
    t, tipo: 'reliquia', k: x.k, d: x.d, c: t === 'altar' ? P.mauve : P.yellow,
    label: t === 'altar' ? '✦ ' + x.g + ' ' + x.n + ' ✦' : x.g + ' ' + x.n, precio: conPrecio ? Math.round((38 + x.t * 12) * (1 + piso * .1)) : 0,
  }));
}
function construir(e, r) {
  if (e.tipo === 'secreta') return gabinete(e, r);
  alcoba(e);
  const top = e.y, cx = e.cx, id = e.id, piso = GAL - 1 - e.g, ancho = e.w - 4, tier = Math.min(3, run.tier + Math.floor(piso / 4));
  switch (e.tipo) {
    case 'tienda': {
      titulo(cx, top + 1, '· la librería ·', P.yellow, id);
      const items = itemsReliquia(r, 2, tier, 'tienda', true, piso);
      items.push({ t: 'tienda', tipo: 'vida', label: '◉ una vida', precio: Math.round(30 * (1 + piso * .1)), d: 'una vida más, hasta el máximo.' });
      items.push({ t: 'tienda', tipo: 'catalogo', label: '☰ el catálogo', precio: Math.round(20 * (1 + piso * .1)), d: 'identifica todas las cápsulas.' });
      vitrina(items, cx, top + 3, 3, id, ancho);
      break;
    }
    case 'altar': titulo(cx, top + 1, '· elige una ·', P.mauve, id); vitrina(itemsReliquia(r, 3, tier, 'altar'), cx, top + 3, 3, id, ancho); break;
    case 'descanso':
      titulo(cx, top + 1, '· la fuente ·', P.sky, id, true);
      lad('fuente', cx - 7, top + 4, 15, { g: '♥ ≈≈≈≋≈≈≋≈≈≈ ♥', c: P.sky, grupo: id });
      deco({ x: cx - 8, y: top + 6, s: '≈≋∽~≈≋∽~≈≋∽~≈≋∽~', c: P.sky, agua: true, grupo: id, efimera: true });
      break;
    case 'misterio': {
      const ev = EVENTOS[r.i(0, EVENTOS.length - 1)];
      titulo(cx, top + 2, ev.t[0], P.lavender, id, true); titulo(cx, top + 3, ev.t[1], P.lavender, id, true);
      ev.o.forEach(([l, f], i) => { const lab = ' ' + l + ' '; lad('opcion', cx - Math.floor(largo(lab) / 2), top + 5 + i * 2, largo(lab), { g: lab, c: P.lavender, op: f, grupo: id }); });
      break;
    }
    case 'elite': {
      titulo(cx, top + 1, '· la bóveda ·', P.red, id);
      vitrina(itemsReliquia(r, 2, tier, 'altar').map(x => Object.assign(x, { boveda: true })), cx, top + 3, 3, id, ancho);
      const B = zonaEn(cx, top).B;
      for (let row = top + 9; row <= top + 12; row++) for (let k = 0; k < 8; k++) {
        const ojo = row === top + 10 && (k === 1 || k === 6);
        lad(ojo ? 'torreta' : 'duro', e.x + 1 + k * 3, row, 3, ojo ? { hp: 3, mx: 3, g: '«◉»', c: P.red, cd: 1 + r.f() * 2, grupo: id }
          : { hp: 3, mx: 3, c: colorPal(B.pal, (row - top - 9) / 3), g: glifosDe(r, B.estilo), est: B.estilo, grupo: id });
      }
      break;
    }
  }
}
// el gabinete secreto: un bloque de roca con tres piedras huecas abajo; adentro, una reliquia
function gabinete(e, r) {
  const x0 = e.x, x1 = x0 + 26, y0 = e.y, y1 = y0 + 7, cx = x0 + 13, id = e.id;
  e.cx = cx; e.cy = y0 + 2;
  quitarArea(x0 - 3, x1 + 3, y0 - 1, y1 + 2);
  for (let c = x0; c <= x1; c++) for (let row = y0; row <= y1; row++) {
    if (c === x0 || c === x1 || row === y0 || row === y1) piedra(c, row);
    else M.ocultos.set(ix(c, row), id);
  }
  e.celdas = [];
  for (let c = cx - 1; c <= cx + 1; c++) { piedra(c, y1, null, 3); M.huecos.set(ix(c, y1), id); e.celdas.push(ix(c, y1)); }
  const desde = T_.specs.length, dd = T_.deco.length;
  vitrina(itemsReliquia(r, 1, 3, 'altar'), cx, y0 + 2, 3, id, 23);
  for (let k = 0; k < 4; k++) lad('tinta', x0 + 3 + k * 6, y0 + 5, 3, { g: '¤¶¤', c: P.yellow });
  lad('capsula', x0 + 2, y0 + 6, 3, { g: '‹?›', c: P.mauve }); lad('capsula', x1 - 4, y0 + 6, 3, { g: '‹?›', c: P.mauve });
  for (let i = desde; i < T_.specs.length; i++) T_.specs[i].sec = id;
  for (let i = dd; i < T_.deco.length; i++) T_.deco[i].sec = id;
  pozoDeAcceso(cx, y1 + 3, finZona(e.g));
}
