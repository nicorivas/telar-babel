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
let regionAct = '', tRegion = -9, tExplorar = 0, tPolilla = 8, autoT = 0, autoObj = null, autoDir = null, autoSube = false, autoRotos = 0, autoSinRomper = 0;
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
function cambio(L) { if (!L.din && run) run.cambios[L.i] = L.vivo ? L.hp : 0; }

// ═══════════════════════════════════════════════════════════ la lectura (una corrida)
function semillaNueva() { return Math.floor(Math.random() * SEMILLAS); }
function semillaDelDia() { const d = new Date(); return hash(d.getFullYear(), d.getMonth() + 1, d.getDate(), 314) % SEMILLAS; }
function nuevaCorrida(seed, diaria) {
  const Mj = S.mejoras;
  run = {
    v: 4, seed, nombre: semillaTexto(seed), diaria: !!diaria, vidas: 3 + (Mj.bola || 0), max: 5 + (Mj.bola || 0),
    tinta: 15 * (Mj.tinta || 0), reliquias: [], ident: {}, apar: {}, colApar: {}, tier: 1 + (Mj.reliq || 0),
    cambios: {}, vistos: [], abiertos: [], insc: [], hallados: 0, pisoMax: 0, elites: 0, desc: [], palabras: [],
    maldicion: 0, segunda: !!Mj.segunda, rotos: 0, polvora: 0, jefe: null, fin: false, botin: 0, taller: {},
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
  paleta.fila = ini.top + 19; cam.y = paleta.fila - FP; cam.x = ini.cx - 22;
  paleta.wx = (ini.cx - Math.floor(anchoPaleta() / 2)) * 2;
  msg('lectura ' + run.nombre + (diaria ? ' · la del día' : ''), P.lavender);
  pantalla = 'juego';
  arrancar();
}
function continuar() {
  run = S.corrida; S.corrida = null;
  generarMundo(run);
  for (const [i, hp] of Object.entries(run.cambios)) {
    const L = M.B[i]; if (!L) continue;
    if (L.vivo) ponerOcc(L, false);
    L.vivo = hp > 0; if (hp > 0) { L.hp = hp; ponerOcc(L, true); }
  }
  for (const n of run.nuevos || []) agregar(Object.assign({}, n), true);
  delete run.nuevos;
  run.tinta += run.botin || 0; run.botin = 0;   // lo que la bola llevaba al guardar, llega a casa
  if (run.explorado) { const b = atob(run.explorado); for (let i = 0; i < M.explorado.length; i++) M.explorado[i] = (b.charCodeAt(i >> 3) >> (i & 7)) & 1; delete run.explorado; }
  for (const id of run.abiertos) abrirGabinete(M.est[id], true);
  for (const id of run.vistos) if (M.est[id]) M.est[id].visto = true;
  M.deco = M.deco.filter(d => d.de === undefined || M.B[d.de].vivo);
  const usados = new Set(M.est.filter(e => (e.tipo === 'misterio' || e.tipo === 'descanso') && !M.B.some(B => B.vivo && B.grupo === e.id)).map(e => e.id));
  M.deco = M.deco.filter(d => !usados.has(d.grupo));
  cam.x = run.cam.x; cam.y = run.cam.y; paleta.wx = run.wx; paleta.fila = run.fila || cam.y + FP; bloqueo = run.bloqueo || null;
  cam.y = Math.min(cam.y, paleta.fila - FP);
  if (bloqueo) M.deco = M.deco.filter(d => d.grupo !== 'jefe');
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
  const bits = new Uint8Array(Math.ceil(M.explorado.length / 8));
  for (let i = 0; i < M.explorado.length; i++) if (M.explorado[i]) bits[i >> 3] |= 1 << (i & 7);
  let b = ''; for (let i = 0; i < bits.length; i++) b += String.fromCharCode(bits[i]);
  const nuevos = M.B.filter(L => L.din && L.vivo).map(L => { const o = Object.assign({}, L); delete o.i; delete o._m; return o; });
  return Object.assign({}, run, { cam: { x: cam.x, y: cam.y }, wx: paleta.wx, fila: paleta.fila, bloqueo, nuevos, explorado: btoa(b) });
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
