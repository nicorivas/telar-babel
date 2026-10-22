// Los datos del juego: ladrillos, cápsulas, reliquias, mejoras, regiones, lugares y el códice.
'use strict';

// ═══════════════════════════════════════════════════════════ los datos
const TIPOS = {
  comun: { n: 'ladrillo', i: 'qxr', d: 'un golpe. a veces deja una gota de tinta (¶).' },
  duro: { n: 'tomo', i: '▓▓▓', d: 'varios golpes. el vídeo inverso, o la trama ░▒▓█, dice cuántos le quedan.' },
  acero: { n: 'anaquel', i: '▬▬▬', d: 'no se rompe. hay que rodearlo.' },
  explosivo: { n: 'pólvora', i: '«✸»', d: 'al romperse rompe a sus vecinos. las explosiones se encadenan.' },
  hron: { n: 'hrön', i: '✿✿✿', d: 'vuelve a crecer si queda otro hrön vivo cerca. hay que romperlos juntos.' },
  espejo: { n: 'espejo', i: '╱ ╲', d: 'no detiene la bola: la tuerce en ángulo recto.' },
  portal: { n: 'portal', i: '◐ ◑', d: 'la bola que entra por ◐ lleva el nido entero al ◑, pisos más arriba. no hay vuelta.' },
  torreta: { n: 'ojo', i: '«◉»', d: 'dispara hacia la bola, o al nido. a la bola le quita luz; al nido lo aturde y lo achica.' },
  capsula: { n: 'cápsula', i: '‹?›', d: 'suelta un glifo. lo que hace cambia en cada lectura: atrápalo para saberlo.' },
  tinta: { n: 'tintero', i: '¤¶¤', d: 'mucha tinta.' },
  dado: { n: 'dado', i: '[⚃]', d: 'la cara que muestra al romperse decide qué pasa. son seis.' },
  fantasma: { n: 'palimpsesto', i: '···', d: 'invisible hasta que la bola pasa cerca.' },
  palabra: { n: 'palabra', i: 'ABC', d: 'una palabra verdadera entre el ruido. rómpela entera y queda en el códice.' },
  nucleo: { n: 'alef', i: '‹ℵ›', d: 'el corazón del libro de arena. huye cada vez que lo tocas.' },
  polilla: { n: 'polilla', i: 'ж', d: 'la atrae la tinta que llevas; vuela hacia la bola y le come luz. a toda velocidad, la bola la mata sin costo.' },
  capullo: { n: 'capullo', i: '◍◍◍', d: 'al romperse, sale una polilla. adentro de un nido suele haber tinta.' },
  espina: { n: 'zarza', i: '✹✹✹', d: 'quema la luz de la bola al tocarla. solo un choque a toda velocidad la daña.' },
};
const CUENTA_NO = new Set(['acero', 'espejo', 'portal', 'tienda', 'altar', 'opcion', 'fuente', 'nucleo', 'palabra']);
const cuenta = (L) => !CUENTA_NO.has(L.t);

const DADO = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
const DADO_N = ['estalla', 'duplica', 'tinta', 'cápsula', 'calma', 'aceite'];
const DADO_D = ['rompe todo a su alrededor.', 'aparecen dos tomos nuevos.', 'doce gotas de tinta.', 'suelta una cápsula.', 'nada te daña por un rato.', 'la luz vuelve entera.'];

