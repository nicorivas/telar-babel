// Los trozos: el mundo no se genera entero. Se genera de a pedazos de 60 columnas por un piso,
// cuando algo los lee o cuando la luz se acerca, y cada pedazo sale siempre igual, sin importar el
// orden: es una función de la semilla. Lo que cambia jugando se guarda aparte (run.cambios) y se
// vuelve a aplicar cuando el trozo se genera de nuevo, al retomar la lectura.
//
// Un trozo se arma primero en un lienzo propio (T_), donde lo de después pisa a lo de antes: el
// techo y la losa, las zonas, las chimeneas y los pozos, los lugares. Al final se vuelca al mundo.
'use strict';

// ═══════════════════════════════════════════════════════════ los glifos de la piedra
// la piedra con forma guarda su glifo como un número (una tabla chica), no como texto
const GLS = [''], GLI = new Map();
function glId(g) { let i = GLI.get(g); if (i === undefined) { i = GLS.length; GLS.push(g); GLI.set(g, i); } return i; }
const RC = rnd(1);   // el azar de una celda: se vuelve a sembrar en cada una

// ═══════════════════════════════════════════════════════════ estampar en el lienzo
let T_ = null, CL = null;   // el trozo que se arma, y el recorte de la zona que lo pinta
function liT(c, r) {   // la celda en el lienzo, o −1 si cae afuera (del trozo o del recorte)
  if (r < T_.r0 || r >= T_.r1) return -1;
  const cc = mod(c, WC) - T_.c0;
  if (cc < 0 || cc >= TW) return -1;
  if (CL && (mod(c - CL.x0, WC) >= CL.w || r < CL.r0 || r > CL.r1)) return -1;
  return (r - T_.r0) * TW + cc;
}
function matar(s) {
  if (s.muerto) return;
  s.muerto = true;
  for (let k = 0; k < s.w; k++) { const i = (s.y - T_.r0) * TW + mod(s.x + k, WC) - T_.c0; if (T_.lad[i] === s.n + 1) T_.lad[i] = 0; }
}
function piedra(c, r, g, tipo) {
  const i = liT(c, r); if (i < 0) return;
  const o = T_.lad[i]; if (o) matar(T_.specs[o - 1]);
  T_.roca[i] = tipo || 1; T_.gl[i] = g ? glId(g) : 0;
}
function muro(c, r, g) { piedra(c, r, g, 2); }
function vaciar(c, r) {
  const i = liT(c, r); if (i < 0) return;
  const o = T_.lad[i]; if (o) matar(T_.specs[o - 1]);
  T_.roca[i] = 0; T_.gl[i] = 0;
}
function quitarArea(c0, c1, r0, r1) { for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) vaciar(c, r); }
// leer el lienzo solo sirve en la misma celda que se va a escribir: afuera del trozo no hay nada
function esPiedra(c, r) { const i = liT(c, r); return i >= 0 && T_.roca[i] === 1; }
function hayAlgo(c, r) { const i = liT(c, r); return i >= 0 && (T_.roca[i] || T_.lad[i]) ? true : false; }
// un ladrillo entra solo si todas sus celdas caen en el trozo: así ninguno queda partido
function ponerL(L) {
  const is = [];
  for (let k = 0; k < L.w; k++) { const i = liT(L.x + k, L.y); if (i < 0) return null; is.push(i); }
  for (const i of is) { const o = T_.lad[i]; if (o) matar(T_.specs[o - 1]); T_.roca[i] = 0; T_.gl[i] = 0; }
  L.n = T_.specs.length; T_.specs.push(L);
  for (const i of is) T_.lad[i] = L.n + 1;
  return L;
}
function lad(t, c, r, w, extra) { return ponerL(nuevoL(t, c, r, w, extra)); }
function deco(d) { d.x = mod(d.x, WC); T_.deco.push(d); return d; }

