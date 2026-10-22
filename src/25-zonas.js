// Las zonas: cada piso se divide en secciones de tres a nueve pantallas de ancho, cada una con su
// forma (la galería de siempre, estanterías, hexágonos, letras, columnatas, raíces, arrecifes,
// nidos, cuevas, dédalos, ruinas, vetas, dunas, zigurats, dameros, geodas, cristales, espirales,
// zarzales, abismos con puentes). Una zona pinta todo el alto del piso, menos el andén.
//
// Una zona se genera de a trozos, así que nada aquí puede depender del orden: lo que se calcula
// celda a celda (fondo) es una función de la celda; lo que se siembra (objetos) sale del azar
// propio de cada objeto, y si cruza el borde de un trozo se vuelve a generar igual del otro lado.
'use strict';

// ═══════════════════════════════════════════════════════════ ayudantes
const h01 = function () { return (hash.apply(null, arguments) & 0xffffff) / 16777216; };
const altoZ = (Z) => Z.fin - Z.top + 1;
const uZ = (Z, c) => mod(c - Z.x0, WC);
// cómo se ve cada tipo de ladrillo, a cualquier ancho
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
// un ladrillo de una zona con el azar de su celda (para lo que se calcula celda a celda)
function ladZ(Z, t, c, row, w, fr) { RC.s(hash(Z.s, c, row, 3)); return ladTipo(t, Z.B, RC, c, row, w, fr); }
// un tipo al azar para el relleno, más duro y más peligroso en los pisos altos
function relleno(r, piso) {
  const u = r.f();
  if (u < .06 + piso * .025) return 'duro';
  if (u < .09 + piso * .03) return 'espina';
  if (u < .12 + piso * .03) return 'explosivo';
  if (u < .15 + piso * .03) return 'tinta';
  return 'comun';
}
function rellenoEn(Z, c, r) { RC.s(hash(Z.s, c, r, 5)); return relleno(RC, Z.piso); }
// el ladrillo de siempre, de tres, en una ranura alineada al mundo
function clasico(Z, c, r, fr) { RC.s(hash(Z.s, c, r)); return ponerL(ladrillo(RC, Z.B, Z.piso, c, r, fr, false)); }
// recorrer las celdas de la zona que caen en el trozo
function cadaCelda(Z, c0, c1, f) { for (let c = c0; c < c1; c++) { const u = uZ(Z, c); for (let r = Z.top; r <= Z.fin; r++) f(c, r, u, r - Z.top); } }
// sembrar objetos a lo ancho, cada `paso` columnas más o menos
function sembrar(Z, r, paso, f) {
  const out = [];
  for (let u = r.i(0, paso - 1); u < Z.w; u += Math.max(4, paso + r.i(-Math.floor(paso / 3), Math.floor(paso / 3)))) {
    for (const o of [].concat(f(u) || [])) { o.s = r.i(0, 2147483646); out.push(o); }
  }
  return out;
}
// pisos internos de una zona: filas, de abajo hacia arriba, cada tanto
function niveles(Z, r, a, b) { const out = []; for (let v = altoZ(Z) - 1; v >= 10; v -= r.i(a, b)) out.push(v); return out; }
const COLORES_LIBRO = ['red', 'peach', 'yellow', 'green', 'teal', 'sky', 'blue', 'mauve', 'pink', 'maroon', 'lavender', 'flamingo'];
const LOMOS = ['▌', '▐', '█', '▍', '┃', '║', '▋'];
function libro(Z, c, r, k) {
  const h = h01(Z.s, c, r, k, 3);
  if (h < .05) return ladZ(Z, 'tinta', c, r, 1, 0);
  if (h < .085) return ladZ(Z, 'capsula', c, r, 1, 0);
  if (h < .11 + Z.piso * .012) return ladZ(Z, 'espina', c, r, 1, 0);
  const n = hash(Z.s, c, k, 4);
  return lad('comun', c, r, 1, { c: P[COLORES_LIBRO[n % 12]], g: LOMOS[(n >>> 4) % 7] });
}