const EFECTOS = [
  { k: 'aceite', n: 'aceite', b: true, d: 'la luz vuelve entera.' },
  { k: 'ancha', n: 'anchura', b: true, d: 'el nido, +4 por 20 s.' },
  { k: 'lenta', n: 'caída lenta', b: true, d: 'sin luz, la bola cae despacio. 15 s.' },
  { k: 'iman', n: 'imán', b: true, d: 'el nido atrae la bola que cae. 20 s.' },
  { k: 'laser', n: 'láser', b: true, d: 'en vuelo, espacio dispara hacia arriba. 15 s.' },
  { k: 'fuego', n: 'fuego', b: true, d: 'la bola atraviesa lo que rompe. 8 s.' },
  { k: 'vida', n: 'aliento', b: true, d: 'una vida más.' },
  { k: 'red', n: 'red', b: true, d: 'una red bajo el nido salva una caída.' },
  { k: 'estrecha', n: 'estrechez', b: false, d: 'el nido, −3 por 15 s.' },
  { k: 'vertigo', n: 'vértigo', b: false, d: 'el empuje se desboca. 12 s.' },
  { k: 'niebla', n: 'niebla', b: false, d: 'solo ves cerca de la bola. 12 s.' },
  { k: 'espejismo', n: 'espejismo', b: false, d: 'izquierda es derecha. 8 s.' },
];
const EF = Object.fromEntries(EFECTOS.map(e => [e.k, e]));
const APARIENCIAS = ['☿', '♃', '♄', '♅', '♆', '♇', '☊', '☋', '⊕', '⊗', '⊛', '⍟'];

const RELIQUIAS = [
  { k: 'ancla', g: '⌘', n: 'ancla', t: 1, d: 'el nido, +2.' },
  { k: 'deposito', g: '◘', n: 'depósito', t: 1, d: '+40% de luz.' },
  { k: 'usura', g: '¤', n: 'usura', t: 1, d: '+50% de tinta; el daño, 20% más.' },
  { k: 'ojo', g: '◎', n: 'ojo de tlön', t: 1, d: 'la carta muestra el mundo entero, y ves los palimpsestos.' },
  { k: 'rebote', g: '⟲', n: 'rebote', t: 1, d: 'una vez por vida, la oscuridad devuelve la bola con un poco de luz.' },
  { k: 'cruz', g: '✚', n: 'cruz', t: 1, d: '+1 vida y +1 de máximo.' },
  { k: 'reloj', g: '⧗', n: 'reloj de arena', t: 1, d: 'con poca luz, el tiempo se espesa.' },
  { k: 'polvora', g: '✸', n: 'pólvora', t: 1, d: 'explosiones más grandes; cada 15 ladrillos, uno estalla.' },
  { k: 'compas', g: '❖', n: 'compás', t: 2, d: 'ves por dónde irá la bola, y dónde caerá.' },
  { k: 'cometa', g: '☄', n: 'cometa', t: 2, d: 'en vuelo, la bola se curva sola hacia los ladrillos.' },
  { k: 'alef', g: 'ℵ', n: 'alef', t: 2, d: 'las cápsulas llegan identificadas.' },
  { k: 'chispa', g: '↯', n: 'chispa', t: 2, d: 'al salir del nido, una chispa rompe lo primero que haya arriba.' },
  { k: 'uroboros', g: '∞', n: 'uróboros', t: 2, d: 'a veces (35%) la bola que cae fuera vuelve sola al nido.' },
  { k: 'vela', g: '¡', n: 'vela', t: 3, d: 'afuera, la luz vuelve sola, despacio.' },
  { k: 'nodo', g: '⌬', n: 'nodo', t: 3, d: 'espejos y portales dan tinta.' },
  { k: 'torre', g: '♜', n: 'torre', t: 3, d: 'los anaqueles se rompen (4 golpes).' },
  { k: 'funes', g: '⌗', n: 'memoria de funes', t: 3, d: 'las cápsulas que ya conoces del códice llegan identificadas.' },
  { k: 'ascua', g: '✶', n: 'ascua', t: 3, d: 'tras 5 golpes sin volver al nido, la bola perfora.' },
];
const REL = Object.fromEntries(RELIQUIAS.map(r => [r.k, r]));

const MEJORAS = [
  { k: 'bola', n: 'vida de reserva', d: '+1 vida al empezar', c: [60, 180] },
  { k: 'luz', n: 'mecha larga', d: '+1,5 de luz máxima', c: [30, 80, 160] },
  { k: 'ancha', n: 'nido ancho', d: '+1 de ancho', c: [25, 70, 160] },
  { k: 'tinta', n: 'tintero heredado', d: '+15 ¶ al empezar', c: [20, 50, 100] },
  { k: 'catalogo', n: 'catálogo', d: 'empiezas con una cápsula conocida', c: [40, 110, 220] },
  { k: 'carto', n: 'cartografía', d: 'la carta recuerda más allá de la luz', c: [35, 120] },
  { k: 'reliq', n: 'anaqueles hondos', d: 'otro nivel de reliquias en juego', c: [50, 150] },
  { k: 'inicio', n: 'herencia', d: 'empiezas con una reliquia', c: [90] },
  { k: 'segunda', n: 'segunda lectura', d: 'al morir, vuelves una vez', c: [250] },
];

