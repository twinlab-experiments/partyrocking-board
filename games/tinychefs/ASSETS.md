# Tiny Chefs: inventario de gráficos

Ahora todo se dibuja por código (`js/dibujo-comida.js` y `js/escena.js`). Este inventario es para cambiarlo por imágenes generadas sin tocar la lógica: cada recurso sustituye a una función de dibujo del mismo nombre y tamaño. Si falta una imagen, se queda el dibujo por código.

**Convenciones**

- Carpeta: `games/tinychefs/assets/<categoría>/`. PNG con transparencia (o WebP), a **2×** del tamaño en pantalla: el escenario mide 1920 × 1080 y las pantallas de la mesa pueden ser 4K.
- Vista **cenital casi ortográfica** (cámara a unos 70° del suelo, como una cocina de juguete vista desde arriba), luz suave desde arriba a la izquierda y la sombra en una capa aparte o muy suave.
- Un estado = un fichero (`tomate-crudo.png`, `tomate-cortado.png`…). Los objetos van centrados en su lienzo, con el mismo tamaño de referencia en cada familia.
- Sin texto en las imágenes (los textos los pone la interfaz).
- **Para usar una imagen:** déjala en `assets/` con su ruta y añade esa ruta a `assets/manifest.json` (por ejemplo `["ingredients/raw/tomate.png", "dishes/pizza.png"]`). `js/sprites.js` solo pide las que están en la lista y, si una no está, se sigue dibujando por código. Ahora el cargador usa ingredientes (crudos y preparados), platos terminados y utensilios; el resto del inventario (estaciones, muebles, comensales, fondos, efectos) es para más adelante.

**Estilo común** (va delante de cada prompt):

> `Cute low-poly 2.5D toy kitchen game asset, top-down three-quarter view (camera about 70 degrees), soft rounded chunky shapes, warm cheerful palette, matte materials with subtle bevels, soft studio light from top-left, very soft contact shadow, clean silhouette, no text, no outline, isolated on transparent background, consistent cozy cooperative cooking board game style,`

## Ingredientes en crudo (`ingredients/raw/`)

Tamaño en pantalla 90 × 90 (fichero 180 × 180). Son las casillas de la despensa y lo que se arrastra.

| Fichero | Descripción | Prompt (tras el estilo común) |
|---|---|---|
| `tomate.png` | Tomate rojo brillante con estrella verde de hojas | `a single ripe glossy red tomato with a small green star-shaped calyx and stem` |
| `lechuga.png` | Lechuga redonda, hojas rizadas verdes por capas | `a round head of fresh green lettuce with layered ruffled leaves` |
| `queso.png` | Cuña de queso amarillo con agujeros | `a wedge of yellow swiss cheese with round holes` |
| `carne.png` | Filete o hamburguesa cruda rosa con vetas blancas | `a raw pink beef patty with light marbling` |
| `champi.png` | Champiñón marrón claro | `a single white button mushroom with a light brown cap` |
| `cebolla.png` | Cebolla morada con anillos marcados | `a whole purple red onion with visible rings` |
| `zanahoria.png` | Zanahoria naranja con hojas verdes, en diagonal | `a single orange carrot with green leafy top, diagonal` |
| `pimiento.png` | Pimiento amarillo | `a yellow bell pepper with green stem` |
| `huevo.png` | Huevo blanco crema | `a single cream white egg` |
| `pasta.png` | Nido de espaguetis secos | `a nest of dry yellow spaghetti pasta` |
| `pan.png` | Pan de hamburguesa con sésamo | `a soft golden hamburger bun with sesame seeds` |
| `harina.png` | Saquito de harina con una espiga dibujada | `a small paper sack of flour tied at the top with a wheat ear symbol` |

## Ingredientes preparados (`ingredients/prepared/`)

Mismo tamaño (180 × 180). Para las transiciones, la escena funde el estado de antes con el de después según el progreso.

