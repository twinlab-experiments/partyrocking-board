# Tiny Chefs: inventario de gráficos

Desde la V2.1, la comida, los platos, los utensilios, las estaciones, los muebles, los comensales, los efectos y los detalles del fondo son **sprites 3D low-poly renderizados** (153 imágenes en `assets/`, con lo propio de cada local). Los genera la fábrica de [`tools/fabrica-sprites/`](../../tools/fabrica-sprites/README.md): modelos de Kenney (CC0) y modelos propios hechos por código en Blender, con el mismo estilo de luz, cámara y materiales. Se siguen dibujando por código la interfaz, los suelos (mosaicos planos) y las caras de los comensales (para que conserven sus gestos).

**Siempre queda el dibujo por código.** `js/sprites.js` solo pide las imágenes que están en `assets/manifest.json`. Si una falta, no carga o se abre el juego con `?sprites=0`, cada cosa se dibuja como antes, con la misma lógica y las mismas zonas.

## Convenciones

- Carpeta `assets/<categoría>/`. **WebP** con transparencia (calidad 90; o PNG RGBA, que también vale) a **2×** del tamaño en pantalla (el escenario mide 1920 × 1080 y las pantallas de la mesa pueden ser 4K). En el juego y en este inventario se nombran siempre con `.png`: `sprites.js` busca el fichero real en el manifest.
- Sin texto en las imágenes (los textos los pone la interfaz). Un estado es un fichero: `<ing>.png` en `raw/` y `<ing>-<estado>.png` en `prepared/`.
- `assets/manifest.json` es un array de rutas relativas. No se edita a mano: lo escribe `tools/fabrica-sprites/generar-manifest.js tinychefs`.
- `npm test` comprueba con `tools/fabrica-sprites/validar-assets.js` (con `juegos/tinychefs/validar.js`):
  - que el manifest y los ficheros coinciden;
  - el formato RGBA;
  - el tamaño de cada familia y el de cada estación (según su rectángulo de `config.js`);
  - que cada sprite tiene licencia en `catalogo.json`.
- Estilo: cocina de juguete low-poly 2.5D, formas redondeadas, materiales mate, luz suave desde arriba a la izquierda y sombra de contacto suave. Las hojas de contacto y las capturas de antes y después están en `tools/fabrica-sprites/juegos/tinychefs/revision/`.

## Hechos (V2.1)

