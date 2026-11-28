# 🍳 Tiny Chefs

Juego de cocina **cooperativo** para la mesa: los comensales llegan al restaurante, se sientan y piden platos con dibujos. Los jugadores, sin cocineros que manejar ni mandos, **tocan la cocina directamente**: arrastran ingredientes desde la despensa, cortan con toques, baten manteniendo pulsado, asan, hierven, hornean, emplatan y llevan cada plato a su mesa. Todo a la vez y con varias manos.

Es un diseño propio: toma la idea del género (cocina cooperativa en una pantalla compartida, como los juegos de cocina de mesa o de consola) sin copiar nombres, arte, personajes ni niveles.

## Cómo se juega

```
 ┌────────┬──────────────────────────────────────┬──────────────┐
 │        │  horno      parrilla    fregadero ▤  │   mesa 1     │
 │despensa│  tabla      bol         encimera     │   mesa 2     │
 │ 2 × 6  │  sartén     olla        emplatado    │   mesa 3     │
 │        │  [cuchillo batidor … esponja] [🗑]   │   mesa 4     │
 └────────┴──────────────────────────────────────┴──────────────┘
```

- **Arrastrar:** de la despensa a una estación; de una estación a otra; de una estación a un plato del emplatado; un plato a la mesa que lo ha pedido; cualquier cosa a la papelera. Mientras arrastras, las estaciones donde se puede soltar brillan en verde, y si sueltas donde no vale, vuelve a su sitio.
- **Tocar:** cortar en la tabla (4 toques), saltear en la sartén, dar la vuelta a la carne en la parrilla y fregar.
- **Mantener pulsado:** batir en el bol (3 s), remover la olla (hierve 2,5 veces más rápido) y fregar.
- **Solo:** sartén, olla, parrilla y horno cocinan solos mientras haces otra cosa. En el modo restaurante, si se dejan demasiado, se queman (primero sale humo y una llama que parpadea).
- **Utensilios** (barra de abajo, opcionales): arrastra el cuchillo hasta la tabla y muévelo para cortar, o el batidor sobre el bol, la cuchara sobre la olla, la espátula sobre la sartén o la parrilla, la esponja sobre el fregadero y el molinillo sobre un plato (lo sazona: +5 puntos). Un toque en un utensilio lo elige para las piezas físicas sin identificar.
- **Platos:** el emplatado tiene dos platos. Al servir, los comensales comen, se van contentos y dejan el plato sucio en el fregadero. Sin platos limpios, ¡a fregar! (en los niveles sin fregadero, los platos vuelven limpios solos).
- **Pedidos:** cada mesa pide uno o dos platos, con dibujos grandes y una barra de paciencia (verde, amarilla y roja). Si llevas un plato que no han pedido, el bocadillo se sacude y el plato vuelve.
- Arriba: nivel, estrellas y puntos (lo que llevas / lo que hace falta para ★★★), el reloj (en el primer nivel, los platos servidos), **▦** niveles, **⟲** girar para el otro lado de la mesa, sonido, pausa y empezar otra vez.
- En los dos primeros niveles, una **mano** enseña el siguiente paso del pedido más antiguo (qué coger, dónde llevarlo, cuándo tocar y a qué mesa servirlo). Sale del plan de cada receta, así que vale para cualquier receta nueva.
- Atajos de teclado: espacio (pausa), R (otra vez), N (siguiente al ganar), M (sonido) y G (girar).

### Recetas

| Receta | Qué hay que hacer | Extras (+5 cada uno) |
|---|---|---|
| 🥗 Ensalada | lechuga y tomate cortados, al plato | zanahoria, cebolla o pimiento cortados |
| 🍔 Hamburguesa | carne a la parrilla (dale la vuelta), lechuga cortada, pan y queso | tomate o cebolla cortados |
| 🍕 Pizza | masa (harina batida) + salsa (tomate cortado y batido) + queso, montados en el horno; se hornea | champiñón, pimiento o cebolla cortados, antes del queso |
| 🍝 Pasta con tomate | pasta hervida en la olla + salsa de tomate | queso, champiñones salteados |
| 🍳 Tortilla | huevo batido en el bol y cuajado en la sartén | champiñones o cebolla salteados, pan |

Puntos al servir: los de la receta (20 a 35), +5 por extra, +5 si está sazonado y una propina de hasta +15 según la paciencia que quedaba.

