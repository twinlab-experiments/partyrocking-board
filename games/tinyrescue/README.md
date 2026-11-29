# 🐣 Tiny Rescue

Un juego de puzles en el que un grupo de tinis (bolitas con orejas de hoja) sale de su casa y anda solo. No se les puede mandar: hay que **colocar piezas en el escenario** para llevarlos a la casita de la estrella. Las piezas son puentes, rampas, escaleras, barreras, trampolines, ventiladores, flechas, colchones, globos y portales.

Se inspira en el género de Lemmings y en juegos de construir caminos para personajes autónomos (MouseCraft, Humanity, Contraption Maker), con un mundo de juguete de colores pastel. A diferencia de Lemmings, las habilidades no se dan a cada personaje: están en los objetos que se ponen en el escenario, que mañana serán **piezas físicas** sobre la mesa. Personajes, arte, niveles y código son originales.

## Cómo se juega

- **Arrastrar** una pieza del inventario (a la derecha) al escenario la coloca.
  - Mientras se arrastra, una sombra verde dice que cabe ahí y una roja que no.
  - Las piezas se ajustan a una rejilla de 20.
- **Arrastrar** una pieza del escenario la mueve. **Un toque** la gira (rampa, trampolín, ventilador y flecha). **Devolverla al inventario** la quita.
- **Antes de pulsar ▶**, una línea de puntos enseña por dónde irán los tinis (una por cada color, todas a la vez: unos pueden abrir puertas a otros), y se actualiza mientras se arrastra una pieza. Al final de la línea sale:
  - ✓ si llegan a la meta;
  - **!** si se caen o se mojan;
  - **?** si se quedan dando vueltas.

  En los primeros niveles se ve el camino entero. En los difíciles, solo los primeros segundos (`prevision` del nivel), para que haya que pensar.
- **▶** suelta a los tinis, que salen de casa uno a uno. Se pueden seguir poniendo piezas mientras andan, y **⏸** lo para todo.
- **↺** devuelve a los tinis a casa y deja las piezas. Durante la ronda, vuelven a salir enseguida. 🗑 quita todas las piezas.
- **⏩** pone la velocidad rápida. También se pone sola cuando ya han salido todos y nadie toca nada en 4 s, y se quita al tocar algo.
- 🔊 silencia el sonido y **▦** abre los niveles (también «Mis niveles», los del editor, y el 🛠 editor).
- **⟲** (o la tecla G) gira todo el juego 180°: escenario, barra e inventario, para jugar desde el otro lado de la mesa. En cooperativo, así se le da la vista «derecha» al jugador de enfrente.
- **Mano que enseña:** en los niveles 1, 2 y 4, una mano arrastra la pieza a su sitio hasta que el jugador lo hace. En el 4, además, da toquecitos para girar el trampolín.
- La barra de arriba enseña:
  - el nivel y sus mejores estrellas;
  - los tinis a salvo (por ejemplo, 3 / 6);
  - el objetivo 🏠, cuántos tienen que llegar.
- **Bayas 🫐:** cada nivel tiene tres, a menudo fuera del camino más fácil (en lo alto de un salto, en una repisa, al borde del precipicio). Las coge el primer tini que pasa por encima.
- **Estrellas:**
  - ★ al llegar al objetivo;
  - ★★ si llegan todos;
  - ★★★ si además se han cogido todas las bayas.

  Así cada nivel tiene una solución sencilla y otra para expertos. Al terminar, la tarjeta enseña las bayas que faltan y una pista («¡Te faltan bayas!»). No hay vidas ni esperas: se reintenta cuanto se quiera.
- Atajos de teclado: espacio (▶/⏸), R (otra vez), N o Intro (siguiente, al ganar), M (sonido) y F (rápido).

## Los tinis

