# Fábrica de sprites de Tiny Chefs

Genera los sprites de `games/tinychefs/assets/` (ingredientes, platos, utensilios, estaciones, muebles, comensales, efectos y fondos) de forma reproducible. Se montan modelos 3D en Blender, sin ventana, con scripts de Python, y se procesan con Pillow. Nadie dibuja a mano: cambiar un color, una cámara o un modelo es cambiar el script y volver a lanzar la fábrica.

El juego **no** depende de nada de esto: solo usa los PNG y `manifest.json`. Blender, los packs descargados y la carpeta `salida/` no entran en el repositorio.

## Qué hace falta

- **Blender 4.5 LTS.** La versión portable vale: se descomprime fuera del repositorio, sin instalar nada. Se ha usado la 4.5.17. Cycles usa la GPU si hay (OptiX o CUDA); si no, la CPU, más despacio.
- **Python 3 con Pillow** (`pip install pillow`), para el posprocesado.
- **Node** (el del proyecto), para el manifest y la validación.
- **Kenney Food Kit 2.0 (CC0).** Descarga el zip de <https://kenney.nl/assets/food-kit> y descomprímelo en `tools/tinychefs-assets/descargas/kenney-food-kit/`, de modo que exista `descargas/kenney-food-kit/Models/GLB format/tomato.glb`. La carpeta `descargas/` está en `.gitignore`.

## Uso

```bash
cd tools/tinychefs-assets
BLENDER=/ruta/a/blender ./fabricar.sh                          # los 153 (unos 5 min con una RTX 3050)
BLENDER=/ruta/a/blender ./fabricar.sh --categoria estaciones   # una categoría
BLENDER=/ruta/a/blender ./fabricar.sh --solo ingredientes/pan estaciones/horno
"$BLENDER" --background --factory-startup --python generar.py -- --lista   # solo catalogo.json
python procesar.py hoja ../../games/tinychefs/assets/dishes salida/hoja-platos.png 6   # hoja de contacto
node validar-assets.js                                         # lo mismo que comprueba npm test
```

`fabricar.sh` hace, en orden:

1. Blender renderiza lo pedido con `generar.py` y escribe la lista en `salida/generados.txt`.
2. `procesar.py sombras` quita el velo gris que deja el *shadow catcher* y refuerza la sombra de contacto. Se aplica una sola vez a cada imagen recién generada.
3. `procesar.py webp` pasa cada PNG recién generado a WebP (calidad 90, transparencia sin pérdida) y borra el PNG: pesan unas 7 veces menos y no se distingue. (Con 256 colores, PNG8, salían bandas en las sombras.)
4. `generar-manifest.js` reescribe `games/tinychefs/assets/manifest.json` con todos los sprites (WebP o PNG).
5. `procesar.py revisar` comprueba cada sprite: que sea RGBA, que tenga transparencia, que no esté vacío y que no esté cortado por un borde.

## Ficheros

| Fichero | Qué es |
|---|---|
| `estilo.py` | El estilo común: cámara ortográfica, luces (sol a 35° desde arriba a la izquierda, relleno y ambiente), render (Cycles, 64 muestras con *denoise*, fondo transparente, *Standard* + *Medium Contrast*), suelo que solo recoge sombras, materiales mate, paleta, primitivas (`caja`, `cilindro`, `esfera`, `tronco`…) y la importación de Kenney (`kenney()`: paleta a colores de vértice, subdivisión, saturación). También el **`Encuadre`** de las estaciones y los muebles. |
| `registro.py` | El decorador `@recurso(id, ruta, tamaño, fuente)` y las licencias. |
| `generar.py` | Punto de entrada en Blender: recorre los recursos registrados, monta cada escena y renderiza. Escribe `catalogo.json`. |
| `ingredientes.py` | 63 sprites: crudos, preparados, quemados y las capas de la pizza. |
| `platos.py` | 18 sprites: plato vacío, plato sucio y los dieciséis platos terminados. |
| `utensilios.py` | 6 sprites: cuchillo, batidor, espátula, cuchara, molinillo y esponja. |
| `estaciones.py` | 13 sprites: las 10 estaciones y las capas que se mueven (`sarten-sarten`, `olla-olla`, `papelera-tapa`). |
| `mobiliario.py` | 3 sprites: despensa, mesa con sillas y maceta. |
| `comensales.py` | 20 capas en gris claro que el juego tiñe y superpone: cuerpo, brazo, mano, cabeza, cinco peinados y gorra, y las mismas mirando a la izquierda (el modelo reflejado, para que la luz venga del mismo lado). Comparten cámara (45°, más de lado) y encuadre con el dibujo por código del comensal. |
| `efectos.py` | 7 piezas que el juego anima: tres nubes (vapor y humo), la llama del fogón, la del horno, un corazón y un destello. |
| `fondos.py` | 3 sprites: la pared con el toldo, la mata de hojas de las esquinas y la pizarra. |
| `temas.py` | 10 sprites de los locales: la pared y las mesas de cada uno (casera, hamburguesería, pizzería, braserí) y las decoraciones de las casillas sin estación (alacena y leñera). |
| `procesar.py` | Posprocesado con Pillow: `sombras`, `revisar` y `hoja` (hoja de contacto sobre fondo claro y oscuro). |
| `generar-manifest.js`, `validar-assets.js` | Manifest y validación (la usa `test/tinychefs.js`). |
| `explorar.py` | Renderiza modelos de Kenney con el estilo común para elegir cuáles usar (a `salida/explorar/`). |
| `catalogo.json` | De dónde sale cada sprite, su tamaño, su licencia y notas. Es el inventario de licencias. |
| `revision/` | Hojas de contacto y capturas de antes y después de la V2.1 (para revisar el estilo). |

