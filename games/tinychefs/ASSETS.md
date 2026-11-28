# Tiny Chefs: inventario de gráficos

Desde la V2.1, los ingredientes, los platos, los utensilios, las estaciones y los muebles son **sprites 3D low-poly renderizados** (70 imágenes en `assets/`). Los genera la fábrica de [`tools/tinychefs-assets/`](../../tools/tinychefs-assets/README.md): modelos de Kenney (CC0) y modelos propios hechos por código en Blender, con el mismo estilo de luz, cámara y materiales. Los comensales, los fondos, la interfaz y los efectos se siguen dibujando por código.

**Siempre queda el dibujo por código.** `js/sprites.js` solo pide las imágenes que están en `assets/manifest.json`. Si una falta, no carga o se abre el juego con `?sprites=0`, cada cosa se dibuja como antes, con la misma lógica y las mismas zonas.

## Convenciones

- Carpeta `assets/<categoría>/`. PNG RGBA a **2×** del tamaño en pantalla (el escenario mide 1920 × 1080 y las pantallas de la mesa pueden ser 4K).
- Sin texto en las imágenes (los textos los pone la interfaz). Un estado es un fichero: `<ing>.png` en `raw/` y `<ing>-<estado>.png` en `prepared/`.
- `assets/manifest.json` es un array de rutas relativas. No se edita a mano: lo escribe `tools/tinychefs-assets/generar-manifest.js`.
- `npm test` comprueba con `tools/tinychefs-assets/validar-assets.js`:
  - que el manifest y los ficheros coinciden;
  - el formato RGBA;
  - el tamaño de cada familia y el de cada estación (según su rectángulo de `config.js`);
  - que cada sprite tiene licencia en `catalogo.json`.
- Estilo: cocina de juguete low-poly 2.5D, formas redondeadas, materiales mate, luz suave desde arriba a la izquierda y sombra de contacto suave. Las hojas de contacto y las capturas de antes y después están en `tools/tinychefs-assets/revision/`.

## Hechos (V2.1)

| Familia | Carpeta y tamaño del fichero | Sprites | Dónde se usan |
|---|---|---|---|
| Ingredientes en crudo | `ingredients/raw/`, 180 × 180 | tomate, lechuga, queso, carne, champi, cebolla, zanahoria, pimiento, huevo, harina, pasta, pan | Despensa, estaciones, arrastres y montaje (`TCDibujo.comida`, a 1,2× la caja del dibujo) |
| Ingredientes preparados | `ingredients/prepared/`, 180 × 180 | tomate-cortado/batido, lechuga-cortado, carne-asado/quemado, champi-cortado/cocinado, cebolla-cortado/cocinado, zanahoria-cortado, pimiento-cortado, huevo-batido/cocinado/quemado, harina-batido, pasta-hervido/quemado | Lo mismo. Si un quemado no tiene sprite, se dibuja el estado de antes oscurecido. |
| Pizza por capas | `ingredients/prepared/pizza-<capa>-<crudo\|horneado>.png` | masa, salsa, queso, champi, pimiento, cebolla | Se dibujan solo las capas que lleva (horno, arrastre y plato); la quemada, oscurecida |
| Platos | `dishes/`, 360 × 360 | plato-vacio, plato-sucio, ensalada, hamburguesa, pasta, tortilla, pizza | Emplatado, pedidos, recetario, fregadero. Los extras pedidos (tomate, cebolla, champi…) se ponen encima con su sprite; la pizza del plato se compone por capas. |
| Utensilios | `tools/`, 220 × 220, en diagonal | cuchillo, batidor, espatula, cuchara, molinillo, esponja | Barra de utensilios y uso en las estaciones (se giran respecto al ángulo −0,6) |
| Estaciones | `stations/`, 2 × (rectángulo + 36 px) y lo que sobresalga | horno, parrilla, fregadero, tabla, bol, encimera, sarten, olla, emplatado, papelera | Fondo en caché (`escena-fondo.js`). El fuego, las brasas, el agua, las burbujas y el vapor los sigue pintando el juego. |
| Capas de estación | `stations/<estación>-<capa>.png`, mismo tamaño | sarten-sarten, olla-olla, papelera-tapa | La sartén salta al saltear, la olla tiembla y la tapa se abre (`escena-cocina.js`) |
| Muebles | `furniture/` | despensa, mesa (con sillas y plantita), maceta | Fondo en caché; los comensales y los platos van encima |

## Licencias

`tools/tinychefs-assets/catalogo.json` dice la fuente y la licencia de cada sprite.

- **Kenney, Food Kit 2.0, CC0 1.0** (<https://kenney.nl/assets/food-kit>). Se usan estos modelos, a veces recoloreados o recortados:
  - tomato, tomato-slice, cabbage, meat-patty, mushroom, onion, carrot, paprika, paprika-slice, egg, burger-cheese;
  - cooking-knife, whisk, cooking-spatula, cooking-spoon, pepper-mill.
  - CC0 no obliga a citar, pero se cita igual.
- **Propios** (geometría hecha por código en los scripts de la fábrica, con la licencia del proyecto): lo demás. Por ejemplo:
  - todas las estaciones y los muebles;
  - los platos;
  - el queso, la carne cruda, el pan, la harina, la pasta, las salsas y los batidos;
  - las láminas y los aros;
  - las capas de la pizza y la esponja.

No hay en el repositorio ni packs externos completos ni modelos 3D: solo los PNG que usa el juego.

## Pendientes (se dibujan por código)

Quedan sin sprite:
- los comensales;
- los fondos (suelo, pared y toldo);
- la interfaz (logo, estrellas, bocadillos, insignias, casillas de la barra);
- los efectos (vapor, humo, fuego, burbujas, chispas, confeti);
- la pila de platos limpios y la pizarra.

Las tablas de abajo son la referencia para hacerlos. Lo más fácil es añadirlos a la fábrica con el mismo estilo, aunque también valdrían imágenes de otra fuente con el mismo tamaño.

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
