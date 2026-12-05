# Circle & Snap: inventario de recursos

Todo lo que hay en el repositorio es **del proyecto**:
- los sprites del dibujo por código (`js/arte*.js`), pintados por la fábrica;
- el **arte ilustrado de producción**: ilustraciones originales hechas para este juego con ChatGPT Images, cuyos másteres están en `ejemplos/circleandsnap/produccion/`;
- la música y los sonidos, que sintetiza el juego.

No hay imágenes, voces ni música de terceros ni de franquicias. Los recursos con derechos (personajes autorizados, grabaciones) van en carpetas locales que Git ignora y nunca entran en el manifest público.

## Sprites (`assets/`, 141 WebP, ~3,7 MB)

Los genera la fábrica con `tools/fabrica-sprites/fabricar.sh circleandsnap`, de dos maneras:
- **Motor 2d (60):** Pillow pinta las formas de `js/arte*.js` con supermuestreo ×4 y las guarda en WebP con transparencia. Es el perfil **clásico** y el dibujo de respaldo.
- **Receta del arte ilustrado (81):** `tools/fabrica-sprites/juegos/circleandsnap/receta.json` e `importar.py`. Por cada sprite, la receta dice de qué máster sale, con su sha256, qué celda o rectángulo, cómo se limpia, a qué tamaño, con qué ancla y caja, y una nota. Las hojas maestras **no** se cargan en el juego: solo los recortes.

El catálogo, con la fuente, la licencia y la procedencia de cada sprite, está en `tools/fabrica-sprites/juegos/circleandsnap/catalogo.json`. Las licencias son dos:
- **propia** para el dibujo por código;
- **«del proyecto, sin licencia pública»** para el ilustrado: el inventario de producción no le asigna ninguna y aquí no se inventa.

Si falta un sprite, el juego pinta su figura por código (`js/pintor.js`), y `?sprites=0` lo enseña todo así. Si falta un sprite **ilustrado** de un destino, ese destino se juega entero con el perfil clásico (ver el README).

| Carpeta | Qué | Origen | Escala |
|---|---|---|---|
| `fondos/` (3) | `kitchen`, `farm`, `safari`: los fondos **ilustrados**, 1920 × 1080, opacos. `farm` lleva fundido el parche de su placa sin aspas. Los fondos del clásico se pintan por código (`js/arte-fondos.js`). | receta | 1 |
| `pantallas/` (2) | `portada` y `mapa`, 1920 × 1080, opacos. El título, los botones, los carteles y las zonas de toque los pone el juego. | receta | 1 |
| `ilustrado/objetos/` (41) | Los 9 objetos de la cocina, que se reconocen y fotografían con la silueta de su dibujo: `apple`, `banana`, `milk`, `bread`, `cheese` y `spoon` son objetivos; `cup`, `carrot` y `egg`, distractores. El plátano, la cuchara y la zanahoria van tumbados. Y los 16 animales enteros con su pose (`<id>-pose`, alineada por las patas): `cow`, `pig`, `sheep`, `horse`, `chicken`, `duck`, `cat`, `dog`, `lion`, `elephant`, `giraffe`, `zebra`, `monkey`, `butterfly`, `parrot` y `frog`. | receta | 2 |
| `ilustrado/guias/` (4) | Las guías originales: `zorro-reposo` y `zorro-celebrar` (hueco `bluey`), `liebre-reposo` y `liebre-celebrar` (hueco `bingo`). | receta | 2 |
| `ilustrado/ui/` (15) | Tapa y doble página del álbum; marcos de foto `instantanea`, `turquesa`, `amarillo` y `estrellas`, estirados por nueve trozos; iconos de `repetir`, `album` y `volumen`; pegatinas de `estrella`, `medalla`, `camara`, `cocina`, `granja` y `safari`. | receta | 1–2 |
| `ilustrado/fx/` (6) | Decoración de la foto: `enfoque`, `alineacion`, `destello`, `brillos`, `trazo` y `confeti`. | receta | 2 |
| `ilustrado/props/` (10) | Cocina: `kitchen-nevera-abierta` (capa de su placa), `kitchen-olla`, `kitchen-vapor` y `kitchen-hojas`. Granja: `farm-aspas`, `farm-ondas`, `farm-hierba` y `farm-nube`. Safari: `safari-ondas` y `safari-hojas`. | receta | 1–2 |
| `objetos/` (45) | Clásico. Cocina: `apple`, `banana`, `milk`, `bread`, `cheese`, `spoon`, `cup`, `carrot` y `egg`. Animales de cuatro patas en tres piezas (`<id>`: el cuerpo con la cola, `<id>-cabeza` y `<id>-pata`): `cow`, `pig`, `sheep`, `horse`, `cat`, `dog`, `lion`, `elephant`, `giraffe` y `zebra`. Animales de una pieza: `chicken`, `duck`, `monkey`, `butterfly`, `parrot` y `frog`. El apoyo de cada uno, sus articulaciones y sus ojos están en `CSArte.RIGS`. | motor 2d | 2 |
| `personajes/` (20) | Guías **provisionales originales** del clásico: `cachorro-a` (hueco `bluey`) y `cachorro-b` (hueco `bingo`), del motor 2d. Cada uno en `cuerpo`, `cabeza` (sin cara), `oreja`, `brazo` y `cola`. Y los **guías originales de por defecto**, `cachorro-c` (azul, `bluey`) y `cachorro-d` (naranja, `bingo`), dibujados por el autor del proyecto con el mismo formato (no los hace la fábrica), con las piezas sueltas del motor: `torso`, `pierna`, `pierna-d` y `brazo-senalar` (de `despiezar.py`: editables, no las vuelve a escribir). | motor 2d / autor | 2 |
| `props/` (5) | Clásico: `kitchen-puerta` (nevera), `kitchen-olla`, `kitchen-planta`, `farm-aspas` (molino) y `farm-puerta` (granero). | motor 2d | 1 |

