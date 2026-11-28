# Fábrica de sprites: Tiny Chefs

Los sprites de `games/tinychefs/assets/` (153). El inventario de lo que hay y dónde se usa está en [`games/tinychefs/ASSETS.md`](../../../../games/tinychefs/ASSETS.md); aquí, cómo se fabrican. El uso general de la fábrica, en el [README de la fábrica](../../README.md).

```bash
BLENDER=/ruta/a/blender tools/fabrica-sprites/fabricar.sh tinychefs                  # los 153 (unos 5 min con una RTX 3050)
BLENDER=/ruta/a/blender tools/fabrica-sprites/fabricar.sh tinychefs --categoria platos
```

## Ficheros

| Fichero | Qué es |
|---|---|
| `juego.json` | Carpeta de sprites, módulos, pack de Kenney (Food Kit 2.0), cámaras por categoría, tamaños y excepciones de la revisión. |
| `ingredientes.py` | 63 sprites: crudos, preparados, quemados y las capas de la pizza. |
| `platos.py` | 18 sprites: plato vacío, plato sucio y los dieciséis platos terminados. |
| `utensilios.py` | 6 sprites: cuchillo, batidor, espátula, cuchara, molinillo y esponja. |
| `estaciones.py` | Las estaciones de las casillas y las fijas, sus capas que se mueven (`sarten-sarten`, `olla-olla`, `papelera-tapa`) y las variantes a medida de cada local (`stations/<local>/`). La geometría la lee de `games/tinychefs/js/config.js` y `locales.js` con Node. |
| `mobiliario.py` | Despensa, mesa con sillas y maceta. |
| `comensales.py` | 20 capas en gris claro que el juego tiñe y superpone (más detalle abajo). |
| `efectos.py` | 7 piezas que el juego anima: tres nubes (vapor y humo), la llama del fogón, la del horno, un corazón y un destello. |
| `fondos.py` | La pared con el toldo, la mata de hojas de las esquinas y la pizarra. |
| `temas.py` | Lo de cada local: su pared y sus mesas (casera, hamburguesería, pizzería y braserí) y las decoraciones (alacena y leñera). |
| `validar.js` | Reglas propias: el tamaño de cada sprite de estación según su casilla y su local. |
| `catalogo.json` | De dónde sale cada sprite, su tamaño, su licencia y notas. Es el inventario de licencias, y lo escribe la fábrica. |
| `revision/` | Hojas de contacto y capturas de antes y después, para revisar el estilo. |

Los comensales (`comensales.py`) son cuerpo, brazo, mano, cabeza, cinco peinados y gorra, más las mismas capas mirando a la izquierda: el modelo reflejado, para que la luz venga del mismo lado. Comparten cámara (45°, más de lado) y encuadre con el dibujo por código del comensal.

## Cómo encajan con el juego

- **Tamaños:** el fichero mide el doble que en pantalla, porque las pantallas pueden ser 4K.
  - Ingredientes, 180 × 180; platos, 360 × 360; utensilios, 220 × 220; capas de comensal, 240 × 260.
  - Van centrados en el lienzo y el juego los escala a su hueco (`dibujo-comida.js`, `LADO`).
- **Cámara por familia:** ingredientes a 42°, platos a 55°, utensilios a 50° (en diagonal, como el ángulo −0,6 del juego) y estaciones y muebles a 70°. Así cada cosa se lee bien a su tamaño, con la misma luz y los mismos materiales.
- **Estaciones y muebles** se montan con el `Encuadre` del rectángulo que ocupan en el juego:
  - 1 px lógico equivale a 0,01 unidades de Blender, con cámara ortográfica a 70°;
  - la imagen mide 2 × (rectángulo + 36 px de margen) y, arriba, lo que sobresalga (campana, cúpula, grifo);
  - `TCSprites.estacion()` / `enRect()` la dibujan en `z.x − 36` y deducen el margen de arriba de la altura de la imagen;
  - así, lo que el juego pinta encima (alimentos, fuego, burbujas, comensales) cae en su sitio.
- **Las estaciones de las casillas** se renderizan a la medida de su clase (grande o normal), y valen para cualquier casilla de esa clase en cualquier local.
- **Las de una casilla propia de un local** (V2.3: la parrilla larga, el horno grande, la brasa ancha…) tienen una variante `estaciones/<local>/<estación>`. Se monta con la misma función y su rectángulo, y se guarda en `stations/<local>/<estación>.png`.
- **Capas:** `<estación>-<capa>.png` mide lo mismo que su estación y se dibuja en el mismo sitio (la sartén que salta, la olla que tiembla, la tapa de la papelera que se abre).
- **Capas teñidas:** los comensales se renderizan en gris claro (`#f2f2f2`, mate). `MesaSprites.tenida(ruta, color)` los multiplica por el color, una vez por color, así que diez capas dan todas las combinaciones de ropa, piel y pelo, con su volumen.
- **Efectos:** son piezas sueltas, no hojas de fotogramas. El juego ya anima cada partícula y cada llama.
- **Pizza por capas:** masa, salsa, queso y cada topping, en crudo y horneado.
- **Quemados sin sprite propio:** el juego dibuja el estado de antes, oscurecido.

## Añadir un sprite

1. Escribe una función con `@recurso("categoria/id", "ruta/en/assets.png", TAM, "procedural" | "kenney:<modelo>")` en el módulo de su familia.
2. Ejecuta `fabricar.sh tinychefs --solo categoria/id` y mira la hoja de contacto (`procesar.py tinychefs hoja …`).
3. Si el juego aún no lo usa, añade su ruta en el dibujo (`TCSprites.imagen(ruta)` / `TCDibujo.hay(ruta)`), sin quitar el dibujo por código.
4. Comprueba con las pruebas:
   - `npm test` valida el manifest, los tamaños y la licencia;
   - `npm run e2e` comprueba que se carga y se usa.
