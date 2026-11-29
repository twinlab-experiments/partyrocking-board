# Paper Ball: inventario de gráficos

La bola, la papelera, las máquinas, las chinchetas, los decorados, la cera con cara, el lápiz de la ayuda y la cartulina del escenario son **papel recortado renderizado en 3D**: capas de papel y cartulina con su grosor, pegadas a la hoja del cuaderno y con su sombra encima. Hay 29 imágenes en `assets/`, que ocupan 238 KB.

Los genera la fábrica común, [`tools/fabrica-sprites/`](../../tools/fabrica-sprites/README.md), en el módulo `juegos/paperball/`. Todo está modelado por código en Blender y no usa ningún pack externo.

**Los trazos de cera siguen siendo dibujo:** lo que dibuja el jugador, los contornos del escenario, las vetas de los objetos, el viento, el cable del botón, la ayuda y las partículas.

**El dibujo por código sigue ahí.** Si una imagen falta o no carga, o si se abre el juego con `?sprites=0`, todo se dibuja como antes, con la misma física.

## Cómo encajan

- **Vista de frente.** La cámara es ortográfica y mira la hoja de frente. La hoja es un plano que solo recoge la sombra. La luz viene de delante, de arriba a la izquierda, así que cada capa deja su sombra abajo a la derecha, como la que el juego pone a los dibujos.
- **El punto de apoyo.** Cada sprite cubre un trozo del mundo alrededor de su apoyo: el centro de la bola, el centro de la base de la papelera, la punta de la cera. Las máquinas lo usan en su propio marco, el mismo del dibujo por código.
  - `js/sprites.js` (`CAJAS`) dice qué trozo es, en unidades del mundo, a 2 px por unidad.
  - `npm test` comprueba que cada imagen mide lo que pide su caja.
- **La papelera va en dos capas:**
  - `papelera-fondo`, el fondo por dentro con la sombra, va detrás de la bola;
  - `papelera`, las tiras con sus rendijas, va delante.
  - Así la bola se ve dentro a través de las rendijas. La cara sigue por código y mira a la bola.
- **La bola** es un sprite sin sombra. El juego la gira con la física y le pone grano y sombra, como a los dibujos.
- **Lo que cambia de ancho:**
  - el muelle y el botón se estiran a lo ancho; sus anchos cambian poco: 140–170 y 110–130;
  - la cinta y el ventilador van por trozos: los dos extremos (`machines/extremos/`) y un tramo que se repite (`textures/cinta.png`, `textures/ventilador.png`);
  - la cartulina (`textures/cartulina.png`) rellena los sólidos del nivel, los objetos y la compuerta, de cualquier forma y tamaño.
  - Para que la cartulina se repita sin costura, cada fibra se pone nueve veces y se encuadra la copia del medio.
- **Capas en gris que se tiñen** (`MesaSprites.tenida`):
  - la cartulina, del color de cada sólido u objeto;
  - el ventilador, encendido o apagado;
  - la tapa del botón, roja o verde;
  - las estrellas, amarillas o crema;
  - la cera, del color de cada cera.
- **Lo que se mueve sigue por código, con las piezas encima:**
  - el muelle se aplasta: base, resortes y tapa por separado;
  - los rodillos de la cinta y las hélices del ventilador son sprites que el juego gira;
  - las flechas de la cinta y el viento son dibujo;
  - la tapa del botón se hunde;
  - la cera se balancea y parpadea, y el lápiz recorre la ayuda.
- **Sin cambio de rendimiento:** de 0,13–0,19 ms a 0,11–0,21 ms por fotograma en 1920 × 1080, siempre a 60 fps.

## Inventario

| Carpeta | Sprites | Notas |
|---|---|---|
| `objects/` | bola, papelera y papelera-fondo, chincheta y eje | El eje es un encuadernador, para los objetos que giran. |
| `machines/` | muelle (base, resortes y tapa), rodillo, hélice, botón (base y tapa) | |
| `machines/extremos/` | los extremos de la cinta y del ventilador | Cortados justo donde empieza el tramo. |
| `textures/` | cartulina, cinta y ventilador | Se repiten: la cartulina en las dos direcciones, las otras a lo ancho. |
| `decor/` | sol, nube, engranaje, luna, estrella, hierba y flecha | El juego escala el sol, la nube, el engranaje y la luna a su tamaño en el nivel. |
| `characters/` | cera, su envoltorio de papel y el lápiz | Las rayas del envoltorio y la cara de la cera, por código. |

El papel de cada mundo (rayas, cuadrícula, la cartulina de noche), el grano y la viñeta siguen por código: son el fondo de la página. Tampoco cambian el estuche de ceras ni los botones de la interfaz.

**Licencias:** todo es propio, modelado en los scripts de la fábrica; el detalle está en `tools/fabrica-sprites/juegos/paperball/catalogo.json`.

**Revisión:** en `tools/fabrica-sprites/juegos/paperball/revision/` está la hoja de contacto. También hay capturas de antes y después, de las máquinas, de la cera y del duelo y el editor.
