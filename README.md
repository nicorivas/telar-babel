# babel

Un breakout roguelike con estética de terminal, hecho para correr como pestaña del dashboard de
telar. Es una prueba (Nico, 6-oct-2026): **no está commiteado**, y la carpeta está en
`.git/info/exclude` para que ningún `git add` de otra sesión se la lleve.

## Archivos

| archivo | qué es |
|---|---|
| `index.html` | el marco: el canvas y un `<script src>` por archivo de `src/`, en orden. Se abre directo en un navegador para probar |
| `src/` | el juego, un archivo por área: `00-motor` (grilla, braille, color, sonido, memoria), `10-datos`, `20-mundo` (la forma del mundo y el plan), `22-trozos` (generar de a pedazos), `24-lugares` (salas, chimeneas, portales, palabras), `25-zonas` (las veinte zonas), `30-lectura` (estado, empezar, guardar), `40-paleta` (el nido y la cámara), `50-bola`, `55-libro` (el jefe), `60-paso` (el tick), `70-dibujo`, `80-pantallas` (portada, scriptorium, códice, fin), `90-entrada` (teclado), `99-bucle` |
| `casa` | el `home` de la sección en telar: junta `src/` en un solo html (telar lo mete como `srcdoc`, sin rutas relativas) y devuelve la página |
| `antes/` | versiones viejas, de referencia: el monolito de la paleta clásica y `v3-mundo-chico/` (el mundo de seis pisos de 180 columnas, antes de agrandarlo) |

La grilla tiene capas por celda (`00-motor`): un tinte translúcido debajo de todo (el viento),
el fondo opaco (vídeo inverso, cajas), el glifo con su color y su brillo, y los puntos braille,
que se dibujan en las celdas vacías y nunca sobre un fondo opaco, pero sí sobre el tinte.

Los archivos de `src/` son scripts clásicos que comparten el ámbito global, no módulos: se
cargan en orden y lo que uno declara lo ven los demás. Lo de primer nivel que corre al cargar
solo puede usar lo de archivos anteriores; lo que corre después (el bucle, las teclas) ve todo.
Pasar a módulos con imports explícitos obliga a juntar el estado compartido en un objeto:
conviene cuando el diseño se asiente.

La memoria del juego vive fuera del repo, en `~/.local/state/babel/memoria.json` (el html armado
para telar, al lado). La escribe el panel de telar cuando el juego guarda. Abierto directo en un
navegador, el juego usa `localStorage`.

## Cómo se juega

El mundo es **una sola biblioteca de diez pisos**. Cada piso es un anillo de 3600 columnas,
ochenta pantallas de vuelta (si caminas siempre hacia un lado, vuelves), y tres pantallas de
alto. Abajo de cada piso corre **el andén**, seis filas libres por donde anda el nido. Entre piso
y piso hay una losa de roca con seis a ocho **pozos**, y bajo cada pozo, **una chimenea**: un
corredor sin piedra, con barandas `┃` que tienen huecos para la bola y flechas `⇡` tenues por el
medio. Es el único lugar por donde sube el nido. Tiene dos o tres tapones de tomos, y a veces la
boca del pozo también está tapada.

**Tú manejas la bola. La plataforma es el nido, la casa.** Es la lógica del survival: salir a
explorar tanto como quieras, y volver a casa a guardar lo que juntaste y mejorar la bola.

- **En el nido**, `← →` lo mueven por el andén, `↓` abre **el taller** y espacio lanza la bola.
  Dentro de una chimenea, `↑` lo sube por tramos de tres filas que tardan 0,8 s (dejarlo apretado
  sigue subiendo); afuera, no. El nido no baja nunca, solo sube con la bola encima y, mientras
  sube, no sale de la chimenea: el ciclo es explorar el piso desde el andén, encontrar una
  chimenea, abrirla y subir. Las chimeneas ya vistas del piso aparecen en el borde de la luz.
- Algunos bordes de zona tienen **puertas**: tres tomos que cierran el andén hasta que la bola
  los rompe.