| Estado | Qué hacen |
|---|---|
| caminar | Andan solos. Suben escalones pequeños, siguen rampas y puentes y dan media vuelta contra una pared o barrera. |
| caer | Sin suelo bajo los pies o tras un salto. Si caen de muy alto (más de 250) se marean y se van flotando en una burbuja, salvo sobre un colchón. |
| subir / bajar | Por una escalera. Suben desde abajo, y bajan si la escalera está en el borde de un hueco. |
| volar | En la corriente de un ventilador. |
| celebrar | Han llegado a la meta: dan un saltito y entran. |
| mareado | Una burbuja los lleva fuera, por una caída alta o al caer al agua. Nada de violencia. |

Los tinis no chocan entre sí, así no se atascan ni se amontonan. Si todos los que quedan han dado ya tres vueltas seguidas sin avanzar, la ronda termina enseguida (y como mucho a los 30 s sin novedades). Al ganar, los rescatados bailan delante de su casa.

## Elementos de los niveles

Además de las piezas que pone el jugador, un nivel puede traer:

| Elemento | Qué hace |
|---|---|
| 🔴 Botón | Cuando un tini lo pisa, abre su puerta y se queda verde. Un cable de puntitos enseña qué puerta abre. |
| 🚪 Puerta | Una pared hasta que se pisa su botón; entonces baja al suelo. Al reiniciar se vuelve a cerrar. No se pueden poner piezas dentro. |
| 🏠 Casas y metas de colores | Varias casas de salida (salen por turnos) y metas de colores: cada tini solo entra en la casa de su color y pasa de largo por las demás. |
| ➡️ Cinta transportadora | Lleva a los tinis: a favor van más rápido; en contra no avanzan. Un botón puede cambiarla de sentido. |
| 💧 Charco | A los tinis no les gusta mojarse: se dan la vuelta, salvo que pasen por encima de una pieza (un puente) o lo salten. |
| 🦔 Erizo dormido | Corta el paso. Hay que subirlo con una rampa o saltarlo con un trampolín. No se pueden poner piezas encima. |

(Se probó un ascensor, pero con personajes que andan solos se bajan de la plataforma a medio camino: queda fuera hasta encontrarle una forma que funcione.)

## Piezas

| Pieza | Qué hace | Orientaciones |
|---|---|---|
| 🌉 Puente | Una pasarela para cruzar un hueco (240 de largo). | — |
| 📐 Rampa | Sube o baja un escalón de 80. | sube a la derecha / a la izquierda |
| 🪜 Escalera | Sube o baja 160 en vertical. | — |
| 🚧 Barrera | Pared: los tinis se dan la vuelta. | — |
| 🔵 Trampolín | Salto hacia arriba o en diagonal. | arriba, derecha, izquierda |
| 🌀 Ventilador | Corriente de aire que eleva (400 de alto) o empuja de lado (300). | arriba, derecha, izquierda |
| ➡️ Flecha | Cambia la dirección de los tinis que pasan. | derecha / izquierda |
| 🟣 Colchón | Amortigua las caídas altas (rebotan un poco). | — |
| 🎈 Globos | Cada tini que pasa coge un globo y sube flotando 260 mientras avanza despacio. Contra una pared, sube pegado a ella. Arriba (o al tocar un techo) lo suelta y cae desde ahí. | — |
| 🌀 Portal | Se ponen de dos en dos: lo que entra por uno sale por el otro. | — |

## Niveles

