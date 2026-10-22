// El teclado (el mouse solo toma el foco y elige en los menús).
'use strict';

// ═══════════════════════════════════════════════════════════ teclado (el mouse solo toma el foco y elige en los menús)
function tecla(e) {
  const k = e.key;
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' ', 'Tab'].includes(k)) e.preventDefault();
  if (e.repeat && k === ' ') return;
  // ⇧R: lectura nueva al tiro, desde donde sea (la que estaba se descarta, sin folios)
  if (k === 'R' && pantalla !== 'mejoras' && pantalla !== 'codice') {
    confirmar = ''; run = null; S.corrida = null;
    nuevaCorrida(semillaNueva()); msg('⇧R · lectura nueva', P.ov1);
    return;
  }
  if (k === 'm' || k === 'M') { S.sonido = !S.sonido; guardar(true); SON.menu(); if (pantalla === 'juego') msg('sonido: ' + (S.sonido ? 'sí' : 'no'), P.ov1); return; }
  if (pantalla === 'titulo') {
    const items = menuTitulo();
    if (k === 'ArrowDown' || k === 's') { menuSel = (menuSel + 1) % items.length; confirmar = ''; SON.menu(); }
    else if (k === 'ArrowUp' || k === 'w') { menuSel = (menuSel + items.length - 1) % items.length; confirmar = ''; SON.menu(); }
    else if (k === 'Enter' || k === ' ') { SON.menu(); items[clamp(menuSel, 0, items.length - 1)][1](); if (pantalla !== 'titulo') menuSel = 0; }
    return;
  }
  if (pantalla === 'mejoras') {
    if (k === 'ArrowDown' || k === 's') mejSel = (mejSel + 1) % MEJORAS.length;
    else if (k === 'ArrowUp' || k === 'w') mejSel = (mejSel + MEJORAS.length - 1) % MEJORAS.length;
    else if (k === 'Enter' || k === ' ') comprarMejora();
    else if (k === 'Escape' || k === 'Backspace') { pantalla = 'titulo'; menuSel = 0; }
    return;
  }
  if (pantalla === 'codice') {
    if (k === 'ArrowRight' || k === 'd') { codCat = (codCat + 1) % CODICE.length; codScroll = 0; }
    else if (k === 'ArrowLeft' || k === 'a') { codCat = (codCat + CODICE.length - 1) % CODICE.length; codScroll = 0; }
    else if (k === 'ArrowDown' || k === 's') codScroll += 2;
    else if (k === 'ArrowUp' || k === 'w') codScroll = Math.max(0, codScroll - 2);
    else if (k === 'Escape' || k === 'Backspace' || k === 'Enter') { pantalla = 'titulo'; menuSel = 0; }
    return;
  }
  if (pantalla === 'fin') { if ((k === 'Enter' || k === ' ' || k === 'Escape') && reloj - resumen.t0 > 1.5) { pantalla = 'titulo'; menuSel = 0; } return; }
  if (pantalla === 'juego') {
    if (k === 'Tab') { panelTab = !panelTab; return; }
    if (k === 'o' || k === 'O') { alternarObservador(); return; }
    if (k === 'v' || k === 'V') { cartaEscala = 1 - cartaEscala; mini = null; return; }
    if (estado === 'observar') { if (k === 'Escape') alternarObservador(); return; }
    if (estado === 'taller') {
      if (k === 'ArrowUp' || k === 'w') tallerSel = (tallerSel + TALLER.length - 1) % TALLER.length;
      else if (k === 'ArrowDown' || k === 's') tallerSel = (tallerSel + 1) % TALLER.length;
      else if (k === 'Enter') comprarTaller();
      else if (k === 'Escape' || k === ' ' || k === 'p' || k === 'P') estado = 'jugando';
      return;
    }
    // ↓ con la bola en el nido abre el taller
    if ((k === 'ArrowDown' || k === 's') && estado === 'jugando' && enNido() && !paleta.subida) { estado = 'taller'; run.tallerVisto = true; return; }
    if (estado === 'pausa') {
      if (k === 'p' || k === 'P' || k === 'Escape' || k === ' ') { estado = 'jugando'; confirmar = ''; }
      else if (k === 'b' || k === 'B') { S.brillo = !S.brillo; guardar(true); }
      else if (k === 'q' || k === 'Q') {
        if (confirmar === 'q') { confirmar = ''; finCorrida(false); }
        else confirmar = 'q';
      }
      return;
    }
    if (k === 'p' || k === 'P' || k === 'Escape') { if (estado === 'jugando') { estado = 'pausa'; guardar(true); } return; }
    if (k === ' ') { accion(); return; }
    if (DEBUG) {
      if (k === 'c') soltarCapsula({ x: cam.x + 20, y: cam.y + 6, w: 3 });
      if (k === 'r') { const x = al.p(poolTier(3).filter(x => !run.reliquias.includes(x.k))); if (x) ganarReliquia(x.k); }
      if (k === 't') run.tinta += 50;
      if (k === 'j') irA('jefe');
      if (k === 'h') { const L = M.B.find(L => L.vivo && L.t === 'nucleo'); if (L) golpeNucleo(L); }
    }
  }
}
// depuración: llevar el nido al andén, debajo de un lugar del tipo pedido o en una zona
function llevarNido(c, g) {
  bloqueo = null;
  paleta.fila = filaAnden(g); cam.y = paleta.fila - FP; cam.x = c - 22;
  paleta.wx = (c - Math.floor(anchoPaleta() / 2)) * 2;
  reanclar(); nuevaBola(); estado = 'transicion'; tEstado = 0; revisarJefe();
}
function irA(tipo) {
  const e = M.est.find(e => e.tipo === tipo);
  if (!e) return null;
  llevarNido(e.cx, e.g);
  return e.id;
}
function irZona(tipo, n) {
  const Z = M.zonas.filter(z => z.tipo === tipo)[n || 0];
  if (!Z) return null;
  llevarNido(Z.x0 + Math.floor(Z.w / 2), Z.g);
  return Z.i;
}
window.addEventListener('keydown', (e) => { teclas[e.key] = true; tecla(e); });
window.addEventListener('keyup', (e) => { teclas[e.key] = false; });
window.addEventListener('blur', () => { foco = false; for (const k in teclas) teclas[k] = false; if (pantalla === 'juego' && estado === 'jugando') { estado = 'pausa'; guardar(true); } });
window.addEventListener('focus', () => { foco = true; });
cv.addEventListener('mousemove', (e) => {
  if (pantalla !== 'titulo') return;
  const y = (e.clientY - oy) / ch, items = menuTitulo(), my = 12, i = Math.round((y - my) / 2);
  if (i >= 0 && i < items.length && Math.abs(y - (my + i * 2) - .5) < 1) menuSel = i;
});
cv.addEventListener('mousedown', (e) => {
  cv.focus(); foco = true;
  if (pantalla === 'titulo') {
    const items = menuTitulo(), my = 12, y = (e.clientY - oy) / ch, i = Math.round((y - my - .5) / 2);
    if (i >= 0 && i < items.length) { menuSel = i; items[i][1](); }
  } else if (pantalla === 'fin' && reloj - resumen.t0 > 1.5) { pantalla = 'titulo'; menuSel = 0; }
});
window.addEventListener('resize', () => { medir(); lluvia.length = 0; });