const PALABRAS = {
  ALEPH: 'el punto que contiene todos los puntos.',
  'TLÖN': 'un planeta inventado que termina inventándonos.',
  UQBAR: 'un país que solo existe en un ejemplar de una enciclopedia.',
  ZAHIR: 'lo que una vez visto ya no se puede dejar de ver.',
  BABEL: 'todos los libros posibles; casi todos, ilegibles.',
  'HRÖN': 'el objeto que aparece porque alguien lo busca.',
  ORBIS: 'el mundo, cuando se vuelve enciclopedia.',
  TIGRE: 'no el del poema: el otro.',
  ARENA: 'un libro sin primera ni última página.',
  FUNES: 'el que lo recuerda todo y por eso no puede pensar.',
  ESPEJO: 'multiplica.',
  SENDERO: 'se bifurca en el tiempo, no en el espacio.',
};

const BIOMAS = {
  biblioteca: { n: 'la biblioteca', pal: ['lavender', 'blue', 'sapphire', 'sky'], estilo: 'letras', fondo: '·', d: 'galerías de letras. el principio.' },
  tlon: { n: 'tlön', pal: ['rosewater', 'flamingo', 'peach', 'yellow'], estilo: 'runas', fondo: '˙', d: 'los hrönir vuelven a crecer.' },
  espejos: { n: 'los espejos', pal: ['teal', 'sky', 'sapphire', 'green'], estilo: 'griego', fondo: '∙', d: 'espejos sueltos que tuercen el camino.' },
  laberinto: { n: 'el laberinto', pal: ['mauve', 'pink', 'flamingo', 'lavender'], estilo: 'cajas', fondo: '+', d: 'anaqueles que no se rompen. hay que encontrar el paso.' },
  loteria: { n: 'la lotería', pal: ['green', 'yellow', 'peach', 'red'], estilo: 'naipes', fondo: '·', d: 'dados: la cara decide.' },
  arena: { n: 'el libro de arena', pal: ['yellow', 'peach', 'maroon', 'red'], estilo: 'arena', fondo: '.', d: 'la cima. el libro que crece desde arriba.' },
};
const REGS = Object.keys(BIOMAS);
const GLIFOS = {
  letras: ORTO,
  runas: 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ',
  griego: 'αβγδεζηθικλμνξοπρστυφχψω',
  naipes: '♠♣♥♦◆◇',
  arena: '∴∵∶∷⁘⁙:.',
};
const CAJAS = ['╬═╬', '╠═╣', '╪╪╪', '┼─┼', '╋━╋', '╫─╫', '╔╦╗', '╚╩╝', '├┼┤'];
const TRAMA = [' ', '░', '▒', '▓', '█'];

