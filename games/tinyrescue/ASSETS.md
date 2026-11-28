# Tiny Rescue: inventario de gráficos

Los tinis, las piezas, las casas, los elementos de los niveles, la decoración, las nubes y las texturas del terreno son **sprites 3D low-poly renderizados**, con el mismo estilo de juguete que Tiny Chefs. Hay 36 imágenes en `assets/`, que ocupan 260 KB.

Los genera la fábrica común, [`tools/fabrica-sprites/`](../../tools/fabrica-sprites/README.md), en el módulo `juegos/tinyrescue/`. Todo está modelado por código en Blender y no usa ningún pack externo.

**El dibujo por código sigue ahí.** Si una imagen falta o no carga, o si se abre el juego con `?sprites=0`, todo se dibuja como antes, con las mismas reglas y colisiones.

## Cómo encajan

- **Vista lateral.** La cámara es ortográfica, casi de frente: 10–14° desde arriba, así que se ve un poco la parte de arriba de las cosas, como en la imagen de referencia. La luz viene de arriba a la izquierda.
- **El punto de apoyo.** Cada sprite cubre un trozo del mundo alrededor de su apoyo: los pies de un tini, el centro de la base de una pieza (como en `piezas.js`), la puerta de una casa.
  - `js/sprites.js` (`CAJAS`) dice qué trozo es, en unidades del mundo, a 2 px por unidad.
  - Así el sprite cae exactamente donde el dibujo por código y donde están las colisiones.
  - `npm test` comprueba que cada imagen mide lo que pide su caja.
- **Capas en gris que se tiñen** (`MesaSprites.tenida`):
  - la oreja de los tinis, del color de cada tini;
  - el tejado de las casas y de la meta, del color de su grupo o del de siempre;
  - la tapa del botón, roja o verde;
  - el globo, del color de cada uno;
  - el arbusto, verde o rosa en primer plano;
  - y las texturas del terreno, con los colores del paisaje.
- **El terreno.** Los rectángulos de roca de cada nivel tienen cualquier tamaño, también los del editor, así que se rellenan con dos texturas que se repiten sin costura: `textures/roca.png` (piedras facetadas) y `textures/cesped.png` (la franja del borde, con sus gotas), teñidas del paisaje. Para que no haya costura, la fábrica monta el dibujo tres veces seguidas y encuadra la copia del medio.
- **Lo que se mueve sigue por código, con las piezas encima:**
  - en los tinis, las orejas aletean, los pies andan y la cara pone sus gestos;
  - la lona del trampolín bota y se inclina;
  - las aspas del ventilador giran, y el viento sigue siendo dibujo;
  - los globos se mecen;
  - la tapa del botón se hunde y la puerta baja (se recorta);
  - el erizo respira y suelta sus «z»;
  - la baya flota con su brillo.
- **Las piezas que giran** (rampa, flecha, ventilador de lado) tienen su versión `-izq`, renderizada con el modelo reflejado: la luz sigue viniendo del mismo lado.

## Inventario

| Carpeta | Sprites | Notas |
|---|---|---|
| `characters/` | `tini-cuerpo`, `tini-oreja` | La oreja se tiñe y el juego la gira. |
| `pieces/` | puente, rampa (+`-izq`), escalera, barrera, trampolín (+ lona), ventilador (+`-izq`, `-arriba`, aspas), flecha (+`-izq`), colchón, globos (poste) y globo | El portal sigue por código: es un efecto de luz animado. |
| `buildings/` | casa (+ tejado), meta (+ tejado) | La banderita de la casa y la estrella de la puerta, por código. |
| `elements/` | botón (+ tapa), puerta, erizo y baya | La cinta y los charcos siguen por código: tienen el ancho de cada nivel y se mueven. |
| `decor/` | árbol, flor, arbusto, seta y roca | |
| `backdrop/` | nube e isla con castillo | Las montañas, las colinas, el arcoíris, el sol, la luna y el agua siguen por código: son formas a lo ancho de cada paisaje. |
| `textures/` | roca y césped | Opacas, se repiten y se tiñen. |

**Licencias:** todo es propio, modelado en los scripts de la fábrica; el detalle está en `tools/fabrica-sprites/juegos/tinyrescue/catalogo.json`.

**Revisión:** en `tools/fabrica-sprites/juegos/tinyrescue/revision/` hay la hoja de contacto, capturas de antes y después, los elementos y los modos de carrera y editor.

**Pendiente:** los modelos de las piezas son la base para imprimir las **piezas físicas** de la fase 2. Blender puede exportarlos a STL, con su hueco para las tres patas conductoras.
