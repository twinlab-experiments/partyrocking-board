# ✏️ Paper Ball Physics

Un juego de puzles con físicas: **lo que dibujas cobra vida**. Hay que meter una bola de papel arrugado en la papelera, pero no se puede mover la bola. Se dibujan rampas, puentes, barreras, piedras o pesos que caen, ruedan, empujan y hacen de palanca. Cada nivel admite muchas soluciones.

Pertenece al género de los puzles de dibujar objetos con físicas y se inspira en Crayon Physics Deluxe. Es un diseño propio: nombre, arte, niveles y código son originales, y la estética es la de una hoja de cuaderno con lápiz y ceras.

Tiene 15 niveles en 3 mundos (📓 el cuaderno, ⚙️ las máquinas y 🌙 la noche), un ✏️ modo libre para dibujar sin objetivo, un ⚔️ duelo para dos jugadores enfrentados y un 🛠️ editor de niveles.

## Cómo se juega

- **Arrastrar** (ratón o dedo) dibuja. **Al soltar**, el dibujo se convierte en un objeto sólido con peso que cae, gira y choca.
  - Una línea es una tabla con su forma.
  - Si cierras la forma (acabas cerca de donde empezaste), queda rellena.
  - Un toque es una piedrecita.
- Un trazo **no puede atravesar** nada: se para al tocar un objeto.
- **Chinchetas 📌:** un toque corto sobre un dibujo lo clava al papel en ese punto. Con una chincheta, el dibujo gira alrededor de ella (balancines, compuertas, ruedas); con dos, se queda fijo (puentes en el aire). Otro toque sobre la chincheta la quita.
- **Borrar un dibujo:** mantenerlo pulsado hasta que se complete el círculo rojo. Con el ratón, también vale el clic derecho.
- Al empezar, el mundo está **quieto** para pensar con calma: lo que dibujas se queda donde está. **▶** lo pone en marcha y **⏸** lo vuelve a parar. Se puede seguir dibujando durante la partida, y lo nuevo cae al momento.
- **↶** deshace la última acción (dibujo o chincheta) y **↺** empieza el nivel otra vez.
- **🔊** cambia el sonido: música y efectos, solo efectos o nada. La música se inventa sobre la marcha (cambia con cada mundo), y cada color de cera tiene su nota.
- **⟲** gira la vista y los botones 180°, para jugar desde el otro lado de la mesa.
- **Estuche de ceras** (arriba a la izquierda): el arcoíris pinta cada trazo de un color; una cera fija el color de los trazos. Mientras se dibuja, una cera con cara va en la punta del trazo.
- Arriba en el centro están los mundos y los niveles del mundo (se desbloquean al superar el anterior); debajo de cada nivel salen sus mejores estrellas.
- **✏️ Modo libre:** el mundo corre desde el principio, hay un trampolín, una cinta, un ventilador y una trampilla con botón para probar, y cada canasta se cuenta y devuelve la bola a su sitio.
- Si la bola se sale, vuelve a su sitio y el mundo se para otra vez. Lo dibujado se queda.
- **Estrellas:** ★ por superar el nivel, ★★ con 3 dibujos o menos y ★★★ con uno solo (cada nivel puede cambiarlo). Las chinchetas no cuentan, y los dibujos deshechos o borrados tampoco. Se guarda la mejor puntuación de cada nivel.
- **Ayuda:** a los 40 s en un nivel, o al perder la bola 3 veces, un lápiz fantasma enseña una solución con línea discontinua. Se queda hasta cambiar de nivel.
- Atajos de teclado: espacio (▶/⏸), Z (deshacer), R (reiniciar), N o Intro (siguiente nivel, al ganar), M (sonido) y G (girar).

Varios jugadores pueden dibujar a la vez en una pantalla táctil: cada dedo hace su trazo.

## ⚔️ Duelo

