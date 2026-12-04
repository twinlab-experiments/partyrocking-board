# Circle & Snap: inventario de recursos

Todo lo que hay en el repositorio es **propio**: sprites dibujados con formas en `js/arte*.js` y pintados por la fábrica, música y sonidos sintetizados por el juego. No hay imágenes, voces ni música de terceros. Los recursos con derechos (personajes autorizados, grabaciones) van en carpetas locales que Git ignora y nunca entran en el manifest público.

## Sprites (`assets/`, 63, ~0,8 MB)

Los genera la fábrica con su **motor 2d** (`tools/fabrica-sprites/fabricar.sh circleandsnap`): Pillow pinta las formas de `js/arte*.js` con supermuestreo ×4 y las guarda en WebP con transparencia. El catálogo con la fuente y la licencia de cada uno está en `tools/fabrica-sprites/juegos/circleandsnap/catalogo.json`. Licencia: propia (scripts del repositorio).

Si falta un sprite, el juego pinta la misma figura por código (`js/pintor.js`), y `?sprites=0` lo enseña todo así.

| Carpeta | Qué | Escala |
|---|---|---|
| `fondos/` (3) | `kitchen`, `farm` y `safari`, 1920 × 1080, opacos. Lo que se mueve (cielo de la ventana, reloj, aspas, sol, nubes, hierba) se dibuja encima. | 1 |
| `objetos/` (45) | Cocina: `apple`, `banana`, `milk`, `bread`, `cheese`, `spoon`, `cup`, `carrot` y `egg`. Animales de cuatro patas en tres piezas (`<id>`: el cuerpo con la cola, `<id>-cabeza` y `<id>-pata`): `cow`, `pig`, `sheep`, `horse`, `cat`, `dog`, `lion`, `elephant`, `giraffe` y `zebra`. Animales de una pieza: `chicken`, `duck`, `monkey`, `butterfly`, `parrot` y `frog`. El apoyo de cada uno, sus articulaciones y sus ojos están en `CSArte.RIGS`. | 2 |
| `personajes/` (10) | Guías **provisionales originales**: `cachorro-a` (hueco `bluey`) y `cachorro-b` (hueco `bingo`), cada uno en `cuerpo`, `cabeza` (sin cara), `oreja`, `brazo` y `cola`. | 2 |
| `props/` (5) | `kitchen-puerta` (nevera), `kitchen-olla`, `kitchen-planta`, `farm-aspas` (molino) y `farm-puerta` (granero). | 1 |

La hoja de contacto y las capturas del juego a 1920 × 1080 están en `tools/fabrica-sprites/juegos/circleandsnap/revision/`.

## Personajes autorizados (`assets/privados/`, fuera de Git)

Son las imágenes de Bluey y Bingo que aporta la familia con su permiso: **no están en el repositorio** y el juego no las dibuja. Si existe `assets/privados/personajes.json`, el juego muestra esas imágenes en los huecos `bluey` y `bingo` en lugar de los provisionales. El formato está en el [README](README.md#los-guías-huecos-bluey-y-bingo). `generar-manifest.js` se salta la carpeta `privados`.

## Locuciones (`assets/voces/`, fuera de Git)

Son 197 frases en WAV (unos 10 MB) y su `manifest.json`. Las genera cada equipo con `tools/locuciones/generar.sh`, a partir de la voz del sistema de Windows (SAPI, sin internet; prefiere inglés de Australia si está instalada). Cada guía tiene su tono. No se suben a Git porque la licencia de redistribución de las voces del sistema no está clara.

Sin ellas, el juego usa la voz del sistema del navegador (solo voces locales) o el bocadillo. Las grabaciones autorizadas pueden sustituirlas con los mismos nombres (`<id>.wav`; la lista está en `js/vocabulario.js`).

## Música y sonidos

No hay ficheros: todo lo sintetiza `js/audio.js` sobre `MesaSonido`.
- **Música original** de un secuenciador con semilla: una melodía inventada por destino, sin copiar canciones.
- **Efectos:** cera, enfoque, obturador, revelado, vuelo, pegatina, página, fiesta, pistas, puertas, burbujas, tic-tac, hojas y viento.
- **Sonidos de animales:** de dibujos animados, sintetizados.
