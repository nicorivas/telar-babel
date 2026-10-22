// Las formaciones: piezas con forma propia que se estampan sobre el terreno de cada piso, después
// del ruido y antes de los lugares. Orgánicas (cuevas, raíces, arrecifes, dunas, geodas, nidos),
// geométricas (hexágonos, estanterías, dédalos, espirales, columnatas, ruinas, letras, zigurats,
// cristales, dameros, puentes) y de recursos o peligro (vetas de tinta, zarzales). Cada región
// prefiere las suyas. Las que llevan piedra se quedan arriba de cada piso: el nido anda por abajo
// y no puede bajar, así que la piedra abajo lo encerraría.
'use strict';

// ═══════════════════════════════════════════════════════════ ayudantes
// lo de un lugar (muros de alcoba, artículos, guardias) no se toca
function esLugar(c, r) { const i = ix(c, r); return M.roca[i] === 2 || M.protegido.has(i) || (M.occ[i] && M.B[M.occ[i] - 1].grupo !== undefined); }
const dentroGaleria = (r) => r >= 2 && r < HM - 2 && (r - 2) % 33 < 31;
function vaciar(c, r) {
  if (!dentroGaleria(r) || esLugar(c, r)) return;
  const i = ix(c, r);
  if (M.roca[i] === 1) { M.roca[i] = 0; M.glifos.delete(i); }
  if (M.occ[i]) { const L = M.B[M.occ[i] - 1]; L.vivo = false; ponerOcc(L, false); }
}
function piedra(c, r, g) {
  if (!dentroGaleria(r) || esLugar(c, r)) return;
  vaciar(c, r);
  const i = ix(c, r);
  M.roca[i] = 1;
  if (g) M.glifos.set(i, g);
}
function lad(t, c, r, w, extra) {
  if (!dentroGaleria(r)) return null;
  for (let k = 0; k < w; k++) if (esLugar(c + k, r)) return null;
  for (let k = 0; k < w; k++) vaciar(c + k, r);
  return agregar(nuevoL(t, c, r, w, extra));
}
// cómo se ve cada tipo de ladrillo en una formación, a cualquier ancho
function como(t, B, r, fr, w) {
  const g = glifosDe(r, B.estilo), un = (s) => s.repeat(w);
  switch (t) {
    case 'duro': return { c: colorPal(B.pal, fr), g: [...g].slice(0, w).join(''), est: B.estilo, hp: 3, mx: 3 };
    case 'acero': return { g: un('▬'), c: P.ov1, est: B.estilo };
    case 'tinta': return { g: w === 3 ? '¤¶¤' : un('¶'), c: P.yellow };
    case 'explosivo': return { g: w === 3 ? '«✸»' : un('✸'), c: P.red };
    case 'espina': return { g: un('✹'), c: P.maroon, hp: 2, mx: 2 };
    case 'hron': return { g: un('✿'), c: P.rosewater };
    case 'capsula': return { g: w === 3 ? '‹?›' : un('?'), c: P.mauve };
    case 'capullo': return { g: un('◍'), c: P.peach, hp: 2, mx: 2 };
    case 'dado': return { g: '[⚃]', c: P.green, cara: r.i(0, 5), cd: .45 };
    case 'torreta': return { g: '«◉»', c: P.red, hp: 3, mx: 3, cd: 1 + r.f() * 3 };
    default: return { c: colorPal(B.pal, fr), g: [...g].slice(0, w).join(''), est: B.estilo };
  }
}
const ladTipo = (t, B, r, c, row, w, fr) => lad(t, c, row, w, como(t, B, r, fr, w));
// un tipo al azar para el relleno, más duro y más peligroso en los pisos altos
function relleno(r, piso) {
  const u = r.f();
  if (u < .06 + piso * .04) return 'duro';
  if (u < .09 + piso * .05) return 'espina';
  if (u < .12 + piso * .05) return 'explosivo';
  if (u < .15 + piso * .05) return 'tinta';
  return 'comun';
}

