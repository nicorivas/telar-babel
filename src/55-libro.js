// El libro de arena, el jefe de la cima.
'use strict';

// ═══════════════════════════════════════════════════════════ el libro de arena
function arenoso(r, x, y, fr) {
  const duro = r.c(.25);
  return nuevoL(duro ? 'duro' : 'comun', x, y, 3, { hp: duro ? 2 : 1, mx: duro ? 2 : 1, c: colorPal(BIOMAS.arena.pal, fr), g: glifosDe(r, 'arena'), est: 'arena', libro: true });
}
function iniciarJefe() {
  const X = M.jefe.X, top = M.jefe.top;
  cam.x = cerca(X); cam.y = top; bloqueo = { x: cam.x, y: top };
  paleta.wx = clamp(paleta.wx, cam.x * 2, (cam.x + VW) * 2 - anchoPaleta() * 2);
  filtrarDecos(trozoDe(X + 22, top), d => d.grupo !== 'jefe');
  run.jefe = { vida: 12, max: 12, crece: 6, t: 0 };
  const libro = [];
  for (let j = 0; j < 7; j++) for (let i = 0; i < RANURAS; i++) if (al.c(.85)) libro.push(agregar(arenoso(al, X + i * 3, top + 2 + j, j / 6), true));
  Object.assign(al.p(libro), { t: 'nucleo', g: '‹ℵ›', hp: 1, mx: 1, c: P.yellow });
  const altos = libro.filter(L => L.t !== 'nucleo' && L.y <= top + 3);
  for (let q = 0; q < 2 && altos.length; q++) Object.assign(altos.splice(al.i(0, altos.length - 1), 1)[0], { t: 'torreta', hp: 3, mx: 3, g: '«◉»', c: P.red, cd: 2 + q * 1.5 });
  paleta.fila = top + FP; caps = []; balas = []; polillas = []; rayos = []; paleta.subida = null;
  nuevaBola();   // la bola empieza en el nido, con la luz llena
  descubrir('t:jefe'); descubrir('l:nucleo');
  msg('el libro de arena se abre. la lámpara queda fija', P.yellow);
  SON.puerta(); temblor = .4;
  estado = 'transicion'; tEstado = 0;
  guardar(true);
}
function delLibro() { return [...M.din].filter(L => L.libro && L.vivo); }
function crecerLibro() {
  const libro = delLibro();
  for (const L of libro) ponerOcc(L, false);
  for (const L of libro) L.y++;
  for (const L of libro) ponerOcc(L, true);
  for (const b of bolas) { const T = solidoEn(b.x, b.y); if (T && !T.roca) b.y = (T.y + 1) * 4 + .5; }
  if (libro.some(L => L.y >= cam.y + 24)) {
    for (const L of libro) if (L.y >= cam.y + 18) { L.vivo = false; ponerOcc(L, false); for (let q = 0; q < L.w; q++) parts.push({ x: (cerca(L.x) + q) * 2 + 1, y: L.y * 4, vx: (Math.random() - .5) * 20, vy: 10, g: '░', c: L.c, v: 1, m: 1, gr: 60 }); }
    msg('la arena te alcanza', P.red);
    perderVida();
  }
  const t2 = M.jefe.top + 2;
  for (let i = 0; i < RANURAS; i++) if (al.c(.75) && !ladrilloEn(M.jefe.X + i * 3, t2)) agregar(arenoso(al, M.jefe.X + i * 3, t2, 0), true);
  tono(55, .4, 'sawtooth', .03, 40);
}
function golpeNucleo(L) {
  const j = run.jefe;
  j.vida--; L.fl = .3; temblor = .3; congelado = .07; SON.golpe();
  for (let q = 0; q < 20; q++) chispa((cerca(L.x) + 1.5) * 2, L.y * 4 + 2, P.yellow);
  if (j.vida <= 0) { L.vivo = false; ponerOcc(L, false); j.vencido = true; estado = 'victoria'; tEstado = 0; SON.victoria(); msg('el libro se cierra', P.yellow); return; }
  if (j.vida === 6) { j.crece = 4; msg('el libro se acelera', P.red); }
  const cand = delLibro().filter(B => (B.t === 'comun' || B.t === 'duro') && B.w === 3);
  if (cand.length) {
    const B = al.p(cand);
    ponerOcc(L, false); ponerOcc(B, false);
    [L.x, L.y, B.x, B.y] = [B.x, B.y, L.x, L.y];
    ponerOcc(L, true); ponerOcc(B, true);
  }
  msg('ℵ ' + j.vida + '/' + j.max + ' — el corazón huye', P.yellow);
}