### Niveles

| | Nivel | Aprende | Recetas | Mesas | Tiempo |
|---|---|---|---|---|---|
| 1 | Mi primera ensalada | cortar, emplatar y servir | ensalada | 3 | sin reloj: 4 platos |
| 2 | Hamburguesería | parrilla, dar la vuelta, juntar cosas en el plato | hamburguesa, ensalada | 3 | 3:00 |
| 3 | Pizzería | bol (batir), montaje en el horno, fregadero | pizza, ensalada | 3 | 3:30 |
| 4 | Pasta italiana | olla (remover), salsa | pasta, pizza | 4 | 4:00 |
| 5 | Desayuno divertido | batir huevos, sartén (saltear), mesas que piden dos platos | tortilla, ensalada | 4 | 3:30 |
| 6 | Restaurante completo | todo abierto | las cinco | 4 | 5:00 |
| ∞ | Cocina libre | sin reloj, nada se quema y nadie se va | las cinco | 4 | — |

Cada nivel abre solo las estaciones e ingredientes que necesita; las demás se ven tapadas con un candado. Las estrellas van por puntos y están ajustadas con cocineros de prueba: **uno solo saca al menos ★★ y con dos a la vez se llega a ★★★** (ver [Pruebas](#pruebas)).

### Modos

- **Restaurante** (los niveles): reloj de 3 a 5 minutos, pedidos a la vez, paciencia limitada, la comida se quema, puntos con propina y de 1 a 3 estrellas.
- **Libre** (∞ en el selector): para los más pequeños. Sin reloj, sin quemar, sin que nadie se vaya y sin puntos que conseguir: a experimentar.
- **Cooperativo local**: siempre. No hay pantalla partida ni personajes: cada mano (dedo o ratón) lleva su propio gesto, así uno corta mientras otro bate, otro arrastra y otro sirve.

## Arquitectura

Mismo enfoque que Tiny Rescue: JavaScript sin compilar, Canvas 2D y módulos UMD. Las reglas no saben nada de la pantalla y se prueban en Node.

| Componente | Fichero | Qué hace |
|---|---|---|
| Configuración | `js/config.js` | Tiempos de cada estación, utensilios, puntos y la distribución de la escena (1920 × 1080). |
| Ingredient Registry + Recipe Engine | `js/recetas.js` | Ingredientes, transformaciones `[ingrediente, desde, estación, hasta]`, montajes (pizza), recetas (`requiere` y `extras`), `recetaDe`, `cabeEnPlato`, y un **plan** que deduce de los datos los pasos de cada receta. |
| Cooking Station Manager + Cooking Action Controller | `js/cocina.js` | Qué hay en cada estación, transformaciones, quemado, platos y fregadero. Las **operaciones semánticas** (ver abajo). |
| Customer Manager + Order Manager | `js/comensales.js` | Llegadas, pedidos, paciencia, comer y marcharse. Azar con semilla: el mismo nivel siempre trae los mismos comensales. |
| Game State + Score Manager | `js/partida.js` | Reloj, puntos (receta, extras, sazonado y propina), estrellas, modos y fin. |
| Level Config | `js/niveles.js` | Los 6 niveles y la cocina libre (datos). |
| Level/Progress Manager | `public/lib/gestor-niveles.js` | **Compartido** con Tiny Rescue: orden, desbloqueo y mejores estrellas en `localStorage` (`tinychefs.progreso`). |
| Escena (render) | `js/escena.js` | La cocina en 2.5D. El fondo fijo se pinta una vez en caché; cada fotograma, lo que cambia: alimentos a medio transformar, fuego, vapor, burbujas, comensales, bocadillos, destinos resaltados y partículas. También da la geometría (qué hay en cada punto) a la entrada. |
| Dibujos | `js/dibujo-comida.js` | Ingredientes en cada estado, platos, recetas y utensilios dibujados por código (gráficos provisionales, fáciles de cambiar por sprites). |
| Mouse/Touch Input Adapter + Drag and Drop | `js/entrada.js` | Pointer Events → operaciones semánticas. Un gesto por `pointerId` (sin variables globales del arrastre). |
| Physical Tool Input Adapter | `js/utensilios-mesa.js` | Preparado para la fase 2: piezas físicas → las mismas operaciones. |
| Audio Manager | `js/audio.js` | Efectos de cocina sobre el sintetizador **compartido** `public/lib/sonido.js` (`MesaSonido`, también lo usa Tiny Rescue). |
| Efectos | `js/efectos.js` | Sucesos de la lógica → sonidos, partículas y animaciones. |
| Interfaz | `js/ui.js` | Barra de arriba, pausa, fin del servicio y selector de niveles (con `mesa.alTocar`). |
| Arranque | `js/juego.js` | Une los módulos, escala el escenario a la pantalla, lo gira 180° y lleva el bucle a paso fijo (1/60 s). |

### Operaciones semánticas

Toda la entrada termina en estas operaciones de `TCCocina`; `quien` identifica cada mano (un puntero, una pieza física…):

| Operación | Equivale a | Qué hace |
|---|---|---|
| `coger(quien, origen)` | pickIngredient / collectFood | Coge un ingrediente de la despensa, lo que hay en una estación o un plato. Lo que se coge no sale de su sitio hasta que se suelta en un destino válido; un mismo alimento no lo pueden coger dos manos. |
| `puedeSoltar(quien, destino)` | moveIngredient | ¿Se puede soltar ahí? (para resaltar destinos mientras se arrastra) |
| `soltar(quien, destino)` | dropIngredient / serveDish | Suelta en una estación, un plato, la papelera o una mesa. Si no vale, vuelve a su sitio. |
| `cancelar(quien)` | | Lo que se llevaba vuelve a su sitio. |
| `tocar(est, i)` | activateStation | Cortar, saltear, voltear, fregar. |
| `empezarAccion` / `terminarAccion` | startAction / finishAction | Mantener: batir, remover, fregar, sazonar. Varias manos a la vez suman. |
| `utensilio(quien, u, est, i)` | applyTool | Un utensilio sobre su estación: un toque, o empieza su acción. |
| `actualizar(dt)` | updateAction | Avanza lo que se mantiene y las cocciones (lo llama la partida a paso fijo). |

### Multitáctil

- Pointer Events con `setPointerCapture`; cada `pointerId` lleva su gesto (arrastre, toque, mantener o utensilio) y su propia mano en la cocina (`"p" + pointerId`).
- Conflictos: el segundo que intenta coger algo que ya lleva otro no coge nada; si dos sueltan a la vez en el único hueco libre, entra el primero y lo del segundo vuelve a su sitio. Nunca se duplica ni se pierde nada (lo comprueban las pruebas).
- Sin scroll, zoom, selección ni menú contextual (`touch-action: none` y `mesa.css`).
- En las estaciones que se mantienen, la acción empieza al bajar el dedo; si el dedo se mueve enseguida, se convierte en arrastre (así se puede sacar lo que hay en el bol con un gesto rápido).

### Utensilios físicos (fase 2)

`js/utensilios-mesa.js` escucha `pieza:puesta / movida / quitada` de la mesa y los traduce a las mismas operaciones:

- un utensilio de **mantener** (batidor, cuchara, esponja, molinillo) apoyado y moviéndose sobre su estación → `empezarAccion` … `terminarAccion`;
- uno de **toques** (cuchillo, espátula) → un toque cada 60 px de recorrido sobre su estación.

La pantalla capacitiva no sabe qué utensilio es cada pieza: lo dice `MAPA` (tipo de pieza del catálogo → utensilio). Si una pieza no está en el mapa, vale el utensilio **elegido** en la barra (identificación asistida). Si la pantalla pierde la pieza un momento, la acción sigue 1,2 s, y si vuelve a aparecer cerca, continúa. Las coordenadas del escenario son fijas (1920 × 1080) aunque la pantalla cambie de tamaño o se gire.

### Por qué no TypeScript ni Phaser

El proyecto es JavaScript sin compilar, sin dependencias y sin CDN, y los otros dos juegos (Paper Ball y Tiny Rescue) usan Canvas 2D con módulos UMD probados en Node. Tiny Chefs sigue ese mismo stack: no necesita un motor de físicas (todo son zonas, arrastrar y soltar, temporizadores y estados), así que añadir Phaser y un paso de compilación solo para este juego rompería la coherencia con los demás y la regla de «todo local, sin compilar». Para reutilizar lo común se han sacado a `public/lib/` el gestor de niveles y el sintetizador, que ahora comparten Tiny Rescue y Tiny Chefs. Del resto se reutiliza el **diseño**, no el código: el arrastre de Tiny Rescue (`TRArrastre`) está atado a su gestor de piezas (colocar, mover y girar piezas en un mundo con rejilla), así que `TCEntrada` sigue el mismo patrón (un gesto por `pointerId`, la entrada traducida a operaciones, sucesos para los efectos) con las operaciones de la cocina. Igual con el adaptador de piezas físicas, el bucle a paso fijo, la vista girada y la interfaz con `mesa.alTocar`.

## Pruebas

`npm test` (`test/tinychefs.js`, sin navegador):

- los datos: cada receta se puede preparar con las transformaciones que hay; entre 12 y 16 ingredientes; cada nivel tiene las estaciones e ingredientes de sus recetas;
- cada estación: cortar con 4 toques, batir manteniendo (dos manos, el doble de rápido), remover, saltear, la parrilla que se para hasta darle la vuelta, el horno que monta la pizza, quemarse solo si el nivel lo dice;
- platos: qué se puede poner, la receta con sus extras, servir, comer, platos sucios, fregar, la papelera, el molinillo;
- varias manos: nada se coge dos veces ni se duplica;
- comensales: llegan, piden, se les acaba la paciencia (o no, en el modo libre), y siempre los mismos con la misma semilla;
- partida: reloj, pausa, estrellas, el primer nivel que acaba al servir 4 platos;
- **cocineros de prueba**: juegan cada nivel solo con las operaciones semánticas (arrastrar 1,1 s, tocar 0,25 s, mantener, esperar a que se cueza). Uno solo saca al menos ★★ en cada nivel y dos a la vez, ★★★. `INFORME=1 node test/tinychefs.js` enseña sus puntos.

En el navegador (Playwright) se han probado con el ratón las cinco recetas y todos los gestos (utensilios, mantener, voltear, montaje, fregadero, papelera, quemado), el nivel 1 completo, dos dedos a la vez con eventos táctiles reales, el selector, la cocina libre, la pausa, la vista girada y pantallas de 1920 × 1080, 1600 × 900 y 1366 × 768, a 60 fps y sin errores en la consola.

## Añadir…

**Un ingrediente:** añádelo a `INGREDIENTES` en `recetas.js` (nombre y color) y su dibujo a `dibujo-comida.js` (`D.<id> = (ctx, estado) => …`, un dibujo por estado). Si necesita prepararse, añade sus transformaciones (`["calabacin", "crudo", "tabla", "cortado"]`). La despensa tiene 12 casillas (2 × 6): para más, cambia `zonas.despensa.filas` en `config.js`.

**Una receta:** añádela a `RECETAS` con lo que `requiere` y sus `extras`, y su dibujo terminado a `RECETA` en `dibujo-comida.js` (para los pedidos). `npm test` dice si se puede preparar con las transformaciones que hay.

**Una estación:** su definición en `config.js` (`accion`, tiempos, huecos) y su sitio en `zonas.estaciones`; su dibujo fijo (`_e_<id>` en `escena.js`) y lo que cambia (en `_dinamico`). Las transformaciones que la usan, en `recetas.js`.

**Un nivel:** un objeto más en `niveles.js` (ver los campos al principio del fichero). `npm test` comprueba que tiene todo lo que hacen falta sus recetas y juega el nivel con los cocineros de prueba: ajusta `estrellas` con lo que diga `INFORME=1 node test/tinychefs.js`.

## Gráficos

Ahora todo se dibuja por código, con un estilo de cocina de juguete en 2.5D (vista cenital, bloques con frente, sombras suaves). Para sustituirlos por imágenes generadas hay un inventario con rutas, tamaños, variantes y un prompt para cada recurso: [`ASSETS.md`](ASSETS.md).

## Propuestas pendientes

- Probarlo en la pantalla de 24" con varios jugadores: tamaños, tiempos de cada estación y paciencia de los comensales.
- Gráficos generados con el inventario de `ASSETS.md` (con el dibujo por código como respaldo).
- Fabricar los utensilios físicos y completar su `MAPA`.
- Más recetas (sopa, tortitas, bocadillos) y más estaciones (freidora, batidora).
- Zonas por jugador alrededor de la mesa: un cuadro de pedidos repetido hacia cada lado.
- Música propia por nivel y voces de los comensales.
