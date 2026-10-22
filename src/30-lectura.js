// El estado del juego y la lectura (una corrida): empezar, retomar, guardar, terminar.
'use strict';

// ═══════════════════════════════════════════════════════════ estado
let pantalla = 'titulo', reloj = 0, foco = document.hasFocus();
let run = null, estado = 'jugando', tEstado = 0;
const cam = { x: 0, y: 0 };
let bloqueo = null;
let bolas = [], caps = [], balas = [], rayos = [], parts = [], textos = [], pendientes = [], polillas = [];
let activos = [], marca = 0;
// el nido: su columna (en puntos) y su fila en el mundo; la cámara lo sigue, pero es otra cosa
const paleta = { wx: 0, fila: 0, v: 0, tk: 0, aturdida: 0, flash: 0, merma: 0, mermaT: 0, subida: null, tTapa: 0 };
// subir es un compromiso: cada tramo son tres filas en 0,8 s, con una preparación antes de la primera
const TRAMO = [.3, .55, .8], TRAMO_DUR = TRAMO[TRAMO.length - 1];
let efectos = {};
let racha = 0, temblor = 0, congelado = 0, panelTab = false, golpesVida = 0, rebotoVida = false;
let regionAct = '', zonaAct = null, tRegion = -9, tExplorar = 0, tPolilla = 8, autoT = 0, autoObj = null, autoDir = null, autoSube = false, autoRotos = 0, autoSinRomper = 0;
let mensajes = [];
let menuSel = 0, codCat = 0, codScroll = 0, mejSel = 0, confirmar = '', tallerSel = 0;
let resumen = null, mini = null;
const teclas = {};
const lluvia = [];

function msg(s, c) { mensajes.push({ s, t0: reloj, c: c || P.sub1 }); if (mensajes.length > 6) mensajes.shift(); }
const tiene = (k) => run && run.reliquias.includes(k);
const pisoActual = () => pisoDe(paleta.fila);   // el piso es donde está el nido
const YPw = () => paleta.fila * 4;
const centroRef = () => cam.x + Math.floor(VW / 2);
const cerca = (c) => centroRef() + difX(c, centroRef());          // la columna más cercana a la lámpara
const enVista = (c, r) => mod(c - cam.x, WC) < VW && r >= cam.y && r < cam.y + VH;

function descubrir(id) {
  if (S.codice[id]) return;
  S.codice[id] = new Date().toISOString().slice(0, 10);
  if (run) run.desc.push(id);
  msg('✦ nuevo en el códice: ' + (NOMBRE_CODICE[id] || id), P.mauve);
}
// lo que cambia de un ladrillo del mundo se anota por su celda: al retomar, el trozo se genera igual
// y se le vuelve a aplicar
function cambio(L) { if (!L.din && run && L.k !== undefined) run.cambios[L.k] = L.vivo ? L.hp : 0; }

