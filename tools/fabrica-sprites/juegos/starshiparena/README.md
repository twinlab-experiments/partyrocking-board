# Fábrica de sprites: Starship Arena

Los sprites de `games/starshiparena/assets/` (15), juguetes espaciales low-poly vistos desde arriba. El inventario y cómo encaja cada sprite en el juego están en [`games/starshiparena/ASSETS.md`](../../../../games/starshiparena/ASSETS.md). El uso general de la fábrica está en el [README de la fábrica](../../README.md).

```bash
BLENDER=/ruta/a/blender tools/fabrica-sprites/fabricar.sh starshiparena                    # los 15 (menos de 1 min)
BLENDER=/ruta/a/blender tools/fabrica-sprites/fabricar.sh starshiparena --categoria naves
```

No usa ningún pack de Kenney: todo está modelado aquí. Si algún día se descarga el [Space Kit de Kenney (CC0)](https://kenney.nl/assets/space-kit) en `descargas/kenney-space-kit/`, se puede añadir a `juego.json` («kenney») e importar sus naves con `E.kenney()`, como en Tiny Chefs.

## Ficheros

| Fichero | Qué es |
|---|---|
| `juego.json` | Carpeta de sprites, módulos y la cámara cenital (89,9°). |
| `vista.py` | La vista desde arriba y las primitivas de juguete (detalle debajo de la tabla). |
| `naves.py` | Interceptor y tanque, en cian y naranja. |
| `enemigos.py` | Tres meteoritos facetados (con semilla) y el dron. |
| `objetos.py` | Núcleo, energía, estación de recarga, agujero negro y base. |
| `fondo.py` | Dos planetas lejanos. |
| `validar.js` | Reglas propias: cada sprite es cuadrado y el juego sabe qué fracción ocupa su objeto (`OCUPA` en `games/starshiparena/js/sprites.js`). |
| `catalogo.json`, `revision/` | Fuente y licencia de cada sprite; la hoja de contacto y capturas del juego (fichas, piezas físicas y el Detector de dos puntos). |

Lo que da `vista.py`:
- **`cenital(lado_px, ocupa, sombra)`:** encuadra el objeto, modelado con un diámetro de 2 unidades y centrado en el origen, para que ocupe `ocupa` del ancho. El frente queda hacia arriba (+y).
- **Las formas:**
  - `losa(nombre, puntos, alto, mat, z0)`: un polígono extruido con los cantos biselados (alas, cascos, placas);
  - `ovalo`, `tubo`, `disco` y `toro`;
  - `poligono_redondo`.
- **`brillo(nombre, color, fuerza)`:** material que da luz (toberas, luces, el corazón del núcleo).
- **La sombra:** las naves y los meteoritos flotan un poco (z0 > 0), así su sombra cae desplazada sobre el suelo invisible.

## Añadir un sprite

1. Escribe su función con `@recurso(...)` en el módulo de su familia y termina con `cenital(lado, ocupa)`.
2. Añade su `OCUPA` en `games/starshiparena/js/sprites.js` y úsalo en `js/render.js` con `SASprites.dibujar(ctx, ruta, x, y, diametro, angulo)`, sin quitar el dibujo por código.
3. Ejecuta `fabricar.sh starshiparena --solo <id>` y comprueba con `npm test`.
