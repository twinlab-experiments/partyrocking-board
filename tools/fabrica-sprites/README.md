# Fábrica de sprites de PartyRocking Board

Genera los sprites de los juegos de forma reproducible:

- **Blender sin ventana** monta modelos 3D con scripts de Python: modelos CC0 de Kenney y modelos propios hechos con primitivas.
- **Pillow** los procesa: limpia las sombras, los pasa a WebP, los revisa y hace hojas de contacto.
- **Motor 2d** (sin Blender), para el arte plano de dibujos animados: Pillow pinta las formas que describe el propio juego (elipses, manchas suaves, polígonos, trazos), las mismas que pinta el juego cuando falta el sprite. Lo usa Circle & Snap; un juego lo elige con `"motor": "2d"` en su `juego.json`.

Nadie dibuja a mano: cambiar un color, una cámara o un modelo es cambiar el script y volver a lanzar la fábrica.

Los juegos **no** dependen de esto: solo usan las imágenes de su carpeta `assets/` y su `manifest.json`, que carga el cargador común `public/lib/sprites.js` (`MesaSprites`). Si falta una imagen, cada juego usa su dibujo por código. Blender, los packs descargados (`descargas/`) y lo temporal (`salida/`) no entran en el repositorio.

| Juego | Módulo | Estado |
|---|---|---|
| 🍳 Tiny Chefs | [`juegos/tinychefs/`](juegos/tinychefs/README.md) | 153 sprites (comida, platos, utensilios, estaciones, muebles, comensales, efectos, fondos y lo de cada local) |
| 🐣 Tiny Rescue | [`juegos/tinyrescue/`](juegos/tinyrescue/README.md) | 36 sprites (tinis, piezas de madera, casas, elementos, decoración, nubes y texturas del terreno), en vista lateral |
| ✏️ Paper Ball | [`juegos/paperball/`](juegos/paperball/README.md) | 29 sprites de papel recortado (la bola, la papelera, las máquinas por trozos, decorados, la cera con cara y la cartulina), de frente |
| 🚀 Starship Arena | [`juegos/starshiparena/`](juegos/starshiparena/README.md) | 15 sprites de juguetes espaciales vistos desde arriba (naves en dos colores, meteoritos, dron, núcleo, energía, recarga, agujero negro, base y planetas) |
| 📷 Circle & Snap | [`juegos/circleandsnap/`](juegos/circleandsnap/README.md) | 141 sprites sin Blender. **60 del motor 2d**, el perfil clásico: comida, 16 animales (los de cuatro patas por partes: cuerpo, cabeza y pata), los dos guías provisionales por capas y los props. **81 del arte ilustrado de producción**, importado con su receta (`importar.py`): fondos, pantallas, objetos y animales enteros con su pose, guías, interfaz, efectos y props |

## Qué hace falta

- **Blender 4.5 LTS.** Vale la versión portable, descomprimida fuera del repositorio y sin instalar. Se ha usado la 4.5.17. Cycles usa la GPU si la hay (OptiX o CUDA); si no, la CPU, más despacio.
- **Python 3 con Pillow** (`pip install pillow`), para el procesado.
- **Node** (el del proyecto), para el manifest, la validación y para leer la geometría de los juegos.
- **El pack de Kenney de cada juego (CC0)**, si lo usa: su `juego.json` dice cuál («kenney»). Se descarga el zip de su web y se descomprime en `descargas/kenney-<pack>/`, de modo que exista `descargas/kenney-<pack>/Models/GLB format/`.
  - Tiny Chefs usa el Food Kit 2.0: <https://kenney.nl/assets/food-kit>, en `descargas/kenney-food-kit/`.

## Uso

```bash
BLENDER=/ruta/a/blender tools/fabrica-sprites/fabricar.sh tinychefs                         # todo el juego
BLENDER=/ruta/a/blender tools/fabrica-sprites/fabricar.sh tinychefs --categoria estaciones  # una categoría
BLENDER=/ruta/a/blender tools/fabrica-sprites/fabricar.sh tinychefs --solo ingredientes/pan,estaciones/horno
cd tools/fabrica-sprites
"$BLENDER" --background --factory-startup --python nucleo/generar.py -- --juego tinychefs --lista   # solo el catálogo
"$BLENDER" --background --factory-startup --python nucleo/explorar.py -- --juego tinychefs tomato fish   # probar modelos de Kenney
python nucleo/procesar.py tinychefs hoja ../../games/tinychefs/assets/dishes salida/hoja.png 6     # hoja de contacto
node validar-assets.js tinychefs                                                                   # lo mismo que comprueba npm test
```