## Cómo encajan con el juego

- **Tamaños** (el fichero es 2× el tamaño en pantalla, porque las pantallas pueden ser 4K):
  - ingredientes: 180 × 180;
  - platos: 360 × 360;
  - utensilios: 220 × 220.
  - Centrados en el lienzo; el juego los escala a su hueco (`dibujo-comida.js`, `LADO`).
- **Cámara por familia:** ingredientes a 42°, platos a 55°, utensilios a 50° (en diagonal, como el ángulo −0,6 del juego) y estaciones y muebles a 70°. Así cada cosa se lee bien a su tamaño, y la luz y los materiales son los mismos para todo.
- **Estaciones a medida (V2.3):** si un local pone una estación en una casilla propia (`locales.js`: la parrilla larga, el horno grande, la brasa ancha…), `estaciones.py` registra solo una variante `estaciones/<local>/<estación>` con su rectángulo, montada con la misma función, y la guarda en `stations/<local>/<estación>.png`.
- **La geometría sale de `config.js`:** `estaciones.py` la lee con Node (casillas, formas y estaciones fijas), así que hace falta `node` en el PATH. Las estaciones de las casillas se renderizan a la medida de su clase (grande o normal): valen para cualquier casilla de esa clase, en cualquier local.
- **Estaciones y muebles** se montan con el `Encuadre` de su rectángulo de `config.js`:
  - 1 px lógico = 0,01 unidades de Blender, con una cámara ortográfica a 70°;
  - la imagen mide 2 × (rectángulo + 36 px de margen) y, arriba, lo que sobresalga (campana, cúpula, grifo);
  - `TCSprites.estacion()` / `enRect()` la dibujan en `z.x − 36` y deducen el margen de arriba de la altura de la imagen;
  - así lo que el juego pinta encima (alimentos en los huecos, fuego, burbujas, comensales en las sillas) cae en su sitio sin ajustar nada a mano.
- **Capas:** `<estación>-<capa>.png` mide lo mismo que su estación y se dibuja en el mismo sitio (la sartén que salta, la olla que tiembla, la tapa de la papelera que se abre).
- **Capas teñidas:**
  - los comensales y algunos efectos se renderizan en gris claro (`#f2f2f2`, mate);
  - `TCSprites.tenida(ruta, color)` los multiplica por el color y recorta con su transparencia, una vez por color, y lo guarda;
  - así, 10 imágenes dan todas las combinaciones de ropa, piel y pelo, con su volumen.
- **Efectos:** son piezas sueltas, no hojas de fotogramas. El juego ya anima cada partícula y cada llama (tamaño, giro, parpadeo, opacidad).
- **Pizza por capas:** masa, salsa, queso y cada topping, en crudo y horneado. Se dibujan solo las partes que lleva, y la quemada se oscurece con un filtro.
- **Quemados sin sprite propio:** se dibuja el estado de antes, oscurecido.

## Añadir un sprite

1. Escribe una función con `@recurso("categoria/id", "ruta/en/assets.png", TAM, "procedural" | "kenney:<modelo>")` en el módulo de su familia. Monta la escena con las primitivas de `estilo.py` y termina con el encuadre (`encuadrar(...)` o `enc.camara()`).
2. `./fabricar.sh --solo categoria/id` y mira la hoja de contacto.
3. Si el juego aún no lo usa, añade su ruta en el dibujo (`TCSprites.imagen(ruta)` / `TCDibujo.hay(ruta)`), conservando el dibujo por código para cuando no esté.
4. `npm test` comprueba el manifest, los tamaños y la licencia; `npm run e2e`, que se carga y se usa.

## Problemas conocidos de Blender (ya resueltos en `estilo.py`)

- Los GLB entran con rotación en cuaterniones: hay que pasar `rotation_mode` a `"XYZ"` antes de girarlos.
- La textura de paleta de Kenney hace bandas al subdividir. Por eso se pasa a un atributo de color por esquina, convirtiendo de sRGB a lineal y leyendo las UV *después* de crear el atributo. No puede llamarse `color`, porque Cycles lo ignora: se llama `paleta`.
- El *shadow catcher* también recoge la oclusión del cielo y deja un rectángulo gris. Lo quita `procesar.py sombras`, que no hay que pasar dos veces por la misma imagen.
- En Windows, la consola necesita `PYTHONIOENCODING`/`reconfigure` para imprimir ✓ y ✗.
