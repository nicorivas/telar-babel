// El nido (la plataforma) y la cámara. El nido es la casa: anda de lado por el andén de cada piso
// y sube solo por las chimeneas, por tramos, con la bola en él. Cuando la bola sale, se queda donde
// está; si la bola cae sin luz, el control vuelve al nido para recibirla. La cámara sigue a la
// bola afuera y al nido con la bola en él.
'use strict';

// ═══════════════════════════════════════════════════════════ el nido y la cámara
// la velocidad del nido de lado, en puntos por segundo: arranca lento y acelera en NIDO_RAMPA s
const NIDO_VEL = 30, NIDO_VEL_MAX = 65, NIDO_RAMPA = .3;
function anchoPaleta() {
  const w = 7 + (S.mejoras.ancha || 0) + (tiene('ancla') ? 2 : 0) + (efectos.ancha > 0 ? 4 : 0) - (efectos.estrecha > 0 ? 3 : 0) - paleta.merma;
  return clamp(w, 3, 20);
}
const bola0 = () => bolas[0];
const enNido = () => !!bolas[0] && bolas[0].modo === 'nido';
// las flechas manejan el nido con la bola en él, o mientras la bola cae sin luz
const manejaNido = () => !bolas[0] || bolas[0].modo !== 'vuelo';