- **En vuelo**, las flechas empujan la bola, con inercia. Rompe lo que choca con fuerza (a toda
  velocidad, el golpe vale doble). Bajo la línea del nido hay oscuridad: la bola no entra ahí.
- **La luz es la vida de la bola** (la barra `☼` de la cabecera, y el halo). No se gasta sola: la
  gastan lo que encuentras. Los ojos le disparan, las polillas le comen luz (salvo que las choques
  a toda velocidad) y las zarzas `✹✹✹` la queman al tocarlas. En el nido se recupera entera.
- **El peligro crece con la distancia al nido** (el medidor `▂▄▆█` de la cabecera): lejos vienen
  más polillas, los ojos disparan más seguido y lo que rompes rinde más. A las polillas, además,
  **las atrae la tinta que llevas**.
- **Lo que juntas viaja en la bola** (`¶+23` en la cabecera, `¶ 7 +23` en el panel) y solo se
  guarda al llegar al nido; si la bola se pierde, se pierde también. En las tiendas se paga
  primero con lo que trae la bola.
- **Sin luz, la bola se apaga:** no rebota ni rompe nada y cae despacio, como con paracaídas
  (a lo más ~11 filas por segundo), mientras el viento la corre de lado. **Las flechas pasan al
  nido** para ponerlo debajo: el momento breakout. Si cae fuera del nido, o se posa sobre otra
  cosa, se pierde una vida y lo que llevaba. Morir cerca de casa a veces se salva; lejos, no.
- **El taller** (`↓` en el nido) mejora la bola con la tinta guardada en casa, para toda la
  lectura: coraza (más luz), empuje, filo (rompe con menos fuerza), piel (menos daño) y brasa
  (afuera recupera luz despacio).
- **El viento de los respiraderos.** Cada piso tiene pocas corrientes grandes y parejas (tramos de
  30 a 60 celdas en la misma dirección) que empujan de lado y se corren despacio; la calma es
  alrededor de un 12%, y arriba sopla más fuerte.
  A la bola apagada se la lleva del todo, así que cae en diagonal y hay que leer hacia dónde va
  para poner el nido debajo; a la bola con luz la empuja menos, pero volar contra la corriente
  gasta. También arrastra las cápsulas y los pedazos que caen. Se ve en tres capas: un tinte
  apenas más claro donde la corriente es fuerte, hebras de aire (líneas braille que corren con
  ella) y los bordes de la lámpara como veleta: en cada fila, `‹ «` o `› »` según hacia dónde
  sopla a esa altura, `┆` en la calma. Para que la bola no se pierda entre las hebras, estas no
  se le acercan; y apagada es un `●` que parpadea, con una plomada `╎` hasta la altura del nido
  que marca dónde está.
- La cámara sigue a la bola afuera y al nido con la bola en él. Si el nido queda fuera de la
  vista, un `⌂` en el borde dice dónde está.
- Los ojos disparan a la bola (le quitan luz) o al nido (lo aturden); las polillas vuelan hacia
  la bola y le comen luz, salvo que las choque a toda velocidad.
- `p` pausa (ahí están los controles), `m` sonido (apagado de entrada), `⇧R` empieza una lectura
  nueva al tiro, `Tab` abre el panel cuando la pestaña es angosta. Se juega solo con teclado.
- `o` entra al **modo observador**, para mirar el mundo generado: el juego se congela, las flechas
  mueven la vista por donde sea (también hacia abajo), `⇧` va más rápido (240 columnas por
  segundo) y se ven los secretos, los fantasmas y las salas en la carta. Mirar no cuenta como
  explorar: no descubre lugares ni zonas. `o` o `Esc` vuelven exactamente adonde estabas.
- `v` cambia la escala de la carta.

## El mundo

Cada piso se divide en **zonas** de 150 a 540 columnas (de tres a doce pantallas de ancho), y
cada zona pinta todo el alto del piso, menos el andén, con una forma propia (`src/25-zonas.js`).
Son unas 130 por mundo, de veinte tipos, elegidos según la región, sin dos iguales seguidas. Cada
una se descubre en el códice al entrar, y su nombre va en la cabecera.

