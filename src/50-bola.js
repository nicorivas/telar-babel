// La bola: física, golpes, ladrillos, cápsulas, lugares; y perderla o lanzarla.
'use strict';

// ═══════════════════════════════════════════════════════════ la bola
// La bola sale del nido con la luz llena. La luz es su vida: no se gasta sola, la gastan lo que
// encuentra (ojos, polillas, zarzas). En vuelo, las flechas la empujan con inercia. Sin luz, cae
// como con paracaídas y el viento se la lleva; las flechas pasan al nido para recibirla. Si cae
// bajo la línea del nido, o se posa sobre otra cosa, se pierde, y con ella lo que llevaba.
const EMPUJE = 160, VMAX = 90, ROCE = .7, GRAVEDAD = 200, GOLPE_MIN = 22, GOLPE_FUERTE = 75, MATA_POLILLA = 55;
// el viento empuja de lado (puntos/s²); a la bola con luz, en vuelo
const VIENTO = 220, VIENTO_VUELO = .3;
// la caída sin luz es como con paracaídas: llega rápido a una velocidad baja, y el viento la
// corre de lado sin pasar de ~40 puntos/s (el nido, a toda marcha, va a 65: se alcanza si reaccionas)
const CAIDA_MAX = 45, CAIDA_VIENTO = 100, CAIDA_ROCE = 2.5;
const nivelTaller = (k) => (run && run.taller && run.taller[k]) || 0;
function luzMax() { return (10 + 1.5 * (S.mejoras.luz || 0) + 2 * nivelTaller('coraza')) * (tiene('deposito') ? 1.4 : 1); }
const empujeBola = () => EMPUJE * (1 + .15 * nivelTaller('empuje'));
const vmaxBola = () => VMAX * (1 + .1 * nivelTaller('empuje'));
const golpeMin = () => GOLPE_MIN * (1 - .25 * nivelTaller('filo'));
const golpeFuerte = () => GOLPE_FUERTE * (1 - .15 * nivelTaller('filo'));
// El peligro crece con la distancia al nido (y un poco con el piso): de 0 en casa a 1 lejos.
// Mueve cuántas polillas vienen, qué tan seguido disparan los ojos y cuánto rinde lo que rompes.
function peligro(x, y) {
  const dx = difX(Math.floor(x / 2), Math.floor((paleta.wx + anchoPaleta()) / 2)), dy = (YPw() - y) / 4;
  return clamp((Math.hypot(dx, dy * 2) - 20) / 110, 0, 1);
}
const peligroBola = () => { const b = bolas[0]; return b && b.modo !== 'nido' ? peligro(b.x, b.y) : 0; };
// el daño: la luz que se va. Un instante de gracia después de cada golpe
function dano(b, n, texto) {
  if (!b || b.modo === 'nido' || b.inv > 0) return;
  if (efectos.calma > 0) { msg('la calma te protege', P.green); return; }
  n *= (tiene('usura') ? 1.2 : 1) * (1 - .15 * nivelTaller('piel'));
  b.luz = Math.max(0, b.luz - n); b.fl = .3; b.inv = .5;
  msg(texto, P.red); SON.golpe(); temblor = .15;
  if (b.luz <= 0 && b.modo === 'vuelo') apagar(b);
}
function controlBola(b, dt) {
  let ax = ((teclas.ArrowRight || teclas.d || teclas.D) ? 1 : 0) - ((teclas.ArrowLeft || teclas.a || teclas.A) ? 1 : 0);
  let ay = ((teclas.ArrowDown || teclas.s || teclas.S) ? 1 : 0) - ((teclas.ArrowUp || teclas.w || teclas.W) ? 1 : 0);
  if (DEBUG && autoDir) [ax, ay] = autoDir;
  if (efectos.espejismo > 0) { ax = -ax; ay = -ay; }
  const n = Math.hypot(ax, ay) || 1, v8 = efectos.vertigo > 0, emp = empujeBola() * (v8 ? 1.8 : 1);
  b.vx += ax / n * emp * dt; b.vy += ay / n * emp * dt;
  b.vx += VIENTO * VIENTO_VUELO * vientoEn(b.x / 2, b.y / 4) * dt;
  const roce = Math.exp(-ROCE * dt); b.vx *= roce; b.vy *= roce;
  const v = Math.hypot(b.vx, b.vy), vmax = vmaxBola() * (v8 ? 1.3 : 1);
  if (v > vmax) { b.vx *= vmax / v; b.vy *= vmax / v; }
  b.empuja = !!(ax || ay);
  if (b.empuja && Math.random() < dt * 40) parts.push({ x: b.x, y: b.y, vx: -ax / n * 45 + (Math.random() - .5) * 20, vy: -ay / n * 45 + (Math.random() - .5) * 20, g: null, c: mez(P.peach, P.yellow, Math.random()), v: .3, m: .3, gr: 0 });
  if (b.inv > 0) b.inv -= dt;
  // la brasa del taller, y la vela: afuera la luz vuelve sola, despacio
  const vuelve = .25 * nivelTaller('brasa') + (tiene('vela') ? .2 : 0);
  if (vuelve) b.luz = Math.min(luzMax(), b.luz + vuelve * dt);
}
function apagar(b) {
  b.luz = 0; b.modo = 'caida'; b.quieta = 0; paleta.tk = 0;
  msg('la bola se apaga y cae. ← → llevan el nido', P.peach);
  tono(330, .5, 'triangle', .04, 110);
}
// Sin luz, la bola es peso muerto: cae pesada, sin rebotar ni romper nada, y el viento se la
// lleva de lado. Hay un segundo, más o menos, para llevar el nido debajo; si toca otra cosa, se
// apaga ahí.
// un paso de la física de la caída; lo usan la bola y el compás, para que digan lo mismo
function pasoCaida(x, y, vx, vy, dt) {
  const lenta = efectos.lenta > 0 ? .5 : 1;
  vy = Math.min(CAIDA_MAX * lenta, vy + GRAVEDAD * dt);
  vx = vx * Math.exp(-CAIDA_ROCE * dt) + CAIDA_VIENTO * vientoEn(x / 2, y / 4) * dt;
  return [vx, vy];
}
function caer(b, dt) {
  if (b.posada) { b.quieta += dt; if (b.quieta > .35) perderBola(b, 'la bola se apaga sobre la piedra'); return; }
  [b.vx, b.vy] = pasoCaida(b.x, b.y, b.vx, b.vy, dt);
  if (efectos.iman > 0) b.vx += clamp(paleta.wx + anchoPaleta() - b.x, -1, 1) * 90 * dt;
}
function pasoBola(b, h) {
  const nx = b.x + b.vx * h, ny = b.y + b.vy * h, yp = YPw();
  // llegar al nido: cayendo sobre la plataforma, con o sin luz
  if (b.vy > 0 && b.y <= yp && ny >= yp && estado === 'jugando') {
    const w2 = anchoPaleta() * 2;
    if (nx >= paleta.wx - 1.3 && nx <= paleta.wx + w2 + 1.3) { aterrizar(b, nx); return false; }
  }
  const e = .88;   // cuánto conserva al rebotar
  // la cámara del libro está cerrada: sus bordes la devuelven
  if (bloqueo) {
    if (nx < cam.x * 2) { b.vx = Math.abs(b.vx) * e; SON.muro(); return true; }
    if (nx >= (cam.x + VW) * 2) { b.vx = -Math.abs(b.vx) * e; SON.muro(); return true; }
    if (ny < cam.y * 4) { b.vy = Math.abs(b.vy) * e; SON.muro(); return true; }
  }
  if (efectos.red && ny >= yp + 5 && b.vy > 0) {
    delete efectos.red; b.vy = -Math.max(60, Math.abs(b.vy)); msg('la red sostiene la bola y se deshace', P.sky); SON.muro(); return true;
  }
  // bajo la línea del nido es oscuridad: con luz, la bola no entra (rebota); sin luz, se pierde
  if (b.modo === 'vuelo' && ny > yp + 6 && b.vy > 0) { b.vy = -b.vy * e; return true; }
  if (ny > yp + 10) return perderBola(b);
  // lo que no detiene: espejos y portales
  const ci = celda(nx, ny);
  if (ci !== b.ultCel) {
    b.ultCel = ci;
    const L = enCelda(nx, ny);
    if (L && L.t === 'espejo') {
      const vx = b.vx, vy = b.vy;
      if (L.dir === 1) { b.vx = -vy; b.vy = -vx; } else { b.vx = vy; b.vy = vx; }
      L.fl = .15; b.x = (cerca(L.x) + .5) * 2; b.y = (L.y + .5) * 4; b.ultCel = celda(b.x, b.y);
      if (tiene('nodo')) ganarTinta(1); SON.acero();
      return true;
    }
    if (L && L.t === 'portal' && L.g === '◐' && b.cdPortal <= 0) { saltar(b, L); return false; }
  }
  // lo sólido: rebota; si el choque fue fuerte, golpea. Sin luz, se posa y se apaga
  const T = solidoEn(nx, ny);
  if (T && b.modo === 'caida') { b.posada = true; b.vx = b.vy = 0; b.quieta = 0; return true; }
  if (T) {
    const Tx = solidoEn(nx, b.y), Ty = solidoEn(b.x, ny);
    let imp = 0;
    if (Tx) imp = Math.max(imp, Math.abs(b.vx));
    if (Ty) imp = Math.max(imp, Math.abs(b.vy));
    if (!Tx && !Ty) imp = Math.hypot(b.vx, b.vy);
    const perfora = !T.roca && (efectos.fuego > 0 || b.eco > 0 || b.arde) && T.t !== 'acero' && T.t !== 'nucleo' && T.t !== 'espina' && cuenta(T) && imp > golpeMin();
    if (perfora) { danar(T, 99, b); b.x = nx; b.y = ny; return true; }
    if (Tx) b.vx = -b.vx * e;
    if (Ty) b.vy = -b.vy * e;
    if (!Tx && !Ty) { b.vx = -b.vx * e; b.vy = -b.vy * e; }
    for (const U of new Set([T, Tx, Ty].filter(Boolean))) {
      if (U.t === 'espina') { dano(b, 1.5, 'la zarza quema la luz de la bola'); if (imp > golpeFuerte()) golpear(U, b, imp); else U.fl = .15; }
      else if (imp > golpeMin()) golpear(U, b, imp);
    }
    return true;
  }
  b.x = nx; b.y = ny;
  return true;
}
function aterrizar(b, nx) {
  const w2 = anchoPaleta() * 2, rel = (nx - (paleta.wx + w2 / 2)) / (w2 / 2), venia = b.modo;
  b.modo = 'nido'; b.vx = b.vy = 0; b.pegada = clamp(nx - paleta.wx, 1, w2 - 1); b.y = YPw() - 1.5;
  b.sinPaleta = 0; b.arde = false; b.quieta = 0; b.posada = false; b.rastro = [];
  paleta.flash = .15; SON.paleta();
  // lo que traía la bola llega a casa
  if (run.botin > 0) { textos.push({ s: '+' + run.botin + '¶ a casa', x: Math.floor(nx / 2) - 4, y: paleta.fila - 2, t: 0, c: P.yellow }); run.tinta += run.botin; run.botin = 0; SON.compra(); }
  if (venia === 'caida') { msg('el nido recibe la bola', P.green); tono(392, .2, 'triangle', .03, 784); }
  else if (!run.tallerVisto && run.tinta >= TALLER[0].c[0]) msg('en el nido, ↓ abre el taller', P.yellow);
  // tres llegadas seguidas al centro exacto del nido encienden la bola
  if (Math.abs(rel) < .15) {
    racha++;
    if (racha >= 3) { b.eco = 4; racha = 0; descubrir('x:centro'); msg('◎ tres veces el centro: la bola resuena', P.yellow); tono(880, .3, 'sine', .04, 1760); }
  } else racha = 0;
  for (let q = 0; q < 6; q++) chispa(nx, YPw(), P.sub1);
}
// un portal: la bola entra por ◐ y el nido entero salta al andén del ◑, pisos más arriba
function saltar(b, L) {
  const A = M.portales[L.portal], D = M.portales[A.par];
  for (const P_ of [A, D]) if (!P_.visto) { P_.visto = true; run.ptv.push(P_.i); }
  paleta.fila = filaAnden(D.g);
  cam.y = paleta.fila - FP; cam.x = D.x - 22;
  paleta.wx = (D.x - Math.floor(anchoPaleta() / 2)) * 2;
  caps = []; balas = []; polillas = []; rayos = []; paleta.subida = null;
  nuevaBola();
  reanclar();
  if (tiene('nodo')) ganarTinta(3);
  descubrir('l:portal');
  msg('◐ el nido salta al piso ' + pisoActual(), P.mauve);
  tono(300, .3, 'sine', .04, 1200);
  estado = 'transicion'; tEstado = 0; mini = null;
}
function golpear(T, b, imp) {
  if (T.roca) { if (T.hueco) golpeHueco(T.i); else SON.muro(); return; }
  if (b) { b.sinPaleta++; if (tiene('ascua') && b.sinPaleta >= 5 && !b.arde) { b.arde = true; msg('✶ la bola arde', P.peach); } }
  switch (T.t) {
    case 'acero': if (tiene('torre')) { if (T.mx < 4) { T.hp = 4; T.mx = 4; } danar(T, 1, b); } else { T.fl = .08; SON.acero(); } return;
    case 'tienda': return comprar(T);
    case 'altar': return elegir(T);
    case 'opcion': return opcion(T);
    case 'fuente': return beber(T);
    case 'nucleo': return golpeNucleo(T);
    default: danar(T, imp > golpeFuerte() ? 2 : 1, b);   // a toda velocidad, el golpe vale doble
  }
}
function golpeHueco(i) {
  const e = M.est[M.huecos.get(i)];
  if (!e || e.abierto) return;
  e.golpes++; e.fl = .3; temblor = .1;
  if (e.golpes >= 3) abrirGabinete(e);
  else tono(70, .1, 'sine', .05);
}
function abrirGabinete(e) {
  e.abierto = true;
  for (const i of e.celdas) M.roca[i] = 0;
  run.abiertos.push(e.id);
  descubrir('x:hueco'); msg('la piedra estaba hueca: un gabinete secreto', P.mauve); SON.explota(); temblor = .25;
  for (let q = 0; q < 16; q++) chispa(cerca(e.cx) * 2, (e.cy + 6) * 4, P.mauve);
  mini = null;
}
function danar(L, n, b) {
  if (!L.vivo) return;
  L.hp -= n; L.fl = .1;
  if (L.t === 'palabra' && L.hp > 0) {
    const i = L.mx - L.hp - 1, letra = [...L.g][i];
    parts.push({ x: (cerca(L.x) + i) * 2 + 1, y: L.y * 4 + 2, vx: (Math.random() - .5) * 30, vy: -25, g: letra, c: P.pink, v: 1.2, m: 1.2, gr: 60 });
    SON.ladrillo(L.y % 30); cambio(L);
    return;
  }
  if (L.hp <= 0) romper(L, b);
  else { SON.duro(); cambio(L); }
}
function romper(L, b, sinCadena) {
  if (!L.vivo) return;
  L.vivo = false; ponerOcc(L, false); cambio(L);
  run.rotos++;
  const letras = [...L.g], x0 = cerca(L.x);
  for (let i = 0; i < L.w; i++) {
    const g = letras[i] || '·';
    if (g === ' ') continue;
    parts.push({ x: (x0 + i) * 2 + 1, y: L.y * 4 + 2, vx: (Math.random() - .5) * 40 + (b ? b.vx * .15 : 0), vy: -10 - Math.random() * 30, g, c: L.c, v: .9 + Math.random() * .5, m: 1.4, gr: 90 });
  }
  for (let q = 0; q < 6; q++) chispa((x0 + L.w / 2) * 2, L.y * 4 + 2, L.c);
  // la tinta escasea: un ladrillo común deja una gota a veces; un tomo, siempre; un tintero, seis
  if (cuenta(L)) {
    let t = L.t === 'tinta' ? 6 : L.t === 'duro' || L.t === 'torreta' ? 1 : Math.random() < .35 ? 1 : 0;
    const p = peligroBola(); if (t && Math.random() < p) t *= 2;   // lejos del nido, rinde más
    if (t) ganarTinta(t, L.x, L.y);
  }
  switch (L.t) {
    case 'explosivo': explotar(L, tiene('polvora') ? 2 : 1); break;
    case 'capsula': soltarCapsula(L); break;
    case 'dado': dado(L); break;
    case 'hron': L.renace = 7; L.otro = undefined; M.brotes.push(L); break;
    case 'torreta': SON.golpe(); temblor = .15; break;
    case 'capullo': polillas.push({ x: (cerca(L.x) + .5) * 2, y: L.y * 4 + 2, t: 0, v: 12 + pisoActual() * 2.5 }); descubrir('l:polilla'); break;
    case 'palabra': palabraLeida(L); break;
  }
  if ((L.t === 'comun' || L.t === 'duro') && Math.random() < .035 + pisoActual() * .004) soltarCapsula(L);
  if (tiene('polvora') && cuenta(L) && !sinCadena) { run.polvora++; if (run.polvora % 15 === 0) explotar(L, 1); }
  SON.ladrillo(mod(L.y, 30));
}
function chispa(x, y, c) {
  const a = Math.random() * Math.PI * 2, v = 20 + Math.random() * 50;
  parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: null, c, v: .25 + Math.random() * .35, m: .6, gr: 30 });
}
function explotar(L, r) {
  const cx0 = L.x + L.w / 2, cy0 = L.y, vistos = new Set();
  for (let rr = cy0 - r; rr <= cy0 + r; rr++) for (let c = Math.floor(cx0 - 3 * r - 3); c <= Math.ceil(cx0 + 3 * r + 3); c++) {
    const B = ladrilloEn(c, rr);
    if (!B || B === L || vistos.has(B) || !B.vivo || !cuenta(B) || (B.sec !== undefined && !M.est[B.sec].abierto)) continue;
    vistos.add(B);
    const dx = Math.abs(difX(B.x + B.w / 2, cx0)), dy = Math.abs(B.y - cy0);
    if (dx <= 3 * r + 1) pendientes.push({ t: .04 + (dx / 3 + dy) * .05, L: B });
  }
  const G = '✶✷✸✹✺*+·', px = cerca(L.x) + L.w / 2;
  for (let q = 0; q < 26; q++) {
    const a = q / 26 * Math.PI * 2, v = 30 + Math.random() * 40 * r;
    parts.push({ x: px * 2, y: cy0 * 4 + 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .6, g: G[(Math.random() * G.length) | 0], c: Math.random() < .5 ? P.yellow : P.peach, v: .35, m: .35, gr: 0 });
  }
  SON.explota(); temblor = Math.max(temblor, .25 + .1 * r); congelado = .05;
}
function soltarCapsula(L, k) {
  if (!k) {
    const malos = EFECTOS.filter(e => !e.b), buenos = EFECTOS.filter(e => e.b);
    k = (Math.random() < .28 + pisoActual() * .02 ? al.p(malos) : al.p(buenos)).k;
  }
  caps.push({ x: (cerca(L.x) + L.w / 2) * 2, y: (L.y + 1) * 4, k, vy: 22 + pisoActual() * 1.5 });
}
function identificada(k) { return run.ident[k] || tiene('alef') || (tiene('funes') && S.codice['c:' + k]); }
function aplicarEfecto(k) {
  const e = EF[k], nueva = !run.ident[k];
  run.ident[k] = true; descubrir('c:' + k);
  msg(run.apar[k] + (nueva ? ' era ' : ' — ') + e.n + ': ' + e.d, e.b ? P.green : P.red);
  (e.b ? SON.bueno : SON.malo)();
  switch (k) {
    case 'aceite': if (bola0()) bola0().luz = luzMax(); break;
    case 'vida': run.vidas = Math.min(run.max, run.vidas + 1); break;
    case 'red': efectos.red = 1; break;
    default: efectos[k] = { ancha: 20, lenta: 15, iman: 20, laser: 15, fuego: 8, estrecha: 15, vertigo: 12, niebla: 12, espejismo: 8 }[k];
  }
  if (k === 'laser') msg('espacio: la bola dispara hacia arriba', P.ov1);
}
function dado(L) {
  const c = L.cara;
  descubrir('d:' + c);
  msg(DADO[c] + ' ' + DADO_N[c] + ': ' + DADO_D[c], P.green);
  switch (c) {
    case 0: explotar(L, 1); break;
    case 1: {
      const libres = [];
      for (let dy = -2; dy <= 2; dy++) for (let k = -4; k <= 4; k++) { const x = L.x + k * 3, y = L.y + dy; if (libreRango(x, x + 2, y) && y < paleta.fila - 3) libres.push([x, y]); }
      for (let q = 0; q < 2 && libres.length; q++) {
        const [x, y] = libres.splice(al.i(0, libres.length - 1), 1)[0];
        agregar(nuevoL('duro', x, y, 3, { hp: 2, mx: 2, c: P.green, g: glifosDe(al, 'naipes'), est: 'naipes', fl: .3 }), true);
      }
      break;
    }
    case 2: ganarTinta(12, L.x, L.y); break;
    case 3: soltarCapsula(L); break;
    case 4: efectos.calma = 8; break;
    case 5: if (bola0()) bola0().luz = luzMax(); break;
  }
}
function palabraLeida(L) {
  const w = L.g;
  run.palabras.push(w);
  descubrir('x:palabra'); descubrir('p:' + w);
  msg('❝' + w.toLowerCase() + '❞ — ' + PALABRAS[w], P.pink);
  textos.push({ s: '❝' + w + '❞', x: cerca(L.x), y: L.y, t: 0, c: P.pink });
  tono(523, .4, 'sine', .04, 1046);
}
function quitarItem(L, polvo) {
  L.vivo = false; ponerOcc(L, false); cambio(L);
  const g = [...L.g], x0 = cerca(L.x);
  for (let i = 0; i < L.w; i++) if (g[i] && g[i] !== ' ') parts.push({ x: (x0 + i) * 2 + 1, y: L.y * 4 + 2, vx: (Math.random() - .5) * 20, vy: polvo ? 10 : -20 - Math.random() * 20, g: polvo ? '░' : g[i], c: polvo ? P.s2 : L.c, v: 1, m: 1, gr: 60 });
  filtrarDecos(trozoDe(L.x, L.y), d => d.de !== L);
  revisarUsado(L.grupo);
}
function delGrupo(L, t) { return (M.grupos[L.grupo] || []).filter(B => B.vivo && B.t === t); }
// los textos de un trozo, sin los que ya no van
function filtrarDecos(k, f) { if (M.decoT[k]) M.decoT[k] = M.decoT[k].filter(f); }
// una sala sin nada que llevarse queda usada: así se ve en la carta, también al retomar
function revisarUsado(id) {
  const e = M.est[id];
  if (!e || e.usado || (M.grupos[id] || []).some(B => B.vivo && B.t !== 'duro' && B.t !== 'torreta')) return;
  e.usado = true; run.usados.push(id); mini = null;
}
function comprar(L) {
  const it = L.item;
  if (!pagar(it.precio)) {   // se paga primero con lo que trae la bola, después con lo de casa
    L.fl = .2; L.no = .5; SON.nada();
    msg('te faltan ' + (it.precio - tintaTotal()) + '¶ para ' + it.label, P.red);
    return;
  }
  SON.compra();
  if (it.tipo === 'reliquia') darReliquia(it.k);
  else if (it.tipo === 'vida') { run.vidas = Math.min(run.max, run.vidas + 1); msg('◉ una vida más', P.green); }
  else if (it.tipo === 'catalogo') { for (const e of EFECTOS) run.ident[e.k] = true; msg('☰ todas las cápsulas, identificadas', P.green); }
  quitarItem(L);
}
function elegir(L) {
  const it = L.item;
  if (it.tipo === 'reliquia') darReliquia(it.k); else ganarTinta(25, L.x, L.y);
  if (it.boveda) { run.elites++; msg('la bóveda se vacía', P.red); }
  for (const B of delGrupo(L, 'altar')) quitarItem(B, B !== L);
}
function beber(L) {
  if (run.vidas < run.max) { run.vidas++; msg('♥ bebes: una vida más', P.sky); } else { ganarTinta(15, L.x, L.y); msg('♥ ya estabas entero: la fuente te da tinta', P.sky); }
  SON.bueno(); quitarItem(L);
  filtrarDecos(trozoDe(L.x, L.y), d => !(d.agua && d.grupo === L.grupo));
}
function opcion(L) {
  const r = Math.random();
  switch (L.op) {
    case 'catalogo':
      if (!pagar(20)) { L.fl = .2; SON.nada(); msg('te faltan ' + (20 - tintaTotal()) + '¶', P.red); return; }
      for (const e of EFECTOS) run.ident[e.k] = true; msg('el ciego te dicta el catálogo entero', P.green); break;
    case 'robar': ganarTinta(35); run.maldicion = 60; msg('+35¶. te sigue una maldición: un minuto de bola rápida', P.red); break;
    case 'mirarse':
      if (run.vidas <= 1) { msg('el espejo no te ve: te falta vida', P.ov1); break; }
      { const x = al.p(poolTier(run.tier).filter(x => !run.reliquias.includes(x.k))); run.vidas--; if (x) ganarReliquia(x.k); else msg('el espejo no tiene nada que darte', P.ov1); }
      break;
    case 'romper': ganarTinta(25); run.ident = {}; msg('+25¶. olvidas todas las cápsulas que conocías', P.red); break;
    case 'apostar':
      if (!pagar(15)) { L.fl = .2; SON.nada(); msg('te faltan ' + (15 - tintaTotal()) + '¶', P.red); return; }
      if (r < .5) { ganarTinta(45); msg('ganas: +45¶', P.green); SON.bueno(); } else { msg('pierdes. así es la lotería', P.red); SON.malo(); }
      break;
    case 'hron': {
      const x = al.p(poolTier(1).filter(x => !run.reliquias.includes(x.k)));
      if (r < .3) { run.max = Math.max(1, run.max - 1); run.vidas = Math.min(run.vidas, run.max); msg('era un hrön de segundo grado: pierdes una vida máxima', P.red); SON.malo(); }
      else if (x) ganarReliquia(x.k);
      break;
    }
    case 'beber': if (run.vidas < run.max) { run.vidas++; msg('una vida más', P.green); } else msg('no tenías sed', P.ov1); break;
    case 'llenar': ganarTinta(25); msg('+25¶', P.yellow); break;
    case 'funes': {
      const conocidas = EFECTOS.filter(e => S.codice['c:' + e.k]);
      for (const e of conocidas) run.ident[e.k] = true;
      msg(conocidas.length ? 'te recuerda ' + conocidas.length + ' cápsulas que ya habías visto' : 'no recuerda nada que tú hayas visto', P.lavender);
      break;
    }
    default: msg('sigues', P.ov1);
  }
  for (const B of delGrupo(L, 'opcion')) quitarItem(B, B !== L);
  filtrarDecos(trozoDe(L.x, L.y), d => d.grupo !== L.grupo);
}