`fabricar.sh <juego>` hace, en orden:

1. Blender renderiza lo pedido (`nucleo/generar.py`) en PNG y apunta la lista en `salida/<juego>/generados.txt`.
2. `procesar.py sombras` quita el velo gris que deja el *shadow catcher* y refuerza la sombra de contacto. Se aplica una sola vez a cada imagen recién generada.
3. `procesar.py webp` pasa cada PNG recién generado a WebP (calidad 90, transparencia sin pérdida) y borra el PNG. Pesan unas 7 veces menos y no se nota. Con 256 colores (PNG8) salían bandas en las sombras.
4. `generar-manifest.js <juego>` reescribe el `manifest.json` del juego.
5. `procesar.py revisar` comprueba cada sprite:
   - que tiene transparencia y algo visible, y no está casi vacío;
   - que lo visible no toca el borde (no está recortado);
   - que las variantes de una misma cosa miden lo mismo.

Regenerar todo da imágenes prácticamente iguales: la diferencia media es de 0,14 sobre 255, el ruido del render. Así que no hace falta regenerar lo que no ha cambiado.

## Estructura

| Fichero | Qué es |
|---|---|
| `fabricar.sh <juego>` | Todo el proceso (arriba). |
| `nucleo/juego.py` | Lee la configuración de un juego (`juegos/<juego>/juego.json`). |
| `nucleo/estilo.py` | El estilo común. Detalle debajo de la tabla. |
| `nucleo/registro.py` | El decorador `@recurso(id, ruta, tamaño, fuente)` y las licencias de cada fuente (`procedural`, `kenney:<modelo>`). |
| `nucleo/generar.py` | Punto de entrada en Blender: carga el juego, importa sus módulos (que registran sus recursos), monta cada escena, la renderiza y escribe el catálogo del juego. |
| `nucleo/procesar.py <juego> …` | Procesado con Pillow: `sombras`, `webp`, `revisar` y `hoja` (hoja de contacto sobre fondo claro y oscuro). |
| `nucleo/explorar.py` | Renderiza modelos sueltos de Kenney con el estilo común, para elegir cuáles usar. |
| `nucleo/dibujo2d.py <juego>` | El **motor 2d**: pinta con Pillow (supermuestreo y reducción con alfa premultiplicado) las figuras planas que exporta el juego (`juegos/<juego>/exportar.js` → `salida/<juego>/figuras.json`), escribe el catálogo y la lista de generados. `fabricar.sh` lo usa en lugar de Blender si el `juego.json` dice `"motor": "2d"`, y sigue igual con el WebP, el manifest y la revisión. |
| `generar-manifest.js`, `validar-assets.js` | Manifest y validación común. La validación revisa el manifest, la transparencia, los tamaños por categoría, las licencias del catálogo y las reglas propias del juego (`juegos/<juego>/validar.js`). La usa `npm test`. |
| `juegos/<juego>/` | Lo de cada juego. Detalle en la sección siguiente. |

El estilo común (`nucleo/estilo.py`) define:
- la cámara ortográfica y las luces: sol a 35° desde arriba a la izquierda, relleno y ambiente;
- el render: Cycles, 64 muestras con *denoise*, fondo transparente, *Standard* + *Medium Contrast*;
- el suelo que solo recoge sombras y los materiales mate;
- las primitivas: `caja`, `cilindro`, `esfera`, `tronco`…;
- la importación de Kenney (`kenney()`: paleta a colores de vértice, subdivisión y saturación) y el recoloreado;
- el **`Encuadre`** para alinear un sprite con un rectángulo del escenario;
- `configurar(juego)`, que aplica las cámaras por categoría y el pack de Kenney de cada juego.