- **De la biblioteca:** la galería de siempre (tomos en vetas, estalactitas), las estanterías
  (estantes `═` en pisos, con libros de a uno y pasillos), los hexágonos (una colmena de celdas
  con dos puertas cada una y pozos de aire), la página (renglones de letras gigantes; casi todos
  son ruido, algunos dicen algo) y la columnata (pisos de columnas con capitel).
- **Orgánicas:** las raíces (cuelgan del techo y de dos franjas de tierra), el arrecife (crece
  desde abajo en tres pisos), el nido de polillas (membranas de cera, capullos `◍`, cámaras con
  tinta), las cuevas (roca maciza con túneles y cámaras; se entra por abajo y por los lados) y el
  zarzal.
- **Geométricas:** el dédalo (un laberinto de verdad de pantallas de largo, armado en bloques
  conectados; tesoros en los callejones sin salida), las ruinas, los zigurats con obeliscos, el
  casino (tableros de pólvora y dados), las espirales y los cristales (rayos de acero y espejos).
- **De recursos y de aire:** la mina (estratos de piedra con vetas de tinta), las geodas (en una
  matriz de roca con cavernas), las dunas (un mar de arena en tres pisos) y el abismo (aire,
  viento fuerte, puentes e islas que flotan).

**El mundo se genera de a trozos** (`src/22-trozos.js`): pedazos de 60 columnas por un piso,
cuando la luz se acerca (uno por cuadro alrededor de la vista) o cuando algo los lee. Cada trozo
sale siempre igual, sin importar el orden: lo que se calcula celda a celda es función de la celda,
y lo que se siembra (raíces, geodas, zigurats…) sale del azar propio de cada pieza y se vuelve a
generar igual del otro lado del borde. Un trozo tarda unos 2 ms (el peor, unos 8). Al empezar se
decide solo el plan: zonas, regiones, pozos, salas, portales y palabras, en menos de 10 ms.
Al guardar va solo lo que cambió: el estado de cada ladrillo tocado (por su celda), los ladrillos
nuevos y lo explorado, en tramos. Al retomar, cada trozo vuelve a aplicar lo suyo cuando se genera.

## Lo roguelike

- **Cada lectura es distinta.** Una semilla de seis letras genera el mundo entero: regiones,
  pozos, lugares, portales, palabras y qué glifo es cada cápsula. «La lectura del día» usa la
  misma semilla para todos.
- **Mundo abierto.** Seis regiones con reglas propias (biblioteca, Tlön, espejos, laberinto,
  lotería y el libro de arena en la cima), en manchas grandes que cruzan pisos: la biblioteca
  abajo, la arena arriba. Cada piso tiene unas catorce salas (librerías, altares, fuentes,
  misterios, bóvedas y gabinetes) dentro de las zonas, a cualquier altura. Cada una es una alcoba
  con reja `┈` abajo y, debajo, un pozo sin piedra hasta el andén: la bola siempre puede llegar.
- Dentro de bloques de roca hay gabinetes secretos con una piedra hueca `░`. Cinco pares de
  portales: la bola entra por `◐` y el nido salta al andén del `◑`, dos o tres pisos más arriba.
- **La carta del panel**, en braille, se revela por donde pasa la luz. Tiene dos escalas (`v`):
  alrededor (unas ocho pantallas de ancho por diez de alto) y la biblioteca entera, con lo
  explorado del color de su región. Marca salas, chimeneas `⇡`, portales y el nido `⌂`; el `Ω` de
  la cima se ve desde el principio, y la cabecera tiene una brújula hacia él.
- **Alta dificultad.** Tres vidas y muerte permanente. La bola acelera con los golpes y con la
  altura; hay ojos que disparan, polillas que vuelan hacia la paleta desde el piso 2, y un jefe
  que crece desde arriba y fija la lámpara hasta que lo cierras.
