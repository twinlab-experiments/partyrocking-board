# Starship Arena: inventario de gráficos

Los sprites son **juguetes espaciales low-poly renderizados en 3D**, vistos desde arriba: 15 imágenes en `assets/` (WebP con transparencia).

Los genera la fábrica común, [`tools/fabrica-sprites/`](../../tools/fabrica-sprites/README.md), en el módulo `juegos/starshiparena/`:
- Todo está modelado por código en Blender con primitivas propias: losas biseladas, óvalos, tubos, discos y toros.
- No usa ningún pack externo. El Space Kit de Kenney (CC0) era el candidato, pero su web solo entrega el zip tras su descarga interactiva; si se descarga a mano en `tools/fabrica-sprites/descargas/kenney-space-kit/`, se puede usar como en Tiny Chefs.

**El dibujo por código sigue ahí.** Si una imagen no carga, o con `?sprites=0`, todo se dibuja por código.

## Cómo encajan

- **Vista cenital:** la cámara es ortográfica y mira desde arriba, con el frente de cada cosa hacia arriba de la imagen. El juego gira las naves con su rumbo y los meteoritos con su giro.
- **Tamaño:** cada objeto ocupa una fracción del ancho de su imagen (`OCUPA` en `js/sprites.js`, la misma con la que lo encuadra la fábrica). El resto es margen para la sombra. El juego lo dibuja a su tamaño del mundo:
  - las naves, al de la pieza física en mm;
  - los meteoritos, a su tamaño grande, mediano o pequeño.
- **Sombra:** las naves y los meteoritos flotan un poco sobre un suelo invisible que solo recoge la sombra. Así queda una sombra suave desplazada, como un juguete sobre la mesa.
- **Lo que se mueve lo anima el juego:**
  - el núcleo y el agujero negro giran;
  - el dron flota;
  - los ojos del dron miran a su objetivo (los pinta el juego encima de su visor);
  - los escudos, los halos, los disparos, los avisos y las partículas son dibujo y efectos.
- **Las naves de las piezas físicas no se dibujan:** la pieza las tapa. Sus sprites son para las fichas en pantalla y para la nave fantasma de cada base.

## Inventario

| Carpeta | Sprites | Notas |
|---|---|---|
| `ships/` | `interceptor-cian`, `interceptor-naranja`, `tanque-cian`, `tanque-naranja` | Interceptor: alas en delta, cabina de burbuja y dos motores. Tanque: casco hexagonal, cápsulas laterales y tres motores. Cian para el jugador 1, naranja para el 2. |
| `enemies/` | `meteorito-1…3`, `dron` | Meteoritos facetados con cráteres, en tres tonos. Dron morado, hexagonal y redondeado, con visor. |
| `objects/` | `nucleo`, `energia`, `recarga`, `agujero`, `base` | La estación-núcleo, el rayo de energía, la plataforma de recarga, el disco del agujero negro y la plataforma de cada base, con flechas hacia la arena. |
| `backdrop/` | `planeta-1`, `planeta-2` | Planetas lejanos; el juego los pinta apagados para no confundirlos con peligros. |

El fondo espacial (degradado, nebulosas y estrellas), los avisos, los anillos y los paneles son dibujo por código.

**Licencias:** todo es propio, modelado en los scripts de la fábrica. El detalle está en `tools/fabrica-sprites/juegos/starshiparena/catalogo.json`.

**Revisión:** la hoja de contacto y las capturas del juego están en `tools/fabrica-sprites/juegos/starshiparena/revision/`.