Para dos jugadores, uno a cada lado de la mesa (`?modo=duelo`, o el botón ⚔️).
- La pantalla se parte en dos por la raya del centro. Cada mitad es un mundo completo con el mismo nivel, orientado hacia su jugador: la de arriba está girada 180°.
- Cada jugador tiene sus botones junto a la raya, a su derecha: su estuche, 📓 (volver al juego), ↶, ↺ y ▶.
- Gana la ronda quien mete antes su bola. Al otro se le para el mundo. El primero que gana 3 rondas es el campeón.
- No hay ayuda (sería chivarse).
- Los 5 niveles del duelo están en `js/niveles-duelo.js`. Son bajos (mundo de 1920 × 540) y dejan libre la franja de arriba, junto a la raya, para los botones.

## 🛠️ Editor de niveles

Con `?modo=editor`, o el botón 🛠️:
- **Herramientas (arriba a la izquierda):**
  - 🟫 bloque: arrastrar de esquina a esquina;
  - ✏️ suelo a mano alzada;
  - ⚪ bola y 🗑️ papelera;
  - 🦘 trampolín, ➡️ cinta, 🌀 ventilador y 🔴 botón (con su compuerta);
  - 🧽 borrar;
  - 🎨 papel (cuaderno, cuadrícula o noche).
- **Acciones (arriba a la derecha):**
  - ▶️ probar: se juega igual que en el juego, y ✋ vuelve a editar;
  - 💾 guardar en «Mis niveles», en este navegador (salen como números arriba en el centro);
  - 📤 exportar como `.json`, con el formato de `niveles.js`, para añadirlo al juego con sus soluciones;
  - 🆕 nuevo y 📓 volver.
- Las piezas se ajustan a una rejilla de 10. Un contorno que se cruza consigo mismo no vale.
- Las operaciones sobre el nivel están en `js/editor-nivel.js` (sin DOM, probado en Node). La pantalla está en `js/editor.js`.

## Niveles

| # | Mundo | Nombre | Qué enseña |
|---|---|---|---|
| 1 | 📓 | El primer dibujo | Un puente sobre el hueco. Un lápiz enseña dónde dibujar. |
| 2 | 📓 | El precipicio | La bola llega lanzada y salta la papelera. Hay que ponerle una barrera. |
| 3 | 📓 | El empujón | La bola está quieta: algo tiene que rodar o caer para empujarla. |
| 4 | 📓 | La palanca | Un balancín con la bola en la cuchara. Algo pesado en el otro extremo la lanza. |
| 5 | 📓 | El gran desafío | Repisa, cuesta, hoyo, muro y nube: puente largo, apoyo en la nube… |
| 6 | ⚙️ | El trampolín | Un puente hasta el trampolín, que lanza la bola por encima del muro. |
| 7 | ⚙️ | La puerta | Algo que caiga sobre el botón abre la compuerta. |
| 8 | ⚙️ | El ventilador | Con un empujón, el aire del hoyo sostiene la bola y la lleva al otro lado. |
| 9 | ⚙️ | La cinta | La cinta deja caer la bola: un tobogán del saliente al poste. |
| 10 | ⚙️ | Todo junto | Cinta, trampolín y compuerta: pulsar el botón para que la bola pase. |
| 11 | 🌙 | La papelera viajera | La papelera va y viene (también con el mundo parado): pulsar ▶ en el momento justo. |
| 12 | 🌙 | Enciende el aire | La bola cae a un hoyo con un ventilador apagado; el botón lo enciende. |
| 13 | 🌙 | Clávalo | No hay dónde apoyar el puente: hay que clavarlo con chinchetas. |
| 14 | 🌙 | Viento en contra | Un ventilador frena la bola; algo pesado delante le tapa el aire. |
| 15 | 🌙 | La gran máquina | Dos dibujos: abrir la compuerta y tender un puente hasta el trampolín (★★★ con 2). |

## Máquinas

Están en `js/elementos.js` y se ponen en los niveles con `elementos` (ver la cabecera del fichero):

