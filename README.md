# PartyRocking Board

Una **mesa de juegos**: una pantalla táctil grande tumbada sobre la mesa, los jugadores sentados alrededor y **piezas físicas** (fichas, peones, selectores…) que se colocan encima de la pantalla. La pantalla reconoce qué pieza es, dónde está y hacia dónde mira, y el juego responde. Sin mandos, sin móviles, sin internet y sin cuentas.

Este documento es la **definición viva del proyecto**: qué queremos construir, qué decisiones hemos tomado y qué queda por decidir. Se actualiza a medida que avanza.

## Estado

**Fase 1: juegos con fichas en pantalla.** Los primeros juegos **no necesitan piezas físicas**. Se implementan y se prueban con **fichas dibujadas en la pantalla** que se tocan y se arrastran, con el ratón o con el dedo. Las piezas físicas llegan después (fase 2).

Para que ese cambio sea fácil, las fichas en pantalla se comportan como piezas: emiten los mismos sucesos `pieza:*` y salen en `mesa.piezas()`. Un juego escrito ahora debería pasar a funcionar con piezas reales sin reescribirse.

Ya está hecho:

- servidor local sin dependencias;
- SDK de la mesa (`mesa.js`), con **fichas en pantalla** (`fichas.js`) para arrastrar y soltar;
- tres juegos: ✏️ **Paper Ball Physics**, 🐣 **Tiny Rescue** y 🍳 **Tiny Chefs** (ver [Juegos](#juegos));
- piezas comunes para los juegos: gestor de niveles y progreso (`gestor-niveles.js`) y sintetizador de sonido (`sonido.js`);
- un juego de ejemplo (🏠 **Cada una a su casa**) que sirve de plantilla;
- menú principal;
- para la fase 2, ya preparado:
  - reconocimiento y seguimiento de piezas físicas, con pruebas automáticas;
  - simulador de piezas;
  - 🔍 **Detector de piezas**, con calibración.

Ver [Hoja de ruta](#hoja-de-ruta).

## Arrancar

Necesitas [Node.js](https://nodejs.org) 18 o superior. No hay que instalar nada más.

```bash
npm start        # http://localhost:8080/
npm test         # pruebas sin navegador (reconocimiento de piezas + servidor + los juegos)
npm run e2e      # pruebas de Tiny Chefs en el navegador (necesita Playwright, ver test/e2e/navegador.js)
```

- **En tu ordenador:** abre `http://localhost:8080/` y juega con el ratón: un clic es un toque y arrastrar mueve las fichas. Es todo lo que hace falta en la fase 1.
- **En una pantalla táctil:** lo mismo, pero con los dedos. Varios jugadores pueden arrastrar fichas a la vez. Para la mesa, abre Chrome o Edge en modo kiosco (pantalla completa, sin barras y sin gestos del navegador):
  `chrome --kiosk --app=http://localhost:8080/ --overscroll-history-navigation=0 --disable-pinch`
- **Piezas físicas simuladas (fase 2):** `http://localhost:8080/?sim=1` o **F2** (ver [Simulador](#simulador-de-piezas)).

`PORT=3000 npm start` cambia el puerto. Por defecto el servidor solo escucha en `127.0.0.1`, porque la mesa es a la vez el servidor y la pantalla. `HOST=0.0.0.0` lo abre a la red local, por ejemplo para probar desde otro equipo.

## Juegos

| Juego | Jugadores | De qué va |
|---|---|---|
| ✏️ **Paper Ball Physics** | 1–4 | Lo que dibujas cobra vida: rampas, puentes, barreras y pesos con físicas reales (Matter.js) para meter una bola de papel en la papelera. Chinchetas para clavar dibujos, estrellas según los dibujos usados y una ayuda que aparece si te atascas. 15 niveles en 3 mundos (cuaderno, máquinas y noche) con trampolines, cintas, ventiladores, botones, compuertas y una papelera que se mueve, un modo libre sin objetivo, un duelo para dos jugadores enfrentados (cada uno en su mitad de la pantalla, orientada hacia él) y un editor de niveles. Varios jugadores pueden dibujar a la vez, cada uno con su cera, y la vista se gira 180° para el otro lado de la mesa. Detalles en [`games/paperball/README.md`](games/paperball/README.md). |
| 🐣 **Tiny Rescue** | 1–4 | Los tinis salen de casa y andan solos: hay que colocar piezas (puente, rampa, escalera, barrera, trampolín, ventilador, flecha, colchón, globo y portal) para llevarlos a la meta. 14 niveles con dificultad progresiva y varias soluciones, botones que abren puertas, cintas, charcos, erizos dormidos y tinis de colores que van cada uno a su casa, un modo cooperativo con un inventario a cada lado de la mesa, una carrera para dos con la pantalla partida (11 niveles, gana quien lleva antes sus tinis a casa en 3 rondas), un editor de niveles (se prueban, graban su solución y se juegan en «Mis niveles»), la vista que se gira 180°, inventario lateral con arrastrar y soltar, bayas para la tercera estrella, una línea de puntos que enseña por dónde irán y una mano que enseña en los primeros niveles. Pensado para piezas físicas: toda la entrada pasa por un gestor de piezas (`colocar`, `mover`, `rotar`, `quitar`) y ya escucha los sucesos `pieza:*` de la mesa. Detalles en [`games/tinyrescue/README.md`](games/tinyrescue/README.md). |
| 🍳 **Tiny Chefs** | 1–4 | Cocina cooperativa sin personajes que manejar: los comensales piden platos con dibujos y los jugadores tocan la cocina directamente. Se arrastran ingredientes de la despensa a las estaciones, se corta con toques, se bate y se remueve manteniendo pulsado, y la sartén, la olla, la parrilla y el horno cocinan solos (y se queman si se olvidan). Cinco recetas (ensalada, hamburguesa, pizza montada en el horno, pasta y tortilla) con extras, platos que vuelven sucios al fregadero, utensilios opcionales (cuchillo, batidor, espátula, cuchara, molinillo y esponja), 6 niveles que abren las estaciones poco a poco, una cocina libre sin prisas, un recetario en dibujos, hora punta y rachas, música por nivel, un editor de niveles, la vista que se gira 180°, un modo para los dos lados de la mesa, estrellas y cocina que se adaptan a cuántos cocinan y varias manos a la vez. Toda la entrada pasa por operaciones semánticas (`coger`, `soltar`, `tocar`, `empezarAccion`, `utensilio`) que ya escuchan también los utensilios físicos. Detalles en [`games/tinychefs/README.md`](games/tinychefs/README.md). |
| 🏠 **Cada una a su casa** | 1–4 | Ejemplo y plantilla de fichas en pantalla: lleva cada ficha a su casa. |
| 🔍 **Detector de piezas** | — | Herramienta para la fase 2: toques, piezas reconocidas y calibración. |

## Inspiración y diferencias

La idea se inspira en [Board](https://board.fun), una consola de mesa con una pantalla táctil de 24" que reconoce piezas físicas con marcas conductoras en la base. **PartyRocking Board es un diseño propio:** no copia su nombre, su arte, sus piezas, sus juegos ni su aspecto. Tomamos la idea del género (juego cara a cara alrededor de una pantalla compartida, con piezas que se pueden coger) y la construimos con hardware corriente y tecnología web.

Es el proyecto hermano de [partyrocking-web](https://github.com/twinlab-experiments/partyrocking-web) y comparte su filosofía: todo local, JavaScript sin compilar ni frameworks, textos en español y una plataforma con varios juegos y un menú. Cambia la forma de jugar:

| | partyrocking-web | partyrocking-board |
|---|---|---|
| Pantalla | Tele u ordenador, en vertical, que todos miran de frente | Pantalla táctil **tumbada**, con jugadores a todos los lados |
| Entrada | Móviles como mandos (WebSocket) | Fichas y dedos sobre la propia pantalla. Más adelante, **piezas físicas** |
| Servidor | Relé de salas entre pantalla y móviles | Solo sirve ficheros: todo pasa en el navegador de la mesa |
| Información secreta | Fácil: va al móvil de cada uno | Difícil: todo está a la vista (ver [Preguntas abiertas](#preguntas-abiertas)) |
| Unirse | QR + código de 4 cifras | Sentarse a la mesa |

## Fichas en pantalla (fase 1)

Las fichas son elementos dibujados en la pantalla que se cogen y se arrastran con el dedo o el ratón (`public/lib/fichas.js`). Cada ficha sigue su propio dedo, así que **varios jugadores pueden mover fichas a la vez**.

```js
const f = mesa.ficha({
  tipo: "ficha-roja",      // si es del catálogo, toma su nombre, color y tamaño
  x: 300, y: 200,          // px, el centro
  contenido: "★",          // texto o un Element que se dibuja dentro (opcional)
  tamano: 40,              // mm de diámetro (opcional)
  girable: true,           // se gira con la rueda del ratón (opcional)
  arrastrable: true,       // false: solo se puede tocar (opcional)
  datos: { jugador: 1 },   // lo que quiera guardar el juego (opcional)
});
f.mover(x, y, angulo);     // colocarla por código
f.quitar();                // retirarla
```

Sucesos que provoca el jugador; lo que hace el juego por código no emite nada:

| Suceso | Cuándo |
|---|---|
| `pieza:cogida` | Al poner el dedo encima o pulsar con el ratón. |
| `pieza:movida` | Mientras se arrastra o se gira. |
| `pieza:tocada` | Al soltarla sin haberla movido: un toque o un clic. |
| `pieza:soltada` | Al soltarla. Siempre llega después de `cogida`, así que van en pareja. **Es el suceso para "jugada hecha".** |

Los sucesos traen la misma forma que una pieza física (`uid`, `tipo`, `x`, `y`, `angulo`…), con `origen: "pantalla"` y además `ficha`, la propia ficha, para poder llamar a `mover()`.

**Diseña como si fueran físicas.** En la fase 2 las fichas serán piezas de verdad y el juego no podrá moverlas: solo podrá pedir a los jugadores que lo hagan. Por eso, usa `mover()` y `quitar()` con cabeza (para colocar al empezar, encajar en una casilla o devolver una ficha tras un movimiento no válido) y no como parte esencial de la mecánica. Si un juego necesita mover fichas solo, márcalo en las [Preguntas abiertas](#preguntas-abiertas).

## Hardware

**En la fase 1** basta un ordenador con ratón, o cualquier pantalla táctil con Chrome o Edge.

**Para piezas físicas (fase 2):** una pantalla táctil capacitiva multitáctil conectada a un ordenador con Chrome o Edge. También sirve un portátil táctil, aunque se queda pequeño.

**La mesa objetivo:**

- **Pantalla:** táctil capacitiva (PCAP) de 24" a 32", con el mayor número posible de **puntos de toque simultáneos**. Cada pieza ocupa 3 puntos: con 10 puntos caben 3 piezas, y con 20, 6 piezas más algún dedo. Esto es lo que más limita los juegos.
- **Ordenador:** un mini PC (o un todo en uno táctil) con Windows o Linux y Chrome en modo kiosco que arranque solo al encender.
- **Montaje:** la pantalla horizontal, sobre una base estable, con un marco ancho para apoyar las manos sin tocar el cristal. Altavoces integrados o externos.

> ⚠️ Aún no hemos probado ninguna pantalla concreta. Antes de comprar, hay que comprobar con el Detector cuántos puntos reconoce de verdad y cómo se porta con piezas pasivas (ver [Riesgos](#riesgos-del-hardware)).

## Piezas físicas (fase 2)

Todo lo de esta sección ya está programado y probado, pero **no hace falta en la fase 1**. Está listo para cuando haya pantalla y piezas.

### Cómo se reconocen

Cada pieza lleva en la base **tres patas conductoras** que tocan la pantalla y forman un **triángulo escaleno** (tres lados distintos):

- el **tamaño** del triángulo (sus tres lados, en mm) dice **qué pieza es**;
- su **forma**, como no es simétrico, dice **hacia dónde mira**. El frente es la pata opuesta al lado más corto.

Así, la pantalla ve tres toques a la vez, y `piezas.js` busca entre todos los toques los tríos que encajan con alguna pieza del catálogo. Calcula su posición (el centro del triángulo) y su ángulo, y deja el resto de toques como dedos.

```
           A  ← frente (pata opuesta al lado corto)
          / \
       b /   \ c         lados a < b < c, en mm
        /     \          a, b, c identifican la pieza
       C ───── B
           a
```

Como todo se mide en milímetros, la pantalla tiene que estar **calibrada**: hay que saber cuántos mm mide cada píxel. Eso se hace en el Detector (ver [Calibración](#calibración)).

### Catálogo

Las piezas que la mesa conoce están en `public/lib/catalogo.js`:

| id | Nombre | Lados (mm) |
|---|---|---|
| `ficha-roja` | Ficha roja | 16 · 22 · 28 |
| `ficha-azul` | Ficha azul | 16 · 27 · 34 |
| `ficha-verde` | Ficha verde | 21 · 26 · 36 |
| `ficha-amarilla` | Ficha amarilla | 21 · 31 · 40 |
| `comodin` | Comodín | 26 · 32 · 44 |

Se pueden poner **varias piezas del mismo tipo** a la vez (por ejemplo, dos fichas rojas): cada una recibe su propio `uid`.

Reglas para añadir piezas (`npm test` las comprueba):
- lados entre **15 y 45 mm**: más cerca de unos 12 mm, la pantalla junta dos toques en uno;
- los tres lados de una pieza deben diferir **al menos 3 mm** entre sí, o no se sabría hacia dónde mira;
- dos piezas distintas deben diferir **al menos 4 mm** en algún lado (2 × la tolerancia de 2 mm).

Con estas reglas caben unas 15 o 20 piezas distintas. Si hacen falta más, ver [Preguntas abiertas](#preguntas-abiertas).

### Cómo fabricarlas (por probar)

La idea de partida, todavía sin probar:

1. **Cuerpo** impreso en 3D (o de madera) con la forma de la pieza y una base de unos 50 mm.
2. **Tres patas** de unos 6 a 8 mm de diámetro, de filamento conductor, de silicona conductora o de goma forrada con cinta de cobre, colocadas en el triángulo de su tipo.
3. **Unidas eléctricamente** entre sí y con la parte de arriba de la pieza (por ejemplo, con una cinta de cobre interior hasta una tapa metálica). Al tocar la pieza con la mano, la pantalla detecta las patas.

Más adelante habrá un generador de plantillas (SVG o STL) que saque de `catalogo.js` la posición exacta de las patas de cada pieza.

### Riesgos del hardware

- **Piezas sin tocar:** las pantallas capacitivas detectan los toques por el acoplamiento con el cuerpo. Una pieza pasiva puede dejar de detectarse cuando nadie la toca, o tardar en detectarse. Es el **primer experimento** que hay que hacer. Posibles salidas: patas más grandes, piezas con más masa metálica, pantallas que admitan objetos pasivos o guantes (algunas tienen "glove mode"), o juegos donde la pieza solo importe mientras se mueve.
- **Puntos de toque:** muchas pantallas baratas se quedan en 10 puntos (3 piezas). Hay que elegir pantalla pensando en esto.
- **Filtros del sistema:** Windows puede tratar tres toques juntos como un gesto o mostrar animaciones de toque. Hay que desactivarlo en la configuración de entrada táctil y probarlo.

El software ya tolera parte de esto: una pieza puede perder contacto 250 ms sin darse por quitada, y las patas que quedan sueltas nunca se confunden con dedos. Los juegos pueden ampliar esa tolerancia.

## Arquitectura

```
 fase 1:  ratón / dedo ──► fichas.js (fichas en pantalla) ───────────────────┐
                                                                            ▼
 fase 2:  pantalla táctil ──► Pointer Events ──► mesa.js ──► Seguidor ──► sucesos pieza:* y dedo:*
          simulador (F2) ──── toques virtuales ──┘   (piezas.js + catalogo.js)   │
                                                                                 ▼
                                                            juego (games/<id>/index.html)
 server.js: solo sirve los ficheros y GET /api/games
```

- **`server.js`**: un servidor HTTP sin dependencias. Sirve `public/` y `games/`, y responde a `GET /api/games` con la lista de juegos. `/` lleva al menú. **No sabe nada de piezas ni de juegos.**
- **`public/lib/piezas.js`** (`MesaPiezas`, sin DOM, funciona en navegador y en Node):
  - `reconocer(toques, plantillas)` busca piezas en un instante dado;
  - `Seguidor` las sigue en el tiempo y produce sucesos.

  Resuelve lo que hace la pantalla real: las patas no llegan a la vez al apoyar la pieza, a veces una pata parpadea y un dedo puede ser la primera pata de una pieza.
- **`public/lib/catalogo.js`** (`MesaCatalogo`): las piezas que existen.
- **`public/lib/mesa.js`** (`Mesa`): el SDK que cargan todas las páginas. Recoge los toques, alimenta al Seguidor, reparte los sucesos y añade el simulador, la calibración, el botón ⌂ para volver al menú y `alTocar()` para los botones.
- **`public/lib/fichas.js`** (`MesaFicha`): las fichas en pantalla de la fase 1. Se crean con `mesa.ficha()`. Los toques sobre una ficha (`data-ficha`) los gestiona ella y no cuentan como dedos de la mesa.
- **`public/lib/simulador.js`**: las piezas virtuales con el ratón. Generan sus tres toques en la posición exacta de sus patas, así que pasan por el mismo reconocedor que las reales.
- **`public/lib/mesa.css`**: los estilos comunes (pantalla completa, sin selección, sin zoom ni scroll con los dedos).
- **`public/lib/gestor-niveles.js`** (`MesaGestorNiveles`, sin DOM): orden, desbloqueo y mejores estrellas de los niveles de un juego, guardados en `localStorage` con la clave de cada juego. Lo usan Tiny Rescue y Tiny Chefs.
- **`public/lib/sonido.js`** (`MesaSonido`): sintetizador con WebAudio (tonos, ruido filtrado, tiempo mínimo entre repeticiones, silencio guardado y una musiquilla pentatónica que se puede cambiar sobre la marcha con `musica({base, escala, paso…})`). Cada juego lo extiende con sus efectos. Lo usan Tiny Rescue y Tiny Chefs.
- **`games/<id>/`**: un juego, formado por `index.html` y `game.json`. El servidor lista solo cualquier carpeta que tenga `index.html`.
- **`games/_menu/`**: el menú principal. Las carpetas que empiezan por `_` no salen en la lista.

## Principios de diseño

1. **La mesa no tiene "arriba".** Los jugadores se sientan alrededor. Lo que tenga que leer un jugador se orienta hacia su lado, y lo común va duplicado o centrado (mira el título del menú, que sale para los dos lados). Los juegos deben pensar en **zonas por jugador** junto a cada borde.
2. **Las piezas son la entrada principal; los dedos, la secundaria.** Un juego debería poder jugarse moviendo piezas (en la fase 1, fichas en pantalla), y usar los dedos para botones y gestos sencillos.
3. **Para botones, `mesa.alTocar()` en vez de `click`.** Funciona igual con un clic de ratón o con el dedo, y cuando lleguen las piezas físicas no se disparará con sus patas, que también generan clics. Para lo demás, usa los sucesos `dedo:*` y `pieza:*`.
4. **Escucha sucesos, no toques.** Los juegos reaccionan a los sucesos `pieza:*`, que funcionan igual con fichas en pantalla y con piezas físicas, y no a los Pointer Events en bruto.
5. **Todo local.** Sin internet, sin cuentas y sin recursos de CDN. Si un juego necesita sonido, imágenes o una librería, van en su carpeta. Por ejemplo, Paper Ball Physics trae Matter.js en `games/paperball/vendor/`.
6. **Diseños propios.** Los juegos pueden inspirarse en géneros conocidos, pero no copian nombres, arte, personajes ni niveles de juegos existentes.

## SDK de la mesa

```html
<link rel="stylesheet" href="/lib/mesa.css">
<script src="/lib/catalogo.js"></script>
<script src="/lib/piezas.js"></script>
<script src="/lib/fichas.js"></script>
<script src="/lib/mesa.js"></script>
<script>
  const mesa = new Mesa();          // opciones: { botonMenu: false, seguidor: { gracia, esperaDedo, tolerancia } }

  mesa.ficha({ tipo: "ficha-roja", x: 200, y: 300 });
  mesa.on("pieza:soltada", (p) => { /* p = {uid, tipo, nombre, color, x, y, angulo, xMm, yMm, origen, ficha, …} */ });
  mesa.on("pieza:tocada", (p) => { … });
  mesa.on("dedo:abajo", (d) => { /* d = {id, x, y} */ });
  mesa.alTocar(miBoton, () => …);   // botón: clic o dedo
</script>
```

| | Qué hace |
|---|---|
| `on(suceso, fn)` / `off(suceso, fn)` | Escucha un suceso. `on` devuelve una función para dejar de escuchar. |
| `ficha(op)` / `fichas()` | Crea una ficha en pantalla y la lista de las que hay (ver [Fichas en pantalla](#fichas-en-pantalla-fase-1)). |
| Sucesos de fichas en pantalla | `pieza:cogida`, `pieza:movida`, `pieza:tocada`, `pieza:soltada` |
| Sucesos de piezas físicas | `pieza:puesta`, `pieza:movida`, `pieza:quitada` |
| Sucesos de dedos | `dedo:abajo`, `dedo:movido`, `dedo:arriba`, `dedo:cancelado` (aquel "dedo" era en realidad la primera pata de una pieza). Los toques sobre una ficha en pantalla no son dedos. |
| `suceso` | Cualquiera de los anteriores, como `{tipo, pieza \| dedo}` |
| `piezas()` / `dedos()` / `toques()` | Lo que hay ahora sobre la mesa. `piezas()` incluye las fichas en pantalla (`origen: "pantalla"`) y las físicas (`origen: "fisica"`). Las físicas con `perdida: true` están en su periodo de gracia. |
| `tipo(id)` | La plantilla de un tipo de pieza: `nombre`, `color`, `lados`, `patas` (en mm) y `radio`. |
| `alTocar(el, fn)` | Llama a `fn` cuando un dedo (o el ratón) baja y sube dentro de `el` sin moverse más de 12 mm. |
| `mmPorPx`, `mmAPx(mm)`, `pxAMm(px)` | La escala de la pantalla (calibrada). Úsala para dibujar a tamaño real. |
| `menu()` / `juego(id)` | Vuelve al menú o abre otro juego. |
| `activarSimulador()` / `desactivarSimulador()` | Lo mismo que F2. |

**Unidades:** las posiciones `x, y` van en px de CSS (coordenadas de la ventana), y `xMm, yMm` en mm. Los ángulos van en grados, de 0 a 360, en el sentido de las agujas del reloj, y 0 significa que el frente de la pieza mira hacia arriba de la pantalla.

**Tiempos del Seguidor** (piezas físicas), que se pueden cambiar con `new Mesa({ seguidor: {…} })`:
- `gracia` (250 ms): cuánto puede perder contacto una pieza sin darse por quitada;
- `esperaDedo` (90 ms): cuánto espera un toque suelto antes de anunciarse como dedo;
- `tolerancia` (2 mm): cuánto puede desviarse cada lado medido.

## Añadir un juego

1. Crea `games/mi-juego/game.json`:
   ```json
   { "name": "Mi juego", "icon": "🎲", "order": 10,
     "description": "Una frase que se lea en el menú.",
     "minPlayers": 2, "maxPlayers": 4,
     "pieces": ["ficha-roja", "ficha-azul"] }
   ```
2. Crea `games/mi-juego/index.html` con el SDK (ver arriba) y la lógica del juego. Lo más rápido es copiar `games/ejemplo/`: crea fichas, escucha `pieza:cogida`, `pieza:soltada` y `pieza:tocada`, y tiene un botón con `alTocar` y un aviso que se lee desde los dos lados de la mesa.
3. Abre `http://localhost:8080/` y sale en el menú.

Si el juego tiene reglas que se puedan probar sin pantalla, ponlas en un fichero aparte sin DOM (como `piezas.js`) y añade sus pruebas a `npm test`.

## Simulador de piezas

Para probar el reconocimiento de **piezas físicas** (fase 2) sin pantalla táctil ni piezas. No hace falta para jugar con fichas en pantalla. Se activa con `?sim=1` o **F2**, y se queda activo (también al cambiar de juego) hasta `?sim=0` o F2 otra vez.

- Arrastra una pieza desde la **bandeja** para ponerla en la mesa. Va "en el aire" hasta que la sueltas.
- Arrastra una pieza ya puesta para **moverla**.
- Con la **rueda**, o con **Q / E** con el ratón encima, la **giras** 15° (con Mayús, 1°).
- Con **clic derecho**, o soltándola en la bandeja, la **quitas**.
- Un clic en la mesa es un **dedo**.

Las piezas virtuales generan sus tres toques, así que prueban el reconocedor de verdad. Sin el simulador, el ratón también funciona como un dedo.

## Calibración

Hace falta para las piezas físicas. Las fichas en pantalla también la usan para su tamaño en mm, pero funcionan sin calibrar.

El reconocimiento mide en mm, así que hace falta saber cuántos mm mide cada píxel de **esta** pantalla. En 🔍 **Detector de piezas**:

1. Pon una tarjeta de crédito (85,6 × 54 mm) encima del recuadro naranja.
2. Toca **−** y **+** hasta que el recuadro coincida con la tarjeta.

El valor se guarda en el navegador (`localStorage`, `mesa.mmPorPx`) y lo usan todos los juegos. La cuadrícula del fondo marca cada centímetro, para comprobarlo con una regla.

## Pruebas

- `npm test` comprueba, sin navegador:
  - el catálogo;
  - el reconocimiento de cada pieza en 200 posiciones y giros al azar con ruido;
  - varias piezas a la vez, piezas en espejo, el seguimiento (patas que parpadean, piezas que se apoyan pata a pata, toques rápidos);
  - el servidor;
  - Paper Ball Physics:
    - la geometría de los trazos;
    - que los dibujos sean cuerpos dinámicos que conservan su forma;
    - las reglas de la partida;
    - los elementos de los niveles (trampolín, cinta, ventilador, botón, compuerta, papelera móvil) y el modo libre;
    - las operaciones del editor de niveles;
    - que cada nivel (también los del duelo) no se gane sin dibujar y sí con sus soluciones.
  - Tiny Rescue:
    - el catálogo de piezas y el gestor de piezas (colocar, mover, girar, quitar, pérdida de contacto);
    - el comportamiento de los tinis con cada pieza;
    - que cada nivel (también los de la carrera) no se supere sin piezas y sí con sus soluciones;
    - las operaciones del editor de niveles y «Mis niveles».
  - Tiny Chefs:
    - que cada receta se puede preparar y que cada nivel tiene sus estaciones e ingredientes;
    - cada estación (cortar, batir, voltear, saltear, hervir, hornear, quemarse), los platos, el fregadero y la papelera;
    - varias manos a la vez sin duplicar nada;
    - comensales, paciencia, puntos, estrellas y modos;
    - unos cocineros de prueba que juegan cada nivel con las operaciones semánticas (estrellas ajustadas según cuántos cocinan).
- `npm run e2e` juega Tiny Chefs en Chromium con el ratón y con dedos (eventos táctiles reales) y comprueba que no hay errores en la consola. Usa Playwright, que **no** es una dependencia del proyecto: `npm i --no-save playwright && npx playwright install chromium`.
- A mano: los juegos con el ratón o en una pantalla táctil, y el Detector, con el simulador o con piezas de verdad.

## Estructura

```
server.js               servidor local (sin dependencias)
public/lib/
  mesa.js               SDK: toques → sucesos, fichas, alTocar, calibración, simulador, botón ⌂
  fichas.js             fichas en pantalla para arrastrar y soltar (fase 1)
  piezas.js             reconocimiento y seguimiento de piezas físicas (sin DOM, probado en Node)
  catalogo.js           piezas que existen
  simulador.js          piezas físicas virtuales con el ratón
  mesa.css              estilos comunes
  gestor-niveles.js     niveles, desbloqueo y estrellas guardadas (lo comparten los juegos)
  sonido.js             sintetizador WebAudio (lo comparten los juegos)
games/
  _menu/                menú principal
  paperball/            ✏️ Paper Ball Physics (js/ módulos, vendor/ Matter.js, README.md propio)
  tinyrescue/           🐣 Tiny Rescue (js/ módulos, README.md propio)
  tinychefs/            🍳 Tiny Chefs (js/ módulos, README.md e inventario de gráficos ASSETS.md)
  ejemplo/              🏠 Cada una a su casa: juego de ejemplo y plantilla
  detector/             diagnóstico de piezas físicas y calibración
ejemplos/               imágenes de referencia de diseño de los juegos (ver su README.md)
test/
  piezas.js             pruebas del reconocimiento y el seguimiento
  servidor.js           pruebas del servidor
  paperball.js          pruebas de Paper Ball Physics (físicas, reglas y niveles)
  tinyrescue.js         pruebas de Tiny Rescue (piezas, tinis y niveles)
  tinychefs.js          pruebas de Tiny Chefs (recetas, estaciones, comensales, editor y niveles con cocineros de prueba)
  e2e/                  pruebas en el navegador (npm run e2e): navegador.js (Playwright, servidor) y tinychefs.js
```

## Hoja de ruta

- [x] **Fase 0: esqueleto.** Servidor, SDK, reconocimiento de piezas, simulador, menú, detector y calibración.
- [ ] **Fase 1: juegos con fichas en pantalla.** Sin piezas físicas: se juega y se prueba con clics y arrastrando fichas (ratón o dedo).
  - [x] Fichas en pantalla en el SDK (`fichas.js`) y juego de ejemplo.
  - [x] Primer juego de verdad: ✏️ Paper Ball Physics (dibujo con físicas, 5 niveles).
  - [x] Paper Ball: chinchetas, borrar un dibujo concreto, estrellas y ayuda progresiva.
  - [x] Paper Ball: 15 niveles en 3 mundos con máquinas, modo libre, estuche de ceras, vista girada 180°, música y un sonido por color.
  - [x] Paper Ball: duelo para dos jugadores enfrentados y editor de niveles.
  - [x] Segundo juego: 🐣 Tiny Rescue (personajes autónomos y piezas que se colocan, 14 niveles, cooperativo, carrera para dos con la pantalla partida, editor de niveles, vista girada, preparado para piezas físicas).
  - [ ] Tiny Rescue: probarlo en la pantalla de 24" (también el sonido), editor con varias casas y niveles de carrera, niveles cooperativos con la pantalla partida, ascensor, gráficos generados y piezas físicas propias (detalle en «Propuestas pendientes» de su README).
  - [x] Tercer juego: 🍳 Tiny Chefs (cocina cooperativa multitáctil, 5 recetas, 6 niveles, cocina libre, utensilios, preparado para utensilios físicos) y piezas comunes en `public/lib/` (gestor de niveles y sintetizador).
  - [ ] Tiny Chefs: probarlo en la pantalla de 24" con varios jugadores, gráficos generados (`games/tinychefs/ASSETS.md`), utensilios físicos y más recetas (detalle en «Propuestas pendientes» de su README).
  - [ ] Paper Ball: gráficos generados (bola, papelera, texturas, decoración, personajes-cera).
  - [ ] Probar Paper Ball Physics en la pantalla táctil de 24" y ajustar trazos y botones.
  - [ ] Girar fichas con el dedo (ahora solo con la rueda del ratón).
- [ ] **Fase 2: piezas físicas.**
  - elegir y probar una pantalla;
  - fabricar las primeras piezas y medir con el Detector si se reconocen sin tocarlas, cuánto tardan y cuántas caben;
  - ajustar la tolerancia y los tiempos del Seguidor con datos reales;
  - que el Seguidor emita también `pieza:cogida` y `pieza:soltada` (al empezar y al terminar de moverse), para que los juegos de la fase 1 funcionen igual;
  - generador de plantillas de piezas (SVG/STL).
- [ ] **Fase 3: plataforma.**
  - zonas de jugador por borde y textos orientados hacia cada jugador;
  - sonido: el sintetizador común (`public/lib/sonido.js`) ya lo usan Tiny Rescue y Tiny Chefs; falta pasar Paper Ball;
  - elegir juego desde el menú poniendo una pieza en vez de tocando;
  - número de jugadores al empezar;
  - arranque automático en modo kiosco.
- [ ] **Fase 4: más juegos.** Ideas por explorar:
  - carreras con piezas;
  - defensa de torres colocando fichas;
  - exploración de un mapa que se descubre bajo las piezas;
  - juego de memoria;
  - fiesta de reflejos ("¡pon tu ficha en el círculo!").

## Preguntas abiertas

- **¿Cuándo está "soltada" una pieza física?** Con fichas en pantalla es fácil: cuando se levanta el dedo. Con una pieza física, la pantalla no ve la mano. Podría ser cuando la pieza deja de moverse un momento, o cuando deja de detectarse al soltarla (ver [Riesgos](#riesgos-del-hardware)). Hay que resolverlo en la fase 2 sin cambiar el suceso.
- **¿Qué pantalla?** Tamaño, número de puntos de toque y si detecta objetos pasivos. Es la decisión que más condiciona todo lo demás.
- **¿Piezas pasivas o activas?** Si las pasivas no se detectan al soltarlas, ¿aceptamos juegos donde solo cuenta la pieza mientras se toca, o buscamos otra técnica?
- **¿Cuántos tipos de piezas?** Con triángulos caben unas 15 o 20. Si hacen falta más, hay opciones: 4 patas, distinguir piezas en espejo o combinar la pieza con su posición en la mesa.
- **Información secreta.** En la mesa todo está a la vista. Opciones: tapar con la mano o con la pieza (mostrar solo bajo la pieza), turnos con la pantalla girada, o volver a usar el móvil como pantalla privada reutilizando partyrocking-web.
- **¿Dados?** Un dado con patas en cada cara se podría leer: cada cara sería un triángulo distinto. Hay que ver si es práctico.
- **¿Unity, como SuperBoxParty?** De momento todo es web (canvas 2D). Si algún juego necesita 3D, se puede integrar como en partyrocking-web, con el mismo SDK como puente.