| Fichero | Descripción | Prompt |
|---|---|---|
| `tomate-cortado.png` | 4 rodajas de tomate | `four fresh tomato slices with seeds, arranged loosely` |
| `tomate-batido.png` | Salsa de tomate en un cuenquito | `a small white bowl of smooth red tomato sauce` |
| `lechuga-cortado.png` | Hojas de lechuga troceadas | `a small pile of chopped green lettuce leaves` |
| `cebolla-cortado.png` | Aros de cebolla morada | `purple onion rings, sliced` |
| `cebolla-cocinado.png` | Cebolla pochada dorada | `golden caramelized onion rings` |
| `zanahoria-cortado.png` | Rodajas de zanahoria | `round orange carrot slices` |
| `pimiento-cortado.png` | Tiras de pimiento amarillo | `yellow bell pepper strips` |
| `champi-cortado.png` | Láminas de champiñón | `sliced white mushrooms` |
| `champi-cocinado.png` | Champiñones salteados dorados | `sauteed golden brown mushroom slices` |
| `carne-asado.png` | Hamburguesa asada con marcas de parrilla | `a grilled beef patty with dark grill marks` |
| `carne-quemado.png` | Hamburguesa quemada, casi negra | `a burnt black beef patty with a little smoke` |
| `huevo-batido.png` | Huevo batido en un cuenquito | `a small bowl of whisked yellow egg` |
| `huevo-cocinado.png` | Tortilla redonda dorada | `a round golden omelette` |
| `harina-batido.png` | Bola de masa | `a smooth ball of pizza dough` |
| `pasta-hervido.png` | Espaguetis cocidos | `a small heap of cooked spaghetti` |
| `pizza-crudo.png` | Base de pizza cruda con salsa y queso sin fundir | `an unbaked pizza with tomato sauce and shredded cheese` |
| `pizza-horneado.png` | Pizza horneada con queso fundido y albahaca | `a freshly baked pizza with melted cheese and basil leaves` |
| `quemado-humo.png` | Humo gris para lo quemado (encima del dibujo oscurecido) | `a small wisp of grey smoke` |

Los toppings de la pizza (champiñón, pimiento, cebolla) van en capas aparte: `pizza-topping-<ing>.png` (`scattered <ing> toppings, top view`).

## Platos terminados (`dishes/`)

180 × 180 en pantalla en el emplatado, 110 × 110 en los pedidos (fichero 360 × 360). Cada uno con su plato o cuenco blanco.

| Fichero | Prompt |
|---|---|
| `ensalada.png` | `a white bowl with fresh salad: chopped lettuce and tomato slices` |
| `hamburguesa.png` | `a white plate with a tall cheeseburger: bun, lettuce, patty, melted cheese` |
| `pizza.png` | `a white plate with a whole baked pizza` |
| `pasta.png` | `a white bowl of spaghetti with tomato sauce and a basil leaf` |
| `tortilla.png` | `a white plate with a round golden omelette and herbs` |
| `plato-vacio.png` | `an empty round white ceramic plate` |
| `plato-sucio.png` | `an empty white plate with food smudges` |

## Estaciones (`stations/`)

Del tamaño de su rectángulo en `config.js` (× 2). Fondo transparente; el contenido (alimentos) va encima. Cada estado es una capa que se superpone.

| Fichero | Tamaño en pantalla | Variantes | Prompt |
|---|---|---|---|
| `horno.png` | 250 × 262 | `horno-fuego.png` (llamas, capa animable), `horno-brasas.png` | `a red brick wood-fired pizza oven dome with dark arched mouth, chimney pipe, on a light stone base with a front ledge` |
| `parrilla.png` | 304 × 246 | `parrilla-brasas.png` (capa) | `a stainless steel grill with black grate bars and a hood above` |
| `fregadero.png` | 198 × 230 | `fregadero-agua.png`, `fregadero-espuma.png` | `a stainless steel kitchen sink with a chrome faucet` |
| `tabla.png` | 292 × 202 | — | `a wooden kitchen counter block with a light wooden cutting board on top` |
| `bol.png` | 288 × 202 | `bol-mezcla-amarilla.png`, `bol-mezcla-roja.png` | `a wooden counter with a big light blue ceramic mixing bowl` |
| `encimera.png` | 300 × 202 | — | `a white marble kitchen countertop block` |
| `sarten.png` | 292 × 212 | `fogon-llama.png` (aro de llamas azules) | `a wooden counter with a black gas stove top and a black frying pan` |
| `olla.png` | 288 × 212 | `olla-hirviendo.png` | `a wooden counter with a gas stove top and a red cooking pot with water` |
| `emplatado.png` | 316 × 212 | — | `a stainless steel plating table` |
| `platos-limpios.png` | 140 × 150 | pila de 1 a 6 | `a stack of clean white plates on a steel shelf` |
| `cerrada.png` | — | capa | `a soft cream cloth cover with a small padlock` |