// ═══════════════════════════════════════════════════════════ generar un trozo
function generarTrozo(k) {
  if (M.hecho[k]) return;
  M.hecho[k] = 1;
  const g = Math.floor(k / NTX), c0 = (k % NTX) * TW;
  const r0 = g === 0 ? 0 : galTop(g), r1 = g === GAL - 1 ? HM : galTop(g) + PER, n = TW * (r1 - r0);
  const antes = T_, antesCL = CL;
  T_ = { k, g, c0, r0, r1, roca: new Uint8Array(n), gl: new Uint8Array(n), lad: new Int32Array(n), specs: [], deco: [] };
  CL = null;
  // el techo del mundo y la losa de abajo de este piso
  for (let r = r0; r < r1; r++) if (enLosa(r)) for (let c = c0; c < c0 + TW; c++) piedra(c, r);
  // las zonas que tocan el trozo, cada una recortada a lo suyo
  let c = c0;
  while (c < c0 + TW) {
    const zi = M.zcol[g * WC + c], Z = M.zonas[zi], D = ZONAS[Z.tipo];
    let b = c; while (b < c0 + TW && M.zcol[g * WC + b] === zi) b++;
    CL = { x0: Z.x0, w: Z.w, r0: Z.top, r1: Z.fin };
    if (D.fondo) D.fondo(Z, c, b);
    if (D.objetos) for (const o of objetosDe(Z)) if (tocaTrozo(o.x, o.w, c0)) OBJ[o.f](o, Z, rnd(o.s));
    CL = null;
    c = b;
  }
  // lo que no es de ninguna zona: chimeneas, pozos, puertas, lugares, portales, palabras
  for (const f of M.porTrozo[k] || []) ESTAMPAR[f.tipo](f, rnd(hash(M.seed, 400, f.n)));
  materializar();
  T_ = antes; CL = antesCL;
}
const tocaTrozo = (x, w, c0) => mod(x - c0, WC) < TW || mod(c0 - x, WC) < w;
function prepDe(Z) { if (!Z.p) Z.p = ZONAS[Z.tipo].prep(Z, rnd(hash(Z.s, 55))); return Z.p; }
function objetosDe(Z) { if (!Z.objs) Z.objs = ZONAS[Z.tipo].objetos(Z, rnd(hash(Z.s, 77))); return Z.objs; }
// volcar el lienzo al mundo: la piedra, los ladrillos (con lo que cambió jugando), los textos
function materializar() {
  const T = T_, H = T.r1 - T.r0;
  for (let rr = 0; rr < H; rr++) {
    const gi = (T.r0 + rr) * WC + T.c0, li = rr * TW;
    M.roca.set(T.roca.subarray(li, li + TW), gi);
    M.gl.set(T.gl.subarray(li, li + TW), gi);
  }
  for (const L of T.specs) {
    if (L.muerto) continue;
    L.i = M.B.length; L.k = ix(L.x, L.y); M.B.push(L);
    const ch = run.cambios[L.k];
    if (ch !== undefined) { if (ch > 0) L.hp = ch; else L.vivo = false; }
    if (L.vivo) ponerOcc(L, true);
    if (L.grupo !== undefined) (M.grupos[L.grupo] || (M.grupos[L.grupo] = [])).push(L);
  }
  // los textos: sin la descripción de lo que ya se llevaron, ni los de una sala ya usada
  M.decoT[T.k] = T.deco.filter(d => !(d.de && (d.de.muerto || !d.de.vivo)) && !(d.efimera && M.est[d.grupo] && M.est[d.grupo].usado));
  for (const n of M.pend[T.k] || []) agregar(Object.assign({}, n), true);
  delete M.pend[T.k];
  for (const e of M.est) if (e.k === T.k && e.abierto) for (const i of e.celdas) M.roca[i] = 0;
}

// ═══════════════════════════════════════════════════════════ cuándo
// Lo que está a la vista se genera de inmediato (si faltara); alrededor, un trozo por cuadro, para
// que al llegar ya esté. Después, lo que pide la carta.
function trozosEn(c0, c1, r0, r1, f) {
  const g0 = galDe(Math.max(0, r0)), g1 = galDe(Math.min(HM - 1, r1));
  const t0 = Math.floor(c0 / TW), t1 = Math.floor(c1 / TW);
  for (let g = g0; g <= g1; g++) for (let t = t0; t <= t1; t++) if (f(g * NTX + mod(t, NTX)) === false) return false;
  return true;
}
function asegurarVista() { trozosEn(cam.x, cam.x + VW - 1, cam.y, cam.y + VH - 1, k => { if (!M.hecho[k]) generarTrozo(k); }); }
function adelantar() {
  const falta = (k) => { if (M.hecho[k]) return true; generarTrozo(k); return false; };
  if (!trozosEn(cam.x - TW, cam.x + VW + TW, cam.y - 30, cam.y + VH + 30, falta)) return;
  // la carta: los trozos ya explorados que muestra (al retomar una lectura no están generados)
  if (cartaEscala !== 0) return;
  const m = marcoCarta();
  trozosEn(m.ox, m.ox + m.sx * CARTA_NX - 1, m.oy, m.oy + m.sy * CARTA_NY - 1, k => M.expT[k] ? falta(k) : true);
}