const SALAS = {
  inicio: { n: 'el vestíbulo', g: '◌', d: 'donde empieza cada lectura, abajo de todo.' },
  tienda: { n: 'la librería', g: '$', d: 'una alcoba con reja. golpea lo que quieras comprar; si no te alcanza, rebota.' },
  altar: { n: 'el altar', g: '✦', d: 'tres reliquias: golpea una y las otras se deshacen.' },
  descanso: { n: 'la fuente', g: '♥', d: 'golpéala y recuperas una vida.' },
  misterio: { n: 'lo desconocido', g: '?', d: 'alguien te ofrece algo. la respuesta es un golpe.' },
  elite: { n: 'la bóveda', g: '◆', d: 'reliquias detrás de tomos y ojos. paga bien.' },
  secreta: { n: 'gabinete secreto', g: '✧', d: 'un bloque de roca con una piedra hueca.' },
  jefe: { n: 'el libro de arena', g: 'Ω', d: 'en la cima. crece desde arriba; su corazón huye.' },
  pozo: { n: 'la chimenea', g: '⇡', d: 'un corredor bajo un pozo de la losa: el único lugar por donde sube el nido. tiene tapones.' },
};
const SECRETOS = {
  hueco: { n: 'pared hueca', g: '░', d: 'algunas piedras suenan distinto. tres golpes.' },
  centro: { n: 'el centro', g: '◎', d: 'tres llegadas seguidas al centro exacto del nido encienden la bola.' },
  palabra: { n: 'palabras', g: '❝', d: 'entre el ruido hay palabras verdaderas. el códice las guarda todas.' },
};
const EVENTOS = [
  { t: ['un bibliotecario ciego', 'te ofrece su catálogo'], o: [['pagar 20¶', 'catalogo'], ['robarle', 'robar'], ['seguir', 'nada']] },
  { t: ['un espejo te devuelve', 'otra lectura de ti'], o: [['mirarse', 'mirarse'], ['romperlo', 'romper'], ['seguir', 'nada']] },
  { t: ['un hombre de babilonia', 'reparte suertes'], o: [['apostar 15¶', 'apostar'], ['seguir', 'nada']] },
  { t: ['encuentras un objeto', 'que nadie perdió'], o: [['tomarlo', 'hron'], ['dejarlo', 'nada']] },
  { t: ['una fuente de tinta', 'sin fondo'], o: [['beber', 'beber'], ['llenar el tintero', 'llenar']] },
  { t: ['alguien recuerda', 'cada hoja de cada árbol'], o: [['escucharlo', 'funes'], ['seguir', 'nada']] },
];
// lo que está escrito en las paredes: cada inscripción enseña algo, y el códice la guarda. En el
// campo es solo una marca “; su texto sale en la línea de mensajes cuando entra en la luz
const INSCRIPCIONES = [
  { k: 'anillo', g: 5, s: 'cada piso es un anillo: siempre se vuelve' },
  { k: 'lampara', g: 5, s: 'el nido sube por las chimeneas, con la bola en él' },
  { k: 'aire', g: 5, s: 'el aire de los respiraderos se lleva lo que cae' },
  { k: 'luz', g: 4, s: 'lejos del nido, la oscuridad tiene dientes' },
  { k: 'hueca', g: 4, s: 'hay piedras que suenan huecas' },
  { k: 'portal', g: 4, s: '◐ lleva a un piso de arriba' },
  { k: 'dado', g: 3, s: 'la quinta cara calma; la primera quema' },
  { k: 'centro', g: 3, s: 'el centro exacto del nido, tres veces' },
  { k: 'hron', g: 2, s: 'el hrön vuelve mientras otro lo recuerde' },
  { k: 'polilla', g: 2, s: 'las polillas comen papel, y también luz' },
  { k: 'cima', g: 1, s: 'arriba, un libro que no termina' },
];

// el taller del nido: mejoras de la bola que se compran con la tinta guardada; duran la lectura
const TALLER = [
  { k: 'coraza', n: 'coraza', d: '+2 de luz máxima', c: [12, 25, 45, 70] },
  { k: 'empuje', n: 'empuje', d: 'empuja más fuerte y va más rápido', c: [15, 35, 60] },
  { k: 'filo', n: 'filo', d: 'rompe con menos fuerza', c: [15, 35] },
  { k: 'piel', n: 'piel', d: '−15% de daño', c: [20, 45, 80] },
  { k: 'brasa', n: 'brasa', d: 'afuera recupera luz, despacio', c: [25, 55] },
];

