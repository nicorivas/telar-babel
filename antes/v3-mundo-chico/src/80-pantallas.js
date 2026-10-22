// Las pantallas fuera de la partida: portada, scriptorium, códice y fin de la lectura.
'use strict';

const LOGO = [
  '██████    ▄██████▄   ██████    ███████   ██',
  '██   ██   ██    ██   ██   ██   ██        ██',
  '██████    ████████   ██████    █████     ██',
  '██   ██   ██    ██   ██   ██   ██        ██',
  '██████    ██    ██   ██████    ███████   ███████',
];
function dibujarLluvia(fuera) {
  for (let x = 0; x < COLS; x++) {
    const c = lluvia[x]; if (!c) continue;
    for (let k = 0; k < c.l; k++) {
      const y = Math.floor(c.y) - k;
      if (y < 0 || y >= ROWS || (fuera && fuera(x, y))) continue;
      const g = ORTO[(c.s + y * 7 + Math.floor(reloj * (k === 0 ? 8 : 1))) % ORTO.length];
      put(x, y, g, k === 0 ? P.sub0 : mez(P.s1, P.crust, k / c.l));
    }
  }
}
function dibujarTitulo() {
  const lw = largo(LOGO[4]), lx = Math.floor((COLS - lw) / 2), ly = 3;
  const items = menuTitulo();
  const my = ly + 9, mw = 44, mx = Math.floor((COLS - mw) / 2);
  dibujarLluvia((x, y) => (y >= ly - 1 && y <= ly + 6 && x >= lx - 2 && x <= lx + lw + 2) || (y >= my - 1 && y <= my + items.length * 2 + 1 && x >= mx - 2 && x <= mx + mw + 2));
  LOGO.forEach((fila, j) => {
    let i = 0;
    for (const c of fila) {
      if (c !== ' ') {
        put(lx + i + 1, ly + j + 1, '░', P.s0);
        const glitch = Math.random() < .004;
        put(lx + i, ly + j, glitch ? LETRAS[(Math.random() * 22) | 0] : c, glitch ? P.text : arco(reloj * .04 + i * .012 + j * .02), null, false);
      }
      i++;
    }
  });
  centro(ly + 6, descifra('breakout de la biblioteca', reloj, 30), P.ov1);
  items.forEach((it, i) => {
    const sel = i === menuSel, y = my + i * 2;
    const s = (sel ? '▸ ' : '  ') + it[0];
    txt(mx, y, s, sel ? P.text : P.ov1, null, sel);
    if (it[2]) { const e = [...it[2]].slice(0, mw - largo(s) - 2).join(''); txt(mx + mw - largo(e), y, e, sel ? P.yellow : P.s2); }
  });
  const st = S.stats;
  centro(ROWS - 4, 'lecturas ' + st.corridas + ' · mejor piso ' + st.mejor + ' · victorias ' + st.victorias + ' · § ' + S.folios, P.ov0);
  centro(ROWS - 3, '↑↓ elegir · enter · ⇧R lectura nueva · m sonido', P.s2);
  if (MEMORIA === 'ninguna') centro(ROWS - 2, 'sin memoria: lo que avances dura lo que dure esta pestaña', P.red);
}
function menuTitulo() {
  const m = [];
  if (S.corrida && S.corrida.v === 4) m.push(['continuar la lectura', () => continuar(), S.corrida.nombre + ' · piso ' + pisoDe(S.corrida.cam.y + FP)]);
  const hay = S.corrida && S.corrida.v === 4;
  m.push(['nueva lectura', () => pedir('nueva', () => nuevaCorrida(semillaNueva())), hay ? (confirmar === 'nueva' ? 'otra vez: abandona' : 'abandona la actual') : '']);
  m.push(['la lectura del día', () => pedir('dia', () => nuevaCorrida(semillaDelDia(), true)), semillaTexto(semillaDelDia())]);
  m.push(['scriptorium', () => { pantalla = 'mejoras'; mejSel = 0; }, '§ ' + S.folios]);
  m.push(['códice', () => { pantalla = 'codice'; codCat = 0; codScroll = 0; }, contados() + '/' + TOTAL_CODICE]);
  m.push(['sonido', () => { S.sonido = !S.sonido; guardar(true); SON.menu(); }, S.sonido ? 'sí' : 'no']);
  m.push(['brillo', () => { S.brillo = !S.brillo; guardar(true); }, S.brillo ? 'sí' : 'no']);
  return m;
}
function pedir(clave, f) {
  if (!(S.corrida && S.corrida.v === 4) || confirmar === clave) { confirmar = ''; S.corrida = null; f(); return; }
  confirmar = clave;
}