// ═══════════════════════════════════════════════════════════ las zonas
const ZONAS = {
  // la galería de siempre: tomos en vetas horizontales y estalactitas de roca
  galeria: { peso: 1.2, fondo(Z, c0, c1) {
    const H = altoZ(Z);
    for (let c = c0; c < c1; c += 3) {
      const u = uZ(Z, c);
      for (let v = 0; v < H; v++) {
        const r = Z.top + v, p = fbm(Z.s + 1, u / 12, v / 6, 1e6);
        if ((v < 7 && p > .6) || p > .79) { for (let k = 0; k < 3; k++) piedra(c + k, r); continue; }
        const banda = Math.sin(v / 9 + fbm(Z.s + 3, u / 40, v / 20, 1e6) * 4);
        if (fbm(Z.s + 2, u / 9, v / 3.2, 1e6) > .57 - Z.piso * .01 - banda * .08) clasico(Z, c, r, v / H);
      }
    }
  } },

  // estanterías de piedra en pisos, con pasillos entre medio; los libros, de a uno
  estanteria: { regiones: { biblioteca: 4 }, prep(Z, r) {
    const H = altoZ(Z), caso = new Int16Array(Z.w).fill(-1), piso = new Int16Array(H).fill(-1), cols = [], pisos = [];
    for (let u = r.i(1, 3) * 3; u < Z.w - 12;) {
      const w = r.i(8, 15) * 3; if (u + w > Z.w - 3) break;
      cols.push([u, u + w]); for (let k = u - 1; k <= u + w; k++) caso[k] = cols.length - 1;
      u += w + r.i(3, 4) * 3;
    }
    for (let v = 2; v < H - 6;) {
      const h = r.p([12, 15, 18]); if (v + h > H - 2) break;
      pisos.push([v, v + h]); for (let k = v; k <= v + h; k++) piso[k] = pisos.length - 1;
      v += h + r.i(4, 7);
    }
    return { caso, piso, cols, pisos };
  }, fondo(Z, c0, c1) {
    const p = prepDe(Z), H = altoZ(Z);
    for (let c = c0; c < c1; c++) {
      const u = uZ(Z, c), ci = p.caso[u];
      for (let v = 0; v < H; v++) {
        const r = Z.top + v, si = p.piso[v];
        if (ci < 0 || si < 0) { if (h01(Z.s, c, r, 9) < .003) ladZ(Z, 'tinta', c, r, 1, 0); continue; }   // pasillos, con alguna lámpara
        const [a, b] = p.cols[ci], j = v - p.pisos[si][0];
        if (u === a - 1 || u === b) { if (j % 3 === 0) piedra(c, r, u === b ? '╣' : '╠'); continue; }   // costados abiertos: la bola entra al estante
        if (j % 3 === 0) { if (h01(Z.s, c, r, 1) > .05) piedra(c, r, '═'); continue; }                   // a veces falta una tabla
        const k = si * 40 + Math.floor(j / 3);
        if (h01(Z.s, c, k, 1) < .14) continue;                                        // hueco entre libros
        if (j % 3 === 1 && h01(Z.s, c, k, 2) > .6) continue;                          // libro bajo
        libro(Z, c, r, k);
      }
    }
  } },

  // la colmena: hexágonos de 11×6 con dos puertas cada uno, y pozos de ventilación
  hexagonos: { regiones: { biblioteca: 3, espejos: 1, laberinto: 1 }, fondo(Z, c0, c1) {
    const H = altoZ(Z), u0 = uZ(Z, c0), u1 = uZ(Z, c1 - 1);
    for (let a = Math.floor((u0 - 11) / 10); a <= Math.floor(u1 / 10); a++) {
      if (a < 0 || a * 10 + 11 > Z.w || h01(Z.s, a, 5) < .12) continue;   // una columna sin hexágonos: un pozo de aire
      for (let b = 0; ; b++) {
        const hv = 1 + b * 6 + (a & 1 ? 3 : 0);
        if (hv + 6 > H) break;
        hexagono(Z, Z.x0 + a * 10, Z.top + hv, a, b);
      }
    }
  } },

  // una página: renglones de letras gigantes; algunos dicen algo, los demás son ruido
  letras: { regiones: { biblioteca: 2 }, prep(Z, r) {
    const H = altoZ(Z), cap = Math.floor((Z.w - 6) / 12), lineas = [];
    let frase = r.i(0, FRASES.length - 1), resto = [];
    for (let v = 2, k = 0; v + 5 <= H - 1; v += 7, k++) {
      if (k % 3 === 1 || r.c(.2)) {   // legible: la frase sigue en el renglón siguiente
        let s = '';
        while (true) {
          if (!resto.length) { resto = FRASES[frase % FRASES.length].split(' '); frase++; if (s) break; }
          if (largo(s) + (s ? 1 : 0) + largo(resto[0]) > cap) break;
          s += (s ? ' ' : '') + resto.shift();
        }
        lineas.push({ v, s, legible: true });
      } else {
        let s = ''; for (let i = 0; i < cap; i++) s += r.c(.18) ? ' ' : r.p(Object.keys(LETRAS35));
        lineas.push({ v, s, legible: false });
      }
    }
    return { lineas };
  }, fondo(Z, c0, c1) {
    const p = prepDe(Z), u0 = uZ(Z, c0), u1 = uZ(Z, c1 - 1);
    p.lineas.forEach((ln, k) => {
      [...ln.s].forEach((ch, i) => {
        const ul = 3 + 12 * i;
        if (ch === ' ' || ul + 9 <= u0 || ul > u1) return;
        LETRAS35[ch].forEach((fila, py) => [...fila].forEach((q, px) => {
          if (q !== '#') return;
          const c = Z.x0 + ul + px * 3, r = Z.top + ln.v + py, h = h01(Z.s, c, r, 2);
          if (h < .05) ladZ(Z, 'tinta', c, r, 3, 0);
          else if (ln.legible) lad('comun', c, r, 3, { c: arco(i * .035 + k * .11), g: '███' });
          else lad('comun', c, r, 3, { c: mez(Z.B.pal[1], P.crust, .45), g: '▓▓▓', est: 'cajas' });
        }));
      });
    });
    // entre renglón y renglón, polvo de letras
    cadaCelda(Z, c0, c1, (c, r, u, v) => { if ((v - 2) % 7 >= 5 && h01(Z.s, c, r, 6) < .05) lad('comun', c, r, 1, { c: mez(Z.B.pal[2], P.crust, .5), g: ORTO[hash(Z.s, c, r) % 22] }); });
  } },

  // columnatas en pisos: arquitrabes de piedra, columnas con capitel, lo que cuelga entre ellas
  columnata: { regiones: { biblioteca: 2, arena: 2 }, prep(Z, r) {
    const H = altoZ(Z), piso = new Int16Array(H).fill(-1), pisos = [];
    for (let v = 0; v < H - 4;) { const h = Math.min(r.i(16, 24), H - v); pisos.push([v, v + h - 1]); for (let k = v; k < v + h; k++) piso[k] = pisos.length - 1; v += h; }
    return { piso, pisos, sp: r.p([9, 12]), ph: r.i(0, 8) };
  }, fondo(Z, c0, c1) {
    const p = prepDe(Z);
    cadaCelda(Z, c0, c1, (c, r, u, v) => {
      const si = p.piso[v]; if (si < 0) return;
      const [v0, v1] = p.pisos[si], j = v - v0, m = mod(u - p.ph, p.sp), tramo = Math.floor((u - p.ph) / p.sp);
      if (j === 0) { if (!(h01(Z.s, si, tramo, 7) < .3 && m >= 3 && m <= p.sp - 2)) piedra(c, r, '▀'); return; }   // con aberturas para subir
      if (m === 0 || m === 1) { piedra(c, r, m ? '▌' : '▐'); return; }
      if (j === 1 && (m === p.sp - 1 || m === 2)) { piedra(c, r, '▀'); return; }
      if (v === v1 && (m === p.sp - 1 || m === 2)) { piedra(c, r, '▄'); return; }
      if (m < 3 || m > p.sp - 2) return;
      if (j - 1 < Math.floor(h01(Z.s, c, si, 1) * 6) - 1) ladZ(Z, rellenoEn(Z, c, r), c, r, 1, j / 6);
      else if (v >= v1 - 1 && h01(Z.s, c, r, 2) < .18) ladZ(Z, rellenoEn(Z, c, r), c, r, 1, .8);
    });
  } },

  // un bosque de raíces que cuelgan del techo y de dos franjas de tierra
  raices: { regiones: { tlon: 4, biblioteca: 1 }, prep(Z, r) { return { bandas: [[0, 2], [r.i(26, 34), 2], [r.i(56, 62), 2]] }; },
  fondo(Z, c0, c1) {
    const p = prepDe(Z);
    cadaCelda(Z, c0, c1, (c, r, u, v) => {
      p.bandas.forEach(([b, h], k) => {
        if (v < b || v >= b + h) return;
        if (k && h01(Z.s, Math.floor(u / 5), k, 3) < .2) return;   // huecos en la tierra
        piedra(c, r, h01(Z.s, c, r) < .5 ? '▒' : '░');
      });
      if (h01(Z.s, c, r, 8) < .002) ladZ(Z, 'tinta', c, r, 1, 0);
    });
  }, objetos(Z, r) {
    const p = prepDe(Z), H = altoZ(Z);
    return p.bandas.flatMap(([b, h]) => sembrar(Z, r, 20, (u) => ({ f: 'raiz', x: Z.x0 + u - 70, w: 140, cx: Z.x0 + u, y: Z.top + b + h, h: Math.min(50, H - b - h - 2), largo: r.i(16, 40) })));
  } },

  // arrecifes que crecen desde abajo, en tres pisos
  arrecife: { regiones: { tlon: 3, espejos: 1 }, prep(Z, r) { return { pisos: [altoZ(Z) - 1, r.i(26, 32), r.i(54, 60)] }; },
  fondo(Z, c0, c1) {
    const p = prepDe(Z);
    cadaCelda(Z, c0, c1, (c, r, u, v) => { if ((v === p.pisos[1] || v === p.pisos[2]) && h01(Z.s, Math.floor(u / 7), v) > .2) piedra(c, r, '▀'); });
  }, objetos(Z, r) {
    const p = prepDe(Z);
    return p.pisos.flatMap((f, k) => sembrar(Z, r, 20, (u) => { const w = r.i(16, 30), h = r.i(12, k ? 22 : 26); return { f: 'coral', x: Z.x0 + u, y: Z.top + f - h + (k ? 0 : 1), w, h }; }));
  } },

  // el nido de polillas: membranas de cera y capullos; adentro, cámaras con tinta
  nido: { regiones: { tlon: 2, loteria: 1, arena: 1 }, fondo(Z, c0, c1) {
    const H = altoZ(Z);
    cadaCelda(Z, c0, c1, (c, r, u, v) => {
      const n1 = fbm(Z.s + 1, u / 11, v / 5.5, 1e6), n2 = fbm(Z.s + 2, u / 7, v / 7, 1e6);
      if ((Math.abs(n1 - .5) < .028 || Math.abs(n2 - .5) < .022) && h01(Z.s, c, r, 1) > .15) { piedra(c, r, (u + v) % 3 ? '░' : '▒'); return; }
      if (fbm(Z.s + 3, u / 6, v / 3.5, 1e6) > .6) { const h = h01(Z.s, c, r, 2); ladZ(Z, h < .5 ? 'capullo' : h < .62 ? 'tinta' : 'comun', c, r, 1, v / H); }
    });
  }, objetos(Z, r) { return sembrar(Z, r, 70, (u) => ({ f: 'camara', x: Z.x0 + u, y: Z.top + r.i(8, altoZ(Z) - 18), w: 21, h: 9 })); } },

  // cuevas: roca maciza con túneles que serpentean y cámaras; se entra por abajo y por los lados
  cuevas: { regiones: { laberinto: 2, tlon: 2, arena: 1 }, fondo(Z, c0, c1) {
    const H = altoZ(Z);
    cadaCelda(Z, c0, c1, (c, r, u, v) => {
      const n1 = fbm(Z.s + 1, u / 14, v / 5, 1e6), n2 = fbm(Z.s + 2, u / 9, v / 8, 1e6), cam = fbm(Z.s + 3, u / 24, v / 10, 1e6) > .66;
      const t = Math.min(Math.abs(n1 - .5) / .065, Math.abs(n2 - .5) / .05);
      const boca = v > H - 26 && mod(u - hash(Z.s, Math.floor(u / 40)) % 34, 40) < 3;   // bocas de entrada, desde abajo
      if (t < 1 || cam || boca) {
        const h = h01(Z.s, c, r, 4);
        if (cam && h < .1) ladZ(Z, h < .02 ? 'tinta' : h < .03 ? 'capsula' : Z.piso >= 3 && h < .033 ? 'torreta' : rellenoEn(Z, c, r), c, r, 1, v / H);
        else if (!cam && h < .04) ladZ(Z, rellenoEn(Z, c, r), c, r, 1, v / H);
        return;
      }
      piedra(c, r, t < 1.5 ? '░' : null);   // el borde del túnel se ve; lo hondo es roca oscura
    });
  } },

  // el dédalo: un laberinto de verdad, de bloque en bloque; en los callejones sin salida, algo
  dedalo: { regiones: { laberinto: 4 }, prep(Z, r) {
    const H = altoZ(Z), nby = Math.floor((H - 2) / 21), nbx = Math.max(1, Math.floor((Z.w - 3) / 48));
    return { u0: 2, v0: 1, nbx, nby, NX: nbx * 12, NY: nby * 7, cache: new Map() };
  }, fondo(Z, c0, c1) {
    const p = prepDe(Z);
    cadaCelda(Z, c0, c1, (c, r, u, v) => {
      const x = u - p.u0, y = v - p.v0;
      if (x < 0 || y < 0 || x > p.NX * 4 || y > p.NY * 3) return;
      const mx = x % 4, my = y % 3;
      if (mx === 0 && my === 0) {   // el poste: su glifo según las paredes que llegan
        const k = (muroD(Z, u, v - 1) ? 8 : 0) | (muroD(Z, u, v + 1) ? 4 : 0) | (muroD(Z, u - 1, v) ? 2 : 0) | (muroD(Z, u + 1, v) ? 1 : 0);
        if (k) piedra(c, r, POSTE[k]);
        return;
      }
      if (muroD(Z, u, v)) { piedra(c, r, my === 0 ? '─' : '│'); return; }
      if (mx === 2 && my === 1) {   // el centro de una celda: callejón sin salida, tesoro
        const i = Math.floor(x / 4), j = Math.floor(y / 3);
        const paredes = paredH(Z, i, j) + paredH(Z, i, j + 1) + paredV(Z, i, j) + paredV(Z, i + 1, j);
        const h = h01(Z.s, i, j, 3);
        if (paredes === 3 && h < .6) ladZ(Z, h < .4 ? 'tinta' : 'capsula', c, r, 1, 0);
        else if (h > .9) ladZ(Z, Z.piso >= 2 && h > .985 ? 'torreta' : rellenoEn(Z, c, r), c, r, 1, .5);
      }
    });
  } },

  // ruinas: cuartos derrumbados y columnas rotas sobre pisos quebrados
  ruinas: { regiones: { laberinto: 2, arena: 2, biblioteca: 1 }, prep(Z, r) { return { pisos: niveles(Z, r, 20, 26) }; },
  fondo(Z, c0, c1) {
    const p = prepDe(Z);
    cadaCelda(Z, c0, c1, (c, r, u, v) => { const k = p.pisos.indexOf(v); if (k > 0 && h01(Z.s, Math.floor(u / 4), k) > .2) piedra(c, r, h01(Z.s, c, r) < .6 ? '▓' : '▒'); });
    for (let c = c0; c < c1; c += 3) for (let v = 0; v < altoZ(Z); v++) if (fbm(Z.s + 4, uZ(Z, c) / 8, v / 3, 1e6) > .66) clasico(Z, c, Z.top + v, v / altoZ(Z));   // escombros
  }, objetos(Z, r) {
    const p = prepDe(Z);
    return p.pisos.flatMap((f, k) => sembrar(Z, r, 20, (u) => {
      const rw = r.i(9, 24), rh = r.i(5, Math.min(10, k < p.pisos.length - 1 ? f - p.pisos[k + 1] - 3 : 12));
      const o = [{ f: 'cuarto', x: Z.x0 + u, y: Z.top + f - rh, w: rw, h: rh }];
      if (r.c(.4)) { const ph = r.i(4, 12); o.push({ f: 'pilar', x: Z.x0 + u + rw + r.i(2, 5), y: Z.top + f - ph, w: 2, h: ph }); }
      return o;
    }));
  } },

  // la mina: estratos de piedra con vetas de tinta que hay que seguir
  vetas: { regiones: { arena: 2, laberinto: 2, loteria: 1 }, fondo(Z, c0, c1) {
    cadaCelda(Z, c0, c1, (c, r, u, v) => {
      const n = fbm(Z.s + 1, u / 60, v / 3.2, 1e6) + .18 * Math.sin(v / 2.1 + u / 90);
      if (n > .5) piedra(c, r, n < .55 ? '▒' : null);
      else if (h01(Z.s, c, r, 2) < .004) ladZ(Z, 'tinta', c, r, 1, 0);
    });
  }, objetos(Z, r) { return sembrar(Z, r, 20, (u) => ({ f: 'veta', x: Z.x0 + u - 40, w: 80, cx: Z.x0 + u, cy: Z.top + r.i(4, altoZ(Z) - 6), y: Z.top, h: altoZ(Z) })); } },

  // un mar de dunas en tres pisos, sobre repisas de arenisca; cactus de zarza
  dunas: { regiones: { arena: 4, loteria: 1 }, prep(Z, r) {
    const pisos = niveles(Z, r, 27, 31).slice(0, 3).map(vb => ({ vb, A: 3 + r.f() * 4, k: .04 + r.f() * .06, ph: r.f() * 6 }));
    return { pisos };
  }, fondo(Z, c0, c1) {
    const p = prepDe(Z);
    for (let c = c0; c < c1; c++) {
      const u = uZ(Z, c);
      p.pisos.forEach((d, k) => {
        if (k && h01(Z.s, Math.floor(u / 6), k) > .12) piedra(c, Z.top + d.vb + 1, '▀');
        const s = clamp(Math.round(8 + d.A * Math.sin(u * d.k + d.ph) + d.A * .4 * Math.sin(u * d.k * 2.3) + fbm(Z.s + k, u / 14, k, 1e6) * 8 - 4), 2, 20);
        for (let j = 0; j < s; j++) {
          const r = Z.top + d.vb - j, h = h01(Z.s, c, r, 1);
          if (h < .03) ladZ(Z, 'tinta', c, r, 1, 0);
          else if (h < .045 + Z.piso * .006) ladZ(Z, 'espina', c, r, 1, 0);
          else lad('comun', c, r, 1, { c: P[Z.B.pal[Math.floor((s - j) / 2) % 2]], g: '∴∵∶⁘.'[hash(Z.s, c, r) % 5], est: 'arena' });
        }
        if (h01(Z.s, u, k, 9) < .025) for (let j = 1, n = 2 + hash(Z.s, u, k) % 3; j <= n; j++) ladZ(Z, 'espina', c, Z.top + d.vb - s - j + 1, 1, 0);
      });
    }
  } },

  // zigurats y obeliscos sobre pisos de arena
  zigurat: { regiones: { arena: 3, loteria: 1 }, prep(Z, r) { return { pisos: niveles(Z, r, 24, 28) }; },
  fondo(Z, c0, c1) {
    const p = prepDe(Z);
    cadaCelda(Z, c0, c1, (c, r, u, v) => {
      const k = p.pisos.findIndex(f => v <= f && v > f - 2);
      if (k >= 0) lad('comun', c, r, 1, { c: P[Z.B.pal[v % 2]], g: '∴∵∶'[hash(Z.s, c, r) % 3], est: 'arena' });
      else if (p.pisos.indexOf(v - 1) > 0) piedra(c, r, '▀');
    });
  }, objetos(Z, r) {
    const p = prepDe(Z);
    return p.pisos.flatMap((f) => sembrar(Z, r, 32, (u) => {
      const w = r.i(9, 22) * 3, h = Math.min(r.i(6, 14), Math.floor(w / 6));
      const o = [{ f: 'zig', x: Z.x0 + Math.floor(u / 3) * 3, y: Z.top + f - 2 - h + 1, w, h }];
      if (r.c(.5)) { const oh = r.i(7, 14); o.push({ f: 'obelisco', x: Z.x0 + u + w + r.i(3, 8), y: Z.top + f - 2 - oh + 1, w: 2, h: oh }); }
      return o;
    }));
  } },

  // el casino: tableros de pólvora y dados, unos sobre otros
  damero: { regiones: { loteria: 4 }, prep(Z, r) {
    const tab = []; for (let v = 3; v < altoZ(Z) - 6;) { const h = r.i(6, 9); tab.push([v, Math.min(v + h - 1, altoZ(Z) - 1)]); v += h + r.i(9, 13); }
    return { tab };
  }, fondo(Z, c0, c1) {
    const p = prepDe(Z), H = altoZ(Z);
    for (let c = c0; c < c1; c += 3) {
      const u = uZ(Z, c);
      for (let v = 0; v < H; v++) {
        const r = Z.top + v, t = p.tab.find(([a, b]) => v >= a && v <= b);
        if (!t) { const h = h01(Z.s, c, r, 3); if (h < .012) ladZ(Z, 'dado', c, r, 3, 0); else if (h < .016) ladZ(Z, 'capsula', c, r, 3, 0); continue; }
        const j = v - t[0], casilla = (Math.floor(u / 3) + j) % 2 === 0;
        ladZ(Z, casilla && j % 2 === 0 ? 'explosivo' : casilla ? (Z.B.estilo === 'naipes' && h01(Z.s, c, r) < .35 ? 'dado' : 'duro') : 'comun', c, r, 3, j / (t[1] - t[0] + 1));
      }
    }
  } },

  // geodas en una matriz de roca con cavernas
  geoda: { regiones: { espejos: 2, loteria: 2 }, fondo(Z, c0, c1) {
    cadaCelda(Z, c0, c1, (c, r, u, v) => {
      const n = fbm(Z.s + 1, u / 16, v / 7, 1e6);
      if (n > .47) { piedra(c, r, n < .52 ? '░' : null); return; }
      const h = h01(Z.s, c, r, 2);
      if (h < .01) lad('acero', c, r, 1, { g: '◆', c: mez(P.teal, P.ov1, .5) });
      else if (h < .04) ladZ(Z, rellenoEn(Z, c, r), c, r, 1, .5);
    });
  }, objetos(Z, r) { return sembrar(Z, r, 26, (u) => { const w = r.i(10, 34), h = r.i(5, 15); return { f: 'geoda', x: Z.x0 + u, y: Z.top + r.i(2, altoZ(Z) - h - 2), w, h }; }); } },

  // un bosque de cristales: rayos de acero y espejos que tuercen el camino
  cristales: { regiones: { espejos: 4 }, fondo(Z, c0, c1) {
    const H = altoZ(Z);
    for (let c = c0; c < c1; c += 3) { const u = uZ(Z, c); for (let v = 0; v < H; v++) if (fbm(Z.s + 2, u / 8, v / 4, 1e6) > .67) clasico(Z, c, Z.top + v, v / H); }
  }, objetos(Z, r) { return sembrar(Z, r, 18, (u) => ({ f: 'cristal', x: Z.x0 + u - 40, w: 80, cx: Z.x0 + u, cy: Z.top + r.i(10, altoZ(Z) - 10), R: r.i(8, 18) })); } },

  // espirales grandes, con polvo de estrellas entre ellas
  espiral: { regiones: { espejos: 2, laberinto: 1 }, fondo(Z, c0, c1) {
    cadaCelda(Z, c0, c1, (c, r) => { if (h01(Z.s, c, r, 2) < .012) lad('comun', c, r, 1, { c: mez(Z.B.pal[3], P.crust, .4), g: '·∙˙'[hash(Z.s, c, r) % 3] }); });
  }, objetos(Z, r) { return sembrar(Z, r, 50, (u) => { const w = r.i(13, 26) * 3, h = r.i(14, 30); return { f: 'espiral', x: Z.x0 + Math.floor(u / 3) * 3, y: Z.top + r.i(2, altoZ(Z) - h - 2), w, h }; }); } },

  // un zarzal espeso, con claros donde hay tinta y flores
  zarzal: { regiones: { loteria: 2, arena: 2, tlon: 1 }, fondo(Z, c0, c1) {
    cadaCelda(Z, c0, c1, (c, r, u, v) => {
      const d = fbm(Z.s + 1, u / 10, v / 5, 1e6), claro = fbm(Z.s + 2, u / 18, v / 9, 1e6) > .64, h = h01(Z.s, c, r, 3);
      if (claro) { if (h < .1) ladZ(Z, 'tinta', c, r, 1, 0); else if (h < .15) ladZ(Z, 'hron', c, r, 1, 0); return; }
      if (d > .56) { if (h < .75) ladZ(Z, 'espina', c, r, 1, 0); }
      else if (h < .08) ladZ(Z, 'comun', c, r, 1, v / altoZ(Z));
    });
  } },

  // el abismo: aire con viento fuerte, puentes de piedra e islas que flotan
  puente: { peso: .7, objetos(Z, r) {
    return sembrar(Z, r, 16, (u) => {
      const H = altoZ(Z), o = [];
      for (let q = r.i(1, 3); q > 0; q--) o.push({ f: 'puente', x: Z.x0 + u, y: Z.top + r.i(6, H - 12), w: r.i(20, 70), h: r.i(5, 10) });
      if (r.c(.6)) o.push({ f: 'isla', x: Z.x0 + u + r.i(0, 20), y: Z.top + r.i(6, H - 14), w: r.i(10, 24), h: r.i(4, 8) });
      return o;
    });
  } },
};

