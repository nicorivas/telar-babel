# babel

Un breakout roguelike con estética de terminal, hecho para correr como pestaña del dashboard de
telar. Es una prueba (Nico, 6-oct-2026): **no está commiteado**, y la carpeta está en
`.git/info/exclude` para que ningún `git add` de otra sesión se la lleve.

## Archivos

| archivo | qué es |
|---|---|
| `index.html` | el marco: el canvas y un `<script src>` por archivo de `src/`, en orden. Se abre directo en un navegador para probar |
| `src/` | el juego, un archivo por área: `00-motor` (grilla, braille, color, sonido, memoria), `10-datos`, `20-mundo`, `30-lectura` (estado, empezar, guardar), `40-paleta` (paleta y cámara), `50-bola`, `55-libro` (el jefe), `60-paso` (el tick), `70-dibujo`, `80-pantallas` (portada, scriptorium, códice, fin), `90-entrada` (teclado), `99-bucle` |
| `casa` | el `home` de la sección en telar: junta `src/` en un solo html (telar lo mete como `srcdoc`, sin rutas relativas) y devuelve la página |
| `antes/` | versiones viejas en un solo archivo, de referencia |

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

El mundo es **una sola biblioteca de seis pisos**. Cada piso es un anillo de 180 columnas (si
caminas siempre hacia un lado, vuelves) y los pisos se comunican por **pozos** en las losas de
roca; algunos vienen tapados con tomos.

**Tú manejas la bola. La plataforma es el nido, la casa.** Es la lógica del survival: salir a
explorar tanto como quieras, y volver a casa a guardar lo que juntaste y mejorar la bola.

- **En el nido**, `← →` lo mueven, `↑` lo sube por tramos de tres filas que tardan 0,8 s, `↓`
  abre **el taller** y espacio lanza la bola. El nido no baja nunca, y solo sube con la bola
  encima: el ciclo es salir, abrir camino, volver y avanzar la casa.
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
  mueven la vista por donde sea (también hacia abajo), `⇧` va más rápido y se ven los secretos,
  los fantasmas y la carta entera. Mirar no cuenta como explorar: no descubre lugares ni formas.
  `o` o `Esc` vuelven exactamente adonde estabas.

## El mundo

Sobre el terreno de ruido de cada piso se estampan entre 7 y 10 **formaciones**
(`src/25-formaciones.js`), elegidas según la región, unas 40 por mundo. Cada una limpia su caja
con un margen, para leerse como una cosa y no como ruido, y esquiva los lugares y los corredores
de los pozos. Las que llevan piedra se quedan en la parte alta: el nido anda por abajo y no
puede bajar, así que la piedra abajo lo encerraría. Cada una se descubre en el códice al verla.

- **Orgánicas:** cuevas (roca maciza con túneles finos que entran desde el borde y algo al
  fondo), raíces (cuelgan del techo y se ramifican), arrecife (crece en ramas desde abajo), dunas,
  geoda (cáscara dura, cristales de tinta adentro), nido de polillas (capullos `◍` que sueltan una
  polilla al romperse).
- **Geométricas:** hexágonos (la colmena de la biblioteca, con puertas), estantería (estantes
  `═` con libros de colores), dédalo (un laberinto de verdad, tesoros en los callejones sin
  salida), espiral, columnata, ruinas, letras (una palabra gigante en bloques: BABEL, ZAHIR…),
  zigurat, cristales (rayos de anaqueles y espejos), damero (pólvora intercalada), puente.
- **Recursos y peligro:** vetas de tinta (piedra maciza que se mina desde abajo), zarzal (un
  claro con tesoro rodeado de zarzas).

## Lo roguelike

- **Cada lectura es distinta.** Una semilla de seis letras genera el mundo entero: regiones,
  pozos, lugares, portales, palabras y qué glifo es cada cápsula. «La lectura del día» usa la
  misma semilla para todos.
- **Mundo abierto.** Seis regiones con reglas propias (biblioteca, Tlön, espejos, laberinto,
  lotería y el libro de arena en la cima). Librerías, altares, fuentes, bóvedas y misterios
  cuelgan del techo de cada piso. Bajo cada uno hay una reja `┈` que deja pasar la bola y no la
  lámpara, para que nadie quede encerrado.
- Dentro de bloques de roca hay gabinetes secretos con una piedra hueca `░`. Los portales `◐`
  llevan a un piso de más arriba. La carta del panel, en braille, se revela por donde pasa la
  luz; el `Ω` de la cima se ve desde el principio, y la cabecera tiene una brújula hacia él.
- **Alta dificultad.** Tres vidas y muerte permanente. La bola acelera con los golpes y con la
  altura; hay ojos que disparan, polillas que vuelan hacia la paleta desde el piso 2, y un jefe
  que crece desde arriba y fija la lámpara hasta que lo cierras.
- **Progreso lento.** Los folios (§) se ganan al terminar una lectura (pisos subidos, lugares
  hallados, bóvedas, palabras, descubrimientos) y se gastan en el scriptorium, con mejoras caras.
- **Progreso por aprender.** Lo que hace cada cápsula cambia de glifo en cada lectura: hay que
  atraparla para saberlo. Las seis caras del dado tienen efectos fijos que se aprenden. Hay
  secretos, y las paredes tienen inscripciones `“` que enseñan reglas: cuando una entra en la
  luz, su texto sale en la línea de mensajes. En el campo no hay texto de tutorial. El códice
  tiene 91 entradas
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
`babel.irA('tienda')` lleva la lámpara a un lugar de ese tipo.

Historia (todo el 6-oct): la primera versión eran salas cerradas con puertas y un mapa de nodos;
Nico no la sintió como mundo abierto y la bola tardaba en llegar a los ladrillos. La segunda era
el mundo abierto con paleta clásica y la bola libre, pero la bola se iba lejos y había que
esperarla; está en `antes/babel-paleta-monolito.html`. En la tercera, la de ahora, la bola se
maneja con luz finita y el nido es la casa (idea de Nico).