// las zonas del mundo (25-zonas.js), para el códice y la cabecera: se descubren al entrar
const FORMACIONES = {
  galeria: ['la galería', 'tomos en vetas, estalactitas de roca. la biblioteca de siempre.'],
  estanteria: ['las estanterías', 'estantes de piedra en pisos, con pasillos entre medio. los libros se rompen de a uno.'],
  hexagonos: ['los hexágonos', 'una colmena de celdas con dos puertas cada una, y pozos de aire. así es la biblioteca.'],
  letras: ['la página', 'renglones de letras gigantes. casi todo es ruido; algunos renglones dicen algo.'],
  columnata: ['la columnata', 'pisos de columnas con capitel; entre ellas cuelgan tomos.'],
  raices: ['las raíces', 'cuelgan del techo y de franjas de tierra; en las puntas, racimos.'],
  arrecife: ['el arrecife', 'crece desde abajo en ramas, en tres pisos; tiene flores, tinta y zarzas.'],
  nido: ['el nido de polillas', 'membranas de cera y capullos: cada uno suelta una polilla. adentro, cámaras con tinta.'],
  cuevas: ['las cuevas', 'roca maciza con túneles que serpentean y cámaras. se entra por abajo y por los lados.'],
  dedalo: ['el dédalo', 'un laberinto de verdad, de pantallas de largo. en los callejones sin salida hay tesoros.'],
  ruinas: ['las ruinas', 'cuartos derrumbados y columnas rotas, sobre pisos quebrados.'],
  vetas: ['la mina', 'estratos de piedra con vetas de tinta: hay que seguirlas.'],
  dunas: ['las dunas', 'un mar de arena en tres pisos, con cactus de zarza.'],
  zigurat: ['los zigurats', 'pirámides escalonadas de tomos y obeliscos; arriba de cada una, algo.'],
  damero: ['el casino', 'tableros de pólvora y dados, unos sobre otros: un golpe bien puesto lo vuela todo.'],
  geoda: ['las geodas', 'una matriz de roca con cavernas; las geodas tienen cáscara dura y cristales de tinta.'],
  cristales: ['los cristales', 'rayos de acero y espejos que tuercen el camino.'],
  espiral: ['las espirales', 'brazos de anaqueles que dan vueltas; el tesoro, al centro.'],
  zarzal: ['el zarzal', 'zarzas espesas, y claros con tinta y flores.'],
  puente: ['el abismo', 'aire, viento fuerte, puentes de piedra e islas que flotan.'],
};

const CODICE = [
  { cat: 'ladrillos', items: Object.entries(TIPOS).map(([k, v]) => ({ id: 'l:' + k, g: v.i, n: v.n, d: v.d })) },
  { cat: 'cápsulas', items: EFECTOS.map(e => ({ id: 'c:' + e.k, g: e.b ? '+' : '−', n: e.n, d: e.d })) },
  { cat: 'reliquias', items: RELIQUIAS.map(r => ({ id: 'r:' + r.k, g: r.g, n: r.n, d: r.d })) },
  { cat: 'dados', items: DADO.map((g, i) => ({ id: 'd:' + i, g, n: DADO_N[i], d: DADO_D[i] })) },
  { cat: 'lugares', items: Object.entries(SALAS).map(([k, v]) => ({ id: 't:' + k, g: v.g, n: v.n, d: v.d })) },
  { cat: 'zonas', items: Object.entries(FORMACIONES).map(([k, [n, d]]) => ({ id: 'f:' + k, g: '◇', n, d })) },
  { cat: 'regiones', items: Object.entries(BIOMAS).map(([k, v]) => ({ id: 'b:' + k, g: v.fondo, n: v.n, d: v.d })) },
  { cat: 'secretos', items: Object.entries(SECRETOS).map(([k, v]) => ({ id: 'x:' + k, g: v.g, n: v.n, d: v.d })) },
  { cat: 'palabras', items: Object.entries(PALABRAS).map(([k, v]) => ({ id: 'p:' + k, g: '❝', n: k, d: v })) },
  { cat: 'paredes', items: INSCRIPCIONES.map(x => ({ id: 'i:' + x.k, g: '“', n: x.s.split(' ').slice(0, 3).join(' ') + '…', d: x.s })) },
];
const TOTAL_CODICE = CODICE.reduce((a, c) => a + c.items.length, 0);
const NOMBRE_CODICE = Object.fromEntries(CODICE.flatMap(c => c.items.map(x => [x.id, x.n])));
const contados = () => CODICE.reduce((a, c) => a + c.items.filter(it => S.codice[it.id]).length, 0);