| Elemento | Qué hace |
|---|---|
| `muelle` (trampolín) | Lanza lo que cae encima hacia fuera de su cara, siempre con la misma fuerza. Puede estar inclinado. |
| `cinta` | Arrastra lo que tiene encima a su velocidad. |
| `ventilador` | Sopla en un rectángulo delante de él, más fuerte cerca. Empuja según lo que abulta de frente y lo que pesa: una línea fina vuela y una caja maciza apenas se mueve. Lo que se pone delante le tapa el aire. Puede empezar apagado. |
| `boton` | Si algo se apoya encima, activa su objetivo (una compuerta o un ventilador apagado) y se queda pulsado. Un cable de puntitos enseña qué activa. |
| `compuerta` | Un sólido que se desliza y deja paso al activarse. |
| `papelera.mueve` | La papelera va y viene. Su reloj sigue con el mundo parado, así el jugador elige cuándo pulsar ▶. |

`npm test` comprueba que **ningún nivel se gana sin dibujar** y que **cada nivel se gana con sus soluciones de ejemplo** (con ★★★).

## Arquitectura

Las reglas, los datos y la física no tocan el DOM: funcionan igual en el navegador y en Node (`test/paperball.js`). Así se pueden probar sin pantalla, y servirán de referencia para la futura versión en Unity.