| # | Nombre | Qué enseña | Para ★★★ |
|---|---|---|---|
| 1 | El pequeño puente | Arrastrar una pieza: un puente sobre el hueco (con mano que enseña). | Las bayas están en el camino. |
| 2 | Cuesta arriba | Una rampa para subir a la plataforma alta (con mano). | En el camino. |
| 3 | Media vuelta | Barrera o flecha antes del precipicio. | Darles la vuelta justo en el borde. |
| 4 | Salto divertido | El puente no llega: trampolín, girado hacia el hueco con un toque. | Una baya está en lo alto del salto. |
| 5 | La gran escalera | Dos escaleras y una rampa para tres desniveles. | Usar una escalera para la repisa de la baya y la rampa para el último escalón. |
| 6 | Volando | Pasar una roca (escalera o trampolín) y subir con el ventilador. | Solo el salto del trampolín coge la baya del aire. |
| 7 | Construye el camino | Puente y rampa, con piezas de sobra. | Una escalera para la repisa de arriba. |
| 8 | La gran aventura | Dos caminos: puente y trampolín por arriba, o colchón y ventilador por abajo. | El camino de abajo, que es más largo, coge todas las bayas. |
| 9 | El botón | Una puerta corta el paso. Su botón está en una repisa detrás: una escalera para subir a pisarlo. | Un trampolín por el camino para la baya del aire. |
| 10 | Cada uno a su casa | Rosas y azules se cruzan: puente y rampa sirven a los dos (y el trampolín los lanza a ambos). | Trampolín antes del hueco. |
| 11 | Abre paso | La puerta del centro corta el paso a los dos colores; el botón está en la repisa de los azules. | Todos a salvo (las bayas están en los caminos). |
| 12 | Charcos y erizos | Tres obstáculos y tres piezas (puente, rampa, trampolín): cada una vale para más de uno, pero hay que repartirlas. | Puente en el primer charco, rampa en el erizo y trampolín en el último charco. |
| 13 | La cinta | La cinta va en contra; su botón está en una repisa. Después, un hueco y un charco. | Trampolín antes del último charco. |
| 14 | Globos | El globo sube 260 y el muro mide 320: primero hay que subir al escalón (rampa o escalera) y poner allí los globos. | Un trampolín arriba, para la baya del cielo. |

`npm test` comprueba tres cosas:
- que **ningún nivel se supera sin piezas**;
- que **cada nivel se supera con sus soluciones**;
- que **la primera solución consigue ★★★**.

## Arquitectura

Plataforma de la mesa: JavaScript sin compilar, sin frameworks ni dependencias (como el resto del proyecto) y Canvas 2D. No hay motor de físicas: los tinis no son cuerpos rígidos, sino una máquina de estados con gravedad, superficies, paredes y zonas. Así su movimiento es estable y predecible, y las reglas se pueden llevar a Unity tal cual. Las reglas, los datos y la física no tocan el DOM: se prueban en Node (`test/tinyrescue.js`).