## Añadir un juego

1. **`juegos/<id>/juego.json`** con:
   - `assets`: su carpeta de sprites, por ejemplo `games/<id>/assets`;
   - `modulos`: sus módulos;
   - `kenney`: su pack de Kenney, si usa uno;
   - `camara`: la elevación por defecto y por categoría;
   - `tamanos`: el tamaño de fichero de cada categoría, que se valida;
   - `revision`: las excepciones de la revisión (`borde_libre`, `poco_visible`, `variantes_iguales`).
2. **Sus módulos** (`juegos/<id>/*.py`), con una función por sprite:
   ```python
   import estilo as E
   from registro import recurso

   @recurso("piezas/puente", "pieces/puente.png", (240, 120), "procedural", notas="puente de madera")
   def puente():
       ...                       # monta la escena con las primitivas de estilo.py
       E.encuadre_objeto(...)    # o E.Encuadre(rect).camara()
   ```
   El estilo, las luces, el render, el procesado y la revisión los pone la fábrica.
3. **En el juego:**
   - cargar `/lib/sprites.js` y crear `new MesaSprites({ base: "assets/" })`;
   - llamar a `cargar()` al arrancar;
   - en cada dibujo, `imagen(ruta)`, `centrada(ctx, ruta, x, y, lado)` o, en los juegos de vista lateral, `enCaja(ctx, ruta, caja, x, y)` (la caja del sprite alrededor de su apoyo), y si devuelve `false`, el dibujo por código de siempre;
   - lo que se repite (terreno, cartulina, tramos), con `patron(ctx, ruta, periodo, color)`.
4. **La validación:** en la prueba del juego, `require("../tools/fabrica-sprites/validar-assets.js").validar("<id>")` debe devolver `[]`. Si el juego tiene reglas propias (por ejemplo, tamaños que dependen de su escenario), van en `juegos/<id>/validar.js`.
5. Primero, **validar el estilo con unos pocos sprites** y una captura del juego; después, el resto. Por último, el inventario y las licencias en la documentación del juego (como `games/tinychefs/ASSETS.md`).

**Con el motor 2d** (arte plano, sin Blender), en vez de módulos de Python:
- `juego.json` lleva `"motor": "2d"` y `"supermuestreo"`;
- el dibujo vive en el juego como formas (`games/circleandsnap/js/arte.js` y su formato);
- `juegos/<id>/exportar.js` escribe las figuras aplanadas, cada una con su `ruta`, su `caja` alrededor del apoyo y su `escala`.

**Arte importado con receta** (Circle & Snap): si existe `juegos/<id>/importar.py`, `fabricar.sh` lo ejecuta después del dibujo (pasándole `--solo`).
- Lee su `receta.json`: de qué máster, con su sha256, sale cada sprite, qué celda, la limpieza, la medida, el ancla y la caja.
- Lo que la receta marca con `"reemplaza"` no lo pinta el motor 2d.
- La importación no reescribe lo que ya está bien: `importados.json` guarda la firma y el sha256 de cada salida, y `validar.js` falla si otra cosa lo sobrescribe.
- El catálogo conserva las dos fuentes: lo procedural y lo importado.

**Recursos privados:** `generar-manifest.js` se salta las carpetas `privados/` (recursos con derechos que aporta el usuario, fuera de Git). No entran en el manifest público ni en la validación.

## Problemas conocidos de Blender (ya resueltos en `nucleo/estilo.py`)

- Los GLB entran con rotación en cuaterniones: hay que pasar `rotation_mode` a `"XYZ"` antes de girarlos.
- La textura de paleta de Kenney hace bandas al subdividir. Por eso se pasa a un atributo de color por esquina, convirtiendo de sRGB a lineal y leyendo las UV *después* de crear el atributo. El atributo no puede llamarse `color`, porque Cycles lo ignora: se llama `paleta`.
- El *shadow catcher* también recoge la oclusión del cielo y deja un rectángulo gris. Lo quita `procesar.py sombras`, que no hay que pasar dos veces por la misma imagen.
- En Windows, la consola necesita `PYTHONIOENCODING` o `reconfigure` para imprimir ✓ y ✗.