// ═══════════════════════════════════════════════════════════ las piezas que se siembran
const OBJ = {
  raiz(o, Z, r) {
    const fondo = o.y + o.h;
    const rama = (px, py, ang, largo, prof) => {
      for (let s = 0; s < largo && py < fondo; s++) {
        px += Math.cos(ang) * 1.6; py += Math.sin(ang) * .8; ang = clamp(ang + (r.f() - .5) * .35, .35, 2.8);
        piedra(Math.round(px), Math.round(py), Math.abs(Math.cos(ang)) < .35 ? '│' : Math.cos(ang) > 0 ? '╲' : '╱');
        if (prof < 2 && r.c(.07)) rama(px, py, ang + (r.c(.5) ? .55 : -.55), largo * .6, prof + 1);
      }
      for (let k = r.i(2, 5); k > 0; k--) {
        const t = Z.B.estilo === 'runas' && r.c(.6) ? 'hron' : r.c(.12) ? 'tinta' : r.c(.05 + Z.piso * .01) ? 'capullo' : 'comun';
        ladTipo(t, Z.B, r, Math.round(px) + r.i(-3, 2), Math.round(py) + r.i(1, 2), 1, .9);
      }
    };
    rama(o.cx, o.y - 1, Math.PI / 2 + (r.f() - .5) * .8, Math.min(o.largo, o.h), 0);
  },
  coral(o, Z, r) {
    const { x, y, w, h } = o, ok = (c, rr) => c >= x && c < x + w && rr >= y && rr < y + h;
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
      const t = r.c(.05) ? 'tinta' : r.c(.03) ? 'capsula' : r.c(.06 + Z.piso * .015) ? 'espina' : 'comun';
      lad(t, c, rr, 1, t === 'comun' ? { c: mez(P.pink, P.peach, (y + h - rr) / h), g: flores[mod(c * 7 + rr * 3, flores.length)] } : como(t, Z.B, r, 0, 1));
    }
  },
  camara(o, Z, r) {
    const cx = o.x + o.w / 2, cy = o.y + o.h / 2;
    for (let j = 0; j < o.h; j++) for (let i = 0; i < o.w; i++) {
      const dx = (o.x + i + .5 - cx) / (o.w / 2), dy = (o.y + j + .5 - cy) / (o.h / 2), d = dx * dx + dy * dy;
      if (d > 1) continue;
      vaciar(o.x + i, o.y + j);
      if (d > .55 && r.c(.5)) ladTipo('capullo', Z.B, r, o.x + i, o.y + j, 1, 0);
      else if (d < .5 && r.c(.25)) ladTipo('tinta', Z.B, r, o.x + i, o.y + j, 1, 0);
    }
    ladTipo('capsula', Z.B, r, Math.round(cx), Math.round(cy), 1, 0);
  },
  cuarto(o, Z, r) {
    for (let i = 0; i < o.w; i++) for (let j = 0; j < o.h; j++) {
      const borde = i === 0 || i === o.w - 1 || j === 0 || j === o.h - 1, c = o.x + i, rr = o.y + j;
      if (borde) { if (!r.c(.28)) piedra(c, rr, r.p(['▓', '▓', '▒', '█'])); else vaciar(c, rr); }   // con boquetes
      else if (r.c(.25)) ladTipo(r.c(.2 + Z.piso * .03) ? 'espina' : r.c(.3) ? 'duro' : r.c(.08) ? 'tinta' : 'comun', Z.B, r, c, rr, 1, j / o.h);
      else vaciar(c, rr);
    }
  },
  pilar(o, Z, r) {
    for (let j = 0; j < o.h; j++) { piedra(o.x, o.y + j, '▐'); piedra(o.x + 1, o.y + j, '▌'); }
    if (r.c(.5)) ladTipo(relleno(r, Z.piso), Z.B, r, o.x, o.y - 1, 2, .5);
  },
  veta(o, Z, r) {
    let cx = o.cx, cy = o.cy, ang = (r.f() - .5) * 2.4;
    for (let s = r.i(20, 60); s > 0; s--) {
      lad(r.c(.08) ? 'capsula' : 'tinta', Math.round(cx), Math.round(cy), 1, r.c(.08) ? { g: '?', c: P.mauve } : { g: r.c(.5) ? '¶' : '¤', c: P.yellow });
      ang += (r.f() - .5) * .8; cx += Math.cos(ang) * 1.4; cy = clamp(cy + Math.sin(ang) * .6, Z.top + 1, Z.fin - 1);
    }
  },
  zig(o, Z, r) {
    const escalones = Math.min(o.h, Math.floor(o.w / 6));
    for (let k = 0; k < escalones; k++) {
      const ancho = Math.floor((o.w - k * 6) / 3) * 3, x0 = o.x + Math.floor((o.w - ancho) / 2), row = o.y + o.h - 1 - k;
      for (let i = 0; i < ancho; i += 3) ladTipo(k === escalones - 1 && (i === 0 || i + 3 >= ancho) && Z.piso >= 2 ? 'torreta' : 'duro', Z.B, r, x0 + i, row, 3, k / escalones);
    }
    ladTipo(r.c(.5) ? 'capsula' : 'tinta', Z.B, r, o.x + Math.floor(o.w / 6) * 3, o.y + o.h - 1 - escalones, 3, 0);
  },
  obelisco(o, Z, r) {
    for (let j = 1; j < o.h; j++) { piedra(o.x, o.y + j, '▐'); piedra(o.x + 1, o.y + j, '▌'); }
    piedra(o.x, o.y, '▗'); piedra(o.x + 1, o.y, '▖');
  },
  geoda(o, Z, r) {
    const cx = o.x + o.w / 2, cy = o.y + o.h / 2;
    for (let j = 0; j < o.h; j++) for (let i = 0; i < o.w; i++) {
      const dx = (o.x + i + .5 - cx) / (o.w / 2), dy = (o.y + j + .5 - cy) / (o.h / 2), d = dx * dx + dy * dy;
      if (d > 1) continue;
      if (d > .5) lad('duro', o.x + i, o.y + j, 1, { hp: 3, mx: 3, c: P.ov1, g: '▓', est: 'arena' });   // la cáscara: la trama dice cuánto le queda
      else { vaciar(o.x + i, o.y + j); if (r.c(.22)) lad('tinta', o.x + i, o.y + j, 1, { g: '◆', c: r.c(.5) ? P.sapphire : P.yellow }); }
    }
    ladTipo('capsula', Z.B, r, Math.round(cx), Math.round(cy), 1, 0);
  },
  cristal(o, Z, r) {
    for (let n = r.i(6, 10), k = 0; k < n; k++) {
      const ang = k / n * 6.28 + r.f() * .4, largo = r.i(4, o.R);
      for (let s = 2; s < largo; s++) {
        const px = Math.round(o.cx + Math.cos(ang) * s * 2), py = Math.round(o.cy + Math.sin(ang) * s);
        if (py < Z.top || py > Z.fin) continue;
        if (s % 3 === 2 && r.c(.45)) { const dir = Math.cos(ang) * Math.sin(ang) < 0 ? 1 : 2; lad('espejo', px, py, 1, { dir, g: dir === 1 ? '╱' : '╲', c: P.teal, pasa: true }); }
        else lad('acero', px, py, 1, { g: '◆', c: mez(P.teal, P.ov1, .5) });
      }
    }
    ladTipo('tinta', Z.B, r, o.cx, o.cy, 1, 0);
  },
  espiral(o, Z, r) {
    const cx = o.x + o.w / 2, cy = o.y + o.h / 2, R = Math.min(o.w / 4, o.h / 2) - .5, vueltas = 2.4;
    for (let j = 0; j < o.h; j++) for (let i = 0; i < o.w; i += 3) {
      const dx = (o.x + i + 1.5 - cx) / 2, dy = o.y + j + .5 - cy;
      if (dx * dx + dy * dy < R * R) ladTipo(relleno(r, Z.piso), Z.B, r, o.x + i, o.y + j, 3, j / o.h);
    }
    const puesto = new Set();
    for (let t = .6; t < 6.28 * vueltas; t += .04) {
      const rr = R * t / (6.28 * vueltas), px = Math.round(cx + Math.cos(t) * rr * 2), py = Math.round(cy + Math.sin(t) * rr), k = px + ',' + py;
      if (!puesto.has(k)) { puesto.add(k); lad('acero', px, py, 1, { g: '▪', c: P.ov1 }); }
    }
    ladTipo(r.c(.5) ? 'capsula' : 'tinta', Z.B, r, Math.round(cx), Math.round(cy), 1, 0);
  },
  puente(o, Z, r) {
    for (let i = 0; i < o.w; i++) piedra(o.x + i, o.y, i === 0 ? '▐' : i === o.w - 1 ? '▌' : '▀');
    for (let i = 1; i < o.w - 1; i++) {   // lo que gotea del puente
      if (!r.c(.35)) continue;
      for (let j = 1, n = r.i(1, o.h - 1); j <= n; j++) ladTipo(Z.B.estilo === 'runas' && r.c(.5) ? 'hron' : r.c(.08 + Z.piso * .015) ? 'espina' : 'comun', Z.B, r, o.x + i, o.y + j, 1, j / o.h);
    }
  },
  isla(o, Z, r) {
    const cx = o.x + o.w / 2;
    for (let i = 0; i < o.w; i++) {
      const dx = (o.x + i + .5 - cx) / (o.w / 2), prof = Math.round(o.h * Math.sqrt(Math.max(0, 1 - dx * dx)));
      for (let j = 1; j <= prof; j++) piedra(o.x + i, o.y + j, j === 1 ? '▀' : '▓');
      if (prof > 0 && r.c(.7)) ladTipo(r.c(.1) ? 'tinta' : r.c(.05) ? 'capsula' : 'comun', Z.B, r, o.x + i, o.y, 1, .2);
    }
  },
};