| Módulo | Fichero | Qué hace |
|---|---|---|
| Configuración | `js/config.js` | Tamaño del mundo (1600 × 1000), rejilla, velocidades, gravedad, alturas, tiempos. |
| Piece Registry | `js/piezas.js` | El catálogo: tamaño, orientaciones y forma de cada pieza (superficies, paredes, zonas y puntos que deben quedar libres). |
| Physics and Collision | `js/mundo.js` | Superficies por donde se anda, paredes y zonas del terreno, de los botones y puertas y de las piezas; consultas de suelo, aterrizaje y choque. |
| Piece Manager | `js/gestor-piezas.js` | La única puerta para cambiar piezas: `colocar`, `mover`, `rotar`, `quitar`, `sinContacto` y `valida`. Reparto del inventario en el cooperativo. |
| Character Controller | `js/criaturas.js` | La máquina de estados de los tinis. |
| Game Engine + Game State | `js/partida.js` | Salida de tinis, paso fijo, recuento, bayas, atascos, fin de ronda y estrellas. |
| Previsualización | `js/prevision.js` | Simula un tini fantasma con las piezas puestas (o arrastradas) y devuelve su camino y dónde acaba. |
| Level Manager | `js/niveles.js` + `js/gestor-niveles.js` | Los niveles como datos, el desbloqueo y las mejores estrellas (`localStorage`). El gestor es el común de la plataforma (`public/lib/gestor-niveles.js`) con la clave de Tiny Rescue. |
| Renderer | `js/render.js` + `js/render-piezas.js` | El paisaje (pintado una vez por nivel), las piezas, los tinis y las partículas: con sus sprites si los hay y, si no, dibujados por código. |
| Sprites | `js/sprites.js` | Sobre el cargador común (`public/lib/sprites.js`): dónde va cada sprite respecto a su apoyo (`CAJAS`), las texturas que se repiten y las capas que se tiñen. Ver [Gráficos](#gráficos) y [`ASSETS.md`](ASSETS.md). |
| Input Adapter + Drag and Drop | `js/arrastre.js` | Pointer Events → operaciones del gestor de piezas. Varios punteros a la vez. |
| Piezas de la mesa | `js/entrada-mesa.js` | Los sucesos `pieza:*` de la plataforma → las mismas operaciones. |
| Audio Manager | `js/audio.js` | Los efectos de Tiny Rescue sobre el sintetizador común (`public/lib/sonido.js`: tonos, ruido, un mínimo entre repeticiones y una musiquilla suave). |
| Interfaz | `js/ui.js` + `estilo.css` | Barra, inventario, fin de ronda y selector de niveles. |
| Mano que enseña | `js/tutorial.js` | La mano del tutorial de los primeros niveles. |
| Efectos | `js/efectos.js` | Sonidos y partículas de los sucesos de la partida y del arrastre (los comparten el juego normal y la carrera). |
| Arranque | `js/juego.js` | Une los módulos y lleva el bucle (simulación a 60 pasos por segundo, ×2 en rápido). Con `?modo=carrera` arranca la carrera. |
| Carrera para dos | `js/carrera.js` + `js/niveles-carrera.js` | Dos juegos completos, uno en cada mitad de la pantalla, las rondas y el marcador. |
| Editor de niveles | `js/editor.js` + `js/editor-nivel.js` | Herramientas, panel, probar, grabar la solución, guardar y exportar. Las operaciones sobre el nivel (`editor-nivel.js`) no tocan el DOM y se prueban en Node. |

El renderizador dibuja en el contenedor de su lienzo (toda la pantalla, o media en la carrera), con el tamaño de mundo que le den (`juego.config`), y sabe si su contenedor está girado 180° (`escena.girado`) para pasar de coordenadas de pantalla a las del mundo.

## 👥 Cooperativo

El botón 👥 de la barra activa el cooperativo, para dos jugadores en lados opuestos de la mesa:
- Aparece un segundo inventario en el otro lado, girado hacia el otro jugador, con su propio ▶ y ↺.
- Las piezas del nivel se reparten entre los dos: la mitad de cada tipo y, si hay un número impar, la que sobra va alternando. Así casi siempre hace falta que los dos pongan algo.
- Cada pieza recuerda de quién es y, al quitarla, vuelve a su panel. Las de los dos se pueden mover y girar.
- Se recuerda entre partidas. Al activarlo o quitarlo, el nivel empieza sin piezas puestas.

## 🚩 Carrera para dos

El botón 🚩 de la barra (o `?modo=carrera`) abre la carrera, para dos jugadores en lados opuestos de la mesa:
- La pantalla se parte en dos mitades, una orientada hacia cada jugador (la de arriba, girada 180°). Cada mitad es un juego completo, con el mismo nivel y las mismas piezas.
- Cada uno tiene su panel a la derecha: las rondas ganadas (★), los tinis en casa y los que hacen falta, sus piezas y sus botones ⌂, ↺ y ▶. También ve la línea de puntos (los primeros 10 segundos del recorrido).
- Gana la ronda quien lleva antes `objetivo` tinis a casa: el otro se queda quieto y, a los 3 segundos, empieza la siguiente ronda con otro nivel. Si los tinis de uno se pierden, puede cambiar las piezas y volver a pulsar ▶: pierde tiempo, pero no la ronda.
- El primero en ganar 3 rondas gana la carrera. Después, «otra carrera» empieza con el marcador a cero por el nivel siguiente, y ⌂ vuelve a la aventura.
- Hay 11 niveles (`js/niveles-carrera.js`) en un mundo de 1600 × 560 (sin franja para la barra), con 4 tinis y objetivo 3 para que las rondas sean cortas, y a veces con una pieza de más para despistar:
  - 7 son versiones bajas de niveles de la campaña;
  - 4 son propios: **Caída suave** (colchón o rampa contra la pared para no marearse), **Globos al viento** (el globo, pegado al muro), **Atajo mágico** (portales a través de un muro altísimo; cuanto más lejos el segundo, antes llegan) y **Ventolera** (el ventilador sube a la repisa; la escalera no llega). `npm test` comprueba que caben, que el suelo va en la rejilla, que no se ganan sin piezas y que cada solución llega a casa en menos de 40 segundos.

## 🛠 Editor de niveles

Se abre desde **▦** (la última tarjeta, «Editor de niveles») o con `?modo=editor`:
- **Herramientas (arriba a la izquierda):**
  - 🪨 roca: arrastrar de una esquina a la otra (si llega casi al fondo, baja hasta el fondo);
  - 🏠 casa y ⭐ meta: tocar el suelo (tocar la casa otra vez la gira);
  - 🫐 bayas (hasta tres);
  - 💧 charco, 🦔 erizo y ⏩ cinta (tocar una cinta le cambia el sentido);
  - 🔴 botón: tocar donde va y luego dónde va su puerta (o una cinta, que cambiará de sentido);
  - 🌊 agua: tocar a qué altura (tocarla otra vez la quita);
  - 🌼 flores, arbustos y árboles, 🧽 borrar, 🎨 paisaje y ↩️ deshacer (o Ctrl+Z).
- **Panel (a la derecha):** cuántos tinis salen, cuántos tienen que llegar, cuántos segundos enseña la línea de puntos (10, 20 o 40) y el inventario: tocar una pieza suma una y su «−» quita una.
- Editando, la línea de puntos enseña el camino entero sin piezas. Así se ve enseguida si el nivel se gana solo.
- **Acciones (arriba a la derecha):**
  - ▶️ probar: se juega igual que en el juego, con las piezas del inventario. **Al ganar, se graba la solución** (si consigue ★★★, va la primera). ✋ vuelve a editar.
  - Los números son «Mis niveles»: tocar uno lo abre.
  - 💾 guarda en «Mis niveles», en este navegador. Salen en **▦** después de los de la aventura, siempre abiertos.
  - 📤 exporta como `.json`, con el formato de `niveles.js` y sus soluciones, listo para añadirlo al juego.
  - 🆕 nuevo y ⌂ volver.
- Al guardar o exportar, el editor revisa el nivel y avisa si se gana sin piezas, si aún no tiene solución, si la grabada ya no funciona o si ninguna coge todas las bayas.
- Todo se ajusta a la rejilla de 20, como las piezas.

## Piezas físicas (preparado para la fase 2)

La entrada está separada del comportamiento. Cualquier mecanismo termina llamando al gestor de piezas:

```js
piezas.colocar({ tipo: "rampa", id: "mesa-12", x, y, orient: "der" });  // placePiece
piezas.mover("mesa-12", x, y);                                          // movePiece
piezas.rotar("mesa-12", "izq");                                         // rotatePiece
piezas.quitar("mesa-12");                                               // removePiece
piezas.sinContacto("mesa-12");  // la pantalla la ha dejado de ver: se queda donde estaba
```

- El arrastre (`arrastre.js`) es solo uno de esos mecanismos.
- `entrada-mesa.js` ya escucha `pieza:puesta`, `pieza:movida` y `pieza:quitada`, los sucesos que emite `mesa.js` al reconocer una pieza física por sus tres patas.
  - Traduce la posición de la pantalla al mundo y el ángulo a una orientación.
  - Si una pieza deja de verse, se queda marcada «sin contacto» (semitransparente) durante 4 s.
  - Si vuelve a aparecer cerca, se recupera; si no, se quita.
- **Para fabricar piezas de verdad:** añádelas a `public/lib/catalogo.js` y a la tabla `MAPA` de `entrada-mesa.js`.
  - Ahora el mapa usa las fichas de prueba del catálogo: roja = puente, azul = rampa, verde = escalera, amarilla = barrera y comodín = trampolín.
- Otros mecanismos (sensores externos, elegir el tipo antes de apoyar una pieza…) solo tienen que llamar a las mismas operaciones.
- Las coordenadas del mundo no cambian durante la partida y las piezas se ajustan a la rejilla. Así una pieza física que tiembla un poco no «baila».
- Las formas son sencillas, pensadas para imprimirlas en 3D, y no hay gestos complicados ni cámara.

## Añadir una pieza

1. En `js/piezas.js`, añade su entrada:
   - `tipo`, `nombre`, `ancho` y `alto`;
   - `orientaciones`;
   - `forma(p)`, con sus superficies, paredes, zonas y puntos libres.
2. Si usa una zona o una clase de superficie nueva, dale su comportamiento en `js/criaturas.js`.
3. Dibújala en `js/render-piezas.js`: así sale también en el inventario. Si quieres su sprite, añádela a la fábrica (`tools/fabrica-sprites/juegos/tinyrescue/piezas.py`) y su caja a `CAJAS` en `js/sprites.js`, sin quitar el dibujo por código.
4. Pruébala en `test/tinyrescue.js` y ponla en el inventario de algún nivel.

## Añadir un nivel

Lo más fácil es hacerlo con el 🛠 editor: se dibuja, se gana para grabar la solución y se exporta con 📤. El `.json` exportado se pega tal cual en `js/niveles.js` (quitando `mio`, si lo tiene, y poniéndole un `id`, un `nombre` y una `pista`).

A mano:
1. En `js/niveles.js`, copia un nivel y cámbialo (mundo de 1600 × 1000, con y hacia abajo):
   - `casa` y `meta` (con `y` en el suelo), o `casas` y `metas` con `color` (`rosa`, `azul`, `amarillo`, `verde`) para tinis de colores;
   - `elementos` (opcional): `{tipo: "boton", id, x, y, abre}`, `{tipo: "puerta", id, x, y, alto}`, `{tipo: "cinta", id, x1, x2, y, velocidad}`, `{tipo: "charco", x1, x2, y}` y `{tipo: "erizo", x, y}`;
   - `terreno` (rocas: `roca(x1, x2, arriba)`);
   - `agua` (opcional);
   - `tinis` y `objetivo`;
   - `piezas` (el inventario);
   - `bayas` (tres, a ser posible una fuera del camino fácil);
   - `prevision` (segundos de camino que enseña la línea de puntos);
   - `tutorial` (opcional: `{tipo, x, y, tocar?, orient?}`);
   - `paisaje` (`pradera`, `tarde`, `montaña` o `noche`);
   - `decoracion`.
2. Añade al menos una entrada en `soluciones`, con las piezas tal como las pondría un jugador. La primera debe coger todas las bayas (★★★). Si hay otra más sencilla de ★★, mejor.
3. `npm test` dice si se supera sin piezas (mal), si las soluciones llegan al objetivo (bien) y si la primera da ★★★.
4. Deja libre la franja de arriba (y < 90): la tapa la barra.

Consejos:
- Un desnivel de más de 14 es una pared: los tinis se dan la vuelta.
- Caer más de 250 los marea.
- El trampolín en diagonal salta unas 350 de largo.
- El ventilador sube 400 desde su base.

## Efectos y animaciones

Con el módulo común de efectos (`public/lib/efectos.js`, `MesaEfectos`), en `js/render.js` y disparado desde `js/efectos.js`:
- **Las nubes pasan** despacio por el cielo (cada una a su paso) y vuelven a entrar por el otro lado. Para eso el cielo va en una capa aparte, debajo, y el resto del paisaje en otra, encima.
- **Los portales** sueltan chispas de su color.
- **Un tini que llega a casa:** destello, estrellitas y un poco de confeti. **Al rescatar a todos:** confeti, purpurina y un destello sobre cada casa.
- **Saltos y aterrizajes:** nubecillas de polvo y una onda en el suelo. **El agua:** gotas y una onda.
- Las piezas al colocarlas, moverlas o quitarlas: polvo y estrellitas.

Con `?efectos=poco` salen menos partículas, y con `?efectos=nada` ninguna y las nubes se quedan quietas. Unos 0,25–0,3 ms por fotograma, a 60 fps.

## Gráficos

Los tinis, las piezas, las casas, los elementos, la decoración, las nubes y el terreno son **sprites 3D low-poly**, con el mismo estilo de juguete que Tiny Chefs: 36 imágenes, 260 KB. Los genera la fábrica común (`tools/fabrica-sprites/fabricar.sh tinyrescue`). El inventario y cómo encajan están en [`ASSETS.md`](ASSETS.md).

- **El dibujo por código sigue de respaldo.** Si falta un sprite, o con `?sprites=0`, todo se dibuja como antes. Las reglas y las colisiones no saben si hay sprites.
- **Cada sprite tiene su caja en el mundo alrededor de su apoyo,** así que cae donde el dibujo y las colisiones. `npm test` comprueba que cada imagen mide lo que pide su caja.
- **El terreno** se rellena con texturas que se repiten (roca y césped), teñidas con los colores del paisaje. Sirven para cualquier tamaño de roca, también en los niveles del editor.
- **Lo animado sigue por código, con las piezas encima:** las orejas que aletean, la cara de los tinis, la lona que bota, las aspas que giran, los globos que se mecen, la puerta que baja.
- **Rendimiento:** dibuja algo más deprisa que antes. En 1920 × 1080, de 0,23–0,32 ms a 0,20–0,28 ms por fotograma, siempre a 60 fps.
- **Todos los modos los usan:** la aventura, el cooperativo, la carrera para dos y el editor. Cada escena se repinta sola cuando llegan los sprites, y también los iconos del inventario.

## Propuestas pendientes

Lo que queda por hacer, por orden de prioridad. Lo que depende de probar en la mesa real va primero.

**Probar en la mesa (hace falta el hardware)**
- Probarlo en la pantalla táctil de 24" con dedos: el tamaño de las cartas, la tolerancia del toque para girar y que se lea bien desde todos los lados.
- Escuchar los sonidos y la musiquilla en los altavoces de la mesa y ajustar el volumen y las repeticiones.
- Fabricar las piezas físicas y su catálogo, y probar la entrada de `entrada-mesa.js` con piezas de verdad.

**Editor de niveles**
- Varias casas y metas de colores (ahora hace una casa y una meta).
- Editar también los niveles de la carrera (mundo bajo de 1600 × 560) y exportarlos al formato de `niveles-carrera.js`.

**Modos de juego**
- Niveles cooperativos con la pantalla partida, en los que lo que hace uno ayuda al otro (un botón en una mitad que abre la puerta de la otra).

**Mecánicas y niveles**
- Ascensor, con una forma que funcione con tinis que andan solos, y más obstáculos amables.
- Más niveles de la aventura y de la carrera (el editor sirve para hacerlos).

**Arte**
- Sprites de lo que sigue por código si hace falta: el portal, la cinta, los charcos, las montañas y las colinas (ver `ASSETS.md`).
- Exportar los modelos de las piezas a STL para imprimir las piezas físicas de la fase 2.

**Más adelante**
- Versión en Unity reutilizando `piezas.js`, `niveles.js`, `config.js` y las reglas de `criaturas.js`.
