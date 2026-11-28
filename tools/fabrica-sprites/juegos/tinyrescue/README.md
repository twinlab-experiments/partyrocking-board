# Fábrica de sprites: Tiny Rescue

Los sprites de `games/tinyrescue/assets/` (36). El inventario de lo que hay y cómo encaja en el juego está en [`games/tinyrescue/ASSETS.md`](../../../../games/tinyrescue/ASSETS.md). El uso general de la fábrica está en el [README de la fábrica](../../README.md).

```bash
BLENDER=/ruta/a/blender tools/fabrica-sprites/fabricar.sh tinyrescue                   # los 36 (menos de 1 min)
BLENDER=/ruta/a/blender tools/fabrica-sprites/fabricar.sh tinyrescue --categoria piezas
```

No usa ningún pack de Kenney: todo está modelado aquí, con las primitivas de `nucleo/estilo.py`.

## Ficheros

| Fichero | Qué es |
|---|---|
| `juego.json` | Carpeta de sprites, módulos, cámaras (de lado: 10–14°; las texturas, de frente), carpetas opacas (texturas) y excepciones de la revisión. |
| `vista.py` | La vista lateral (detalle debajo de la tabla). |
| `personajes.py` | El tini: el cuerpo y una oreja de hoja en gris (se tiñe; el juego la gira). |
| `piezas.py` | Puente, rampa, escalera, barrera, trampolín (y su lona), ventilador (de lado, tumbado y sus aspas), flecha, colchón, el poste de los globos y un globo en gris. |
| `edificios.py` | La casa de salida y la meta, cada una con su tejado en gris (se tiñe del color del grupo). |
| `elementos.py` | Botón (y su tapa en gris), puerta, erizo y baya. |
| `decoracion.py` | Árbol, flor, arbusto (en gris), seta y roca, y para el fondo, la nube y la isla con el castillo. |
| `terreno.py` | Las texturas que se repiten: la cara de la roca y la franja de césped, en gris claro (se tiñen del paisaje). |
| `validar.js` | Reglas propias: cada sprite mide 2 × su caja de `games/tinyrescue/js/sprites.js` (y las texturas, 2 × su repetición). |
| `catalogo.json`, `revision/` | Fuente y licencia de cada sprite; hojas de contacto y capturas de antes y después. |

`vista.py` define cómo se encuadra cada sprite:
- cada cosa se modela con su apoyo en el origen y el suelo en z = 0;
- `lienzo(x0, y0, x1, y1)` encuadra ese trozo del mundo, el mismo que pone `CAJAS`, a 2 px por unidad;
- `reflejado(montar)` monta la versión que mira a la izquierda: aplica el giro de cada pieza, la refleja y deja la luz igual.

## Añadir un sprite

1. Escribe su función con `@recurso(...)` en el módulo de su familia. Modela con el apoyo en el origen y termina con `lienzo(caja…)`.
2. Añade la misma caja a `CAJAS` en `games/tinyrescue/js/sprites.js` y úsalo en el dibujo, sin quitar el dibujo por código. Si es una capa que se tiñe, renderízala en gris claro (`#f2f2f2`) y en el juego pásale `{color}`.
3. Ejecuta `fabricar.sh tinyrescue --solo <id>`, mira la hoja de contacto y comprueba con `npm test` (manifest, tamaños y licencias).

Lo que se repite debe montarse tres veces seguidas, con el mismo azar en cada copia, y encuadrar la del medio: así no tiene costura (ver `terreno.py`).
