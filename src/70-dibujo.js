// Dibujar la partida: el mundo, los ladrillos, la paleta, la bola, el panel y la carta.
'use strict';

// ═══════════════════════════════════════════════════════════ dibujar
function dibujar() {
  limpiar();
  if (pantalla === 'titulo') dibujarTitulo();
  else if (pantalla === 'juego') dibujarJuego();
  else if (pantalla === 'mejoras') dibujarMejoras();
  else if (pantalla === 'codice') dibujarCodice();
  else if (pantalla === 'fin') dibujarFin();
  if (!foco) {
    const s = ' ▸ clic para tomar el teclado ';
    const y = pantalla === 'juego' ? 35 : ROWS - 1;
    centro(y, s, parpadeo(1) ? P.crust : P.yellow, parpadeo(1) ? P.yellow : P.s0, false, 0, pantalla === 'juego' && !ANGOSTO ? 47 : COLS);
  }
  if (DEBUG) txt(COLS - 7, ROWS - 1, String(fps).padStart(3) + 'fps', P.s2);
  pintar();
}

function dibujarJuego() {
  const tr = estado === 'transicion' ? clamp(tEstado / .6, 0, 1) : 1;
  dibujarMundo(tr);
  if (tr >= 1) dibujarViento();
  // textos del mundo: títulos, descripciones, inscripciones (los de los trozos a la vista, y el de
  // la izquierda, por si un texto empieza ahí)
  const tx0 = Math.floor(cam.x / TW) - 1, tx1 = Math.floor((cam.x + VW - 1) / TW);
  for (let g = galDe(cam.y); g <= galDe(cam.y + VH - 1); g++) for (let t = tx0; t <= tx1; t++) for (const d of M.decoT[g * NTX + mod(t, NTX)] || []) {
    if (d.sec !== undefined && !M.est[d.sec].abierto && !observando()) continue;
    const y = d.y - cam.y; if (y < 0 || y >= VH) continue;
    if (d.insc) {
      const vc = mod(d.x - cam.x, WC);
      if (vc < VW && libre(1 + vc, 2 + y)) put(1 + vc, 2 + y, '“', run.insc.includes(d.insc) ? P.s2 : P.lavender, null, !run.insc.includes(d.insc));
      continue;
    }
    let i = 0;
    for (const ch of d.s) {
      const vc = mod(d.x + i - cam.x, WC); i++;
      if (vc >= VW || !libre(1 + vc, 2 + y)) continue;
      const g = d.agua ? '≈≋∽~'[(vc + Math.floor(reloj * 3)) % 4] : ch;
      put(1 + vc, 2 + y, g, d.agua ? mez(P.sky, P.blue, (Math.sin(vc * .5 + reloj * 2) + 1) / 2) : d.insc && !run.insc.includes(d.insc) ? P.sub0 : d.c);
    }
  }
  const niebla = efectos.niebla > 0;
  for (const L of activos) {
    if (!L.vivo || (L.sec !== undefined && !M.est[L.sec].abierto && !observando())) continue;
    let visible = true;
    if (niebla || (L.t === 'fantasma' && !tiene('ojo') && !observando())) {
      visible = bolas.some(b => { const dx = difX(L.x + L.w / 2, b.x / 2), dy = (L.y + .5 - b.y / 4) * 2; return dx * dx + dy * dy < (niebla ? 90 : 40); });
    }
    dibujarLadrillo(L, visible);
  }
  for (const L of M.brotes) if (!L.vivo && L.renace > 0 && enVista(L.x, L.y)) dibujarBrote(L);
  for (let vr = 0; vr < VH && tr >= 1; vr++) {
    const wr = cam.y + vr;
    if (mod(wr, 3) !== 0) continue;
    for (let vc = 0; vc < VW; vc++) { const wc = cam.x + vc; if (mod(wc, 6) === 3 && Math.abs(vientoVista[vr * VW + vc]) < .05 && libre(1 + vc, 2 + vr)) put(1 + vc, 2 + vr, zonaEn(wc, wr).B.fondo, P.s0); }
  }
  // la luz: sus bordes, y lo que se sabe que hay más allá
  const borde = bloqueo ? mez(P.yellow, P.crust, .5) : P.s1;
  // los bordes son una veleta: en cada fila, hacia dónde sopla a esa altura (┆ en la calma)
  for (let y = 2; y <= 33; y++) {
    if (bloqueo) { put(0, y, '▐', borde); put(46, y, '▌', borde); continue; }
    let w = 0; for (let vc = 0; vc < VW; vc++) w += vientoVista[(y - 2) * VW + vc];
    w /= VW; const a = Math.abs(w);
    const g = a < .06 ? ((y + Math.floor(reloj * 2)) % 9 ? '┆' : '┊') : w > 0 ? (a > .4 ? '»' : '›') : (a > .4 ? '«' : '‹');
    const c = a < .06 ? borde : mez(P.s1, P.sky, .12 + .35 * Math.min(1, a * 1.6));
    put(0, y, g, c); put(46, y, g, c);
  }
  for (let x = 0; x <= 46; x++) put(x, 1, bloqueo ? '▄' : '┄', borde);
  if (paleta.subida) {
    const f = Math.floor(paleta.subida.t * 14);
    for (let y = 2; y <= 33; y++) if ((y + f) % 4 === 0) { put(0, y, '⇡', P.lavender, null, true); put(46, y, '⇡', P.lavender, null, true); }
  }
  if (!bloqueo) bordes();
  {
    const vc = Math.floor((paleta.wx + anchoPaleta()) / 2) - cam.x, vr = paleta.fila - cam.y, c = parpadeo(2) ? P.peach : P.yellow;
    if (vc < 0) put(0, clamp(2 + vr, 2, 33), '⌂', c, P.crust, true);
    else if (vc >= VW) put(46, clamp(2 + vr, 2, 33), '⌂', c, P.crust, true);
    else if (vr > 31) put(1 + vc, 33, '⌂', c, P.crust, true);
  }
  // la bola fuera de la vista: una flecha en el borde, hacia donde está
  for (const b of bolas) {
    const vc = Math.floor(b.x / 2) - cam.x, vr = Math.floor(b.y / 4) - cam.y;
    if (vc >= 0 && vc < VW && vr >= 0 && vr < VH) continue;
    const c = parpadeo(3) ? P.text : P.yellow;
    if (vc < 0) put(0, clamp(2 + vr, 2, 33), '◀', c, P.crust, true);
    else if (vc >= VW) put(46, clamp(2 + vr, 2, 33), '▶', c, P.crust, true);
    else put(1 + vc, 1, '▲', c, P.crust, true);
  }
  // cápsulas, proyectiles, rayos, polillas
  const sxd = (x) => x - cam.x * 2 + 2, syd = (y) => y - cam.y * 4 + 8;
  for (const c of caps) {
    const x = Math.floor(sxd(c.x) / 2), y = Math.floor(syd(c.y) / 4), id = identificada(c.k);
    if (y < 2 || y > 33) continue;
    put(x, y, run.apar[c.k], run.colApar[c.k], null, true);
    if (y > 2) put(x, y - 1, '·', mez(run.colApar[c.k], P.crust, .6));
    if (id) txt(x + 2, y, EF[c.k].n, mez(run.colApar[c.k], P.crust, .3));
    else if (parpadeo(2)) put(x + 1, y, '?', P.ov1);
  }
  for (const p of balas) put(Math.floor(sxd(p.x) / 2), Math.floor(syd(p.y) / 4), parpadeo(6) ? '¦' : '╎', P.red, null, true);
  for (const r of rayos) put(Math.floor(sxd(r.x) / 2), Math.floor(syd(r.y) / 4), r.chispa ? '↟' : '│', r.chispa ? P.yellow : P.sky, null, true);
  for (const m of polillas) { const y = Math.floor(syd(m.y) / 4); if (y >= 2 && y <= 33) put(Math.floor(sxd(m.x) / 2), y, Math.sin(m.t * 18) > 0 ? 'ж' : 'Ж', mez(P.peach, P.rosewater, (Math.sin(m.t * 5) + 1) / 2), null, true); }
  const filaRed = 3 + paleta.fila - cam.y;
  if (efectos.red && filaRed >= 2 && filaRed <= 33) for (let x = 1; x < 46; x++) put(x, filaRed, '═', mez(P.sky, P.crust, .2 + .2 * Math.sin(x + reloj * 4)), null, x % 4 === 0);
  for (const p of parts) {
    const f = clamp(p.v / p.m, 0, 1), c = mez(p.c, P.crust, 1 - f), x = sxd(p.x), y = syd(p.y);
    if (y < 8 || y >= 136 || x < 2 || x >= 92) continue;
    if (p.g) { const cx_ = Math.floor(x / 2), cy_ = Math.floor(y / 4); if (libre(cx_, cy_)) put(cx_, cy_, p.g, c); }
    else dot(x, y, c, 1);
  }
  for (const t of textos) { const y = 2 + t.y - cam.y - Math.floor(t.t * 2); if (y >= 2 && y <= 33) txt(1 + t.x - cam.x, y, t.s, mez(t.c, P.crust, t.t / 1.4), null, true); }
  if (tiene('compas')) trayectoria();
  dibujarPaleta();
  for (const b of bolas) {
    const f = clamp(b.luz / luzMax(), 0, 1), poca = b.modo === 'vuelo' && f < .25;
    let col = b.modo === 'caida' ? (parpadeo(5) ? P.red : P.text) : poca ? (parpadeo(4) ? P.red : P.peach) : mez(P.peach, P.yellow, f);
    if (b.modo === 'caida') {
      // la plomada: dónde está ahora, hasta la altura del nido (dónde va a caer lo dice el compás)
      const c = Math.floor(sxd(b.x) / 2), y0 = Math.floor(syd(b.y) / 4) + 1, y1 = 2 + paleta.fila - cam.y - 1;
      for (let y = Math.max(2, y0); y <= Math.min(33, y1); y++) if (libre(c, y)) put(c, y, '╎', mez(P.red, FONDO, .55));
    }
    if (b.modo !== 'caida' && (b.eco > 0 || efectos.fuego > 0 || b.arde)) col = parpadeo(8) ? P.red : P.yellow;
    if (b.fl > 0) col = P.text;
    for (let i = 0; i + 1 < b.rastro.length; i += 2) dot(sxd(b.rastro[i]), syd(b.rastro[i + 1]), mez(col, P.crust, .85 - (i / b.rastro.length) * .6), 1);
    // apagada es un glifo entero, que se vea; en vuelo, puntos braille, para que se mueva fino
    if (b.modo === 'caida') { const c = Math.floor(sxd(b.x) / 2), y = Math.floor(syd(b.y) / 4); if (y >= 2 && y <= 33) put(c, y, '●', col, null, true); }
    else for (const [dx, dy] of [[-.5, -.5], [.5, -.5], [-.5, .5], [.5, .5]]) dot(sxd(b.x) + dx, syd(b.y) + dy, col, 3);
    // en vuelo, la bola alumbra: un halo de puntos que se achica con la luz que le queda
    if (b.modo === 'vuelo') {
      const r = 2 + 4 * f, n = 12, giro = reloj * 1.5;
      for (let i = 0; i < n; i++) { const a = giro + i / n * Math.PI * 2; dot(sxd(b.x) + Math.cos(a) * r, syd(b.y) + Math.sin(a) * r * .9, mez(col, P.crust, .55), 1); }
    }
  }
  // la cabecera, de derecha a izquierda: el piso y la brújula hacia el libro; el peligro (crece
  // con la distancia al nido); lo que lleva la bola; su luz (su vida); y la región
  const Zv = zonaAct || zonaEn(cam.x + 22, cam.y + 15), reg = Zv.B;
  const der = brujula(), dx_ = 46 - largo(der);   // el piso está en el panel
  txt(dx_, 0, der, P.ov1);
  const pel = peligroBola(), nivel = Math.ceil(pel * 4), px_ = dx_ - 5;
  for (let i = 0; i < 4; i++) put(px_ + i, 0, i < nivel ? '▂▄▆█'[i] : '▁', i < nivel ? [P.green, P.yellow, P.peach, P.red][i] : P.s0, null, i < nivel && nivel === 4);
  const lleva = run.botin > 0 ? '¶+' + run.botin : '', bx_ = px_ - 1 - largo(lleva);
  if (lleva) txt(bx_, 0, lleva, parpadeo(nivel >= 3 ? 2 : .5) || nivel < 3 ? P.yellow : P.peach);
  const b0 = bola0(), fl = b0 ? clamp(b0.luz / luzMax(), 0, 1) : 0, lx = (lleva ? bx_ : px_) - 10, poca = fl < .3 && b0 && b0.modo !== 'nido';
  put(lx, 0, '☼', poca ? (parpadeo(4) ? P.red : P.peach) : P.yellow);
  for (let i = 0; i < 8; i++) {
    const lleno = (i + .5) / 8 <= fl;
    put(lx + 1 + i, 0, lleno ? '█' : '░', lleno ? (poca ? (parpadeo(4) ? P.red : P.peach) : mez(P.peach, P.yellow, i / 7)) : P.s0);
  }
  txt(1, 0, [...descifra(FORMACIONES[Zv.tipo][0], reloj - tRegion, 30)].slice(0, lx - 2).join(''), P[reg.pal[0]]);
  const m = mensajes[mensajes.length - 1];
  if (m) {
    const tt = reloj - m.t0, lin = partir(descifra(m.s, tt, 60), 45).slice(0, 2);
    lin.forEach((l, i) => txt(1, 36 - lin.length + i, l, tt > 8 ? P.s2 : m.c));
  }
  if (!ANGOSTO) dibujarPanel(49, false);
  else if (panelTab) dibujarPanel(5, true);
  if (estado === 'pausa') dibujarPausa();
  if (estado === 'taller') dibujarTaller();
  if (observando()) {   // la cabecera dice dónde mira el observador
    const Z = zonaEn(cam.x + 22, cam.y + 15);
    let s = ' ◎ observador · piso ' + pisoDe(cam.y + 15) + ' · ' + FORMACIONES[Z.tipo][0];
    if (s.length > 34) s = s.slice(0, 33) + '…';   // que no pise el «o: volver»
    fondo(0, 0, 47, 1, P.crust); txt(1, 0, s, P.lavender, P.crust, true);
    txt(46 - 9, 0, 'o: volver', P.s2, P.crust);
  }
  if (estado === 'muerte') centro(16, descifra(' fin de la lectura ', tEstado, 20), P.red, P.crust, true, 0, 47);
}
// el viento en dos capas: un tinte apenas más claro donde sopla (debajo de todo), y hebras de
// aire, puntos braille que derivan con él (encima del tinte, debajo de ladrillos y bola)
let TINTE_VIENTO = null;
function dibujarViento() {
  if (!TINTE_VIENTO) TINTE_VIENTO = [.014, .026].map(a => mez(FONDO, P.sapphire, a));
  for (let vr = 0; vr < VH; vr++) for (let vc = 0; vc < VW; vc++) {
    const w = Math.abs(vientoVista[vr * VW + vc]);
    if (w < .02 || rocaEn(cam.x + vc, cam.y + vr)) continue;
    if (w >= .4) tinte(1 + vc, 2 + vr, TINTE_VIENTO[w < .7 ? 0 : 1]);   // solo las corrientes de verdad: zonas con borde
  }
  const b0 = bola0();
  for (const a of aire) {
    if (b0 && Math.abs(a.x - b0.x) < 9 && Math.abs(a.y - b0.y) < 16) continue;   // un claro alrededor de la bola
    const f = clamp(Math.min(a.t / .3, (a.vida - a.t) / .4), 0, 1);   // aparece y se apaga
    const brillo = .28 + .27 * Math.min(1, Math.abs(a.w) * 1.4);   // tenue: que se sienta, no que tape
    // la estela como línea continua: se unen sus puntos, más tenue hacia la cola
    const pts = a.tr.concat([a.x, a.y]), n = pts.length / 2;
    for (let i = 1; i < n; i++) {
      const x0 = pts[2 * i - 2], y0 = pts[2 * i - 1], x1 = pts[2 * i], y1 = pts[2 * i + 1];
      const c = mez(FONDO, P.sky, brillo * f * (i + 1) / (n + 1)), pasos = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
      for (let k = 0; k < pasos; k++) dot(x0 + (x1 - x0) * k / pasos - cam.x * 2 + 2, y0 + (y1 - y0) * k / pasos - cam.y * 4 + 8, c, 1);
    }
  }
}
function dibujarMundo(tr) {
  for (let vr = 0; vr < VH; vr++) {
    const wr = cam.y + vr, sy = 2 + vr;
    if (tr < 1 && vr / VH > tr) { for (let vc = 0; vc < VW; vc++) if (Math.random() < .4) put(1 + vc, sy, RUIDO[(Math.random() * 8) | 0], P.s1); continue; }
    if (wr < 0 || wr >= HM) continue;
    for (let vc = 0; vc < VW; vc++) {
      const wc = cam.x + vc, i = ix(wc, wr), ro = M.roca[i];
      const oc = M.ocultos.size ? M.ocultos.get(i) : undefined, tapado = oc !== undefined && !M.est[oc].abierto && !observando();
      if (!ro && !tapado) { if (M.rejas.has(i) && !M.occ[i]) put(1 + vc, sy, '┈', mez(zonaEn(wc, wr).B.pal[0], P.crust, .55)); continue; }
      const pal = zonaEn(wc, wr).B.pal[0], gl = ro === 1 && M.gl[i];
      if (gl) put(1 + vc, sy, GLS[gl], mez(pal, P.crust, .3));   // piedra con forma: muros de una zona
      else if (ro === 1 || tapado) {
        const h = hash(mod(wc, WC), wr) % 11;
        put(1 + vc, sy, '▓▓▓▒▓█▓▓▒▓▓'[h], mez(pal, P.crust, .8 + (h % 3) * .03));
      } else if (ro === 2) put(1 + vc, sy, GLS[M.gl[i]] || '█', mez(pal, P.crust, .1));
      else if (ro === 3) { const e = M.est[M.huecos.get(i)]; put(1 + vc, sy, '░', e && e.fl > 0 ? P.text : mez(pal, P.crust, .6)); }
    }
  }
  // las chimeneas: flechas tenues por el medio, para reconocerlas de lejos
  for (const p of M.pozos) {
    const g = p.g + 1, top = galTop(g), fin = filaAnden(g), vc = mod(p.x0 + 13 - cam.x, WC);
    if (vc >= VW || cam.y > fin || cam.y + VH <= top) continue;
    for (let wr = Math.max(top, cam.y); wr <= Math.min(fin - 1, cam.y + VH - 1); wr++) if ((wr - top) % 5 === 2 && libre(1 + vc, 2 + wr - cam.y)) put(1 + vc, 2 + wr - cam.y, '⇡', mez(P.lavender, P.crust, .72));
  }
}
// en el borde de la luz, la dirección de lo que ya viste y no está a la vista
function bordes() {
  const cx0 = cam.x + 22, cy0 = cam.y + 15;
  for (const e of M.est) {
    if (!(e.visto || e.tipo === 'jefe') || (e.tipo === 'secreta' && !e.abierto) || enVista(e.cx, e.cy)) continue;
    const dx = difX(e.cx, cx0), dy = e.cy - cy0;
    if (Math.abs(dx) > 100 || Math.abs(dy) > 45) continue;
    const g = SALAS[e.tipo].g, c = e.tipo === 'jefe' ? (parpadeo(1) ? P.yellow : P.peach) : P.ov1;
    if (Math.abs(dx) > 22) put(dx < 0 ? 0 : 46, clamp(2 + 15 + Math.round(dy / 3), 2, 33), g, c, P.crust, e.tipo === 'jefe');
    else put(clamp(1 + 22 + dx, 1, 45), dy < 0 ? 1 : 33, g, c, P.crust);
  }
  // las chimeneas ya vistas de este piso, a la altura del andén: por dónde se sube
  const gN = galDe(paleta.fila), fy = clamp(2 + filaAnden(gN) - cam.y - 1, 2, 33);
  for (const p of M.pozos) {
    if (!p.visto || p.g !== gN - 1) continue;
    const dx = difX(p.x0 + 13, cx0);
    if (Math.abs(dx) > 22 && Math.abs(dx) <= 300) put(dx < 0 ? 0 : 46, fy, '⇡', parpadeo(1) ? P.lavender : P.ov1, P.crust, true);
  }
}
function brujula() {
  if (!M.jefe || (run.jefe && run.jefe.vencido)) return '';
  if (bloqueo) return 'Ω';
  const dp = GAL - 1 - pisoActual(), dx = difX(M.jefe.X + 22, cam.x + 22);
  return 'Ω' + (dp ? ' ↑' + dp : '') + (Math.abs(dx) > 22 ? (dx < 0 ? ' ←' : ' →') : '');
}
function dibujarLadrillo(L, visible) {
  const g = [...L.g], fl = L.fl > 0, y = 2 + L.y - cam.y;
  if (y < 2 || y > 33) return;
  let fg = L.c, bg = null, glow = false;
  if (L.w === 3 && (((L.x / 3) + L.y) & 1)) fg = mez(L.c, P.crust, .32);
  const bloques = L.est === 'cajas' || L.est === 'arena';
  if (!visible) { for (let i = 0; i < L.w; i++) g[i] = '·'; fg = P.s0; }
  else switch (L.t) {
    case 'duro':
      if (bloques) { for (let i = 0; i < L.w; i++) g[i] = TRAMA[clamp(L.hp, 1, 4)]; }
      else { bg = mez(P.crust, L.c, .25 + .55 * (L.hp - 1) / Math.max(1, L.mx - 1)); fg = L.hp > 1 ? P.crust : L.c; }
      break;
    case 'acero': if (L.mx >= 4) { for (let i = 0; i < L.w; i++) g[i] = TRAMA[clamp(L.hp, 1, 4)]; } else if (L.w === 1) fg = L.c || P.ov1; else { fg = P.ov0; bg = P.s0; } break;   // los de una celda (espirales, cristales): su glifo, sin fondo
    case 'explosivo': fg = parpadeo(1.5) ? P.red : P.peach; g.splice(0, 3, '«', '✸', '»'); glow = true; break;
    case 'capsula': fg = arco(reloj * .3 + L.x * .01); g.splice(0, 3, '‹', '?', '›'); break;
    case 'tinta': fg = P.yellow; g.splice(0, 3, '¤', '¶', '¤'); break;
    case 'hron': fg = P.rosewater; g.splice(0, 3, '✿', '✿', '✿'); break;
    case 'dado': fg = P.green; g.splice(0, 3, '[', DADO[L.cara], ']'); glow = L.cara === 5 || L.cara === 0; break;
    case 'fantasma': fg = mez(L.c, P.crust, .35); break;
    case 'torreta': { const carga = L.cd < .5; fg = carga ? P.red : P.maroon; g.splice(0, 3, '«', carga && parpadeo(8) ? '◎' : '◉', '»'); glow = carga; bg = L.hp < L.mx ? mez(P.crust, P.red, .15 * (L.mx - L.hp)) : null; break; }
    case 'espejo': fg = P.teal; glow = true; break;
    case 'portal': fg = arco(reloj * .5 + (L.g === '◐' ? 0 : .5)); glow = true; break;
    case 'palabra': {
      const hechas = L.mx - L.hp;
      for (let i = 0; i < L.w; i++) { const vc = mod(L.x + i - cam.x, WC); if (vc < VW) put(1 + vc, y, i < hechas ? '·' : g[i], i < hechas ? P.s1 : arco(reloj * .25 + i * .08), null, i >= hechas); }
      return;
    }
    case 'nucleo': fg = parpadeo(3) ? P.yellow : P.peach; glow = true; break;
    case 'espina': fg = mez(P.maroon, P.red, (Math.sin(reloj * 3 + L.x) + 1) / 2); bg = L.hp < L.mx ? mez(P.crust, P.red, .2) : null; break;
    case 'capullo': fg = mez(P.peach, P.rosewater, (Math.sin(reloj * 2 + L.x * .7 + L.y) + 1) / 2); bg = L.hp < L.mx ? mez(P.crust, P.peach, .2) : null; break;
    case 'tienda': { const no = L.no > 0; if (no) L.no -= 1 / 60; fg = no ? P.red : P.crust; bg = no ? P.s0 : mez(P.crust, P.yellow, tintaTotal() >= L.item.precio ? .85 : .35); break; }
    case 'altar': fg = P.crust; bg = mez(P.mauve, P.pink, (Math.sin(reloj * 2 + L.y) + 1) / 2); break;
    case 'opcion': fg = P.crust; bg = P.lavender; break;
    case 'fuente': fg = P.crust; bg = mez(P.sky, P.blue, (Math.sin(reloj * 1.5) + 1) / 2); break;
  }
  // los que tienen glifo armado de tres (‹?› «✸» ¤¶¤…) en un ladrillo más angosto: solo el del medio
  if (L.w < 3 && g.length >= 3 && ['explosivo', 'capsula', 'tinta', 'hron', 'dado', 'torreta'].includes(L.t)) g.splice(0, g.length, ...Array(L.w).fill(g[1]));
  if (fl && visible) { fg = P.crust; bg = P.text; }
  for (let i = 0; i < L.w; i++) { const vc = mod(L.x + i - cam.x, WC); if (vc < VW) put(1 + vc, y, g[i] || ' ', fg, bg, glow); }
}
function dibujarBrote(L) {
  const f = 1 - L.renace / 7, g = f < .3 ? '.' : f < .6 ? '∘' : f < .85 ? '○' : '✿';
  for (let i = 0; i < L.w; i++) { const vc = mod(L.x + i - cam.x, WC); if (vc < VW) put(1 + vc, 2 + L.y - cam.y, g, mez(P.rosewater, P.crust, .7 - f * .4)); }
}
function dibujarPaleta() {
  const fy = 2 + paleta.fila - cam.y;
  if (fy < 2 || fy > 33) return;
  const w = anchoPaleta() * 2, x = paleta.wx - cam.x * 2 + 2;
  const a = Math.floor(x), z = Math.floor(x + w), at = paleta.aturdida > 0, b = bola0();
  const manda = manejaNido();   // el nido brilla cuando las flechas lo mueven
  for (let d = a; d < z; d++) {
    const col = d >> 1, izq = (d & 1) === 0, prev = gC[fy * COLS + col];
    let c;
    if (izq) c = d + 1 < z ? '▀' : '▘';
    else c = prev === '▘' || prev === '▀' ? '▀' : '▝';
    const base = arco(.28 + (d - a) / w * .25 + Math.sin(reloj) * .02);
    const fg = paleta.flash > 0 ? P.text : at ? (parpadeo(10) ? P.red : P.s2) : manda ? base : mez(base, P.crust, .45);
    if (col >= 1 && col <= 45) put(col, fy, c, fg, null, paleta.flash > 0 || (b && b.modo === 'caida'));
  }
  put((a >> 1) - 1, fy, '▕', P.s1); put(((z - 1) >> 1) + 1, fy, '▏', P.s1);
  // el nido vacío: un techito encima, para encontrarlo
  const cx_ = (a + z) >> 2;
  if (b && b.modo !== 'nido' && fy > 2 && libre(cx_, fy - 1)) put(cx_, fy - 1, '⌂', b.modo === 'caida' ? (parpadeo(3) ? P.peach : P.yellow) : P.ov1, null, b.modo === 'caida');
  if (paleta.subida) {
    // la carga del tramo, bajo el nido: una línea que crece de izquierda a derecha
    const f = clamp(paleta.subida.t / TRAMO_DUR, 0, 1), c0 = a >> 1, n = ((z - 1) >> 1) - c0 + 1, k = Math.floor(f * n);
    for (let i = 0; i < k; i++) put(c0 + i, fy + 1, '━', mez(P.lavender, P.crust, .45));
    if (k < n) put(c0 + k, fy + 1, '╸', P.lavender, null, true);
  }
  if (efectos.iman > 0) { put(a >> 1, fy + 1, '⊓', P.mauve); put((z - 1) >> 1, fy + 1, '⊓', P.mauve); }
}
// el compás: por dónde va la bola, con la gravedad si cae; marca dónde cruza la línea del nido
function trayectoria() {
  const b = bola0();
  if (!b || b.modo === 'nido') return;
  let x = b.x, y = b.y, vx = b.vx, vy = b.vy;
  const dt = 1 / 40, cae = b.modo === 'caida', g = GRAVEDAD * (efectos.lenta > 0 ? .4 : 1);
  for (let k = 0; k < 160; k++) {
    if (cae) [vx, vy] = pasoCaida(x, y, vx, vy, dt);
    const nx = x + vx * dt, ny = y + vy * dt;
    if (ny >= YPw() && vy > 0) { const c = Math.floor((nx - cam.x * 2 + 2) / 2), fy = 2 + paleta.fila - cam.y; if (fy >= 2 && fy <= 33) put(c, fy - 1, '▾', P.yellow, null, true); break; }
    if (solidoEn(nx, ny)) {
      if (cae) { const c = Math.floor((x - cam.x * 2 + 2) / 2), r = Math.floor((y - cam.y * 4 + 8) / 4); put(c, r, '×', P.red, null, true); break; }
      if (solidoEn(nx, y)) vx = -vx * .88; else vy = -vy * .88; continue;
    }
    x = nx; y = ny;
    if (k % 2 === 0) dot(x - cam.x * 2 + 2, y - cam.y * 4 + 8, cae ? P.s2 : mez(P.yellow, P.crust, .7), 1);
  }
}