// ═══════════════════════════════════════════════════════════ perder y lanzar
function perderBola(b, texto) {
  if (tiene('rebote') && !rebotoVida) {
    rebotoVida = true; b.modo = 'vuelo'; b.posada = false; b.luz = Math.max(b.luz, 2.5); b.vy = -110; b.y = Math.min(b.y, YPw() + 6);
    msg('⟲ la oscuridad devuelve la bola, con un poco de luz', P.mauve); SON.muro(); return true;
  }
  if (tiene('uroboros') && Math.random() < .35) { aterrizar(b, paleta.wx + anchoPaleta()); msg('∞ la bola vuelve sola al nido', P.mauve); return false; }
  b.muerta = true;
  msg(texto || al.p(['la bola cae a la oscuridad', 'la bola se pierde bajo el nido', 'la bola baja a otra galería, infinita']), P.red);
  if (run.botin > 0) { msg('se pierde lo que llevaba: ' + run.botin + '¶', P.red); run.botin = 0; }
  perderVida();
  return false;
}
function perderVida() {
  paleta.subida = null;
  run.vidas--; S.stats.muertes++; golpesVida = 0; rebotoVida = false;
  SON.pierde(); temblor = .35;
  const w = anchoPaleta();
  for (let q = 0; q < w; q++) parts.push({ x: paleta.wx + q * 2 + 1, y: YPw() + 1, vx: (Math.random() - .5) * 50, vy: -30 - Math.random() * 30, g: '▀', c: P.red, v: 1.1, m: 1.1, gr: 80 });
  if (run.vidas <= 0) {
    if (run.segunda) { run.segunda = false; run.vidas = 1; msg('segunda lectura: vuelves con una vida', P.mauve); }
    else { estado = 'muerte'; tEstado = 0; return; }
  }
  estado = 'perdida'; tEstado = 0;
}
function lanzar() {
  const b = bola0();
  if (!b || b.modo !== 'nido' || estado !== 'jugando') return false;
  b.modo = 'vuelo'; b.vx = clamp(paleta.v * .3, -30, 30); b.vy = -60; b.rastro = []; b.ultCel = -1; b.pegada = null;
  if (tiene('chispa')) rayos.push({ x: b.x, y: YPw() - 4, chispa: true });
  tono(196, .12, 'triangle', .03, 392);
  return true;
}
function accion() {
  if (estado !== 'jugando') return;
  if (lanzar()) return;
  const b = bola0();
  if (efectos.laser > 0 && b && b.modo === 'vuelo' && !(efectos.cdLaser > 0)) {
    rayos.push({ x: b.x, y: b.y - 3 });
    efectos.cdLaser = .25; SON.disparo();
  }
}
