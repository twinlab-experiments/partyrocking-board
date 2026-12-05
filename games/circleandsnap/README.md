# 📷 Circle & Snap — My Little Photo Album

> **Arte nuevo en preparación:** el [paquete de producción](../../ejemplos/circleandsnap/produccion/README.md) contiene los másteres de cocina, interfaz, granja y safari. El juego sigue usando los recursos actuales hasta completar el recorte, la importación y la prueba en pantalla. El [handoff](../../ejemplos/circleandsnap/produccion/PROMPT_CLAUDE_CODE.md) explica cómo integrar el paquete sin romper el respaldo.

Juego educativo de inglés para una niña de cinco años (4–8 años). Dos guías llevan a la niña por la cocina, la granja y el safari, y le piden cosas en inglés. Ella las busca y las rodea con el dedo para hacerles una foto. Las fotos van a su álbum.

No hay temporizador, ni vidas, ni penalizaciones: los fallos solo traen ayuda. No hace falta saber leer. Se juega con el dedo o el ratón, sin piezas físicas. El diseño completo está en [`ejemplos/circleandsnap/DISENO.md`](../../ejemplos/circleandsnap/DISENO.md).

## Cómo se juega

1. **Portada:** se toca el botón ▶.
2. **Mapa:** se elige destino (The Kitchen, The Farm o The Safari). Cada postal enseña cuántas fotos tiene su página, y la medalla si está completa.
3. **Misión:** el guía dice «Find the apple!».
   - En el **nivel 1**, una tarjeta enseña el dibujo y la palabra.
   - En el **nivel 2**, solo se oye (👂 en el mapa) y la tarjeta sale como pista.
4. **Rodear:** la niña rodea el objeto con el dedo, con un trazo de cera de colores.
   - Vale un círculo **irregular, casi cerrado o que se pasa de largo**, y también un circulito encima del objeto.
   - No vale rodear media pantalla.
5. **La foto:**
   1. el trazo se convierte en un marco;
   2. enfoque con pulso;
   3. obturador y destello suave, solo dentro del marco;
   4. sale la foto instantánea y se revela.
6. **La palabra:** se dice («Apple!»), luego «Say it with me: apple!» y una pausa para repetirla. La foto vuela al álbum.
7. **Fin de página:** tras seis fotos, fiesta con confeti y medalla, y se abre la página del álbum.