## Utensilios (`tools/`)

110 × 110 en pantalla (fichero 220 × 220), en diagonal (de abajo a la izquierda a arriba a la derecha).

| Fichero | Prompt |
|---|---|
| `cuchillo.png` | `a chef knife with a dark handle and shiny steel blade` |
| `batidor.png` | `a wire balloon whisk with a green handle` |
| `espatula.png` | `a slotted metal spatula with an orange handle` |
| `cuchara.png` | `a wooden cooking spoon` |
| `molinillo.png` | `a wooden pepper grinder` |
| `esponja.png` | `a yellow and green kitchen sponge with soap bubbles` |
| `papelera.png` (+ `papelera-tapa.png`) | `a green pedal kitchen trash bin with a lid` |

Fondos de la barra: `ui/casilla-<color>.png` (124 × 122, verde, amarillo, naranja, turquesa, lila, azul y gris), `rounded colorful tile button, soft bevel`.

## Muebles y comedor (`furniture/`)

| Fichero | Tamaño | Prompt |
|---|---|---|
| `mesa.png` | 184 × 128 | `a small square wooden restaurant table, top view` |
| `silla-izq.png`, `silla-der.png` | 60 × 88 | `a small wooden chair seen from above, backrest on the left` (y a la derecha) |
| `maceta.png` | 70 × 90 | `a small terracotta pot with a green leafy plant` |
| `planta-colgante.png` | 160 × 160 | `a hanging green ivy plant seen from above` |
| `pizarra.png` | 92 × 132 | `a small chalkboard menu on an easel with a chef hat doodle` |
| `despensa.png` | 316 × 830 | `a tall wooden pantry shelf with 12 cream compartments in 2 columns` |

## Comensales (`customers/`)

Cuerpo y cabeza por separado para combinar colores (o recolorear la ropa en el código). 100 × 120 en pantalla.

| Fichero | Variantes | Prompt |
|---|---|---|
| `cuerpo-<color>.png` | 7 colores | `a cute chibi child customer body seated, seen from above, side view facing right, plain colored t-shirt` |
| `cabeza-<peinado>.png` | rizos, corto, moño, coleta, gorra, flequillo | `a cute chibi child head seen from above facing right, <hairstyle>, simple dot eye, rosy cheek` |
| `cara-<gesto>.png` | contento, esperando, prisa, comiendo, triste | `simple cute facial expression overlay: <expression>` |

Se dibujan mirando a la derecha; los de la derecha de la mesa se reflejan.

## Fondos (`backgrounds/`)

| Fichero | Tamaño | Prompt |
|---|---|---|
| `suelo-cocina.png` | 1040 × 990 (mosaico de 64 px) | `light grey kitchen floor tiles, seamless, top view` |
| `pared-toldo.png` | 1040 × 112 | `a cream kitchen wall with a red and white striped scalloped awning on top` |
| `suelo-comedor.png` | 560 × 1080 (mosaico) | `warm honey wooden floor planks, seamless, top view` |

## Interfaz (`ui/`)

| Fichero | Tamaño | Prompt |
|---|---|---|
| `logo-gorro.png` | 44 × 44 | `a simple white chef hat icon with dark outline` |
| `estrella-llena.png`, `estrella-vacia.png` | 60 × 60 | `a glossy golden star` / `a pale cream empty star` |
| `bocadillo.png` | 9-slice | `a white rounded speech bubble card with a small tail at the bottom` |
| `insignia-listo.png`, `insignia-fuego.png`, `insignia-gota.png`, `insignia-voltear.png` | 44 × 44 | `a round badge with a white check mark on green` / `flame` / `water drop` / `two curved flip arrows` |

## Efectos (`effects/`)

Hojas de sprites de 8 fotogramas (64 × 64 cada uno).

| Fichero | Prompt |
|---|---|
| `vapor.png` | `soft white steam puff animation frames` |
| `humo.png` | `grey smoke puff animation frames` |
| `fuego.png` | `small cartoon fire flames animation frames` |
| `burbujas.png` | `boiling water bubbles animation frames` |
| `chispa.png` | `a twinkling sparkle star animation` |
| `confeti.png` | `colorful confetti pieces` |
| `corazon.png` | `a small pink heart` |
| `trozos-<ing>.png` | `tiny food chunks of <ing>` |