// ═══════════════════════════════════════════════════════════ el hexágono
// las seis paredes: arriba, arriba a la derecha, abajo a la derecha, abajo, abajo a la izquierda,
// arriba a la izquierda; dos de ellas son puertas
const HEX = [[2, 0, '╱', 5], [3, 0, '─', 0], [4, 0, '─', 0], [5, 0, '─', 0], [6, 0, '─', 0], [7, 0, '─', 0], [8, 0, '╲', 1],
  [1, 1, '╱', 5], [9, 1, '╲', 1], [0, 2, '╱', 5], [10, 2, '╲', 1], [0, 3, '╲', 4], [10, 3, '╱', 2], [1, 4, '╲', 4], [9, 4, '╱', 2],
  [2, 5, '╲', 4], [3, 5, '─', 3], [4, 5, '─', 3], [5, 5, '─', 3], [6, 5, '─', 3], [7, 5, '─', 3], [8, 5, '╱', 2]];
const HEX_DENTRO = [[1, 2, 8], [2, 1, 9], [3, 1, 9], [4, 2, 8]];   // fila, desde, hasta
function hexagono(Z, x, y, a, b) {
  const n = hash(Z.s, a, b, 1), p1 = n % 6, p2 = (p1 + 1 + (n >>> 4) % 5) % 6;
  for (const [dx, dy, g, lado] of HEX) {
    const puerta = (lado === p1 || lado === p2) && (lado % 3 !== 0 || (dx >= 4 && dx <= 6));
    if (puerta) vaciar(x + dx, y + dy); else piedra(x + dx, y + dy, g);
  }
  for (const [dy, d0, d1] of HEX_DENTRO) for (let dx = d0; dx <= d1; dx++) vaciar(x + dx, y + dy);
  const h = h01(Z.s, a, b, 2);
  if (h < .15) return;   // un hexágono vacío
  if (h < .25) { for (let k = 0; k < 3; k++) ladZ(Z, 'tinta', x + 4 + k, y + 4, 1, 0); return; }
  if (Z.piso >= 3 && h > .95) { ladZ(Z, 'torreta', x + 5, y + 3, 1, 0); return; }   // un bibliotecario que no quiere visitas
  for (let dx = 2; dx <= 8; dx++) if (h01(Z.s, x + dx, y, 3) > .15) libro(Z, x + dx, y + 4, b * 7 + 1);
  for (let dx = 1; dx <= 9; dx++) if (h01(Z.s, x + dx, y, 4) > .55) libro(Z, x + dx, y + 3, b * 7 + 2);
  if (h > .85) ladZ(Z, Z.B.estilo === 'runas' ? 'hron' : 'capsula', x + 5, y + 2, 1, 0);
}