**Si rodea otra cosa:** el guía la nombra con amabilidad («That's a banana!») y vuelve a pedir la de antes («Can you find the apple?»). El objeto se mueve un poco. No hay cruces rojas.

**Otros trazos que no valen:**

| Trazo | Lo que dice el guía |
|---|---|
| Vacío | «Oops! Nothing in there» |
| Abierto | «Close your circle» |
| Demasiado grande | «Try a smaller one» |
| Con dos objetos dentro | «Circle just one» |
| A medias | «Draw all the way around it» |

**Pistas progresivas:** suben con los fallos o con el tiempo, sin que se vea ningún reloj, y también con el botón 🔊.
1. Repite la pregunta («Where's the apple?»).
2. Bingo señala hacia el objeto y aparece la tarjeta.
3. El objeto brilla con un pulso suave.

**Tocar** (sin rodear) un objeto o un animal lo hace reaccionar y sonar. Los props también reaccionan:
- la nevera y la puerta del granero se abren;
- la olla hierve más;
- el molino gira más rápido;
- el sol brilla;
- el reloj hace tic-tac.

**Álbum:** una página por destino, con seis huecos.
- Las fotos son **capturas recortadas de la escena real**, sin interfaz, sin trazo y sin guías. No son imágenes predefinidas.
- Al completar una página se añade una medalla, y con cada foto, una pegatina.
- Tocar una foto dice su palabra.
- Las pestañas cambian de destino.
- 🗑️ borra el álbum, con confirmación en español para los mayores.

**Botones** (abajo a la derecha; los guías están abajo a la izquierda):
- 🔊 repetir
- 📖 álbum, con cuántas fotos tiene
- 🗺️ mapa
- 👀/👂 nivel
- 🔄 girar la vista 180°, para el otro lado de la mesa
- 🔈 sonido

**Dos manos a la vez:** cada dedo dibuja con su color. Un acierto cancela los demás trazos y no hay fotos repetidas. El álbum es común.

En la dirección:
- `?destino=kitchen|farm|safari`: empieza ahí.
- `?nivel=1|2`
- `?semilla=N`: el mismo reparto de objetos.
- `?sprites=0`: el dibujo por código.
- `?efectos=poco|nada`
- `?voces=sistema`: sin los audios locales.
- `?privados=0`: sin el paquete autorizado de personajes.
- `?motor=0`: los guías de siempre (`js/personajes.js`), sin el motor de personajes (para comparar).

## Los guías: huecos `bluey` y `bingo`

Los papeles son fijos (`config.js`, `guias`): `bluey` propone los retos y `bingo` ayuda, señala las pistas y celebra. Los mueve el **motor de personajes** de la plataforma (`MesaPersonaje`, `/lib/personaje.js`) a través de `js/guias.js` (`GuiaAnimada`, con la misma forma que la Guía de siempre). Cada hueco lleva el primer **paquete** que haya:

1. **`assets/privados/<hueco>/manifest.json`:** un paquete autorizado de cualquier nivel (poses, hojas, piezas con rig, animaciones propias). Ver el formato en [`experiments/character-rigging/docs/paquetes.md`](../../experiments/character-rigging/docs/paquetes.md).
2. **`assets/privados/personajes.json`:** el contrato de siempre (ver abajo), que el motor lee como un paquete de nivel 1 (`desdeContratoPrivado`).
3. **Los guías originales: el cachorro azul y el naranja, articulados** (`personajes/cachorro-c/` en `bluey` y `personajes/cachorro-d/` en `bingo`, nivel 3). El azul, con manchas y collar rojo con medalla, es el más alto y enérgico; el naranja, con flor y pañuelo de rayas, es más pequeño y tierno. Los ha dibujado el autor del proyecto. Todas sus piezas son sprites editables de `assets/personajes/cachorro-c|d/`: `cabeza` (sin cara), `oreja`, `brazo`, `cola`, `torso`, `pierna` (izquierda), `pierna-d` (derecha) y `brazo-senalar` (la pata abierta, que el motor pone en el brazo que señala). `experiments/character-rigging/assets/test-characters/despiezar.py` saca las que falten del `cuerpo` (el torso sin piernas y la pierna con el muslo completado; la derecha, en espejo) y dibuja la pata abierta, pero **no sobrescribe las que ya estén** (`--rehacer` sí); después escribe el manifest con las cajas medidas de cada imagen. Usan el rig y la cara procedural de los provisionales, con los dos brazos delante del cuerpo. No imitan a ningún personaje existente. Con `?guias=ilustradas` se saltan, para comparar con las guías de antes.
4. **Las guías originales ilustradas de antes** (`personajes/zorro/` y `personajes/liebre/`, nivel 1), si están sus sprites (`ilustrado/guias/`): un **zorro** con bandolera en `bluey` y una **liebre** con bufanda en `bingo`, en reposo y celebrando. Su alto y su apoyo son los de la caja de cada sprite (lo comprueba `npm test`), así que salen al mismo tamaño que antes (`bingo` a 0,82). Son el respaldo si falta alguna pieza de un cachorro nuevo.
5. **Los cachorros provisionales originales, articulados** (`personajes/cachorro-a/` y `cachorro-b/`, nivel 3): seis piezas cada uno (torso, piernas, cabeza, orejas, brazos y cola) con su rig y cara procedural. Son los cachorros de `js/arte-personajes.js` separados en piezas (`experiments/character-rigging/assets/test-characters/`). No imitan a ningún personaje existente.

Un paquete que no carga entero (falta la imagen de reposo o una pieza del rig) se salta, sin errores. Con `?motor=0`, `?sprites=0` o sin ningún paquete se usan los guías de siempre (`js/personajes.js`, por capas y con la cara dibujada por código).

**Lo que hacen** (el motor pide cada animación por su nombre y usa lo mejor que tenga el paquete: rig, hoja, pose propia o la imagen de reposo con movimiento):
- **Siempre:** respiran, parpadean, ladean la cabeza y miran el dedo que dibuja. Al hablar, la boca se abre con el volumen real de la voz (en las ilustradas, que no tienen boca aparte, el cuerpo se estira un poco con la voz). Las transiciones son suaves, también a mitad de un salto.
- **Personalidad:** `bluey` es enérgico (salta más alto y va más deprisa); `bingo` es tierno (movimientos más suaves y más ladeo de cabeza).
- **Sucesos del juego** (`js/guias.js`, `EVENTOS`; siempre positivos, un fallo anima a seguir y nunca regaña):

| Suceso | `bluey` | `bingo` |
|---|---|---|
| Cambio de escenario | Entra andando hasta su sitio (eventos `paso`) | Igual |
| Primera misión | Saluda (bienvenida) | Alegría |
| Presentar el objetivo (nivel 1) | Señala la tarjeta del objetivo, nunca el objeto | Reposo |
| Habla | `hablar`, con la boca del audio | Igual |
| Mucho rato sin rodear nada (`guiasBuscando`, 9 s) | Piensa | Piensa |
| Acierto | Alegría | Sorpresa contenta |
| Foto revelada | Alegría | Alegría |
| Fallo | Reposo, sonriendo | **Anima** («¡otra vez!») |
| Pista que señala (nivel ≥ 2) | Anima | **Señala el objetivo** (con un rastro de estrellitas hasta él) |
| Reto completado | Celebra: salta, y al aterrizar suena y sale confeti (eventos `salta` y `aterriza`) | Igual |
| Álbum | Saluda | — |

Lo que se les pide mientras entran andando lo hacen al llegar. Al salir del juego se sueltan sus imágenes (`liberar`).

**Recursos autorizados de la familia, que el juego no dibuja.** Se dejan en `assets/privados/`, carpeta que ignora Git: no entran ni en el repositorio ni en el manifest público. El motor **solo muestra esos ficheros**: los mueve con transformaciones (o con su rig, si el paquete lo trae) y cambia de imagen según la pose. `?privados=0` no los mira.

```json
{
  "bluey": { "alto": 380, "apoyo": [0.5, 0.97], "voltear": false,
             "poses": { "reposo": "a.png", "hablar": "a-habla.png", "señalar": "a-señala.png",
                        "saludar": "a-saluda.png", "sorpresa": "…", "alegria": "…", "celebrar": "…", "parpadeo": "…" } },
  "bingo": { "alto": 310, "poses": { "reposo": "b.png" } }
}
```

Solo `reposo` es obligatoria. `alto` es la altura en px del mundo, y `apoyo` el punto de la imagen que va en el suelo (fracciones del ancho y del alto).

## Voces, música y sonidos

- **Locuciones:** cada frase de `js/vocabulario.js` tiene un id, su texto y quién la dice (197 frases: instrucciones, vocabulario, pistas y felicitaciones). Suenan, por orden:
  1. **audio local**: `assets/voces/<id>.wav` y su `manifest.json`;
  2. **voz del sistema** (`speechSynthesis`), sin internet: solo voces locales, prefiriendo inglés de Australia, luego de Reino Unido y luego cualquier inglés, cada guía con su tono. Se avisa con «voz del sistema» bajo el botón de sonido;
  3. el **bocadillo** de texto, durante el tiempo que tardaría en decirse.

  Las frases van **en cola**, sin solaparse, y la música **baja sola** mientras se habla.
- **`tools/locuciones/`** genera los audios locales en cada equipo con la voz del sistema de Windows (SAPI, sin internet).
  - Prefiere una voz de inglés de Australia si está instalada.
  - Da a cada guía su tono (más agudo `bingo`) e iguala el volumen.
  - `assets/voces/` **no va a Git**: la licencia de redistribución de las voces del sistema no está clara.
  - Las definitivas pueden ser **grabaciones autorizadas** con los mismos nombres de fichero (`find_apple.wav`…).
  - No se clonan ni se imitan voces de nadie.
- **Música original**, hecha por el propio juego (`js/audio.js`):
  - un secuenciador con acordes, una melodía inventada con semilla para cada destino (frases A A' B A') y percusión suave;
  - estilos: pizzicato en la cocina, banjo en la granja, marimba en el safari y caja de música en el menú y el álbum.
- **Efectos sintetizados** (`MesaSonido`):
  - cera al dibujar, enfoque, obturador, revelado, vuelo, pegatina y página;
  - fiesta, pistas y fallo suave;
  - puertas, burbujas, tic-tac, hojas y viento;
  - un sonido de dibujos animados para cada animal y cada cosa.

## Arquitectura

| Fichero | Qué es |
|---|---|
| `js/config.js` | Números: mundo 1920 × 1080, tolerancias del círculo, pistas, tiempos de la foto, ceras, guías y zonas sin objetos (guías y botones). |
| `js/vocabulario.js` | Palabras (inglés, español, artículo, sonido) y frases con quién las dice; plantillas por palabra; retos futuros (colores, tamaños, cantidades, posiciones: `textoReto`, `cumple`). |
| `js/escenarios.js` | Destinos como datos: fondo, música, 6 objetivos, distractores, **sitios** por tipo (estante, encimera, mesa, prado, agua, rama…) y props interactivos; `OBJETOS` con su tamaño, su silueta para el círculo, dónde pueden ir y su animación. Y los **perfiles** de cada destino (clásico e ilustrado, ver «Gráficos»): `destino(id, perfil)`, `requeridos(id)`, `perfilPosible(id, hay)`. |
| `js/ilustrado.js` | Los datos del arte ilustrado (GENERADO por la fábrica: `importar.py`): caja, escala, tamaño visible y origen de cada sprite. |
| `js/reconocimiento.js` | El círculo (sin DOM), sobre la geometría común `public/lib/geometria.js` (la de Paper Ball). |
| `js/partida.js` | Reglas de una expedición (sin DOM): reparto al azar en sitios compatibles, misiones, trazos por puntero, aciertos, fallos, pistas, toques, animales que pasean (más despacio mientras se dibuja), captura sin duplicados. |
| `js/album.js` | El álbum (sin DOM en su lógica): progreso y pegatinas en `localStorage` (`circleandsnap.album`), miniaturas JPEG en IndexedDB (`circleandsnap`), a prueba de cuota llena. |
| `js/arte.js` + `arte-objetos/animales/personajes/fondos.js` | **El arte como formas** (sin DOM): elipses, manchas suaves, polígonos, trazos. La misma descripción la pinta la fábrica (Pillow) y, si falta el sprite, el juego. `RIGS`: partes y articulaciones de animales y guías. |
| `js/pintor.js` | Pinta una figura: su sprite o su dibujo por código (en caché); los sprites ilustrados, con su caja de `ilustrado.js` (sin sprite no se dibujan). |
| `js/guias.js` | Los guías con el motor de personajes (`/lib/personaje.js`): `GuiaAnimada`, la carga de paquetes por hueco y los sucesos del juego (`EVENTOS`, `aplicarEvento`). |
| `personajes/` | Los paquetes propios de los guías: `cachorro-c` y `cachorro-d` (los de por defecto, nivel 3), `zorro` y `liebre` (nivel 1, con los sprites ilustrados) y `cachorro-a` y `cachorro-b` (nivel 3, provisionales). |
| `js/personajes.js` | Los guías de siempre (respaldo: `?motor=0`, `?sprites=0` o sin paquetes): poses, parpadeo, boca, saltos; las guías ilustradas y el paquete autorizado opcional. |
| `js/render.js` | Escena según el perfil (fondo en caché, props, objetos y animales por capas o ilustrados enteros), trazo de cera, tarjeta, bocadillo, mapa, álbum, polaroids con marco, pegatinas, portada y transiciones. |
| `js/foto.js` | La secuencia de la foto (marco, enfoque, disparo, revelar, mostrar, vuelo), con la decoración ilustrada si está. |
| `js/audio.js` | Voces (cola, atenuación de la música, boca), música y efectos. |
| `js/ui.js`, `js/juego.js` | Botones (`mesa.alTocar`) y el arranque: entrada por Pointer Events con eventos coalescidos (como Paper Ball), bucle a paso fijo, pantallas y la captura recortada. `window.circleandsnap` para depurar y para las pruebas. |

**El círculo** (`reconocimiento.js`):
1. Primero se cierra el trazo:
   - si se cruza consigo mismo, se toma el lazo;
   - si no, se cierra cuando el hueco entre el principio y el final es de hasta el 42 % de su diagonal (70 px como mínimo);
   - también se cierra si ha dado más de 0,8 vueltas alrededor de su centro.
2. Luego se descartan los trazos que no valen:
   - el área mínima;
   - la redondez (4πA/P² ≥ 0,18, que quita los zigzags);
   - un máximo del 30 % de la pantalla.
3. Después se mide cada objeto:
   - **cobertura**: qué parte de su silueta, muestreada en rejilla, queda dentro;
   - **precisión**: su área sobre la del círculo.
4. Se decide:
   - un objeto con cobertura ≥ 55 %: ese, salvo que la precisión baje del 6 %, que es un círculo demasiado grande;
   - varios dentro: gana el mejor si saca 1,8 veces al segundo; si no, «ambiguo».

Los animales se evalúan donde están al terminar el trazo y van a un 25 % de su velocidad mientras alguien dibuja.

## Gráficos

Cada destino tiene **dos perfiles coherentes** (`escenarios.js`). Un perfil es su fondo, sus sitios, sus props (y sus zonas de toque) y sus figuras, y **nunca se mezcla** con el otro:

- **Ilustrado**: el arte de producción (`ejemplos/circleandsnap/produccion/`), importado por la fábrica con su receta (ver abajo). Se juega si están **todos** sus sprites: el fondo, las nueve figuras y las capas de sus props.
- **Clásico**: el dibujo por código de `js/arte*.js`, con sus sitios y props de siempre. Se juega si falta cualquiera de esos sprites o con `?sprites=0`; su fondo se pinta siempre por código, porque `fondos/<destino>.webp` es el ilustrado.

El perfil se decide al empezar la escena, cuando ya está todo cargado, y no cambia en la partida. La foto recorta la escena de su perfil.

**Perfil ilustrado:**
- **Fondos** de 1672 × 941 llevados a 1920 × 1080 con **una sola escala** (× 1,1483), sin deformar. Los sitios y los props están medidos sobre la ilustración; se revisan con las superposiciones de `tools/fabrica-sprites/juegos/circleandsnap/revision/`.
  - **Cocina:**
    - **sitios:** baldas de la derecha y encimera del fondo («estante»), la isla («encimera») y la mesa;
    - **props:** la nevera está a la izquierda y abre el congelador fundiendo su placa registrada; la olla echa vapor sobre el fogón, el pothos cuelga de la balda y por la ventana pasa un pájaro.
  - **Granja:**
    - **props:** las aspas giran sobre el molino, porque el fondo lleva el parche de su placa sin las aspas pintadas; el granero, el sol y la charca brillan al tocarlos; pasan nubes y se mece la hierba;
    - **animales:** el pato nada en la charca.
  - **Safari:**
    - **animales:** el mono y el loro se posan en las rocas, la rana está en la charca y la mariposa vuela lejos de la tarjeta de la misión;
    - **props:** de la acacia caen hojas, el sol brilla y la charca hace ondas.
- **Figuras enteras.** Los animales no usan el rig de piezas del clásico. Cada uno lleva una animación ligera: respira, bota al andar, se inclina y de vez en cuando cambia a su **pose** (pastar, picotear, levantar la pata, aletear, saltar…). Mira hacia donde anda.
  - La **silueta para el círculo** es la de su dibujo: la elipse de su tamaño visible, sin tocar las tolerancias del reconocimiento.
  - Si falta una pose, sigue en reposo; si falta una figura, se juega el perfil clásico.
- **Portada y mapa** ilustrados. En el mapa, cada destino se toca sobre su dibujo (la casa, el granero y el molino, la sabana con la charca) o sobre su cartel; el cartel lleva el nombre, las seis fotos y la medalla.
- **Álbum** con la doble página ilustrada:
  - las fotos van en marcos ilustrados, amarillo en la cocina, turquesa en la granja y de estrellas en el safari, estirados por nueve trozos para no deformar las esquinas;
  - la instantánea que vuela lleva el marco de foto;
  - pegatinas ilustradas de estrella, medalla y destino;
  - la tapa del álbum en el mapa.
- **Iconos ilustrados** en los botones de repetir, álbum y sonido. El mapa, girar, el nivel, borrar y el sonido apagado conservan el suyo. Los botones HTML, sus ids, `aria-label`, foco y estados no cambian.
- **Foto:** las esquinas y la mira del enfoque, un destello **dentro del marco**, un brillo detrás de la foto que se enseña y una estela en el vuelo. Con `?efectos=poco` son más suaves; con `nada`, solo quedan las esquinas y la mira. Nada de esto cambia el disparo, el recorte ni el álbum.

**Perfil clásico** (y respaldo):
- **Arte 2D de dibujos animados, cálido y suave.** El estilo vive en `CSArte.ESTILO` y se aplica al aplanar, igual en la fábrica y en el dibujo por código; no hay Blender ni low-poly:
  - **contornos** del tono de cada color;
  - **volumen** en media luna;
  - **degradados de luz**;
  - **sombras suaves**;
  - **grano de pintura** en los sprites;
  - **fondos con detalle**.
- **Animaciones:**
  - los cuadrúpedos andan con las patas por capas, pastan, cabecean y parpadean;
  - las gallinas picotean y el pato flota con ondas;
  - el mono se columpia de una liana, la mariposa aletea, la rana salta y el loro se balancea;
  - nubes, pájaros, ventana con cielo, reloj, vapor de la olla (`MesaEfectos`), molino, sol y hierba.

**Sprites:** los genera la fábrica (`tools/fabrica-sprites/fabricar.sh circleandsnap`). Son 141 WebP:
- **60 del dibujo por código** (motor 2d): 45 piezas de objetos y animales, 10 capas de guías y 5 props;
- **81 del arte ilustrado** (`importar.py`):
  - 3 fondos y 2 pantallas;
  - 9 objetos de cocina y 16 animales con su pose;
  - 4 guías;
  - 15 de interfaz y 6 efectos;
  - 10 props.

El inventario está en [`ASSETS.md`](ASSETS.md). Las capturas comparables, de antes y de después, están en `tools/fabrica-sprites/juegos/circleandsnap/revision/`.

**Efectos (`MesaEfectos`):**
- purpurina en la punta de la cera;
- destello y estrellitas del disparo;
- estrellitas del vuelo;
- corazones y estrellitas al tocar;
- confeti de fiesta.

Con `?efectos=poco|nada` se reducen o desaparecen, y se mantiene toda la respuesta funcional (marco, foto y voces). No hay destellos a pantalla completa.

## Pruebas

- **`npm test` (`test/circleandsnap.js`, 31 pruebas):**
  - círculos perfectos, irregulares, ovalados, al revés, casi cerrados y pasados de largo;
  - C abierta, línea, toque y zigzag;
  - círculos enormes, ambiguos, «casi», vacíos y circulito encima;
  - reparto sin solapes y fuera de guías y botones, en 25 semillas por destino, y que el reparto cambia entre partidas;
  - la cocina entera;
  - fallos que nombran y suben las pistas;
  - pistas por tiempo y botón;
  - dos dedos (un acierto, sin duplicados), cancelación;
  - animales que pasean y frenan;
  - toques;
  - álbum (páginas, medalla, recarga, borrar, cuota llena);
  - vocabulario, retos futuros, datos y arte dentro de su caja;
  - **perfil ilustrado:**
    - no se mezcla con el clásico: fondo, sitios, props y figuras van juntos, y la partida usa las figuras de su perfil;
    - solo se elige si están todos sus sprites; si falta uno, se juega el clásico;
    - el arte está activo: manifest, datos y sprites, y `validar.js` comprueba que nada los sobrescribe;
    - sin solapes y fuera de los guías, los botones y la tarjeta, en pantalla, en 25 semillas;
    - cada objetivo se fotografía con un círculo tembloroso y las tolerancias de siempre;
    - los props se tocan sobre algo que se ve;
    - la receta: los másteres son los del inventario, el catálogo y el respaldo por código;
  - validación de sprites;
  - **guías:** los seis paquetes propios son válidos (los cachorros nuevos y los provisionales de nivel 3, los ilustrados de nivel 1, derechos «propio»), el alto y el apoyo de las ilustradas son los de la caja de su sprite, `GuiaAnimada` tiene la forma de la Guía de siempre, los sucesos son siempre positivos y también los recibe la Guía de siempre, y lo pedido mientras andan se hace al llegar.
- **`npm run e2e` (`test/e2e/circleandsnap.js`, 19 pruebas en Chromium):**
  - portada → mapa → cocina con toques;
  - la cocina entera con el ratón: seis fotos JPEG capturadas, fiesta, álbum, y el álbum sigue al **recargar** (IndexedDB);
  - fallo amable, repetir y círculo enorme;
  - **dos dedos a la vez** con toques reales (CDP): una foto;
  - sin sprites y sin efectos;
  - voces locales (o del sistema);
  - pestañas del álbum y tocar una foto dice su palabra;
  - **arte ilustrado activo** en los tres destinos, con las guías originales, los iconos y ninguna imagen rota;
  - **la foto recorta el fondo ilustrado** que se ve, no el clásico;
  - si falta un sprite, **ese destino juega el clásico entero**;
  - **vista girada** 180°: el mapa y el círculo;
  - una **foto pegada al borde**;
  - `?efectos=nada` sin aclarar la pantalla fuera del marco;
  - **guías del motor:** el cachorro azul y el naranja por defecto, y reaccionan al fallo (anima), la pista (señala) y el acierto (alegría);
  - **cambio de escenario:** entran andando con eventos `paso` y luego dan la bienvenida;
  - **respaldos:** `?guias=ilustradas` da el zorro y la liebre; si falta una pieza de un cachorro nuevo, ese hueco usa la ilustrada; sin cachorros nuevos ni ilustradas, **los provisionales articulados** (nivel 3) celebrando con los brazos arriba;
  - **paquetes privados de prueba** (servidos por la prueba con arte propio): por hueco (nivel 3), el contrato `personajes.json` (nivel 1), uno incompleto que se salta y `?privados=0`;
  - `?motor=0` y `?sprites=0` con los guías de siempre, y **liberar** deja la caché de imágenes vacía;
  - **rendimiento** con los dos guías, la escena ilustrada, efectos y un dedo dibujando (Chromium, no la Lenovo).
  - Comprueba la consola. Los 404 esperados no cuentan: el paquete privado o las voces sin generar.

## Pruebas pendientes en la mesa (Lenovo T24D)

No se ha validado nada en la mesa real: las pruebas en Chromium no sustituyen a la niña con el dedo. Queda por probar en la Lenovo:
- **Tamaño de los objetivos y comodidad de dibujar.** ¿Rodea bien los pequeños (la cuchara, el huevo, la rana)? ¿Las tolerancias de `config.js` (`trazo`) son generosas sin dejar pasar círculos enormes?
- **Comprensión oral:** ¿entiende las locuciones? ¿Las prefiere más lentas o con otra voz? ¿Hace falta el nivel 2?
- **Volumen:** música frente a voces, y la atenuación mientras se habla.
- **Toques sin querer:** la palma apoyada mientras dibuja, y si los botones están bien colocados.
- **Dos manos a la vez:** padre o madre e hija.
- Rendimiento a 60 fps con los efectos, y si `?efectos=poco` es más agradable. En Chromium de este equipo, con los dos guías del motor, la granja ilustrada, efectos y un dedo dibujando: 60 FPS y unos 0,03–0,06 ms por fotograma para los dos guías (`npm run e2e`). **No es la Lenovo.**
- **Guías animados:** ¿se entiende a qué señala el cachorro naranja (brazo y rastro de estrellitas)? ¿Se leen bien los dos cachorros sobre los fondos ilustrados? ¿Distrae la entrada andando o el «pensar»? ¿Los 9 s de `guiasBuscando` son pocos o muchos?
- **Arte ilustrado en la pantalla real:**
  - si los objetos pequeños se distinguen bien sobre los fondos pintados, que tienen más detalle que los clásicos: el huevo y la zanahoria en las baldas, el pollo junto a la cerca, la rana en la charca;
  - si el peso de los WebP (3,7 MB en total) carga rápido en la mesa.

## Evolución

- Retos de colores, tamaños, cantidades y posiciones: las frases y la comprobación ya están (`vocabulario.js`). Faltan variantes de objetos (colores) y misiones con `reto`.
- Destinos nuevos: Bedroom, Park, Beach, Supermarket, City, School, Birthday Party. Se añaden como datos y arte.
- Un modo libre que fotografíe cualquier cosa y diga su nombre.
- Más poses en los paquetes de personajes.
- Locuciones grabadas con permiso.
- Lupa o cámara física opcional (fase 2).
