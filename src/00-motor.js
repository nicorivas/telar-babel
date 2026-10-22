// El motor: parámetros, memoria, paleta de colores, azar con semilla, sonido y la grilla
// de celdas con sus puntos braille. No sabe nada del juego.
'use strict';

// ═══════════════════════════════════════════════════════════ parámetros y memoria
const LZ = window.lienzo || {};
const PARAMS = LZ.params || Object.fromEntries(new URLSearchParams(location.search));
const FUENTE = PARAMS.fuente || 'Menlo, "SF Mono", "JetBrains Mono", "DejaVu Sans Mono", Consolas, monospace';
const FONDO = PARAMS.fondo || '#11111b';
const DEBUG = PARAMS.debug === '1';
document.body.style.background = FONDO;

// ═══════════════════════════════════════════════════════════ paleta (catppuccin mocha)
const P = {
  rosewater: '#f5e0dc', flamingo: '#f2cdcd', pink: '#f5c2e7', mauve: '#cba6f7', red: '#f38ba8',
  maroon: '#eba0ac', peach: '#fab387', yellow: '#f9e2af', green: '#a6e3a1', teal: '#94e2d5',
  sky: '#89dceb', sapphire: '#74c7ec', blue: '#89b4fa', lavender: '#b4befe', text: '#cdd6f4',
  sub1: '#bac2de', sub0: '#a6adc8', ov2: '#9399b2', ov1: '#7f849c', ov0: '#6c7086',
  s2: '#585b70', s1: '#45475a', s0: '#313244', base: '#1e1e2e', mantle: '#181825', crust: '#11111b',
};
const ACENTOS = ['rosewater', 'flamingo', 'pink', 'mauve', 'red', 'maroon', 'peach', 'yellow', 'green', 'teal', 'sky', 'sapphire', 'blue', 'lavender'];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const rgbC = new Map();
function rgb(c) {
  const h = P[c] || c;
  let v = rgbC.get(h);
  if (!v) { v = [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; rgbC.set(h, v); }
  return v;
}
const mezC = new Map();
function mez(a, b, t) {
  const q = Math.round(clamp(t, 0, 1) * 24);
  const k = a + '|' + b + '|' + q;
  let v = mezC.get(k);
  if (v) return v;
  const A = rgb(a), B = rgb(b), u = q / 24;
  v = '#' + [0, 1, 2].map(i => Math.round(A[i] + (B[i] - A[i]) * u).toString(16).padStart(2, '0')).join('');
  mezC.set(k, v);
  return v;
}
function arco(t) {
  t = ((t % 1) + 1) % 1;
  const n = ACENTOS.length, x = t * n, i = Math.floor(x);
  return mez(ACENTOS[i], ACENTOS[(i + 1) % n], x - i);
}
const parpadeo = (hz) => Math.floor(reloj * hz * 2) % 2 === 0;

// ═══════════════════════════════════════════════════════════ azar con semilla
function hash() {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < arguments.length; i++) {
    h ^= arguments[i] | 0; h = Math.imul(h, 16777619); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12;
  }
  return h >>> 0;
}
function rnd(seed) {
  let a = seed >>> 0;
  const f = () => {
    a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  return {
    f, i: (a, b) => a + Math.floor(f() * (b - a + 1)), p: (xs) => xs[Math.floor(f() * xs.length)], c: (p) => f() < p,
    s: (x) => { a = x >>> 0; },   // volver a sembrar: el azar propio de una celda, sin crear otro
    mez: (xs) => { for (let i = xs.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [xs[i], xs[j]] = [xs[j], xs[i]]; } return xs; },
  };
}
const al = rnd((Math.random() * 4294967296) >>> 0);   // el azar que no importa repetir

// las 22 letras, el espacio, la coma y el punto
const LETRAS = 'abcdefghilmnopqrstuvxz';
const ORTO = LETRAS + LETRAS + ' ,.';
const SEMILLAS = Math.pow(22, 6);
function semillaTexto(seed) { let s = '', x = seed % SEMILLAS; for (let i = 0; i < 6; i++) { s += LETRAS[x % 22]; x = Math.floor(x / 22); } return s; }

// ═══════════════════════════════════════════════════════════ memoria
const META0 = () => ({
  v: 1, folios: 0, total: 0, mejoras: {}, codice: {},
  stats: { corridas: 0, victorias: 0, mejor: 0, leidas: 0, muertes: 0 },
  sonido: false, brillo: true, corrida: null, ultima: null,
});
let S = META0();
let MEMORIA = 'ninguna';
if (typeof LZ.guardar === 'function') MEMORIA = 'telar';
else { try { localStorage.setItem('babel.t', '1'); localStorage.removeItem('babel.t'); MEMORIA = 'local'; } catch (e) { /* aislado */ } }
try {
  const m = MEMORIA === 'telar' ? LZ.memoria : MEMORIA === 'local' ? JSON.parse(localStorage.getItem('babel') || 'null') : null;
  if (m && m.v === 1) {
    S = Object.assign(META0(), m);
    S.mejoras = Object.assign({}, m.mejoras); S.codice = Object.assign({}, m.codice);
    S.stats = Object.assign(META0().stats, m.stats);
  }
} catch (e) { /* memoria ilegible: se empieza de cero */ }
let ultGuardado = -1e9, debeGuardar = false;
function guardar(ya) {
  if (!ya && reloj - ultGuardado < 4) { debeGuardar = true; return; }
  ultGuardado = reloj; debeGuardar = false;
  S.corrida = run && !run.fin ? run : null;
  try {
    if (MEMORIA === 'telar') LZ.guardar(S);
    else if (MEMORIA === 'local') localStorage.setItem('babel', JSON.stringify(S));
  } catch (e) { /* sin memoria */ }
}

// ═══════════════════════════════════════════════════════════ sonido (apagado de entrada)
let AC = null, ruidoBuf = null;
function audio() {
  if (!S.sonido) return null;
  if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
  if (AC.state === 'suspended') AC.resume();
  return AC;
}
function tono(f, d, tipo, vol, f2, retraso) {
  const a = audio(); if (!a) return;
  const t = a.currentTime + (retraso || 0);
  const o = a.createOscillator(), g = a.createGain();
  o.type = tipo || 'square'; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(vol || 0.04, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + d + 0.05);
}
function ruido(d, vol) {
  const a = audio(); if (!a) return;
  if (!ruidoBuf) {
    ruidoBuf = a.createBuffer(1, a.sampleRate * 0.5, a.sampleRate);
    const c = ruidoBuf.getChannelData(0); for (let i = 0; i < c.length; i++) c[i] = Math.random() * 2 - 1;
  }
  const s = a.createBufferSource(), g = a.createGain(), fl = a.createBiquadFilter(), t = a.currentTime;
  s.buffer = ruidoBuf; fl.type = 'lowpass'; fl.frequency.value = 1400;
  g.gain.setValueAtTime(vol || 0.08, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  s.connect(fl); fl.connect(g); g.connect(a.destination); s.start(t); s.stop(t + d);
}
const SON = {
  paleta: () => tono(220, .06, 'square', .03, 330),
  muro: () => tono(150, .03, 'square', .015),
  ladrillo: (fila) => tono(260 + (30 - fila) * 22, .05, 'triangle', .04),
  duro: () => tono(110, .05, 'square', .03, 90),
  acero: () => tono(880, .03, 'sine', .02),
  explota: () => { ruido(.35, .1); tono(80, .3, 'sawtooth', .035, 30); },
  bueno: () => [523, 659, 784].forEach((f, i) => tono(f, .08, 'square', .025, null, i * .06)),
  malo: () => [400, 300, 200].forEach((f, i) => tono(f, .1, 'sawtooth', .025, null, i * .07)),
  pierde: () => tono(440, .6, 'triangle', .05, 55),
  puerta: () => [392, 494, 587, 784].forEach((f, i) => tono(f, .15, 'triangle', .03, null, i * .08)),
  sala: () => tono(110, .25, 'sine', .05, 220),
  compra: () => [784, 1047].forEach((f, i) => tono(f, .08, 'square', .025, null, i * .07)),
  nada: () => tono(90, .12, 'square', .03),
  disparo: () => tono(1200, .04, 'square', .012, 600),
  golpe: () => { ruido(.12, .05); tono(140, .12, 'square', .035, 70); },
  victoria: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tono(f, .3, 'triangle', .035, null, i * .12)),
  menu: () => tono(660, .03, 'square', .015),
};

// ═══════════════════════════════════════════════════════════ la grilla
const cv = document.getElementById('c'), cx = cv.getContext('2d');
let W = 0, H = 0, DPR = 1, COLS = 86, ROWS = 36, N = 0, cw = 8, ch = 16, fs = 12, ox = 0, oy = 0, ANGOSTO = false;
// las capas de cada celda: gT tinte (translúcido, debajo de todo; no tapa los puntos), gB fondo opaco
// (vídeo inverso, cajas), gC/gF el glifo y su color, gG si brilla, gD/gDC/gDP los puntos braille
let gT = [], gC = [], gF = [], gB = [], gG = new Uint8Array(0), gD = new Uint8Array(0), gDC = [], gDP = new Uint8Array(0);
const anchoG = new Map();
const bloomCv = document.createElement('canvas'), bloomCx = bloomCv.getContext('2d');
let rayas = null, vineta = null;
const LH = 1.3;

function medir() {
  DPR = window.devicePixelRatio || 1; W = window.innerWidth; H = window.innerHeight;
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  cv.style.width = W + 'px'; cv.style.height = H + 'px';
  cx.font = '100px ' + FUENTE;
  const rel = cx.measureText('M').width / 100;
  const ajuste = (cols) => Math.min(W / (cols * rel), H / (36 * LH));
  ANGOSTO = ajuste(86) < 11;
  COLS = ANGOSTO ? 48 : 86; ROWS = 36;
  fs = clamp(Math.floor(ajuste(COLS) * 2) / 2, 5, 24);
  cx.font = fs + 'px ' + FUENTE;
  cw = cx.measureText('M').width; ch = Math.floor(fs * LH);
  ox = Math.floor((W - COLS * cw) / 2); oy = Math.max(0, Math.floor((H - ROWS * ch) / 2));
  N = COLS * ROWS;
  gT = new Array(N); gC = new Array(N); gF = new Array(N); gB = new Array(N); gG = new Uint8Array(N);
  gD = new Uint8Array(N); gDC = new Array(N); gDP = new Uint8Array(N);
  anchoG.clear();
  bloomCv.width = Math.max(1, Math.round(W / 3)); bloomCv.height = Math.max(1, Math.round(H / 3));
  const r = document.createElement('canvas'); r.width = 1; r.height = 3;
  const rc = r.getContext('2d'); rc.fillStyle = 'rgba(0,0,0,0.20)'; rc.fillRect(0, 2, 1, 1);
  rayas = cx.createPattern(r, 'repeat');
  vineta = cx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.45, W / 2, H / 2, Math.max(W, H) * 0.8);
  vineta.addColorStop(0, 'rgba(0,0,0,0)'); vineta.addColorStop(1, 'rgba(0,0,0,0.28)');
}
function limpiar() { gT.fill(null); gC.fill(' '); gF.fill(null); gB.fill(null); gG.fill(0); gD.fill(0); gDP.fill(0); }
function put(x, y, c, f, b, g) {
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return;
  const i = y * COLS + x;
  gC[i] = c; gF[i] = f || P.text;
  if (b) gB[i] = b;
  gG[i] = g ? 1 : 0;
}
function txt(x, y, s, f, b, g) {
  let i = 0;
  for (const c of s) { put(x + i, y, c, typeof f === 'function' ? f(i) : f, typeof b === 'function' ? b(i) : b, g); i++; }
  return i;
}
const largo = (s) => [...s].length;
function centro(y, s, f, b, g, x0, w) { x0 = x0 || 0; w = w || COLS; return txt(x0 + Math.floor((w - largo(s)) / 2), y, s, f, b, g); }
function tinte(x, y, c) { if (x >= 0 && y >= 0 && x < COLS && y < ROWS) gT[y * COLS + x] = c; }
function libre(x, y) { return x >= 0 && y >= 0 && x < COLS && y < ROWS && gC[y * COLS + x] === ' '; }
function fondo(x, y, w, h, b) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) put(i, j, ' ', null, b); }
function caja(x, y, w, h, f, e, b) {
  e = e || '┌─┐│└┘';
  if (b) fondo(x, y, w, h, b);
  for (let i = 1; i < w - 1; i++) { put(x + i, y, e[1], f, b); put(x + i, y + h - 1, e[1], f, b); }
  for (let j = 1; j < h - 1; j++) { put(x, y + j, e[3], f, b); put(x + w - 1, y + j, e[3], f, b); }
  put(x, y, e[0], f, b); put(x + w - 1, y, e[2], f, b); put(x, y + h - 1, e[4], f, b); put(x + w - 1, y + h - 1, e[5], f, b);
}
const BR = [[0x01, 0x08], [0x02, 0x10], [0x04, 0x20], [0x40, 0x80]];
function dot(xd, yd, c, pr) {
  xd = Math.floor(xd); yd = Math.floor(yd);
  if (xd < 0 || yd < 0) return;
  const x = xd >> 1, y = yd >> 2;
  if (x >= COLS || y >= ROWS) return;
  const i = y * COLS + x;
  gD[i] |= BR[yd & 3][xd & 1];
  if ((pr || 1) >= gDP[i]) { gDP[i] = pr || 1; gDC[i] = c; }
}
function glifo(c, x, y) {
  let w = anchoG.get(c);
  if (w === undefined) { w = cx.measureText(c).width; anchoG.set(c, w); }
  if (w > cw * 1.08) { cx.save(); cx.translate(x, y); cx.scale(cw / w, 1); cx.fillText(c, 0, 0); cx.restore(); }
  else cx.fillText(c, x, y);
}
let fpsT = 0, fpsN = 0, fps = 60, lento = 0;
function pintar() {
  for (let i = 0; i < N; i++) {
    const d = gD[i]; if (!d || gB[i]) continue;   // nada se dibuja sobre un fondo (cajas, ladrillos inversos)
    if (gDP[i] >= 2 || gC[i] === ' ') { gC[i] = String.fromCharCode(0x2800 + d); gF[i] = gDC[i]; if (gDP[i] >= 3) gG[i] = 1; }
  }
  cx.setTransform(DPR, 0, 0, DPR, 0, 0);
  cx.globalCompositeOperation = 'source-over'; cx.globalAlpha = 1; cx.filter = 'none';
  cx.fillStyle = FONDO; cx.fillRect(0, 0, W, H);
  const tm = temblor > 0 ? temblor * 7 : 0;
  const sx = ox + (tm ? Math.round((Math.random() - .5) * tm) : 0), sy = oy + (tm ? Math.round((Math.random() - .5) * tm) : 0);
  for (let i = 0; i < N; i++) {
    const b = gB[i] || gT[i]; if (!b) continue;
    const x = i % COLS, y = (i - x) / COLS;
    const x0 = Math.round(sx + x * cw), x1 = Math.round(sx + (x + 1) * cw);
    cx.fillStyle = b; cx.fillRect(x0, sy + y * ch, x1 - x0, ch);
  }
  cx.font = fs + 'px ' + FUENTE; cx.textAlign = 'center'; cx.textBaseline = 'middle';
  let ult = null;
  const dy = Math.round(ch * 0.06);
  for (let i = 0; i < N; i++) {
    const c = gC[i]; if (c === ' ' || gG[i]) continue;
    const f = gF[i] || P.text; if (f !== ult) { cx.fillStyle = f; ult = f; }
    const x = i % COLS, y = (i - x) / COLS;
    glifo(c, sx + (x + .5) * cw, sy + (y + .5) * ch + dy);
  }
  cx.shadowBlur = fs * 0.9;
  for (let i = 0; i < N; i++) {
    if (!gG[i] || gC[i] === ' ') continue;
    const f = gF[i] || P.text; cx.fillStyle = f; cx.shadowColor = f;
    const x = i % COLS, y = (i - x) / COLS;
    glifo(gC[i], sx + (x + .5) * cw, sy + (y + .5) * ch + dy);
  }
  cx.shadowBlur = 0;
  if (S.brillo) {
    bloomCx.globalCompositeOperation = 'copy';
    bloomCx.drawImage(cv, 0, 0, bloomCv.width, bloomCv.height);
    cx.save(); cx.setTransform(1, 0, 0, 1, 0, 0);
    cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = 0.30; cx.filter = 'blur(' + Math.round(3 * DPR) + 'px)';
    cx.drawImage(bloomCv, 0, 0, cv.width, cv.height);
    cx.restore();
  }
  cx.fillStyle = rayas; cx.fillRect(0, 0, W, H);
  cx.fillStyle = vineta; cx.fillRect(0, 0, W, H);
}

// texto que se escribe solo: los caracteres que aún no llegan son ruido
const RUIDO = '░▒▓█▀▄■□◆◇○●◌◍◎※∴∵⁂¤§¶†‡' + LETRAS;
function descifra(s, t, vel) {
  const n = Math.floor(t * (vel || 45));
  let o = '', i = 0;
  for (const c of s) {
    o += i < n ? c : (i < n + 4 && c !== ' ') ? RUIDO[(Math.random() * RUIDO.length) | 0] : ' ';
    i++;
  }
  return o;
}