// ═══════════════════════════════════════════════════════════ el dédalo
// celdas de 4×3 (pasillo de 3×2 y pared), en bloques de 12×7; cada bloque es un laberinto
// perfecto, y entre bloque y bloque hay una abertura: todo queda conectado
const POSTE = ['', '─', '─', '─', '│', '┌', '┐', '┬', '│', '└', '┘', '┴', '│', '├', '┤', '┼'];
function bloqueD(Z, bi, bj) {
  const p = Z.p, key = bi * 1000 + bj;
  let B = p.cache.get(key);
  if (B) return B;
  const W = 12, Hh = 7, r = rnd(hash(Z.s, bi, bj, 21));
  B = { der: new Uint8Array(W * Hh).fill(1), aba: new Uint8Array(W * Hh).fill(1) };
  const visto = new Uint8Array(W * Hh), pila = [[r.i(0, W - 1), r.i(0, Hh - 1)]];
  visto[pila[0][0] + pila[0][1] * W] = 1;
  while (pila.length) {   // el laberinto de siempre: un camino que retrocede cuando no puede seguir
    const [i, j] = pila[pila.length - 1];
    const op = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [i + a, j + b, a, b]).filter(([a, b]) => a >= 0 && b >= 0 && a < W && b < Hh && !visto[a + b * W]);
    if (!op.length) { pila.pop(); continue; }
    const [a, b, da, db] = r.p(op);
    if (da === 1) B.der[i + j * W] = 0; if (da === -1) B.der[a + b * W] = 0;
    if (db === 1) B.aba[i + j * W] = 0; if (db === -1) B.aba[a + b * W] = 0;
    visto[a + b * W] = 1; pila.push([a, b]);
  }
  p.cache.set(key, B);
  return B;
}
// ¿hay pared arriba de la celda (i, j)? ¿a su izquierda? (en celdas de todo el dédalo)
function paredH(Z, i, j) {
  const p = Z.p;
  if (i < 0 || i >= p.NX) return 0;
  if (j === 0) return hash(Z.s, i, 31) % 8 === 0 ? 0 : 1;
  if (j === p.NY) return hash(Z.s, i, 32) % 5 === 0 ? 0 : 1;   // bocas abajo: se entra desde el andén
  const bi = Math.floor(i / 12), bj = Math.floor(j / 7);
  if (j % 7 === 0) return i === bi * 12 + hash(Z.s, bi, bj, 33) % 12 ? 0 : 1;
  return bloqueD(Z, bi, bj).aba[(i % 12) + ((j % 7) - 1) * 12];
}
function paredV(Z, i, j) {
  const p = Z.p;
  if (j < 0 || j >= p.NY) return 0;
  if (i === 0 || i === p.NX) return hash(Z.s, i, j, 34) % 6 === 0 ? 0 : 1;
  const bi = Math.floor(i / 12), bj = Math.floor(j / 7);
  if (i % 12 === 0) return j === bj * 7 + hash(Z.s, bi, bj, 35) % 7 ? 0 : 1;
  return bloqueD(Z, bi, bj).der[((i % 12) - 1) + (j % 7) * 12];
}
function muroD(Z, u, v) {
  const p = Z.p, x = u - p.u0, y = v - p.v0;
  if (x < 0 || y < 0 || x > p.NX * 4 || y > p.NY * 3) return false;
  const mx = x % 4, my = y % 3, i = Math.floor(x / 4), j = Math.floor(y / 3);
  if (mx === 0 && my === 0) return true;
  if (my === 0) return !!paredH(Z, i, j);
  if (mx === 0) return !!paredV(Z, i, j);
  return false;
}