### Peso

| | Antes | Después |
|---|---|---|
| Sprites (sin voces ni privados) | 63 WebP + manifest: **1,43 MB** | 141 WebP + manifest: **3,69 MB** |
| Fondos | 3 procedurales | 3 ilustrados (544 KB en total) |

### Lo que no se usa del paquete de producción (y por qué)

Lo dicen `sin_usar` y `descartes` en la receta:
- **Puertas de la nevera** (`kitchen_fridge_door.png`): no encajan con la perspectiva de la nevera pintada. La nevera se abre fundiendo su **placa** registrada con el fondo, que es más simple y encaja.
- **Placa sin cortinas** (`kitchen_clean_plate.png`) **y tela** (celda «tela» de `kitchen_ambient_elements_v2.png`): la tela no reproduce las cortinas recogidas del fondo. Las cortinas quedan pintadas, sin animación; así no se ven dos.
- **Rama y hierba del safari**: llevan pintado su marcador de pivote. El fondo ya tiene acacias y hierba; las hojas que caen sí se usan.
- **Iconos de inicio, volver y siguiente**: no hay un botón al que correspondan sin ambigüedad. El botón del mapa conserva su icono, y también los de girar, nivel, borrar y sonido apagado.

### Lo que sigue en clásico dentro del perfil ilustrado

- El **reloj** y su prop: el fondo ilustrado no tiene reloj, así que no hay zona de toque.
- El **vapor de partículas** de la olla: la olla ilustrada lleva su vapor dibujado.
- El **mono colgado de una liana**: el mono ilustrado está sentado en una roca.

## Paquetes de los guías (`personajes/`)

Los lee el motor de personajes (`/lib/personaje.js`, ver el [README](README.md#los-guías-huecos-bluey-y-bingo)). Todo es **arte propio** (`derechos.tipo: "propio"`):

| Paquete | Hueco | Nivel | Imágenes |
|---|---|---|---|
| `cachorro-c/` | `bluey` | 3 (piezas con rig) | Ninguna propia: apunta a `assets/personajes/cachorro-c/` (cabeza, oreja, brazo y su variante `brazo-senalar`, cola, torso, pierna y pierna-d). El manifest lo escribe `experiments/character-rigging/assets/test-characters/despiezar.py`. |
| `cachorro-d/` | `bingo` | 3 (piezas con rig) | Igual, desde `assets/personajes/cachorro-d/`. |
| `zorro/` | `bluey` | 1 (poses) | Ninguna propia: apunta a `assets/ilustrado/guias/zorro-*.webp` (reposo y celebrar). |
| `liebre/` | `bingo` | 1 (poses) | Ninguna propia: apunta a `assets/ilustrado/guias/liebre-*.webp`. |
| `cachorro-a/` | `bluey` | 3 (piezas con rig) | `partes/` (6 WebP: torso, pierna, cabeza, oreja, brazo, cola), pintadas con el motor 2d desde las formas de `js/arte-personajes.js` (`experiments/character-rigging/assets/test-characters/`). |
| `cachorro-b/` | `bingo` | 3 (piezas con rig) | Igual. |

No están en `assets/manifest.json` (no son sprites de la fábrica). `npm test` los valida y comprueba que el alto y el apoyo de las ilustradas son los de la caja de sus sprites.

## Personajes autorizados (`assets/privados/`, fuera de Git)

Son las imágenes de Bluey y Bingo que aporta la familia con su permiso: **no están en el repositorio** y el juego no las dibuja. Si existe `assets/privados/<hueco>/manifest.json` (un paquete del motor, de cualquier nivel) o `assets/privados/personajes.json` (el contrato de siempre), el juego muestra esas imágenes en los huecos `bluey` y `bingo` en lugar de las guías propias. El formato está en el [README](README.md#los-guías-huecos-bluey-y-bingo). `generar-manifest.js` se salta la carpeta `privados`.

## Locuciones (`assets/voces/`, fuera de Git)

Son 197 frases en WAV (unos 10 MB) y su `manifest.json`. Las genera cada equipo con `tools/locuciones/generar.sh`, a partir de la voz del sistema de Windows (SAPI, sin internet; prefiere inglés de Australia si está instalada). Cada guía tiene su tono. No se suben a Git porque la licencia de redistribución de las voces del sistema no está clara.

Sin ellas, el juego usa la voz del sistema del navegador (solo voces locales) o el bocadillo. Las grabaciones autorizadas pueden sustituirlas con los mismos nombres (`<id>.wav`; la lista está en `js/vocabulario.js`).

## Música y sonidos

No hay ficheros: todo lo sintetiza `js/audio.js` sobre `MesaSonido`.
- **Música original** de un secuenciador con semilla: una melodía inventada por destino, sin copiar canciones.
- **Efectos:** cera, enfoque, obturador, revelado, vuelo, pegatina, página, fiesta, pistas, puertas, burbujas, tic-tac, hojas y viento.
- **Sonidos de animales:** de dibujos animados, sintetizados.
