// El paso del tiempo: un tick de física para cada cosa que se mueve.
'use strict';

// ═══════════════════════════════════════════════════════════ el paso del tiempo
function paso(dt) {
  reloj += dt;
  if (temblor > 0) temblor = Math.max(0, temblor - dt);
  if (debeGuardar && reloj - ultGuardado > 4) guardar();
  if (pantalla === 'juego' && run && estado === 'jugando' && reloj - ultGuardado > 15) guardar(true);
  if (pantalla === 'titulo') { pasoLluvia(dt); return; }
  if (pantalla !== 'juego') return;
  if (ANGOSTO && panelTab) return;   // el panel tapa el campo: el juego espera
  tEstado += dt;
  asegurarVista();
  calcActivos();
  tViento -= dt;
  if (tViento <= 0) { tViento = .12; calcViento(); }
  pasoAire(dt);
  pasoParticulas(dt);
  if (estado === 'observar') { moverObservador(dt); return; }   // el juego, congelado
  if (estado === 'transicion') { if (tEstado > .6) { estado = 'jugando'; tEstado = 0; } return; }
  if (estado === 'pausa' || estado === 'taller') return;
  if (estado === 'perdida') { moverPaleta(dt); if (tEstado > 1) { nuevaBola(); estado = 'jugando'; } return; }
  if (estado === 'muerte') { if (tEstado > 2.2) finCorrida(false); return; }
  if (estado === 'victoria') {
    const vivos = delLibro();
    for (let q = 0; q < 3 && vivos.length; q++) {
      const L = vivos.splice(al.i(0, vivos.length - 1), 1)[0];
      L.vivo = false; ponerOcc(L, false);
      for (let i = 0; i < L.w; i++) parts.push({ x: (cerca(L.x) + i) * 2 + 1, y: L.y * 4 + 2, vx: (Math.random() - .5) * 15, vy: 0, g: al.p(['∴', '∵', '.', ':', '░']), c: L.c, v: 2, m: 2, gr: 50 });
    }
    if (tEstado > 4) finCorrida(true);
    return;
  }
  if (congelado > 0) { congelado -= dt; return; }
  let esc = 1;
  if (tiene('reloj') && bolas.some(b => b.modo !== 'nido' && b.luz < luzMax() * .25)) esc = .55;
  const d = dt * esc;
  moverPaleta(dt);
  for (const k of Object.keys(efectos)) {
    if (k === 'red') continue;
    efectos[k] -= d;
    if (efectos[k] <= 0) { delete efectos[k]; if (EF[k]) msg(EF[k].n + ' se disipa', P.ov0); }
  }
  if (run.maldicion > 0) run.maldicion = Math.max(0, run.maldicion - d);
  if (paleta.mermaT > 0) { paleta.mermaT -= d; if (paleta.mermaT <= 0) paleta.merma = 0; }
  for (const L of activos) if (L.fl > 0) L.fl -= d;
  for (const e of M.est) if (e.fl > 0) e.fl -= d;
  pasoBolas(d);
  if (pantalla !== 'juego' || estado !== 'jugando') return;
  pasoMundo(d);
  pasoCapsulas(d);
  pasoProyectiles(d);
  pasoPolillas(d);
  for (let i = pendientes.length - 1; i >= 0; i--) {
    const p = pendientes[i]; p.t -= d;
    if (p.t <= 0) { pendientes.splice(i, 1); if (p.L.vivo) { p.L.hp = 0; romper(p.L, null, true); } }
  }
  tExplorar -= dt;
  if (tExplorar <= 0) { tExplorar = .15; explorar(); }
}
// El viento a la vista, en caché (se pide mucho al dibujar y lo usan las hebras), y las hebras de
// aire: puntos que nacen donde sopla y derivan con él.
let vientoVista = new Float32Array(VW * VH), tViento = 0, aire = [];
function calcViento() {
  for (let vr = 0; vr < VH; vr++) for (let vc = 0; vc < VW; vc++) vientoVista[vr * VW + vc] = vientoEn(cam.x + vc + .5, cam.y + vr + .5);
}
function vientoVistaEn(x, y) {   // en puntos del mundo; fuera de la vista lo calcula
  const vc = Math.floor(x / 2) - cam.x, vr = Math.floor(y / 4) - cam.y;
  return vc >= 0 && vc < VW && vr >= 0 && vr < VH ? vientoVista[vr * VW + vc] : vientoEn(x / 2, y / 4);
}
function pasoAire(dt) {
  for (let k = 0; k < 6 && aire.length < 50; k++) {
    const vc = Math.floor(Math.random() * VW), vr = Math.floor(Math.random() * VH), w = vientoVista[vr * VW + vc];
    if (Math.abs(w) < .05 || Math.random() > .25 + Math.abs(w) || solidoCel(cam.x + vc, cam.y + vr)) continue;
    aire.push({ x: (cam.x + vc) * 2 + Math.random() * 2, y: (cam.y + vr) * 4 + Math.random() * 4, t: 0, vida: 1.8 + Math.random() * 2, f: Math.random() * 6, tr: [], tt: 0, w });
  }
  for (const a of aire) {
    const w = vientoVistaEn(a.x, a.y);
    a.w = w; a.tt -= dt;
    if (a.tt <= 0) { a.tt = .04; a.tr.push(a.x, a.y); if (a.tr.length > 14) a.tr.splice(0, 2); }   // la estela: ~0,3 s
    a.x += (Math.sign(w) * (22 + 55 * Math.abs(w)) + Math.sin(a.t * 2 + a.f) * 3) * dt;   // aun el viento débil se ve correr
    a.y += Math.sin(a.t * 3.1 + a.f) * 4 * dt;
    a.t += dt;
    const vc = Math.floor(a.x / 2) - cam.x, vr = Math.floor(a.y / 4) - cam.y;
    if (a.t > a.vida || Math.abs(w) < .02 || solidoEn(a.x, a.y) || vc < -2 || vc > VW + 1 || vr < 0 || vr >= VH) a.fin = true;
  }
  aire = aire.filter(a => !a.fin);
}
function calcActivos() {
  marca++; activos = [];
  for (let vr = -1; vr <= VH; vr++) for (let vc = -1; vc <= VW; vc++) {
    const L = ladrilloEn(cam.x + vc, cam.y + vr);
    if (L && L._m !== marca) { L._m = marca; activos.push(L); }
  }
}
// lo que se ve: el mapa se revela, los lugares se anotan, las paredes se leen
function explorar() {
  const m = 1 + (S.mejoras.carto || 0) * 3;
  for (let r = Math.max(0, cam.y - m * 2); r < Math.min(HM, cam.y + VH + m * 2); r += 2) {
    for (let s = Math.floor(cam.x / 3) - m; s <= Math.floor((cam.x + VW) / 3) + m; s++) {
      const i = (r >> 1) * WS + mod(s, WS);
      if (!M.explorado[i]) { M.explorado[i] = 1; marcarExp(s * 3, r); }
    }
  }
  for (const e of M.est) {
    if (e.visto || (e.tipo === 'secreta' && !e.abierto)) continue;
    if (enVista(e.cx, e.cy)) {
      e.visto = true; run.vistos.push(e.id); run.hallados++; mini = null;
      descubrir('t:' + e.tipo);
      if (e.tipo !== 'inicio') msg(SALAS[e.tipo].g + ' ' + SALAS[e.tipo].n, P.sub0);
    }
  }
  for (const P_ of M.portales) if (!P_.visto && enVista(P_.x, P_.y)) { P_.visto = true; run.ptv.push(P_.i); mini = null; }
  // una chimenea se ve por cualquier parte: la boca en la losa o el corredor de abajo
  for (const p of M.pozos) {
    if (p.visto || mod(p.x0 + 13 - cam.x, WC) >= VW || cam.y > filaAnden(p.g + 1) || cam.y + VH <= galTop(p.g) + GH) continue;
    p.visto = true; run.pv.push(p.i); mini = null; descubrir('t:pozo');
  }
  for (const s_ of M.insc) {
    if (run.insc.includes(s_.k) || !enVista(s_.x, s_.y)) continue;
    run.insc.push(s_.k); msg('“' + s_.s + '”', P.lavender); descubrir('i:' + s_.k);
  }
  // la zona que está a la vista: su nombre en la cabecera; la primera vez, al códice
  const Zc = zonaEn(cam.x + 22, cam.y + 15);
  if (Zc !== zonaAct) {
    zonaAct = Zc; tRegion = reloj;
    if (!Zc.visto) { Zc.visto = true; run.zv.push(Zc.i); descubrir('f:' + Zc.tipo); }
    if (Zc.reg !== regionAct) { regionAct = Zc.reg; descubrir('b:' + Zc.reg); }
  }
  const p = pisoActual();
  if (p > run.pisoMax) { run.pisoMax = p; msg('piso ' + p + ' de ' + (GAL - 1), P.lavender); SON.puerta(); }
}
function pasoBolas(dt) {
  for (const b of bolas) {
    if (b.muerta) continue;
    if (b.fl > 0) b.fl -= dt;
    if (b.eco > 0) b.eco -= dt;
    if (b.modo === 'nido') {
      // en el nido: sigue a la plataforma y recupera la luz
      const w = anchoPaleta() * 2;
      b.pegada = Math.min(b.pegada, w - 1); b.x = paleta.wx + b.pegada; b.y = YPw() - 1.5;
      b.luz = Math.min(luzMax(), b.luz + luzMax() * dt / .8);
      continue;
    }
    const ref = (cam.x + 22) * 2, rx = ref + mod(b.x - ref + WC, 2 * WC) - WC;
    if (rx !== b.x) { b.x = rx; b.rastro = []; }
    if (b.cdPortal > 0) b.cdPortal -= dt;
    if (b.modo === 'vuelo') controlBola(b, dt); else caer(b, dt);
    if (b.muerta || b.modo === 'nido') continue;
    if (tiene('cometa') && b.modo === 'vuelo') {
      b.objT -= dt;
      if (b.objT <= 0) {
        b.objT = .25; let m = 1e9; b.obj = null;
        for (const L of activos) { if (!L.vivo || !cuenta(L)) continue; const dx = (cerca(L.x) + L.w / 2) * 2 - b.x, dy = L.y * 4 + 2 - b.y, d2 = dx * dx + dy * dy; if (d2 < m && d2 < 2500) { m = d2; b.obj = L; } }
      }
      if (b.obj && b.obj.vivo) {
        const dx = (cerca(b.obj.x) + b.obj.w / 2) * 2 - b.x, dy = b.obj.y * 4 + 2 - b.y, d = Math.hypot(dx, dy) || 1;
        b.vx += dx / d * 40 * dt; b.vy += dy / d * 40 * dt;
      }
    }
    const dist = Math.hypot(b.vx, b.vy) * dt, n = Math.max(1, Math.ceil(dist / .45)), h = dt / n;
    for (let q = 0; q < n; q++) { if (!pasoBola(b, h) || b.muerta || estado !== 'jugando') break; }
    if (pantalla !== 'juego' || estado === 'transicion') return;
    b.rastro.push(b.x, b.y); if (b.rastro.length > 16) b.rastro.splice(0, 2);
  }
  bolas = bolas.filter(b => !b.muerta);
}
function pasoMundo(dt) {
  if (run.jefe && bloqueo && !run.jefe.vencido) { run.jefe.t += dt; if (run.jefe.t >= run.jefe.crece) { run.jefe.t = 0; crecerLibro(); } }
  for (const L of activos) {
    if (!L.vivo) continue;
    if (L.t === 'dado') { L.cd -= dt; if (L.cd <= 0) { L.cd = .45; L.cara = (L.cara + 1) % 6; } }
    if (L.t === 'torreta' && L.y < paleta.fila && (L.sec === undefined || M.est[L.sec].abierto)) {
      L.cd -= dt;
      if (L.cd <= 0) {
        L.cd = (2.2 + Math.random() * 2) * (bloqueo ? .8 : 1) * (1 - .5 * peligroBola());   // lejos, más seguido
        const x = (cerca(L.x) + 1.5) * 2, y = (L.y + 1) * 4 + 1, p = pisoActual();
        const b = bola0(), blanco = b && b.modo !== 'nido' ? b.x : paleta.wx + anchoPaleta();   // apuntan a la bola si está afuera
        const apunta = p >= 2 ? clamp((blanco - x) / 3, -14, 14) : 0;
        balas.push({ x, y, vx: apunta, vy: 34 + p * 3 });
        L.fl = .12; tono(600, .06, 'square', .015, 300);
      }
    }
  }
  // los hrönir rotos vuelven mientras otro, cerca, los recuerde
  for (const L of M.brotes) {
    if (L.vivo || !(L.renace > 0)) continue;
    if (L.otro === undefined) L.otro = hronCerca(L);
    if (!L.otro) { L.renace = -1; continue; }
    L.renace -= dt;
    if (L.renace > 0) continue;
    const bola = bolas.some(b => Math.floor(b.y / 4) === L.y && Math.abs(difX(Math.floor(b.x / 2), L.x + 1)) <= 2);
    if (bola || !libreRango(L.x, L.x + L.w - 1, L.y)) { L.renace = .3; continue; }
    if (!hronCerca(L)) { L.renace = -1; continue; }
    L.vivo = true; L.hp = 1; L.fl = .25; ponerOcc(L, true); cambio(L);
  }
  if (M.brotes.some(L => L.vivo || !(L.renace > 0))) M.brotes = M.brotes.filter(L => !L.vivo && L.renace > 0);
}
function hronCerca(L) {
  for (let r = L.y - 8; r <= L.y + 8; r++) for (let c = L.x - 15; c <= L.x + 15; c++) {
    const B = ladrilloEn(c, r);
    if (B && B !== L && B.vivo && B.t === 'hron') return true;
  }
  return false;
}
// lo explorado, también en grueso: la carta del mundo entero y los trozos que ya se vieron
function marcarExp(c, r) {
  M.expG[Math.min(CARTA_NY - 1, Math.floor(r * CARTA_NY / HM)) * CARTA_NX + Math.floor(mod(c, WC) * CARTA_NX / WC)] = 1;
  M.expT[trozoDe(c, r)] = 1;
}
// las cápsulas caen; las recoge la bola al tocarlas, o el nido si le caen encima
function pasoCapsulas(dt) {
  const w = anchoPaleta() * 2, yp = YPw(), b = bola0();
  for (const c of caps) {
    c.y += c.vy * dt; c.x += vientoVistaEn(c.x, c.y) * 26 * dt;
    const bola = b && b.modo !== 'nido' && Math.abs(b.x - c.x) < 3 && Math.abs(b.y - c.y) < 4;
    const nido = c.y >= yp - 1 && c.y <= yp + 3 && c.x >= paleta.wx - 1 && c.x <= paleta.wx + w + 1;
    if (bola || nido) { c.fuera = true; aplicarEfecto(c.k); for (let q = 0; q < 8; q++) chispa(c.x, c.y, run.colApar[c.k]); }
    if (c.y > yp + 12) c.fuera = true;
  }
  caps = caps.filter(c => !c.fuera);
}
function aturdir(texto) {
  paleta.aturdida = .6; paleta.merma = Math.min(3, paleta.merma + 1); paleta.mermaT = 8;
  msg(texto, P.red); SON.golpe(); temblor = .2;
}
function pasoProyectiles(dt) {
  const w = anchoPaleta() * 2, yp = YPw(), b = bola0();
  for (const p of balas) {
    p.x += p.vx * dt; p.y += p.vy * dt;
    if (b && b.modo !== 'nido' && Math.abs(b.x - p.x) < 2 && Math.abs(b.y - p.y) < 3) { p.fuera = true; dano(b, 2.5, 'un ojo le acierta a la bola: pierde luz'); continue; }
    if (p.y >= yp && p.y <= yp + 4 && p.x >= paleta.wx - .5 && p.x <= paleta.wx + w + .5) { p.fuera = true; aturdir('un ojo te alcanza: el nido se aturde y se achica'); }
    if (p.y > yp + 12 || (solidoEn(p.x, p.y) && !enCelda(p.x, p.y))) p.fuera = true;
  }
  balas = balas.filter(p => !p.fuera);
  if (efectos.cdLaser > 0) efectos.cdLaser -= dt;
  for (const r of rayos) {
    r.y -= (r.chispa ? 200 : 140) * dt;
    const T = solidoEn(r.x, r.y);
    if (T) { r.fuera = true; golpear(T, null, 50); }
    for (const m of polillas) if (Math.abs(m.x - r.x) < 2.5 && Math.abs(m.y - r.y) < 4) { m.muerta = true; r.fuera = true; }
    if (r.y < cam.y * 4) r.fuera = true;
  }
  rayos = rayos.filter(r => !r.fuera);
}
function pasoPolillas(dt) {
  // vienen con la bola afuera: más mientras más lejos del nido y más tinta lleve (la tinta las
  // atrae); cerca de casa y con las manos vacías, no
  const piso = pisoActual(), p = peligroBola(), carga = run.botin || 0, b0 = bola0();
  if (!bloqueo && b0 && b0.modo === 'vuelo') {
    tPolilla -= dt * (1 + carga / 40);
    const tope = Math.floor(p * 4 + piso / 2 + Math.min(2, carga / 30));
    if (tPolilla <= 0 && polillas.length < tope) {
      tPolilla = 3 + (1 - p) * 12 + Math.random() * 4;
      const lado = al.i(0, 2);   // entran por un borde de la vista
      const x = lado === 0 ? cam.x * 2 : lado === 1 ? (cam.x + VW) * 2 : cam.x * 2 + Math.random() * VW * 2;
      const y = lado === 2 ? cam.y * 4 : cam.y * 4 + Math.random() * VH * 3;
      polillas.push({ x, y, t: Math.random() * 6, v: 9 + piso * 2.5 + p * 8 });
      descubrir('l:polilla');
    }
  }
  // van hacia la bola si está afuera; si no, hacia el nido
  const b = bola0(), fuera = b && b.modo !== 'nido';
  const tx = fuera ? b.x : paleta.wx + anchoPaleta(), ty = fuera ? b.y : YPw();
  for (const p of polillas) {
    const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy) || 1;
    p.t += dt;
    p.x += (dx / d * p.v + Math.sin(p.t * 3) * 14) * dt;
    p.y += (dy / d * p.v + Math.cos(p.t * 2.3) * 6) * dt;
    if (fuera && Math.abs(b.x - p.x) < 2.6 && Math.abs(b.y - p.y) < 3.2) {
      // a toda velocidad la bola la mata sin costo; despacio, la polilla alcanza a comer luz
      p.muerta = true; ganarTinta(1);
      for (let q = 0; q < 10; q++) chispa(p.x, p.y, P.peach);
      if (Math.hypot(b.vx, b.vy) < MATA_POLILLA) dano(b, 2, 'una polilla le come luz a la bola'); else SON.golpe();
    }
    if (!p.muerta && p.y >= ty - 2 && p.y <= ty + 3 && p.x >= paleta.wx - 1 && p.x <= paleta.wx + anchoPaleta() * 2 + 1) {
      p.muerta = true; aturdir('una polilla se come un pedazo del nido');
    }
    if (p.y > YPw() + 16) p.muerta = true;
  }
  polillas = polillas.filter(p => !p.muerta);
}
function pasoParticulas(dt) {
  for (const p of parts) {
    if (p.gr > 0 && p.g) p.vx += vientoVistaEn(p.x, p.y) * 70 * dt;   // los pedazos que caen, también se los lleva el viento
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.gr || 0) * dt; p.v -= dt;
  }
  parts = parts.filter(p => p.v > 0);
  if (parts.length > 500) parts.splice(0, parts.length - 500);
  for (const t of textos) t.t += dt;
  textos = textos.filter(t => t.t < 1.4);
}
function pasoLluvia(dt) {
  if (!lluvia.length || lluvia.length !== COLS) {
    lluvia.length = 0;
    for (let x = 0; x < COLS; x++) lluvia.push({ y: Math.random() * -40, v: 4 + Math.random() * 10, l: 4 + Math.floor(Math.random() * 12), s: al.i(0, 9999) });
  }
  for (const c of lluvia) { c.y += c.v * dt; if (c.y - c.l > ROWS) { c.y = -Math.random() * 20; c.v = 4 + Math.random() * 10; c.s = al.i(0, 9999); } }
}