// ═══════════════════════════════════════════════════════════ las formaciones
// Cada una recibe la caja donde va (x, y arriba a la izquierda; w, h en celdas y filas) y devuelve
// su centro. `alto` dice dónde puede ir en el piso: 'techo', 'medio' o 'piso'; con piedra, nunca 'piso'.
const FORMAS = {
  cuevas: { w: [30, 54], h: [10, 16], alto: 'medio', hacer(r, x, y, w, h, B, piso) {
    // roca maciza atravesada por túneles que entran desde el borde: la bola los recorre; adentro
    // hay ladrillos sueltos y, al fondo de cada túnel, algo
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) piedra(x + i, y + j);
    const tuneles = [];
    for (let g = r.i(3, 5); g > 0; g--) {
      const borde = r.i(0, 2);   // abajo, a la izquierda o a la derecha
      let cx = borde === 0 ? x + r.i(4, w - 5) : borde === 1 ? x : x + w - 1, cy = borde === 0 ? y + h - 1 : y + r.i(2, h - 3);
      let ang = borde === 0 ? -Math.PI / 2 : borde === 1 ? 0 : Math.PI;
      for (let paso = r.i(14, 28); paso > 0; paso--) {
        ang += (r.f() - .5) * .8; cx = clamp(cx + Math.cos(ang) * 1.6, x + 1, x + w - 2); cy = clamp(cy + Math.sin(ang) * .7, y + 1, y + h - 2);
        const ry = 0, rx = r.c(.2) ? 2 : 1;   // túneles finos: 3 celdas, a veces 5
        for (let dy = -ry; dy <= ry; dy++) for (let dx = -rx; dx <= rx; dx++) vaciar(Math.round(cx) + dx, Math.round(cy) + dy);
        tuneles.push([Math.round(cx), Math.round(cy)]);
      }
      ladTipo(r.c(.5) ? 'tinta' : 'capsula', B, r, Math.round(cx) - 1, Math.round(cy), 3, 0);   // al fondo
    }
    for (const [c, rr] of tuneles) if (r.c(.12)) { const t = relleno(r, piso); if (libreRango(c, c, rr)) ladTipo(t, B, r, c, rr, 1, .5); }
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (M.roca[ix(x + i, y + j)] === 1) M.glifos.set(ix(x + i, y + j), '▓▒░'[(i * 7 + j * 3) % 5 < 3 ? 0 : (i + j) % 2 ? 1 : 2]);
  } },
  estanteria: { w: [27, 45], h: [9, 12], alto: 'techo', regiones: { biblioteca: 4 }, hacer(r, x, y, w, h, B, piso) {
    const W = Math.floor(w / 3) * 3, colores = ['red', 'peach', 'yellow', 'green', 'teal', 'sky', 'blue', 'mauve', 'pink', 'maroon', 'lavender', 'flamingo'];
    for (let j = 0; j <= h; j++) for (let i = -1; i <= W; i++) vaciar(x + i, y + j);
    for (let j = 0; j <= h; j += 3) for (let i = 0; i < W; i++) piedra(x + i, y + j, '═');
    for (let j = 0; j <= h; j++) { piedra(x - 1, y + j, j % 3 ? '║' : '╠'); piedra(x + W, y + j, j % 3 ? '║' : '╣'); }
    for (let j = 0; j + 2 < h; j += 3) for (let i = 0; i < W; i++) {
      if (r.c(.14)) continue;   // huecos entre libros
      const t = r.c(.05) ? 'tinta' : r.c(.04) ? 'capsula' : r.c(.03 + piso * .02) ? 'espina' : 'comun';
      const alto = r.c(.6) ? 2 : 1, lomo = r.p(['▌', '▐', '█', '▍', '┃', '║', '▋']), c = P[r.p(colores)];
      for (let q = 0; q < alto; q++) lad(t, x + i, y + j + 2 - q, 1, t === 'comun' ? { c, g: lomo } : como(t, B, r, 0, 1));
    }
  } },
  hexagonos: { w: [30, 48], h: [10, 14], alto: 'techo', regiones: { biblioteca: 2, espejos: 2, laberinto: 2 }, hacer(r, x, y, w, h, B, piso) {
    const pared = [[1, 0, '╱'], [2, 0, '─'], [3, 0, '─'], [4, 0, '─'], [5, 0, '╲'], [0, 1, '╱'], [6, 1, '╲'],
      [0, 2, '╲'], [6, 2, '╱'], [1, 3, '╲'], [2, 3, '─'], [3, 3, '─'], [4, 3, '─'], [5, 3, '╱']];
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) vaciar(x + i, y + j);
    for (let col = 0; col * 6 + 7 <= w; col++) for (let fila = 0; ; fila++) {
      const hx = x + col * 6, hy = y + fila * 4 + (col % 2 ? 2 : 0);
      if (hy + 4 > y + h) break;
      const puertas = new Set([r.i(0, pared.length - 1), r.i(0, pared.length - 1)]);   // cada hexágono, con dos huecos
      pared.forEach(([dx, dy, g], k) => { if (!puertas.has(k)) piedra(hx + dx, hy + dy, g); });
      const t = r.p(['comun', 'comun', 'duro', 'tinta', 'explosivo', B.estilo === 'runas' ? 'hron' : 'comun', 'capsula', null]);
      if (t) for (let dy = 1; dy <= 2; dy++) ladTipo(t, B, r, hx + 2, hy + dy, 3, dy / 3);
    }
  } },
  espiral: { w: [26, 36], h: [12, 16], alto: 'medio', regiones: { espejos: 2, laberinto: 1 }, hacer(r, x, y, w, h, B, piso) {
    const cx = x + w / 2, cy = y + h / 2, R = Math.min(w / 4, h / 2) - .5, vueltas = 2.4;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i += 3) {
      const dx = (x + i + 1.5 - cx) / 2, dy = y + j + .5 - cy;
      if (dx * dx + dy * dy < R * R) ladTipo(relleno(r, piso), B, r, x + i, y + j, 3, j / h);
    }
    const puesto = new Set();
    for (let t = .6; t < 6.28 * vueltas; t += .04) {
      const rr = R * t / (6.28 * vueltas), px = Math.round(cx + Math.cos(t) * rr * 2), py = Math.round(cy + Math.sin(t) * rr), k = px + ',' + py;
      if (!puesto.has(k)) { puesto.add(k); lad('acero', px, py, 1, { g: '▪', c: P.ov1 }); }
    }
    ladTipo(r.c(.5) ? 'capsula' : 'tinta', B, r, Math.round(cx) - 1, Math.round(cy), 3, 0);
  } },
  dedalo: { w: [33, 49], h: [9, 13], alto: 'medio', regiones: { laberinto: 4, biblioteca: 1 }, hacer(r, x, y, w, h, B, piso) {
    const mw = Math.floor((w - 1) / 4), mh = Math.floor((h - 1) / 2), W = mw * 4, Hh = mh * 2;
    for (let j = 0; j <= Hh; j++) for (let i = 0; i <= W; i++) vaciar(x + i, y + j);
    const der = [], aba = [], visto = [];
    for (let i = 0; i < mw; i++) { der.push(Array(mh).fill(true)); aba.push(Array(mh).fill(true)); visto.push(Array(mh).fill(false)); }
    const pila = [[r.i(0, mw - 1), r.i(0, mh - 1)]]; visto[pila[0][0]][pila[0][1]] = true;
    while (pila.length) {   // el laberinto de siempre: un camino que retrocede cuando no puede seguir
      const [i, j] = pila[pila.length - 1];
      const op = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [i + a, j + b, a, b]).filter(([a, b]) => a >= 0 && b >= 0 && a < mw && b < mh && !visto[a][b]);
      if (!op.length) { pila.pop(); continue; }
      const [a, b, da, db] = r.p(op);
      if (da === 1) der[i][j] = false; if (da === -1) der[a][b] = false;
      if (db === 1) aba[i][j] = false; if (db === -1) aba[a][b] = false;
      visto[a][b] = true; pila.push([a, b]);
    }
    for (let i = 0; i <= W; i++) { piedra(x + i, y, '─'); piedra(x + i, y + Hh, '─'); }
    for (let j = 0; j <= Hh; j++) { piedra(x, y + j, '│'); piedra(x + W, y + j, '│'); }
    for (let i = 0; i < mw; i++) for (let j = 0; j < mh; j++) {
      if (der[i][j] && i < mw - 1) for (let dy = 0; dy <= 2; dy++) piedra(x + (i + 1) * 4, y + j * 2 + dy, '│');
      if (aba[i][j] && j < mh - 1) for (let dx = 0; dx <= 4; dx++) piedra(x + i * 4 + dx, y + (j + 1) * 2, '─');
      const paredes = (der[i][j] ? 1 : 0) + (aba[i][j] ? 1 : 0) + (i === 0 || der[i - 1][j] ? 1 : 0) + (j === 0 || aba[i][j - 1] ? 1 : 0);
      if (paredes === 3) ladTipo(r.c(.7) ? 'tinta' : 'capsula', B, r, x + i * 4 + 1, y + j * 2 + 1, 3, 0);   // callejón sin salida: tesoro
    }
    for (let i = 0; i <= W; i += 4) for (let j = 0; j <= Hh; j += 2) if (M.roca[ix(x + i, y + j)] === 1) M.glifos.set(ix(x + i, y + j), '┼');
    const e = r.i(0, mw - 1); for (let dx = 1; dx <= 3; dx++) vaciar(x + e * 4 + dx, y + Hh);   // la entrada, abajo
    const s = r.i(0, mw - 1); for (let dx = 1; dx <= 3; dx++) vaciar(x + s * 4 + dx, y);         // la salida, arriba
  } },
  raices: { w: [24, 44], h: [12, 20], alto: 'techo', regiones: { tlon: 4, biblioteca: 1 }, hacer(r, x, y, w, h, B, piso) {
    const fondo = y + h - 1;
    const rama = (px, py, ang, largo, prof) => {
      for (let s = 0; s < largo && py < fondo; s++) {
        px += Math.cos(ang) * 1.6; py += Math.sin(ang) * .8; ang = clamp(ang + (r.f() - .5) * .35, .35, 2.8);
        piedra(Math.round(px), Math.round(py), Math.abs(Math.cos(ang)) < .35 ? '│' : Math.cos(ang) > 0 ? '╲' : '╱');
        if (prof < 3 && r.c(.13)) rama(px, py, ang + (r.c(.5) ? .55 : -.55), largo * .6, prof + 1);
      }
      for (let k = r.i(2, 5); k > 0; k--) ladTipo(B.estilo === 'runas' && r.c(.6) ? 'hron' : r.c(.1) ? 'tinta' : 'comun', B, r, Math.round(px) + r.i(-3, 2), Math.round(py) + r.i(1, 2), 1, .9);
    };
    for (let n = r.i(2, 4); n > 0; n--) rama(x + r.i(2, w - 3), y, Math.PI / 2 + (r.f() - .5) * .8, r.i(Math.floor(h * .6), h * 1.4), 0);
  } },
  arrecife: { w: [16, 30], h: [8, 14], alto: 'piso', regiones: { tlon: 3, espejos: 2 }, hacer(r, x, y, w, h, B, piso) {
    const ok = (c, rr) => c >= x && c < x + w && rr >= y && rr < y + h;
    const celdas = new Set(), lista = [];
    const sumar = (c, rr) => { celdas.add(c + ',' + rr); lista.push([c, rr]); };
    for (let k = r.i(2, 3); k > 0; k--) sumar(x + r.i(2, w - 3), y + h - 1);
    for (let s = r.i(200, 340); s > 0; s--) {   // crece de a una celda, cerca de lo que creció hace poco: ramas
      const [c0, r0] = lista[lista.length - 1 - Math.floor(Math.pow(r.f(), 1.4) * lista.length)];
      const [dx, dy] = r.p([[0, -1], [-1, -1], [1, -1], [-2, -1], [2, -1], [-1, 0], [1, 0], [-2, 0], [2, 0]]);
      const c = c0 + dx, rr = r0 + dy;
      if (!ok(c, rr) || celdas.has(c + ',' + rr)) continue;
      let vecinos = 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (celdas.has((c + a) + ',' + (rr + b))) vecinos++;
      if (vecinos <= 3) sumar(c, rr);
    }
    const flores = '❀✿❁✾❋';
    for (const [c, rr] of lista) {
      const t = r.c(.05) ? 'tinta' : r.c(.03) ? 'capsula' : r.c(.06 + piso * .02) ? 'espina' : 'comun';
      lad(t, c, rr, 1, t === 'comun' ? { c: mez(P.pink, P.peach, (y + h - rr) / h), g: flores[(c * 7 + rr * 3) % flores.length] } : como(t, B, r, 0, 1));
    }
  } },
  dunas: { w: [30, 60], h: [6, 10], alto: 'piso', regiones: { arena: 4, loteria: 1 }, hacer(r, x, y, w, h, B, piso) {
    const fase = r.f() * 6, k = .08 + r.f() * .08, A = h * .3;
    for (let i = 0; i < w; i++) {
      const alto = Math.round(h * .5 + Math.sin((x + i) * k + fase) * A + Math.sin((x + i) * k * 2.3) * A * .4);
      for (let j = 0; j < alto; j++) {
        const t = r.c(.03) ? 'tinta' : r.c(.015 + piso * .006) ? 'espina' : 'comun';
        lad(t, x + i, y + h - 1 - j, 1, t === 'comun' ? { c: Math.floor(j / 2) % 2 ? P.yellow : P.peach, g: r.p(['∴', '∵', '∶', '⁘', '.']), est: 'arena' } : como(t, B, r, 0, 1));
      }
    }
  } },
  geoda: { w: [16, 26], h: [7, 11], alto: 'medio', regiones: { loteria: 2, espejos: 2, tlon: 1 }, hacer(r, x, y, w, h, B, piso) {
    const cx = x + w / 2, cy = y + h / 2, rx = w / 2, ry = h / 2;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const dx = (x + i + .5 - cx) / rx, dy = (y + j + .5 - cy) / ry, d = dx * dx + dy * dy;
      if (d > 1) continue;
      if (d > .5) lad('duro', x + i, y + j, 1, { hp: 3, mx: 3, c: P.ov1, g: '▓', est: 'arena' });   // la cáscara: la trama dice cuánto le queda
      else { vaciar(x + i, y + j); if (r.c(.22)) lad('tinta', x + i, y + j, 1, { g: '◆', c: r.c(.5) ? P.sapphire : P.yellow }); }
    }
    ladTipo('capsula', B, r, Math.round(cx), Math.round(cy), 1, 0);
  } },
  damero: { w: [24, 42], h: [6, 9], alto: 'medio', regiones: { loteria: 4 }, hacer(r, x, y, w, h, B, piso) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i += 3) {
      const casilla = ((i / 3) + j) % 2 === 0;
      const t = casilla && j % 2 === 0 ? 'explosivo' : casilla ? (B.estilo === 'naipes' && r.c(.35) ? 'dado' : 'duro') : 'comun';
      ladTipo(t, B, r, x + i, y + j, 3, j / h);
    }
  } },
  zigurat: { w: [27, 45], h: [6, 9], alto: 'piso', regiones: { arena: 3, loteria: 1 }, hacer(r, x, y, w, h, B, piso) {
    const escalones = Math.min(h, Math.floor(w / 6));
    for (let k = 0; k < escalones; k++) {
      const ancho = Math.floor((w - k * 6) / 3) * 3, x0 = x + Math.floor((w - ancho) / 2), row = y + h - 1 - k;
      for (let i = 0; i < ancho; i += 3) ladTipo(k === escalones - 1 && (i === 0 || i + 3 >= ancho) && piso >= 2 ? 'torreta' : 'duro', B, r, x0 + i, row, 3, k / escalones);
    }
    ladTipo(r.c(.5) ? 'capsula' : 'tinta', B, r, x + Math.floor(w / 2) - 1, y + h - 1 - escalones, 3, 0);
  } },
  letras: { w: [60, 60], h: [5, 5], alto: 'medio', regiones: { biblioteca: 3 }, hacer(r, x, y, w, h, B, piso) {
    const FUENTE = {
      A: ['###', '#.#', '###', '#.#', '#.#'], B: ['##.', '#.#', '##.', '#.#', '##.'], E: ['###', '#..', '##.', '#..', '###'],
      G: ['###', '#..', '#.#', '#.#', '###'], H: ['#.#', '#.#', '###', '#.#', '#.#'], I: ['###', '.#.', '.#.', '.#.', '###'],
      L: ['#..', '#..', '#..', '#..', '###'], N: ['#.#', '###', '###', '#.#', '#.#'], O: ['###', '#.#', '#.#', '#.#', '###'],
      P: ['###', '#.#', '###', '#..', '#..'], R: ['##.', '#.#', '##.', '#.#', '#.#'], T: ['###', '.#.', '.#.', '.#.', '.#.'],
      Z: ['###', '..#', '.#.', '#..', '###'], U: ['#.#', '#.#', '#.#', '#.#', '###'],
    };
    const palabra = r.p(['BABEL', 'ALEPH', 'LIBRO', 'TIGRE', 'ARENA', 'TLON', 'ZAHIR', 'HRON', 'LUZ']);
    [...palabra].forEach((letra, li) => FUENTE[letra].forEach((fila, py) => [...fila].forEach((p, px) => {
      if (p !== '#') return;
      const t = r.c(.06) ? 'tinta' : 'comun';   // los píxeles, bloques llenos: que la palabra se lea
      lad(t, x + li * 12 + px * 3, y + py, 3, t === 'comun' ? { c: arco(li * .13 + py * .02), g: '███' } : como(t, B, r, py / 5, 3));
    })));
  } },
  vetas: { w: [24, 40], h: [7, 12], alto: 'techo', regiones: { arena: 2, laberinto: 2, loteria: 1 }, hacer(r, x, y, w, h, B, piso) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) piedra(x + i, y + j);
    for (let n = r.i(3, 5); n > 0; n--) {   // cada veta arranca en el borde de abajo, para que se pueda empezar a minar
      let cx = x + r.i(2, w - 3), cy = y + h - 1, ang = -Math.PI / 2 + (r.f() - .5) * 1.4;
      for (let s = r.i(15, 40); s > 0; s--) {
        lad(r.c(.08) ? 'capsula' : 'tinta', Math.round(cx), Math.round(cy), 1, { g: r.c(.5) ? '¶' : '¤', c: P.yellow });
        ang += (r.f() - .5) * .8; cx = clamp(cx + Math.cos(ang) * 1.4, x, x + w - 1); cy = clamp(cy + Math.sin(ang) * .6, y, y + h - 1);
      }
    }
  } },
  ruinas: { w: [30, 50], h: [8, 12], alto: 'medio', regiones: { laberinto: 2, arena: 2, biblioteca: 1 }, hacer(r, x, y, w, h, B, piso) {
    for (let n = r.i(2, 4); n > 0; n--) {
      const rw = r.i(9, 18), rh = r.i(4, Math.min(7, h)), rx = x + r.i(0, Math.max(0, w - rw)), ry = y + r.i(0, Math.max(0, h - rh));
      for (let i = 0; i < rw; i++) for (let j = 0; j < rh; j++) {
        const borde = i === 0 || i === rw - 1 || j === 0 || j === rh - 1;
        if (borde) { if (!r.c(.28)) piedra(rx + i, ry + j, r.p(['▓', '▓', '▒', '█'])); else vaciar(rx + i, ry + j); }   // con boquetes
        else if (r.c(.25)) ladTipo(r.c(.2 + piso * .04) ? 'espina' : r.c(.3) ? 'duro' : 'comun', B, r, rx + i, ry + j, 1, j / rh);
        else vaciar(rx + i, ry + j);
      }
    }
  } },
  cristales: { w: [24, 36], h: [10, 14], alto: 'medio', regiones: { espejos: 4 }, hacer(r, x, y, w, h, B, piso) {
    const cx = x + w / 2, cy = y + h / 2;
    for (let n = r.i(5, 8), k = 0; k < n; k++) {
      const ang = k / n * 6.28 + r.f() * .4, largo = r.i(5, Math.floor(h / 2));
      for (let s = 2; s < largo; s++) {
        const px = Math.round(cx + Math.cos(ang) * s * 2), py = Math.round(cy + Math.sin(ang) * s);
        if (s % 3 === 2 && r.c(.45)) { const dir = Math.cos(ang) * Math.sin(ang) < 0 ? 1 : 2; lad('espejo', px, py, 1, { dir, g: dir === 1 ? '╱' : '╲', c: P.teal, pasa: true }); }
        else lad('acero', px, py, 1, { g: '◆', c: mez(P.teal, P.ov1, .5) });
      }
    }
    ladTipo('tinta', B, r, Math.round(cx) - 1, Math.round(cy), 3, 0);
  } },
  nido: { w: [14, 24], h: [6, 10], alto: 'medio', regiones: { tlon: 2, arena: 1, loteria: 1 }, hacer(r, x, y, w, h, B, piso) {
    const cx = x + w / 2, cy = y + h / 2, s = r.i(0, 1e6);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const dx = (x + i + .5 - cx) / (w / 2), dy = (y + j + .5 - cy) / (h / 2);
      if (dx * dx + dy * dy > .7 + vruido(s, i / 3, j / 2, 1e5) * .5) continue;   // un borde irregular
      const t = r.c(.55) ? 'capullo' : r.c(.15) ? 'tinta' : 'comun';
      ladTipo(t, B, r, x + i, y + j, 1, j / h);
    }
  } },
  zarzal: { w: [16, 26], h: [6, 9], alto: 'medio', regiones: { loteria: 2, arena: 2, tlon: 1 }, hacer(r, x, y, w, h, B, piso) {
    const cx = x + w / 2, cy = y + h / 2;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const dx = (x + i + .5 - cx) / (w / 2), dy = (y + j + .5 - cy) / (h / 2), d = dx * dx + dy * dy;
      if (d > 1) continue;
      if (d > .45 - r.f() * .2) { if (r.c(.75)) ladTipo('espina', B, r, x + i, y + j, 1, 0); else vaciar(x + i, y + j); }
      else { vaciar(x + i, y + j); if (r.c(.3)) ladTipo('tinta', B, r, x + i, y + j, 1, 0); }
    }
    ladTipo('capsula', B, r, Math.round(cx), Math.round(cy), 1, 0);
  } },
  puente: { w: [30, 54], h: [5, 8], alto: 'medio', hacer(r, x, y, w, h, B, piso) {
    for (let i = 0; i < w; i++) { piedra(x + i, y, i === 0 ? '▐' : i === w - 1 ? '▌' : '▀'); }
    for (let i = 1; i < w - 1; i++) {   // lo que gotea del puente
      if (!r.c(.35)) continue;
      for (let j = 1, n = r.i(1, h - 1); j <= n; j++) ladTipo(B.estilo === 'runas' && r.c(.5) ? 'hron' : r.c(.08 + piso * .02) ? 'espina' : 'comun', B, r, x + i, y + j, 1, j / h);
    }
  } },
  columnata: { w: [32, 54], h: [10, 16], alto: 'techo', regiones: { biblioteca: 2, arena: 1 }, hacer(r, x, y, w, h, B, piso) {
    for (let i = 0; i + 1 < w; i += 9) {
      for (let j = 0; j < h; j++) { piedra(x + i, y + j, '▐'); piedra(x + i + 1, y + j, '▌'); }
      for (let d = -1; d <= 2; d++) piedra(x + i + d, y, '▀');   // el capitel
      if (i + 9 < w) for (let k = 2; k < 9; k++) if (r.c(.5)) for (let j = 1, n = r.i(1, 4); j <= n; j++) ladTipo(relleno(r, piso), B, r, x + i + k, y + j, 1, j / 4);
    }
  } },
};

