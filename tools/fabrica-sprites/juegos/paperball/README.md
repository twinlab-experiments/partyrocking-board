# Fábrica de sprites: Paper Ball

Los sprites de `games/paperball/assets/` (29), en papel recortado. El inventario y cómo encaja cada sprite en el juego están en [`games/paperball/ASSETS.md`](../../../../games/paperball/ASSETS.md). El uso general de la fábrica está en el [README de la fábrica](../../README.md).

```bash
BLENDER=/ruta/a/blender tools/fabrica-sprites/fabricar.sh paperball                      # los 29 (menos de 1 min)
BLENDER=/ruta/a/blender tools/fabrica-sprites/fabricar.sh paperball --categoria maquinas
```

No usa ningún pack de Kenney: todo está modelado aquí.

## Ficheros

| Fichero | Qué es |
|---|---|
| `juego.json` | Carpeta de sprites, módulos, la cámara de frente, las carpetas opacas y las de borde libre (`textures`, `extremos`). |
| `vista.py` | La vista de frente y las primitivas de papel (detalle debajo de la tabla). |
| `objetos.py` | La bola de papel arrugado, la papelera (el fondo y el frente de tiras), la chincheta y el eje. |
| `maquinas.py` | Muelle (base, resortes y tapa), cinta (extremos, tramo y rodillo), ventilador (extremos, tramo y hélice) y botón (base y tapa). |
| `decorados.py` | Sol, nube, engranaje, luna, estrella, hierba y flecha. Van un poco separados de la hoja, como pegados con espuma, para que se vea su sombra. |
| `personajes.py` | La cera con cara (en gris, con su envoltorio aparte) y el lápiz de la ayuda. |
| `texturas.py` | La cartulina con fibra que se repite. |
| `validar.js` | Reglas propias: cada sprite mide 2 × su caja de `games/paperball/js/sprites.js`, y las texturas, 2 × su repetición de ancho. |
| `catalogo.json`, `revision/` | Fuente y licencia de cada sprite; hojas de contacto y capturas. |

Lo que da `vista.py`:
- **El mundo:** cada cosa se modela con su apoyo en el origen, en unidades del mundo (y hacia abajo). La hoja está en y = 0 de Blender y las capas salen hacia la cámara.
- **`lienzo(x0, y0, x1, y1)`:** encuadra ese trozo del mundo, el mismo que pone `CAJAS`, a 2 px por unidad. Además pone la hoja que recoge la sombra y la luz de delante. Con `sombra=False` no hay hoja: es para lo que el juego gira o mueve, que lleva la sombra del juego.
- **`recorte(nombre, puntos, mat, desde, grosor)`:** una capa de papel con la forma de un polígono, con su grosor y el canto biselado.
- **Las formas:** `circulo`, `elipse` y `rect_redondo`.
- **`papel(nombre, color)`:** papel mate con grano de fibras a escala del mundo.
- **`alambre`:** para los resortes.
- **`solo_sombra(objs)`:** lo que no se ve en esa imagen pero deja su sombra, como el frente de la papelera en la imagen del fondo.

## Añadir un sprite

1. Escribe su función con `@recurso(...)` en el módulo de su familia. Modela con el apoyo en el origen, con capas de `recorte`, y termina con `lienzo(caja…)`.
2. Añade la misma caja a `CAJAS` en `games/paperball/js/sprites.js` y úsalo en `js/render.js`, sin quitar el dibujo por código. Si es una capa que se tiñe, hazla en gris claro (`#f2f2f2`) y en el juego pásale `{color}`.
3. Ejecuta `fabricar.sh paperball --solo <id>`, mira la hoja de contacto y comprueba con `npm test`.

**Algo que se repite** (una textura o un tramo):
- móntalo más largo que su trozo y encuadra un periodo;
- si tiene azar, móntalo nueve veces (ver `texturas.py`);
- y no uses la luz de relleno: es cercana y aclararía un lado más que otro, así que al repetirse saldrían franjas.