// ═══════════════════════════════════════════════════════════ la lectura (una corrida)
function semillaNueva() { return Math.floor(Math.random() * SEMILLAS); }
function semillaDelDia() { const d = new Date(); return hash(d.getFullYear(), d.getMonth() + 1, d.getDate(), 314) % SEMILLAS; }
function nuevaCorrida(seed, diaria) {
  const Mj = S.mejoras;
  run = {
    v: 5, seed, nombre: semillaTexto(seed), diaria: !!diaria, vidas: 3 + (Mj.bola || 0), max: 5 + (Mj.bola || 0),
    tinta: 15 * (Mj.tinta || 0), reliquias: [], ident: {}, apar: {}, colApar: {}, tier: 1 + (Mj.reliq || 0),
    cambios: {}, vistos: [], abiertos: [], insc: [], hallados: 0, pisoMax: 0, elites: 0, desc: [], palabras: [],
    maldicion: 0, segunda: !!Mj.segunda, rotos: 0, polvora: 0, jefe: null, fin: false, botin: 0, taller: {},
    usados: [], zv: [], pv: [], ptv: [],
  };
  const r = rnd(hash(seed, 99));
  const ap = r.mez(APARIENCIAS.slice()), cols = r.mez(ACENTOS.slice());
  EFECTOS.forEach((e, i) => { run.apar[e.k] = ap[i]; run.colApar[e.k] = P[cols[i % cols.length]]; });
  for (let i = 0; i < (Mj.catalogo || 0); i++) {
    const no = EFECTOS.filter(e => !run.ident[e.k]);
    if (no.length) run.ident[r.p(no).k] = true;
  }
  generarMundo(run);
  if (Mj.inicio) { const x = r.p(poolTier(1)); ganarReliquia(x.k, true); }
  S.stats.corridas++;
  mensajes = []; bloqueo = null;
  const ini = M.inicio;
  paleta.fila = ini.an; cam.y = paleta.fila - FP; cam.x = ini.cx - 22;
  paleta.wx = (ini.cx - Math.floor(anchoPaleta() / 2)) * 2;
  reanclar();
  // la primera chimenea se conoce desde el principio: el ⇡ del borde dice hacia dónde ir
  const p0 = M.pozos.filter(p => p.g === GAL - 2).sort((a, b) => Math.abs(difX(a.x0 + 13, ini.cx)) - Math.abs(difX(b.x0 + 13, ini.cx)))[0];
  if (p0) { p0.visto = true; run.pv.push(p0.i); }
  msg('lectura ' + run.nombre + (diaria ? ' · la del día' : ''), P.lavender);
  pantalla = 'juego';
  arrancar();
}
// retomar no genera el mundo entero: arma el plan, anota lo que ya pasó, y cada trozo lo aplica
// cuando se genera (22-trozos.js)
function continuar() {
  run = S.corrida; S.corrida = null;
  for (const k of ['usados', 'zv', 'pv', 'ptv', 'vistos', 'abiertos']) run[k] = run[k] || [];
  generarMundo(run);
  for (const n of run.nuevos || []) { const k = trozoDe(n.x, n.y); (M.pend[k] || (M.pend[k] = [])).push(n); }
  delete run.nuevos;
  run.tinta += run.botin || 0; run.botin = 0;   // lo que la bola llevaba al guardar, llega a casa
  if (run.explorado) { desRle(run.explorado, M.explorado); delete run.explorado; rehacerExpG(); }
  for (const id of run.abiertos) if (M.est[id]) M.est[id].abierto = true;
  for (const id of run.vistos) if (M.est[id]) M.est[id].visto = true;
  for (const id of run.usados) if (M.est[id]) M.est[id].usado = true;
  for (const id of run.zv) if (M.zonas[id]) M.zonas[id].visto = true;
  for (const id of run.pv) if (M.pozos[id]) M.pozos[id].visto = true;
  for (const id of run.ptv) if (M.portales[id]) M.portales[id].visto = true;
  cam.x = run.cam.x; cam.y = run.cam.y; paleta.wx = run.wx; paleta.fila = run.fila || cam.y + FP; bloqueo = run.bloqueo || null;
  cam.y = Math.min(cam.y, paleta.fila - FP);
  mensajes = [];
  pantalla = 'juego';
  arrancar(); estado = 'pausa';
  msg('retomas la lectura ' + run.nombre, P.lavender);
}
function arrancar() {
  limpiar_(); nuevaBola(); mini = null;
  estado = 'transicion'; tEstado = 0; regionAct = '';
  explorar();
  guardar(true);
}
function limpiar_() {
  paleta.subida = null;
  bolas = []; caps = []; balas = []; rayos = []; parts = []; textos = []; pendientes = []; polillas = []; aire = [];
  const red = efectos.red; efectos = {}; if (red) efectos.red = red;
  paleta.merma = 0; paleta.aturdida = 0; racha = 0;
}
function instantanea() {
  for (const L of M.din) if (!L.vivo) M.din.delete(L);
  const nuevos = [...M.din].map(L => { const o = Object.assign({}, L); delete o.i; delete o._m; return o; });
  return Object.assign({}, run, { cam: { x: cam.x, y: cam.y }, wx: paleta.wx, fila: paleta.fila, bloqueo, nuevos, explorado: rle(M.explorado) });
}
// lo explorado, en tramos: un mundo grande es casi todo cero, y así se guarda en poco
function rle(a) {
  const out = []; let v = 0, n = 0;
  for (let i = 0; i < a.length; i++) { if (a[i] === v) n++; else { out.push(n.toString(36)); v ^= 1; n = 1; } }
  out.push(n.toString(36));
  return out.join(',');
}
function desRle(s, a) { let i = 0, v = 0; for (const p of s.split(',')) { const n = parseInt(p, 36); if (v) a.fill(1, i, i + n); i += n; v ^= 1; } }
// la carta del mundo entero y los trozos vistos salen de lo explorado
function rehacerExpG() {
  for (let i = 0; i < M.explorado.length; i++) if (M.explorado[i]) marcarExp((i % WS) * 3, Math.floor(i / WS) * 2);
}
function nuevaBola() {
  const w = anchoPaleta() * 2;
  bolas = [{ modo: 'nido', luz: luzMax(), x: paleta.wx + w / 2, y: YPw() - 1.5, vx: 0, vy: 0, pegada: w / 2, sinPaleta: 0, rastro: [], ultCel: -1, cdPortal: 0, eco: 0, arde: false, quieta: 0, fl: 0, empuja: false, obj: null, objT: 0 }];
}
function ganarReliquia(k, silencio) {
  if (run.reliquias.includes(k)) return false;
  run.reliquias.push(k);
  if (k === 'cruz') { run.max++; run.vidas++; }
  if (k === 'ojo') mini = null;
  descubrir('r:' + k);
  if (!silencio) { msg(REL[k].g + ' ' + REL[k].n + ': ' + REL[k].d, P.mauve); SON.bueno(); }
  return true;
}
// una reliquia que ya tienes se cambia por otra del mismo nivel
function darReliquia(k) {
  if (!run.reliquias.includes(k)) return ganarReliquia(k);
  const otra = al.p(poolTier(3).filter(x => !run.reliquias.includes(x.k)));
  if (otra) { msg('ya tenías ' + REL[k].n + ': te toca ' + otra.n, P.ov1); return ganarReliquia(otra.k); }
  ganarTinta(25); msg('ya tienes todas: +25¶', P.yellow); return false;
}
// la tinta que se gana con la bola afuera viaja en ella (el botín): cuenta solo al volver al nido
const enViaje = () => !!bolas[0] && bolas[0].modo !== 'nido';
const tintaTotal = () => run.tinta + (run.botin || 0);
function pagar(n) {
  if (tintaTotal() < n) return false;
  const delBotin = Math.min(run.botin || 0, n);
  run.botin -= delBotin; run.tinta -= n - delBotin;
  return true;
}
function ganarTinta(n, c, r) {
  if (tiene('usura')) n = Math.ceil(n * 1.5);
  if (enViaje()) run.botin = (run.botin || 0) + n; else run.tinta += n;
  if (n >= 4 && c !== undefined) textos.push({ s: '+' + n + '¶', x: cerca(c), y: r, t: 0, c: P.yellow });
}
function foliosDe(victoria) {
  const p = [
    ['pisos subidos', run.pisoMax * 6],
    ['lugares hallados', run.hallados],
    ['bóvedas', run.elites * 4],
    ['palabras', run.palabras.length * 5],
    ['descubrimientos', run.desc.length * 3],
  ];
  if (victoria) p.push(['el libro de arena', 40]);
  if (run.diaria) p.push(['la del día', 5]);
  return p;
}
function finCorrida(victoria) {
  const partes = foliosDe(victoria);
  const total = partes.reduce((a, x) => a + x[1], 0);
  S.folios += total; S.total += total;
  S.stats.mejor = Math.max(S.stats.mejor, run.pisoMax);
  if (victoria) S.stats.victorias++;
  resumen = { victoria, partes, total, piso: pisoActual(), nombre: run.nombre, region: BIOMAS[regionAct || 'biblioteca'].n, t0: reloj, reliquias: run.reliquias.slice() };
  S.ultima = { fecha: new Date().toISOString().slice(0, 16), piso: run.pisoMax, folios: total, victoria };
  run.fin = true; run = null;
  guardar(true);
  pantalla = 'fin'; menuSel = 0;
}