// ═══════════════════════════════════════════════════════════ dónde va cada una
// por piso, entre 7 y 10, elegidas según la región. Cada una reserva su rectángulo (para no
// pisarse) y limpia su caja con un margen alrededor: así se lee como una cosa, no como ruido
function formaciones(r) {
  M.formas = [];
  const nombres = Object.keys(FORMAS);
  for (let gt = 0; gt < GAL; gt++) {
    const top = galTop(gt), piso = GAL - 1 - gt, reservas = M.ocupado[gt].slice();   // los lugares ya están
    // los corredores de los pozos quedan libres (después se despejan de roca, y borrarían la formación)
    for (const p of M.pozos) {
      if (p.gt === gt - 1) reservas.push([p.si * 3, p.w * 3, top, 31]);    // el pozo del techo: todo el alto
      if (p.gt === gt) reservas.push([p.si * 3, p.w * 3, top + 18, 13]);    // el del piso: la parte de abajo
    }
    for (let n = r.i(7, 10), intento = 0; n > 0 && intento < 400; intento++) {
      const x = r.i(0, WC - 1), reg = REGS[M.reg[gt * WS + mod(Math.floor(x / 3), WS)]];
      // sorteo pesado por región: las sin preferencia valen 1 en todas
      const pesos = nombres.map(k => FORMAS[k].regiones ? (FORMAS[k].regiones[reg] || 0) : 1);
      let u = r.f() * pesos.reduce((a, b) => a + b, 0), k = 0;
      while ((u -= pesos[k]) > 0) k++;
      const F = FORMAS[nombres[k]];
      let w = r.i(F.w[0], F.w[1]), h = r.i(F.h[0], F.h[1]), y = 0, hecho = false;
      // si no cabe, prueba más chica (hasta dos veces) antes de rendirse
      for (let achica = 0; achica < 4; achica++) {
        if (achica) { w = Math.max(10, Math.floor(w * .75)); h = Math.max(4, Math.floor(h * .8)); }
        const franja = F.alto === 'piso' ? 'abajo' : F.alto === 'techo' ? 'arriba' : (r.c(.5) ? 'arriba' : 'abajo');
        y = F.alto === 'techo' ? top + r.i(0, 2) : F.alto === 'piso' ? top + 30 - h : franja === 'arriba' ? top + r.i(1, 4) : top + Math.max(4, 23 - h - r.i(0, 3));
        const choca = reservas.some(([a, b, c, d]) => Math.abs(difX(x + w / 2, a + b / 2)) < (w + b) / 2 + 1 && Math.abs((y + h / 2) - (c + d / 2)) < (h + d) / 2);
        if (!choca && y + h <= top + 30) { hecho = true; break; }
      }
      if (!hecho) continue;
      reservas.push([x, w, y, h]);
      for (let j = y - 1; j <= y + h; j++) for (let i = x - 2; i < x + w + 2; i++) vaciar(i, j);   // la caja y un margen, limpios
      F.hacer(r, x, y, w, h, BIOMAS[reg], piso);
      M.formas.push({ tipo: nombres[k], gt, cx: mod(x + Math.floor(w / 2), WC), cy: y + Math.floor(h / 2), visto: false });
      n--;
    }
  }
}