| Módulo | Fichero | Qué hace |
|---|---|---|
| Configuración | `js/config.js` | Todos los parámetros: mundo, bola, trazos, papelera, tiempos. |
| Geometría | `public/lib/geometria.js` (común; `js/geometria.js` la deja como `PBGeometria`) | Simplificar trazos (Ramer-Douglas-Peucker), detectar formas cerradas y polígonos simples, áreas y centroides. La usa también Circle & Snap para reconocer los círculos. |
| Niveles (datos) | `js/niveles.js` | Los 5 niveles como datos. |
| Level Manager | `js/gestor-niveles.js` | Orden, desbloqueo, progreso y mejores estrellas guardados. |
| Physics Engine | `js/fisica.js` | Envuelve Matter.js: monta el nivel y convierte los trazos en cuerpos dinámicos. Chinchetas (restricciones al papel con rozamiento de bisagra), papelera móvil, paso fijo, límites y sucesos de choque. |
| Máquinas | `js/elementos.js` | Trampolín, cinta, ventilador, botón y compuerta: sus cuerpos y lo que hacen en cada subpaso. |
| Game State Manager | `js/partida.js` | Estados (`preparando`, `jugando`, `pausado`, `ganado`), victoria y estrellas, bola perdida, acciones (dibujar, chincheta, borrar, deshacer), ayuda progresiva y modo libre. |
| Drawing System | `js/dibujo.js` | Trazos en curso (uno por puntero), bloqueo al tocar objetos y paso a cuerpo físico. |
| Input Manager | `js/entrada.js` | Pointer Events, con eventos *coalesced* y varios punteros a la vez. Sobre un dibujo: toque corto para la chincheta y mantener pulsado (o clic derecho) para borrar. |
| Renderer | `js/render.js` | Canvas 2D: papel de cada mundo (cuaderno, cuadrícula, noche), ceras, sombras, sprites estables, máquinas animadas, papelera con cara, cera con cara en la punta del trazo, partículas. Vista girada 180°. Usa los gráficos de papel recortado si los hay y, si no, los dibuja por código. |
| Gráficos | `js/sprites.js` | Sobre el cargador común (`public/lib/sprites.js`): dónde va cada sprite respecto a su apoyo (`CAJAS`) y las texturas que se repiten. Ver [Gráficos](#gráficos) y [`ASSETS.md`](ASSETS.md). |
| Audio Manager | `js/audio.js` | Todo sintetizado con WebAudio: lápiz y "plop" con la nota de cada color, golpes, trampolín, botón, papelera, fanfarria y música que se inventa sobre la marcha. |
| Interfaz | `js/ui.js` + `estilo.css` | Estuche de ceras, mundos y niveles, botones grandes con iconos dibujados (usan `mesa.alTocar`) y la tarjeta de fin de nivel. Todo va en `#ui`, que se gira entero. |
| Un lado de juego | `js/lado.js` | Monta física, partida, dibujo, renderizador y entrada de un mundo, conecta los efectos comunes y lleva su bucle (física a 60 pasos por segundo fijos; dibujo a cada fotograma). |
| Arranque | `js/juego.js` | El juego normal: un lado, la interfaz y el teclado. Con `?modo=duelo` arranca el duelo y con `?modo=editor` el editor. |
| Duelo | `js/duelo.js` + `js/niveles-duelo.js` | Dos lados sobre el mismo lienzo, cada uno en su mitad (el renderizador acepta un trozo de pantalla y un giro), rondas y marcador. |
| Editor | `js/editor.js` + `js/editor-nivel.js` | Herramientas, gestos, probar, guardar y exportar. |

**Cómo se convierte un trazo en objeto** (`fisica.js`):
- **Línea abierta:** un rectángulo por tramo (con el grosor del trazo) y un círculo en cada esquina, unidos en un cuerpo compuesto.
- **Forma cerrada:** se divide en piezas convexas con poly-decomp. Cada pieza va en su sitio y todas forman un cuerpo compuesto. Si la forma se cruza consigo misma, se queda como contorno.
- **Puntito:** un círculo.

La masa sale del área por la densidad. Cada cuerpo guarda su forma en coordenadas locales, así que el dibujo y el cuerpo físico coinciden siempre.

**Ajustes de físicas que importan:**
- Matter.js multiplica por 4 la inercia de los cuerpos. Con eso la bola rodaba al 60 % de su velocidad real. La bola usa la inercia de una esfera hueca (0,6·m·r²) y los dibujos 1,5 veces la real, para que vuelquen y rueden con naturalidad.
- Cada paso de 1/60 s se divide en 2 subpasos y las velocidades tienen un tope, para que nada atraviese los trazos finos ni salga disparado tras un choque raro.
- Como mucho hay 40 dibujos (el más antiguo desaparece). Lo que sale del escenario se elimina.

**Librerías:** Matter.js 0.20 y poly-decomp 0.3, copiadas en `vendor/` (licencia MIT, ver `vendor/LICENCIAS.txt`) para que todo funcione sin internet.

## Gráficos

La bola, la papelera, las máquinas, las chinchetas, los decorados, la cera con cara, el lápiz y la cartulina del escenario son **papel recortado renderizado en 3D**: 29 imágenes, 238 KB. Los genera la fábrica común (`tools/fabrica-sprites/fabricar.sh paperball`). El inventario y cómo encajan están en [`ASSETS.md`](ASSETS.md).

- **Los trazos de cera siguen por código:** lo que dibuja el jugador, los contornos, las vetas, el viento y la ayuda.
- **El dibujo por código sigue de respaldo.** Si falta un sprite, o con `?sprites=0`, todo se dibuja como antes. La física no sabe si hay sprites.
- **La papelera va en dos capas** (el fondo detrás de la bola y el frente de tiras delante): la bola se ve dentro a través de las rendijas.
- **Lo que tiene el ancho de cada nivel:**
  - la cinta y el ventilador van por trozos: dos extremos y un tramo que se repite;
  - la cartulina rellena los sólidos, los objetos y la compuerta, teñida de su color.
- **Lo que se mueve sigue animado por código:** el muelle que se aplasta, los rodillos y las hélices que giran, la tapa del botón y la cera que se balancea.
- **Todos los modos los usan** (el juego, el modo libre, el duelo y el editor), y cada renderizador se repinta solo cuando llegan los sprites. El rendimiento no cambia: unos 0,1–0,2 ms por fotograma, a 60 fps.

## Efectos y animaciones

Con el módulo común de efectos (`public/lib/efectos.js`, `MesaEfectos`), todo en `js/render.js` y disparado desde los sucesos de `js/lado.js`:
- **Al ganar** (y en cada canasta del modo libre): confeti de papel de los colores de las ceras, purpurina y un destello, y la papelera da saltitos.
- **Al dibujar:** la cera suelta virutas de su color mientras la punta se mueve.
- **La bola:** deja una estela suave cuando va deprisa, se aplasta un momento hacia donde choca y, si el golpe es fuerte, sale una onda.
- **La papelera** se tambalea cuando entra la bola.
- **El polvo** de los golpes, de los dibujos que nacen o se borran y de las chinchetas son nubecillas del color de cada cosa.
- **Decorados vivos:** el sol y la luna se mecen, la nube va y viene, el engranaje gira un poco, las estrellas titilan y la hierba se mece (y se aparta cuando pasa la bola). Cada uno se pinta una vez en su recorte y se mueve en cada fotograma; si hay alguno detrás del escenario, el escenario va en otra capa encima.
- **Al cambiar de nivel**, la hoja de antes se pasa como la página de un cuaderno.

Todo es visual: la física y las reglas no cambian. Con `?efectos=poco` salen menos partículas, y con `?efectos=nada` ninguna y los decorados se quedan quietos. El rendimiento sigue en unos 0,15–0,22 ms por fotograma, a 60 fps.

## Añadir un nivel

1. En `js/niveles.js`, copia un nivel y cámbialo. Usa coordenadas del mundo (1920 × 1080, con y hacia abajo):
   - `bola` (centro, radio 28);
   - `papelera` (centro de la base);
   - `solidos` (polígonos fijos, pueden ser cóncavos);
   - `objetos` dinámicos (`poligono` o `circulo`, con `pivote` opcional para balancines);
   - `elementos` (máquinas, ver arriba) y `papelera.mueve` (`{dx, periodo}`);
   - `mundo` (0, 1 o 2: decide el papel y dónde sale en la barra de niveles);
   - `decoracion` (solo se ve: `sol`, `luna`, `estrellas`, `nube`, `hierba`, `flecha`, `engranaje`);
   - `pista` (dos o tres palabras);
   - `ayuda` (trazo fantasma desde el principio, opcional);
   - `estrellas` (`{tres, dos}`: cuántos dibujos como mucho para ★★★ y ★★; por defecto 1 y 3).
2. Añade al menos una entrada en `soluciones`: los pasos tal como los haría un jugador. Cada paso es un trazo (lista de puntos), `{chincheta: {x, y}}` o `{esperar: segundos}` (antes de pulsar ▶, para la papelera móvil). La primera solución es la que enseña la ayuda progresiva (trazos y dónde clavar), así que conviene que sea la más clara. Las soluciones de ejemplo deben dar ★★★.
3. Añádelo a la lista que devuelve el fichero y ejecuta `npm test`. Te dirá si se gana sin dibujar (mal) y si tus soluciones lo resuelven (bien).
4. Juégalo: `npm start` → http://localhost:8080/games/paperball/

Consejos de diseño, aprendidos al ajustar estos niveles:
- La bola rueda mal contra el extremo de un trazo apoyado en el suelo, porque el grosor del trazo hace de escalón. Funciona mejor que la bola **caiga sobre** lo dibujado (un saliente donde apoyar un puente, por ejemplo).
- Los trazos son objetos con peso: un puente necesita apoyo en los dos extremos.
- Deja libre la franja de arriba (estuche, mundos, niveles, pista y botones).
- Un dibujo que se cruza con un sólido mientras se traza se corta ahí. Para que un puente se apoye en un saliente, deja sitio para empezar el trazo encima de él.
- Con máquinas, prueba muchas variantes antes de dar un nivel por bueno (tamaños y posiciones del dibujo). Los niveles 8 y 14 se ajustaron así hasta que funcionaban casi todos los empujones y escudos razonables.

## Pendiente

- Probarlo en la pantalla táctil de 24" y ajustar:
  - el grosor de los trazos y el tamaño de los botones;
  - los tiempos del toque: `C.toque` en `config.js` (toque corto 0,4 s, borrar 0,65 s, tolerancia de movimiento 12).
- La mesa sin "arriba": la vista se gira entera, y en el duelo cada jugador tiene su mitad y sus botones. Falta que cada jugador tenga su cera sin elegirla (con piezas físicas, una pieza-cera por jugador).
- Cuerdas para cortar, más niveles por mundo y un 4.º mundo (papel kraft).
- Editor: jugar «Mis niveles» desde el juego normal y grabar la solución al probar (para exportarla con el nivel).
- Duelo para 4 jugadores (un cuarto de pantalla cada uno).
- Versión en Unity reutilizando `niveles.js`, `config.js` y las reglas de `partida.js`.