function dibujarMejoras() {
  dibujarFondoSuave();
  const w = Math.min(COLS - 4, 78), x = Math.floor((COLS - w) / 2);
  caja(x, 2, w, 30, P.yellow, '┏━┓┃┗┛', P.crust);
  centro(2, ' scriptorium ', P.yellow, P.crust, true);
  txt(x + 3, 4, 'lo que se copia entre lecturas. cuesta folios (§), que se ganan', P.ov1, P.crust);
  txt(x + 3, 5, 'subiendo, hallando lugares y descubriendo cosas.', P.ov1, P.crust);
  txt(x + 3, 7, '§ ' + S.folios, P.mauve, P.crust, true);
  MEJORAS.forEach((m, i) => {
    const y = 9 + i * 2, nivel = S.mejoras[m.k] || 0, max = m.c.length, sel = i === mejSel;
    const costo = nivel < max ? m.c[nivel] : null;
    const alcanza = costo !== null && S.folios >= costo;
    txt(x + 3, y, (sel ? '▸ ' : '  ') + m.n, sel ? P.text : P.sub0, P.crust, sel);
    for (let q = 0; q < max; q++) put(x + 25 + q, y, q < nivel ? '●' : '○', q < nivel ? P.yellow : P.s2, P.crust);
    txt(x + 30, y, costo === null ? 'completo' : '§ ' + costo, costo === null ? P.green : alcanza ? P.mauve : P.s2, P.crust);
    txt(x + 40, y, m.d.slice(0, w - 43), P.ov1, P.crust);
  });
  txt(x + 3, 28, '↑↓ elegir · enter copiar · esc volver', P.s2, P.crust);
  const m = mensajes[mensajes.length - 1];
  if (m && reloj - m.t0 < 4) txt(x + 3, 30, descifra(m.s, reloj - m.t0, 60), m.c, P.crust);
}
function dibujarFondoSuave() { dibujarLluvia(null); for (let i = 0; i < N; i++) if (gC[i] !== ' ') gF[i] = mez(gF[i] || P.s0, P.crust, .6); }
function comprarMejora() {
  const m = MEJORAS[mejSel], nivel = S.mejoras[m.k] || 0;
  if (nivel >= m.c.length) { msg(m.n + ': ya está completo', P.ov1); return; }
  const c = m.c[nivel];
  if (S.folios < c) { msg('te faltan § ' + (c - S.folios), P.red); SON.nada(); return; }
  S.folios -= c; S.mejoras[m.k] = nivel + 1; SON.compra();
  msg('copiado: ' + m.n + ' ' + (nivel + 1) + '/' + m.c.length, P.green);
  guardar(true);
}
function lineasCodice() {
  const L = [];
  for (const it of CODICE[codCat].items) {
    const ok = !!S.codice[it.id];
    L.push([ok ? it.g : '░░░', ok ? it.n : '???', ok]);
    L.push(['', ok ? it.d : '', ok]);
  }
  return L;
}
function dibujarCodice() {
  dibujarFondoSuave();
  const w = Math.min(COLS - 4, 78), x = Math.floor((COLS - w) / 2);
  caja(x, 1, w, 33, P.mauve, '┏━┓┃┗┛', P.crust);
  centro(1, ' códice ' + contados() + '/' + TOTAL_CODICE + ' ', P.mauve, P.crust, true);
  const cel = Math.floor((w - 4) / 3);
  CODICE.forEach((c, i) => {
    const n = c.items.filter(it => S.codice[it.id]).length, sel = i === codCat;
    const tx = x + 2 + (i % 3) * cel, ty = 3 + Math.floor(i / 3);
    txt(tx, ty, (sel ? '‹' : ' ') + c.cat + (sel ? '›' : ' '), sel ? P.text : P.ov0, P.crust, sel);
    const cu = n + '/' + c.items.length;
    txt(tx + cel - largo(cu) - 2, ty, cu, n === c.items.length ? P.green : P.s2, P.crust);
  });
  const sep = 3 + Math.ceil(CODICE.length / 3);   // bajo la última fila de pestañas
  txt(x + 1, sep, '─'.repeat(w - 2), P.s0, P.crust);
  const L = lineasCodice(), vis = 31 - sep;
  codScroll = clamp(codScroll, 0, Math.max(0, L.length - vis));
  for (let i = 0; i < vis && i + codScroll < L.length; i++) {
    const [g, n, ok] = L[i + codScroll], y = sep + 1 + i;
    if (g || n) { txt(x + 3, y, g, ok ? arco(i * .03) : P.s1, P.crust); txt(x + 8, y, n, ok ? P.text : P.s1, P.crust); }
    else txt(x + 8, y, n.slice(0, w - 11), P.ov1, P.crust);
  }
  if (L.length > vis) txt(x + w - 4, 32, codScroll + vis < L.length ? '↓' : '↑', P.ov0, P.crust);
  txt(x + 3, 32, '← → secciones · ↑↓ leer · esc volver', P.s2, P.crust);
}
function dibujarFin() {
  dibujarFondoSuave();
  const r = resumen, t = reloj - r.t0;
  const w = 56, x = Math.floor((COLS - w) / 2);
  caja(x, 3, w, 26, r.victoria ? P.yellow : P.red, '╔═╗║╚╝', P.crust);
  centro(5, descifra(r.victoria ? 'l e c t u r a   c o m p l e t a' : 'f i n   d e   l a   l e c t u r a', t, 25), r.victoria ? P.yellow : P.red, P.crust, true);
  centro(7, descifra(r.victoria ? 'el libro de arena se cerró. nadie más lo encontrará.' : 'caíste en ' + r.region + ', piso ' + r.piso + '.', t - .5, 50), P.sub0, P.crust);
  r.partes.forEach(([n, v], i) => {
    if (t < 1 + i * .25) return;
    txt(x + 8, 10 + i, n, P.ov1, P.crust);
    const s = '§ ' + v; txt(x + w - 9 - largo(s), 10 + i, s, v ? P.mauve : P.s2, P.crust);
  });
  const ty = 11 + r.partes.length;
  if (t > 1 + r.partes.length * .25) {
    txt(x + 8, ty, '─'.repeat(w - 16), P.s1, P.crust);
    txt(x + 8, ty + 1, 'total', P.text, P.crust);
    const s = '§ ' + r.total; txt(x + w - 9 - largo(s), ty + 1, s, P.mauve, P.crust, true);
    txt(x + 8, ty + 3, 'tienes § ' + S.folios + ' para el scriptorium', P.ov1, P.crust);
    const alcanza = MEJORAS.filter(m => (S.mejoras[m.k] || 0) < m.c.length && m.c[S.mejoras[m.k] || 0] <= S.folios).map(m => m.n);
    if (alcanza.length) partir('te alcanza: ' + alcanza.join(', '), w - 16).slice(0, 2).forEach((l, i) => txt(x + 8, ty + 4 + i, l, P.green, P.crust));
    if (r.reliquias.length) txt(x + 8, ty + 7, r.reliquias.map(k => REL[k].g).join(' '), P.mauve, P.crust);
    centro(27, parpadeo(1) ? 'enter · volver al índice' : '', P.s2, P.crust);
  }
}
