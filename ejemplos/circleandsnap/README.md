# Circle & Snap — referencias visuales y sonoras

Ver [diseño del juego](DISENO.md). Prototipo familiar no oficial. Las imágenes de Bluey, capturas, voces y música conservan sus derechos. La descarga no concede licencia de uso ni redistribución. No incluir material protegido en el repositorio público; conservar referencias privadas fuera de Git y usar recursos originales/CC0 o autorizados para el juego. [BBC Studios copyright](https://www.bbcstudios.com/copyright).

## Personajes y escenarios

| Fuente | Uso |
|---|---|
| [Bluey oficial](https://www.bluey.tv/characters/bluey/) · [PNG](https://www.bluey.tv/wp-content/uploads/2023/07/Bluey.png) | Proporciones, colores, expresiones y muestra de voz |
| [Bingo oficial](https://www.bluey.tv/characters/bingo/) · [PNG](https://www.bluey.tv/wp-content/uploads/2023/07/B2.png) | Proporciones, colores, expresiones y muestra de voz |
| [Guía Bluey](https://www.bluey.tv/make/how-to-draw-bluey/) · [imagen](https://www.bluey.tv/wp-content/uploads/2022/05/DRAW-THE-HEELERS-BLUEY-720x1024.png) | Anatomía y formas |
| [Guía Bingo](https://www.bluey.tv/make/how-to-draw-bingo/) · [imagen](https://www.bluey.tv/wp-content/uploads/2022/05/DRAW-THE-HEELERS-BINGO-720x1024.png) | Anatomía y formas |
| [Fondos de la casa](https://www.bluey.tv/make/blueys-house-wallpapers/) · [Media Hub](https://www.bluey.tv/media-hub/about-bluey/) | Escenarios, paleta y profundidad |
| [Where's Bingo?](https://www.bluey.tv/make/play-wheres-bingo-around-your-house/) | Juego de búsqueda |
| [Happy Snaps](https://www.bluey.tv/play/happy-snaps/) · [Gameloft](https://www.gameloft.com/game/bluey) · [álbum, imagen](https://clan.fastly.steamstatic.com/images/46055707/8c82b7b96cd161393209000fb0bee2b835ff2011.jpg) | Fotografía, álbum, pegatinas y descubrimientos |

## Sonido

- [Muestras de voz en las fichas oficiales](https://www.bluey.tv/characters/bluey/), [Bingo](https://www.bluey.tv/characters/bingo/) y [Bluey: The Videogame](https://www.bbcstudiospressroom.com/press/bluey-the-videogame-is-out-now-for-real-life/): referencia de expresividad, no extraer o clonar voces.
- [Música oficial](https://www.bluey.tv/bluey-music/), [Rug Island](https://www.bluey.tv/blog/rug-island-album-listening-guide/): referencia de carácter instrumental, no copiar melodías.

## Descarga local

Desde la raíz: `python ejemplos/circleandsnap/descargar_referencias.py`. Recupera siete imágenes desde sus URLs originales, valida firma de formato y registra fallos en `referencias-privadas/fuentes.json`. Esa carpeta queda excluida por .gitignore. El script proviene del paquete de referencias preparado en la conversación; no se han descargado los bytes de las imágenes en este commit ni comprobado su disponibilidad actual. Usar solo para consulta legítima. No extraer recursos de videojuegos/vídeos.

## Boceto local propio (sin personajes protegidos)

![Cocina, gesto, fotografía y álbum](01-cocina-y-captura.svg)

La lámina explica la composición y el flujo, no sustituye las ilustraciones de referencia ni pretende reproducir a Bluey y Bingo.