| Familia | Carpeta y tamaño del fichero | Sprites | Dónde se usan |
|---|---|---|---|
| Ingredientes en crudo | `ingredients/raw/`, 180 × 180 | tomate, lechuga, queso, carne, champi, cebolla, zanahoria, pimiento, huevo, harina, pasta, pan | Despensa, estaciones, arrastres y montaje (`TCDibujo.comida`, a 1,2× la caja del dibujo) |
| Ingredientes preparados | `ingredients/prepared/`, 180 × 180 | tomate-cortado/batido, lechuga-cortado, carne-asado/quemado, champi-cortado/cocinado, cebolla-cortado/cocinado, zanahoria-cortado/hervido/batido (crema), pimiento-cortado, huevo-batido/cocinado/quemado, harina-batido/cocinado (crep), pasta-hervido/quemado | Lo mismo. Si un quemado no tiene sprite, se dibuja el estado de antes oscurecido. |
| Pizza por capas | `ingredients/prepared/pizza-<capa>-<crudo\|horneado>.png` | masa, salsa, queso, champi, pimiento, cebolla | Se dibujan solo las capas que lleva (horno, arrastre y plato); la quemada, oscurecida |
| Platos | `dishes/`, 360 × 360 | plato-vacio, plato-sucio, ensalada, hamburguesa, pasta, tortilla, pizza, bocadillo, crep, crema | Emplatado, pedidos, recetario, fregadero. Los extras pedidos (tomate, cebolla, champi…) se ponen encima con su sprite; la pizza del plato se compone por capas. |
| Utensilios | `tools/`, 220 × 220, en diagonal | cuchillo, batidor, espatula, cuchara, molinillo, esponja | Barra de utensilios y uso en las estaciones (se giran respecto al ángulo −0,6) |
| Estaciones | `stations/`, 2 × (rectángulo + 36 px) y lo que sobresalga | horno, parrilla, fregadero, tabla, bol, encimera, sarten, olla, emplatado, papelera | Fondo en caché (`escena-fondo.js`). El fuego, las brasas, el agua, las burbujas y el vapor los sigue pintando el juego. |
| Capas de estación | `stations/<estación>-<capa>.png`, mismo tamaño | sarten-sarten, olla-olla, papelera-tapa | La sartén salta al saltear, la olla tiembla y la tapa se abre (`escena-cocina.js`) |
| Muebles | `furniture/` | despensa, mesa (con sillas y plantita), maceta | Fondo en caché; los comensales y los platos van encima |
| Comensales | `customers/`, 240 × 260, capas en gris | cuerpo, brazo, mano, cabeza, pelo-corto/flequillo/rizos/mono/coleta, gorra; y cada una con su `-izq` (mirando a la izquierda, con la luz de siempre) | El juego tiñe cada capa con su ropa, piel o pelo (`TCSprites.tenida`, una vez por color) y las superpone: 10 imágenes para todas las combinaciones. El brazo se mueve al comer y la cabeza niega. La cara, los coloretes, las gafas, las pecas y el lazo se dibujan encima por código. Miran a la derecha; los del otro lado se reflejan. |
| Efectos | `effects/` | nube-1…3 (vapor y humo, teñidas), llama (fogón), fuego (horno), corazon, destello (chispas, teñido) | Piezas sueltas: el juego las anima como antes (posición, tamaño, giro, parpadeo y opacidad), sin hojas de fotogramas. El confeti y los trocitos siguen siendo dibujo. |
| Fondos y detalles | `backgrounds/` | pared (tablas, listón y toldo de rayas), planta, pizarra | Fondo en caché. La tiza de la pizarra la pinta el juego. |
| Locales | `backgrounds/<local>/pared.png`, `furniture/<local>/mesa.png` | casera, hamburgueseria, pizzeria, braseria (el restaurante usa los de arriba) | La pared con su toldo (o vigas) y las mesas de cada local (`TCEscena._rutaLocal`). Si falta alguno, se dibuja por código con los colores del `tema` de `locales.js`. |
| Decoraciones | `furniture/` | alacena (casilla grande, casera), lenera (casilla normal, braserí) | Las casillas de la cocina que un local no usa (mismo tamaño que su casilla). |
| Estaciones de los locales | `stations/`, a la medida de su casilla | tostadora, freidora, batidora, amasar, brasa | Lo que se mueve (el pan, las cestas, el vaso, el rodillo, las brasas y la rejilla) lo pinta el juego encima. |
| Estaciones a medida (V2.3) | `stations/<local>/<estación>.png`, a la medida de su casilla propia | hamburgueseria/parrilla (larga) y freidora (alta), pizzeria/horno (grande) y amasar, braseria/brasa (ancha) | Las de una casilla propia de un local (`locales.js`). La fábrica las genera sola a partir de las casillas del local. |

## Licencias

`tools/fabrica-sprites/juegos/tinychefs/catalogo.json` dice la fuente y la licencia de cada sprite.

- **Kenney, Food Kit 2.0, CC0 1.0** (<https://kenney.nl/assets/food-kit>). Se usan estos modelos, a veces recoloreados o recortados:
  - tomato, tomato-slice, cabbage, meat-patty, mushroom, onion, carrot, paprika, paprika-slice, egg, burger-cheese;
  - cooking-knife, whisk, cooking-spatula, cooking-spoon, pepper-mill.
  - CC0 no obliga a citar, pero se cita igual.
- **Propios** (geometría hecha por código en los scripts de la fábrica, con la licencia del proyecto): lo demás. Por ejemplo:
  - todas las estaciones y los muebles;
  - los platos;
  - el queso, la carne cruda, el pan, la harina, la pasta, las salsas y los batidos;
  - las láminas y los aros;
  - las capas de la pizza y la esponja;
  - los comensales, los efectos y los fondos.

No hay en el repositorio ni packs externos completos ni modelos 3D: solo los PNG que usa el juego.

## Pendientes (se dibujan por código)

Quedan sin sprite:
- la interfaz: logo, estrellas, bocadillos, insignias y las casillas de colores de la barra, que son HTML/CSS o Canvas y ya se ven nítidas a cualquier tamaño;
- los suelos de la cocina y del comedor (mosaicos planos);
- el confeti y los trocitos de comida.

Si se quieren, la tabla de abajo es la referencia, y lo más fácil es añadirlos a la fábrica con el mismo estilo.

## Interfaz (`ui/`)

| Fichero | Tamaño | Prompt |
|---|---|---|
| `logo-gorro.png` | 44 × 44 | `a simple white chef hat icon with dark outline` |
| `estrella-llena.png`, `estrella-vacia.png` | 60 × 60 | `a glossy golden star` / `a pale cream empty star` |
| `bocadillo.png` | 9-slice | `a white rounded speech bubble card with a small tail at the bottom` |
| `insignia-listo.png`, `insignia-fuego.png`, `insignia-gota.png`, `insignia-voltear.png` | 44 × 44 | `a round badge with a white check mark on green` / `flame` / `water drop` / `two curved flip arrows` |