// ═══════════════════════════════════════════════════════════ las letras
// una fuente de 3×5: cada píxel es un ladrillo de tres celdas, y la letra queda casi cuadrada
const LETRAS35 = {
  A: ['###', '#.#', '###', '#.#', '#.#'], B: ['##.', '#.#', '##.', '#.#', '##.'], C: ['###', '#..', '#..', '#..', '###'],
  D: ['##.', '#.#', '#.#', '#.#', '##.'], E: ['###', '#..', '##.', '#..', '###'], F: ['###', '#..', '##.', '#..', '#..'],
  G: ['###', '#..', '#.#', '#.#', '###'], H: ['#.#', '#.#', '###', '#.#', '#.#'], I: ['###', '.#.', '.#.', '.#.', '###'],
  J: ['..#', '..#', '..#', '#.#', '###'], K: ['#.#', '#.#', '##.', '#.#', '#.#'], L: ['#..', '#..', '#..', '#..', '###'],
  M: ['###', '###', '#.#', '#.#', '#.#'], N: ['##.', '#.#', '#.#', '#.#', '#.#'], O: ['###', '#.#', '#.#', '#.#', '###'],
  P: ['###', '#.#', '###', '#..', '#..'], Q: ['###', '#.#', '#.#', '###', '..#'], R: ['##.', '#.#', '##.', '#.#', '#.#'],
  S: ['###', '#..', '###', '..#', '###'], T: ['###', '.#.', '.#.', '.#.', '.#.'], U: ['#.#', '#.#', '#.#', '#.#', '###'],
  V: ['#.#', '#.#', '#.#', '#.#', '.#.'], X: ['#.#', '#.#', '.#.', '#.#', '#.#'], Y: ['#.#', '#.#', '.#.', '.#.', '.#.'],
  Z: ['###', '..#', '.#.', '#..', '###'],
};
// lo que dicen los renglones legibles; el resto es ruido, como casi todo en la biblioteca
const FRASES = [
  'ENTRE EL RUIDO HAY PALABRAS VERDADERAS', 'CADA LIBRO ES UNO Y TODOS LOS DEMAS', 'NADIE HA LEIDO EL ULTIMO ANAQUEL',
  'LA LUZ NO ALCANZA PARA LEERLO TODO', 'SUBIR ES OLVIDAR EL PISO DE ABAJO', 'EL NIDO ES LA UNICA CASA',
  'LO QUE NO SE ESCRIBE SE PIERDE', 'EN ALGUN HEXAGONO ESTA TU NOMBRE', 'LA BIBLIOTECA NO TIENE CENTRO NI ORILLA',
  'TODO LO QUE SE PUEDE ESCRIBIR YA ESTA AQUI', 'UN LIBRO DE ARENA NO TIENE PRIMERA HOJA', 'LA TINTA PESA MAS LEJOS DE CASA',
  'LAS CHIMENEAS SON LA UNICA SUBIDA', 'EL VIENTO SE LLEVA LO QUE CAE',
];