// el panel de la derecha: estado, la carta del mundo, reliquias, cápsulas
function dibujarPanel(x0, opaco) {
  const W_ = 37;
  if (opaco) { fondo(x0 - 1, 0, W_ + 2, 36, P.crust); caja(x0 - 1, 0, W_ + 2, 36, P.s1, '┏━┓┃┗┛'); x0 += 1; }
  const y0 = opaco ? 1 : 0, w = opaco ? W_ - 2 : W_;
  txt(x0, y0, 'b a b e l', (i) => arco(reloj * .05 + i * .03));
  const sem = (run.diaria ? '☀ ' : '') + run.nombre;
  txt(x0 + w - largo(sem), y0, sem, P.ov0);
  txt(x0, y0 + 1, '─'.repeat(w), P.s0);
  txt(x0, y0 + 2, 'vidas ', P.ov1);
  for (let i = 0; i < Math.min(run.max, 12); i++) put(x0 + 6 + i, y0 + 2, i < run.vidas ? '◉' : '○', i < run.vidas ? P.red : P.s1, null, i < run.vidas && run.vidas === 1 && parpadeo(2));
  const t = '¶ ' + run.tinta + (run.botin > 0 ? ' +' + run.botin : '');
  txt(x0 + w - largo(t), y0 + 2, t, P.yellow);
  txt(x0, y0 + 3, 'piso ' + pisoActual() + '/' + (GAL - 1) + '  lugares ' + run.hallados, P.ov1);
  const est = '§ +' + foliosDe(false).reduce((a, x) => a + x[1], 0);
  txt(x0 + w - largo(est), y0 + 3, est, P.mauve);
  regla(x0, y0 + 4, w, cartaEscala ? 'la biblioteca entera' : 'alrededor');
  dibujarCarta(x0 + Math.floor((w - 30) / 2), y0 + 5);
  txt(x0, y0 + 24, '▢ luz ⌂ $ ✦ ♥ ? ◆ ◐ ⇡ Ω', P.s2);
  txt(x0 + w - 9, y0 + 24, cartaEscala ? 'v: cerca' : 'v: todo', P.s1);
  regla(x0, y0 + 25, w, 'reliquias');
  const rel = run.reliquias;
  if (!rel.length) txt(x0, y0 + 26, 'ninguna todavía', P.s1);
  else if (rel.length <= 6) rel.forEach((k, i) => txt(x0 + (i % 2) * 18, y0 + 26 + Math.floor(i / 2), REL[k].g + ' ' + REL[k].n.slice(0, 15), arco(i * .13 + reloj * .02)));
  else rel.forEach((k, i) => put(x0 + (i % 18) * 2, y0 + 26 + Math.floor(i / 18), REL[k].g, arco(i * .07 + reloj * .02)));
  regla(x0, y0 + 29, w, 'cápsulas');
  EFECTOS.forEach((e, i) => {
    const x = x0 + (i % 3) * 12, y = y0 + 30 + Math.floor(i / 3);
    put(x, y, run.apar[e.k], run.colApar[e.k]);
    const id = identificada(e.k);
    txt(x + 2, y, id ? e.n.slice(0, 9) : '···', id ? (e.b ? P.sub0 : P.maroon) : P.s1);
  });
  const ef = Object.entries(efectos).filter(([k]) => EF[k] && k !== 'red').map(([k, v]) => EF[k].n + ' ' + Math.ceil(v));
  if (efectos.red) ef.unshift('red');
  if (efectos.calma > 0) ef.push('calma ' + Math.ceil(efectos.calma));
  if (run.maldicion > 0) ef.push('maldición ' + Math.ceil(run.maldicion));
  txt(x0, y0 + 34, ef.join(' · ').slice(0, w), P.peach);
}
function regla(x, y, w, s) { txt(x, y, '─ ' + s + ' ' + '─'.repeat(Math.max(0, w - largo(s) - 3)), P.s1); txt(x + 2, y, s, P.ov0); }
function partir(s, w) {
  const out = []; let l = '';
  for (const p of s.split(' ')) {
    if (largo(l) + largo(p) + (l ? 1 : 0) > w) { if (l) out.push(l); l = p; } else l = l ? l + ' ' + p : p;
  }
  if (l) out.push(l);
  return out;
}
// La carta, en braille: 30×19 celdas, 60×76 puntos. Alrededor, cada punto son 6 columnas por 4
// filas (unas ocho pantallas de ancho por diez de alto, centradas en la luz); entera, la
// biblioteca de un vistazo: solo lo explorado, del color de su región. `v` cambia de una a otra.
const CW = 30, CH = 19, CARTA_NX = CW * 2, CARTA_NY = CH * 4;
let cartaEscala = 0;
function marcoCarta() {
  if (cartaEscala) { const sx = WC / CARTA_NX; return { sx, sy: HM / CARTA_NY, ox: (Math.floor((cam.x + 22) / sx) - CARTA_NX / 2) * sx, oy: 0 }; }
  const sx = 6, sy = 4;
  return { sx, sy, ox: Math.floor((cam.x + 22 - CARTA_NX * sx / 2) / sx) * sx, oy: clamp(Math.floor((cam.y + 16 - CARTA_NY * sy / 2) / sy) * sy, 0, HM - CARTA_NY * sy) };
}
function calcCarta() {
  const m = marcoCarta(), mask = new Uint8Array(CW * CH), col = new Array(CW * CH).fill(null), pr = new Uint8Array(CW * CH), todo = tiene('ojo') || observando();
  const pon = (dx, dy, p, c) => { const i = (dy >> 2) * CW + (dx >> 1); mask[i] |= BR[dy & 3][dx & 1]; if (p > pr[i]) { pr[i] = p; col[i] = c; } };
  if (cartaEscala) {
    const bx = Math.round(m.ox / m.sx);
    for (let dy = 0; dy < CARTA_NY; dy++) for (let dx = 0; dx < CARTA_NX; dx++) {
      const gx = mod(bx + dx, CARTA_NX), visto = M.expG[dy * CARTA_NX + gx];
      if (!visto && !todo) continue;
      const r0 = Math.floor(dy * m.sy), r1 = Math.floor((dy + 1) * m.sy), losa = enLosa(r0) || enLosa(r1) || galDe(r0) !== galDe(r1);
      pon(dx, dy, losa ? 1 : 2, losa ? P.s1 : mez(zonaEn((gx + .5) * m.sx, r0).B.pal[0], P.crust, visto ? .35 : .75));
    }
  } else {
    for (let dy = 0; dy < CARTA_NY; dy++) {
      const r0 = m.oy + dy * m.sy;
      for (let dx = 0; dx < CARTA_NX; dx++) {
        const c0 = m.ox + dx * m.sx;
        if (!M.hecho[trozoDe(c0, r0)]) continue;
        if (!todo) {
          const e = (c, r) => M.explorado[(r >> 1) * WS + mod(Math.floor(c / 3), WS)];
          if (!e(c0, r0) && !e(c0 + 3, r0) && !e(c0, r0 + 2) && !e(c0 + 3, r0 + 2)) continue;
        }
        let roca = false, lad = false;
        for (let r = r0; r < r0 + m.sy && !lad; r++) for (let k = 0; k < m.sx; k++) {
          const i = ix(c0 + k, r);
          if (M.occ[i]) { lad = true; break; }
          if (M.roca[i] && M.ocultos.get(i) === undefined) roca = true;
        }
        if (roca || lad) pon(dx, dy, lad ? 2 : 1, lad ? mez(zonaEn(c0, r0).B.pal[0], P.crust, .35) : P.s1);
      }
    }
  }
  mini = { mask, col, t: reloj, m };
}
function dibujarCarta(x0, y0) {
  if (!mini || reloj - mini.t > .4) calcCarta();
  const m = mini.m, mask = mini.mask.slice(), col = mini.col.slice(), todo = tiene('ojo') || observando();
  const aPunto = (c, r) => [Math.floor(mod(c - m.ox, WC) / m.sx), Math.floor((r - m.oy) / m.sy)];
  const marcar = (dx, dy) => { if (dx < 0 || dy < 0 || dx >= CARTA_NX || dy >= CARTA_NY) return; const i = (dy >> 2) * CW + (dx >> 1); mask[i] |= BR[dy & 3][dx & 1]; col[i] = P.text; };
  // la luz: un rectángulo de puntos brillantes (en la carta entera, un punto)
  const [a0, b0] = aPunto(cam.x, cam.y), [a1, b1] = aPunto(cam.x + VW - 1, cam.y + VH - 1);
  for (let a = a0; a <= a1; a++) { marcar(a, b0); marcar(a, b1); }
  for (let b = b0; b <= b1; b++) { marcar(a0, b); marcar(a1, b); }
  for (let i = 0; i < CW * CH; i++) if (mask[i]) put(x0 + (i % CW), y0 + Math.floor(i / CW), String.fromCharCode(0x2800 + mask[i]), col[i], null, col[i] === P.text);
  const lugar = (c, r, g, color, brilla) => { const [dx, dy] = aPunto(c, r); if (dx >= 0 && dy >= 0 && dx < CARTA_NX && dy < CARTA_NY) put(x0 + (dx >> 1), y0 + (dy >> 2), g, color, null, brilla); };
  for (const p of M.pozos) if (p.visto || todo) lugar(p.x0 + 13, galTop(p.g) + GH, '⇡', P.lavender);
  for (const e of M.est) {
    const ver = e.visto || e.tipo === 'jefe' || observando() || (tiene('ojo') && e.tipo !== 'secreta');
    if (!ver) continue;
    lugar(e.cx, e.cy, SALAS[e.tipo].g, e.tipo === 'jefe' ? (parpadeo(.7) ? P.yellow : P.peach) : e.usado ? P.s2 : P.sub1, e.tipo === 'jefe');
  }
  for (const L of M.portales) if (L.visto || todo) lugar(L.x, L.y, L.e ? '◐' : '◑', P.mauve);
  lugar(Math.floor((paleta.wx + anchoPaleta()) / 2), paleta.fila, '⌂', parpadeo(2) ? P.yellow : P.peach, true);
}
// el taller del nido: mejorar la bola con la tinta guardada
function dibujarTaller() {
  const x = 5, y = 7, w = 37, h = 8 + TALLER.length * 2;
  caja(x, y, w, h, P.yellow, '╔═╗║╚╝', P.crust);
  centro(y + 1, '· el taller del nido ·', P.yellow, P.crust, true, x, w);
  txt(x + 3, y + 3, 'tinta en casa ¶ ' + run.tinta, P.ov1, P.crust);
  TALLER.forEach((m, i) => {
    const ty = y + 5 + i * 2, nv = nivelTaller(m.k), max = m.c.length, sel = i === tallerSel, costo = nv < max ? m.c[nv] : null;
    txt(x + 3, ty, (sel ? '▸ ' : '  ') + m.n, sel ? P.text : P.sub0, P.crust, sel);
    for (let q = 0; q < max; q++) put(x + 14 + q, ty, q < nv ? '●' : '○', q < nv ? P.yellow : P.s2, P.crust);
    txt(x + 20, ty, costo === null ? 'completo' : '¶ ' + costo, costo === null ? P.green : run.tinta >= costo ? P.yellow : P.s2, P.crust);
    txt(x + 5, ty + 1, m.d, P.ov0, P.crust);
  });
  txt(x + 3, y + h - 2, '↑↓ elegir · enter mejorar · esc salir', P.s2, P.crust);
}
function comprarTaller() {
  const m = TALLER[tallerSel], nv = nivelTaller(m.k);
  if (nv >= m.c.length) { msg(m.n + ': ya está completo', P.ov1); return; }
  const costo = m.c[nv];
  if (run.tinta < costo) { msg('te faltan ' + (costo - run.tinta) + '¶ en casa (lo que trae la bola cuenta al aterrizar)', P.red); SON.nada(); return; }
  run.tinta -= costo; run.taller[m.k] = nv + 1; SON.compra();
  if (bola0()) bola0().luz = luzMax();
  msg('el taller: ' + m.n + ' ' + (nv + 1) + '/' + m.c.length + ' · ' + m.d, P.green);
  guardar();
}
function dibujarPausa() {
  const x = 6, y = 5, w = 35, h = 24 + Math.max(0, run.reliquias.length - 6);
  caja(x, y, w, h, P.lavender, '╔═╗║╚╝', P.crust);
  centro(y + 1, 'p a u s a', P.lavender, P.crust, true, x, w);
  const l = ['espacio · seguir', 'nido: ← → por el andén · ↓ taller', 'en una chimenea ⇡: ↑ subir', 'espacio · salir con la luz llena', 'afuera: las flechas empujan la bola', 'apagada: ← → llevan el nido', 'o · modo observador', 'v · la carta: cerca o entera',
    'm · sonido ' + (S.sonido ? 'sí' : 'no'), 'b · brillo ' + (S.brillo ? 'sí' : 'no'), '⇧R · lectura nueva al tiro', 'q · abandonar la lectura' + (confirmar === 'q' ? ' (otra vez)' : '')];
  l.forEach((s, i) => txt(x + 3, y + 3 + i, s, P.sub0, P.crust));
  txt(x + 3, y + 15, 'reliquias', P.ov1, P.crust);
  if (!run.reliquias.length) txt(x + 3, y + 16, 'ninguna', P.s2, P.crust);
  run.reliquias.forEach((k, i) => txt(x + 3, y + 16 + i, (REL[k].g + ' ' + REL[k].n + ': ' + REL[k].d).slice(0, w - 5), P.sub1, P.crust));
}