- **Progreso lento.** Los folios (§) se ganan al terminar una lectura (pisos subidos, lugares
  hallados, bóvedas, palabras, descubrimientos) y se gastan en el scriptorium, con mejoras caras.
- **Progreso por aprender.** Lo que hace cada cápsula cambia de glifo en cada lectura: hay que
  atraparla para saberlo. Las seis caras del dado tienen efectos fijos que se aprenden. Hay
  secretos, y las paredes tienen inscripciones `“` que enseñan reglas: cuando una entra en la
  luz, su texto sale en la línea de mensajes. En el campo no hay texto de tutorial. El códice
  tiene 92 entradas
  y cada una nueva da folios.

## La estética

Todo vive en una grilla de celdas de ancho fijo y alto de línea fijo (86×36, o 48×36 si la
pestaña es angosta); la vista del mundo es de 45×32 celdas. La bola, el rastro y las chispas son puntos braille (2×4 por celda), así el
movimiento es fino sin salirse de la grilla. Los tomos muestran su vida con vídeo inverso o con la
trama `░▒▓█`; los ladrillos de cada región son letras, runas, griego, cajas, naipes o arena. Paleta
catppuccin mocha, brillo (bloom) y líneas de barrido; `brillo` se apaga desde el menú o solo, si
la máquina no llega a 30 fps.

## En telar

`[secciones.babel]` en `~/.config/telar/config.toml` pone la pestaña «babel» en el dashboard
(respaldo de antes: `config.toml.antes-de-babel`). Para que el juego recuerde, telar necesita el
contrato `memoria` del lienzo, que quedó **sin commitear** en `~/Life/nico/proyectos/telar`
(`seccion.py`, `hoy.ts`, `dia.ts`, `cli.ts`, la prueba y `docs/contratos.md`) e instalado como
`.vsix` local sobre la 0.1.12. Sin eso el juego corre igual, pero avisa que no tiene memoria.

Deshacer todo: borrar `[secciones.babel]` de la config, `git checkout` de esos seis archivos en
telar, reinstalar la extensión publicada (`code --install-extension nicorivas.telar-hilos
--force`) y borrar esta carpeta y su línea en `.git/info/exclude`.

## Depuración

`index.html?debug=1` muestra los fps y expone `window.babel`; con `&auto=1` juega un piloto que
sigue la bola y sube solo, y `&turbo=4` acelera el reloj. Teclas en debug: `c` suelta una cápsula,
`r` da una reliquia, `t` tinta, `j` lleva la lámpara al jefe, `h` golpea su corazón;
`babel.irA('tienda')` lleva el nido al andén bajo un lugar de ese tipo y `babel.irZona('dedalo')`,
bajo una zona. El piloto busca una chimenea después de 25 s en cada piso, y si la bola pasa 8 s
sin romper nada, la vuelve al nido (una trampa: es para probar, no para jugar). Los errores con
`file://` llegan mudos («Script error.»); para verlos, abrir el html armado por `casa`.

Historia (todo el 6-oct): la primera versión eran salas cerradas con puertas y un mapa de nodos;
Nico no la sintió como mundo abierto y la bola tardaba en llegar a los ladrillos. La segunda era
el mundo abierto con paleta clásica y la bola libre, pero la bola se iba lejos y había que
esperarla; está en `antes/babel-paleta-monolito.html`. En la tercera, la de ahora, la bola se
maneja con luz finita y el nido es la casa (idea de Nico). La cuarta, la de ahora, agranda el
mundo cien veces (Nico: «piensa 100x»): diez pisos de ochenta pantallas, zonas de varias
pantallas cada una, generación de a trozos, y el nido en andenes y chimeneas, porque en un piso
de tres pantallas de alto la piedra lo encerraría si pudiera subir por cualquier parte.

En telar es un **módulo** (`modulo.toml`): una app del panel, la que arma `casa`. Se instala con `[modulos.babel] carpeta = "~/Life/agentes/kichoro/babel"`.
