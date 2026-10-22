// El bucle: arranca todo. Va último porque usa lo que definen los demás archivos.
'use strict';

// ═══════════════════════════════════════════════════════════ el bucle
// una lectura guardada por la versión de salas (v1) no se puede retomar en el mundo abierto
if (S.corrida && S.corrida.v !== 5) S.corrida = null;   // las de versiones anteriores (otro mundo) no se pueden retomar
const _guardar = guardar;
guardar = function (ya) { if (run && !run.fin && M) { const r = run; run = instantanea(); _guardar(ya); run = r; } else _guardar(ya); };
if (DEBUG) { window.__errs = []; window.addEventListener('error', (e) => window.__errs.push(String(e.message) + ' @' + e.lineno)); }
medir();
let ultimo = performance.now(), acum = 0;
const DT = 1 / 120;
function cuadro(t) {
  requestAnimationFrame(cuadro);
  const turbo = DEBUG ? (+PARAMS.turbo || 1) : 1;
  const d = Math.min(.1, (t - ultimo) / 1000); ultimo = t; acum += d * turbo;
  while (acum >= DT) { paso(DT); acum -= DT; }
  if (pantalla === 'juego' && run && M) adelantar();   // un trozo por cuadro, alrededor de la luz
  dibujar();
  fpsN++; fpsT += d;
  if (fpsT >= 1) { fps = fpsN; fpsN = 0; fpsT = 0; if (fps < 30 && S.brillo) { lento++; if (lento >= 3) { S.brillo = false; msg('brillo apagado: la máquina no daba', P.ov1); } } else lento = 0; }
}
requestAnimationFrame(cuadro);
if (DEBUG) window.babel = {
  get S() { return S; }, get run() { return run; }, get M() { return M; }, get cam() { return cam; }, get estado() { return estado; }, set estado(v) { estado = v; },
  get pantalla() { return pantalla; }, get menuSel() { return menuSel; }, set menuSel(v) { menuSel = v; }, get bolas() { return bolas; }, get paleta() { return paleta; },
  get activos() { return activos; }, nuevaCorrida, irA, irZona, subirNido, lanzar, bola0, luzMax, ganarTinta, tecla: (k) => tecla({ key: k, preventDefault() {} }),
  get observador() { return observador; }, get zona() { return zonaAct; },
};