const colsNido = () => { const w2 = anchoPaleta() * 2; return [Math.floor(paleta.wx / 2), Math.floor((paleta.wx + w2 - .001) / 2)]; };
// la chimenea en la que está el nido (por su centro), si va subiendo por una
function chimeneaDe(f, cc) {
  const gUp = enLosa(f) ? galDe(f) : galDe(f) - 1;
  return M.pozos.find(p => p.g === gUp && mod(cc - p.x0, WC) < p.w) || null;
}
// mover el nido de lado, sin atravesar roca ni ladrillos de su fila; subiendo por una chimenea, sin
// salir de ella (por los huecos de la baranda solo pasa la bola)
function empujarX(dx) {
  const w2 = anchoPaleta() * 2, row = paleta.fila, s = Math.sign(dx);
  const ch = bloqueo || esAnden(row) ? null : chimeneaDe(row, Math.floor((paleta.wx + w2 / 2) / 2));
  let rest = Math.abs(dx);
  while (rest > 1e-6) {
    const p = Math.min(.5, rest), nx = paleta.wx + s * p;
    const borde = s > 0 ? Math.floor((nx + w2 - .001) / 2) : Math.floor(nx / 2);
    if (paraPaleta(borde, row)) break;
    if (bloqueo && (nx < cam.x * 2 || nx + w2 > (cam.x + VW) * 2)) break;
    if (ch && mod(borde - ch.x0, WC) >= ch.w) break;
    paleta.wx = nx; rest -= p;
  }
}
// subir el nido una fila: dentro de una chimenea, y que quepa. El nido no baja nunca.
function subirNido() {
  if (bloqueo) return false;
  const nf = paleta.fila - 1, [c0, c1] = colsNido();
  if (nf - FP < 0 || !pozoSobre(c0, c1, paleta.fila)) return false;
  for (let c = c0; c <= c1; c++) if (paraPaleta(c, nf)) return false;
  paleta.fila = nf;
  revisarJefe();
  return true;
}
// La cámara sigue a la bola cuando está afuera y al nido cuando la bola está en él, de a poco.
// Nunca muestra lo que hay bajo el nido: de ahí para abajo es oscuridad.
function seguirCamara() {
  if (bloqueo) return;
  const b = bola0(), fuera = b && b.modo !== 'nido';
  const tx = fuera ? b.x / 2 : (paleta.wx + anchoPaleta()) / 2, sx = tx - cam.x;
  if (sx < 15) cam.x -= Math.min(2, Math.ceil(15 - sx));
  else if (sx > 30) cam.x += Math.min(2, Math.ceil(sx - 30));
  let ty = paleta.fila - FP;
  if (fuera) { const by = b.y / 4 - cam.y; ty = by < 9 ? cam.y - Math.ceil(9 - by) : by > 22 ? cam.y + Math.ceil(by - 22) : cam.y; }
  ty = clamp(ty, 0, paleta.fila - FP);
  if (ty !== cam.y) cam.y += clamp(ty - cam.y, -2, 2);
  reanclar();
}
// las coordenadas de lo que se mueve viven cerca de la cámara; cuando la cámara da la vuelta al
// anillo, todo se corre una vuelta entera (180 celdas) y nada nota la costura
function reanclar() {
  if (cam.x >= 0 && cam.x < WC) return;
  const k = -Math.floor(cam.x / WC) * WC, kd = k * 2;   // las vueltas que hagan falta, de una vez
  cam.x += k; paleta.wx += kd;
  if (bloqueo) bloqueo.x += k;
  for (const b of bolas) { b.x += kd; for (let i = 0; i < b.rastro.length; i += 2) b.rastro[i] += kd; }
  for (const a of [caps, balas, rayos, parts, polillas]) for (const o of a) o.x += kd;
  for (const a of aire) { a.x += kd; for (let i = 0; i < a.tr.length; i += 2) a.tr[i] += kd; }
  for (const t of textos) t.x += k;
}
function moverPaleta(dt) {
  const w2 = anchoPaleta() * 2, antes = paleta.wx;
  if (DEBUG && PARAMS.auto === '1') piloto(dt);
  if (paleta.aturdida > 0) paleta.aturdida -= dt;
  else if (manejaNido()) {
    let dir = ((teclas.ArrowRight || teclas.d || teclas.D) ? 1 : 0) - ((teclas.ArrowLeft || teclas.a || teclas.A) ? 1 : 0);
    if (efectos.espejismo > 0) dir = -dir;
    const lenta = paleta.subida ? .35 : 1;   // subiendo, el nido apenas se mueve de lado
    if (dir) { paleta.tk += dt; empujarX(dir * (NIDO_VEL + Math.min(1, paleta.tk / NIDO_RAMPA) * (NIDO_VEL_MAX - NIDO_VEL)) * dt * lenta); }
    else {
      paleta.tk = 0;
      if (autoObj !== null) { const max = NIDO_VEL_MAX * dt * lenta; empujarX(clamp(autoObj - w2 / 2 - paleta.wx, -max, max)); }
    }
    if (enNido() && !paleta.subida && (teclas.ArrowUp || teclas.w || teclas.W || autoSube)) pedirSubida();
  }
  if (paleta.subida) avanzarSubida(dt);
  seguirCamara();
  paleta.v = paleta.v * .6 + ((paleta.wx - antes) / dt) * .4;
  if (paleta.flash > 0) paleta.flash -= dt;
}
// subir es un tramo de tres filas que tarda; solo con la bola en el nido, y solo por una chimenea
function pedirSubida() {
  if (paleta.subida || bloqueo || !enNido()) return false;
  const [c0, c1] = colsNido(), fila = paleta.fila - 1;
  if (!pozoSobre(c0, c1, paleta.fila)) {
    if (reloj - paleta.tTapa > 1.5) {
      paleta.tTapa = reloj; SON.nada();
      msg(chimeneaDe(paleta.fila, Math.floor((c0 + c1) / 2)) ? 'el nido no cabe entero en la chimenea: centralo' : 'aquí no se sube: el nido sube solo por las chimeneas ⇡', P.ov1);
    }
    return false;
  }
  for (let c = c0; c <= c1; c++) {
    if (paraPaleta(c, fila)) {
      if (reloj - paleta.tTapa > 1.5) { paleta.tTapa = reloj; msg('algo tapa la subida: sal a romperlo, o muévete', P.ov1); SON.nada(); }
      return false;
    }
  }
  paleta.subida = { t: 0, filas: 0 };
  tono(110, .3, 'triangle', .025, 165);
  return true;
}
function avanzarSubida(dt) {
  const s = paleta.subida;
  s.t += dt;
  while (s.filas < TRAMO.length && s.t >= TRAMO[s.filas]) {
    if (!subirNido()) { paleta.subida = null; if (!esAnden(paleta.fila)) SON.muro(); return; }
    s.filas++;
    tono(220 * Math.pow(1.26, s.filas), .07, 'triangle', .025);
  }
  if (s.filas >= TRAMO.length) paleta.subida = null;
}
// El piloto de depuración. En vuelo va al ladrillo más cercano mientras le queda más de la mitad
// de la luz, y después vuelve a casa; si la bola cae, lleva el nido debajo; en el nido, espera la
// recarga, sube hasta tener ladrillos cerca y lanza.
function piloto(dt) {
  autoObj = null; autoDir = null; autoSube = false;
  const b = bola0(); if (!b) return;
  if (b.modo === 'caida') { autoObj = b.x + b.vx * .4; return; }
  if (b.modo === 'vuelo') {
    // vuelve a casa con poca luz, con botín, o si lleva 4 s sin romper nada
    if (run.rotos !== autoRotos) { autoRotos = run.rotos; autoSinRomper = 0; } else autoSinRomper += dt;
    if (autoSinRomper > 8) { autoSinRomper = 0; aterrizar(b, paleta.wx + anchoPaleta()); return; }   // trampa del piloto: si se atasca, vuelve
    let tx = paleta.wx + anchoPaleta(), ty = b.y > YPw() - 3 ? YPw() - 12 : YPw() + 4;   // a casa: por encima, y después a posarse
    if (b.luz > luzMax() * .5 && autoSinRomper < 4 && (run.botin || 0) < 15) {
      let m = 1e9;
      for (const L of activos) { if (!L.vivo || !cuenta(L)) continue; const dx = (cerca(L.x) + 1.5) * 2 - b.x, dy = L.y * 4 + 2 - b.y, d2 = dx * dx + dy * dy; if (d2 < m) { m = d2; tx = b.x + dx; ty = b.y + dy; } }
    }
    const dx = tx - b.x, dy = ty - b.y;
    autoDir = [Math.abs(dx) > 3 ? Math.sign(dx) : 0, Math.abs(dy) > 3 ? Math.sign(dy) : 0];
    return;
  }
  autoSinRomper = 0;
  const f = paleta.fila, g = galDe(f), [c0, c1] = colsNido();
  if (g !== autoPiso) { autoPiso = g; autoPisoT = 0; autoMeta = null; }
  autoPisoT += dt;
  if (autoMeta && !pozoSobre(c0, c1, f)) {   // camino a la chimenea; si algo lo tapa, la bola lo rompe
    autoObj = paleta.wx + anchoPaleta() + difX(autoMeta.x0 + autoMeta.w / 2, (paleta.wx + anchoPaleta()) / 2) * 2;
    if (Math.abs(paleta.v) < 1) autoQuieto += dt; else autoQuieto = 0;
    if (autoQuieto > 1 && b.luz >= luzMax() * .95) { autoQuieto = 0; lanzar(); }
    return;
  }
  autoT -= dt;
  if (autoT > 0) return;
  autoT = .05;
  if (b.luz < luzMax() * .95 || paleta.subida) return;
  if (pozoSobre(c0, c1, f)) { if (!pedirSubida()) lanzar(); return; }
  // en el andén: un rato rompiendo lo de arriba; después, a la chimenea más cercana
  if (autoPisoT < 25 && activos.some(L => cuenta(L) && L.y >= f - 12 && L.y < f)) { lanzar(); return; }
  const cc = (c0 + c1) / 2;
  autoMeta = M.pozos.filter(p => p.g === g - 1).sort((a, b_) => Math.abs(difX(a.x0 + 13, cc)) - Math.abs(difX(b_.x0 + 13, cc)))[0] || null;
  if (!autoMeta) lanzar();
}
let autoPiso = -1, autoPisoT = 0, autoMeta = null, autoQuieto = 0;
// El modo observador: el juego queda congelado (nada te toca) y la vista se suelta; las flechas
// la mueven por todo el mundo, sin chocar, también hacia abajo (⇧ más rápido). Muestra lo oculto,
// pero no cuenta como explorar: no revela la carta de la lectura ni da descubrimientos.
let observador = null;
const observando = () => estado === 'observar';
function alternarObservador() {
  if (observador) {
    cam.x = observador.x0; cam.y = observador.y0; estado = observador.estado; observador = null; mini = null;
    reanclar();
    msg('vuelves al nido', P.ov1);
    return;
  }
  if (estado !== 'jugando' && estado !== 'pausa') return;
  observador = { x0: cam.x, y0: cam.y, estado: estado, fx: cam.x, fy: cam.y };
  estado = 'observar'; mini = null;
  msg('◎ observador: las flechas mueven la vista, ⇧ más rápido. nada te toca. o: volver', P.lavender);
}
function moverObservador(dt) {
  const dx = ((teclas.ArrowRight || teclas.d || teclas.D) ? 1 : 0) - ((teclas.ArrowLeft || teclas.a || teclas.A) ? 1 : 0);
  const dy = ((teclas.ArrowDown || teclas.s || teclas.S) ? 1 : 0) - ((teclas.ArrowUp || teclas.w || teclas.W) ? 1 : 0);
  const v = (teclas.Shift ? 240 : 60) * dt;
  observador.fx += dx * v; observador.fy = clamp(observador.fy + dy * v * .6, 0, HM - VH);
  cam.x = Math.round(observador.fx); cam.y = Math.round(observador.fy);
  const antes = cam.x; reanclar();
  if (cam.x !== antes) { observador.fx += cam.x - antes; observador.x0 += cam.x - antes; }   // la vuelta al anillo
}
function revisarJefe() {
  if (bloqueo || !M.jefe || run.jefe || galDe(paleta.fila) !== 0) return;
  const c = Math.floor((paleta.wx + anchoPaleta()) / 2);
  if (Math.abs(difX(c, M.jefe.X + 22)) <= 21) iniciarJefe();
}
