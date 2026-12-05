# Arquitectura del motor de personajes

## Qué había y qué se reutiliza

| Pieza del repositorio | Qué hace | En el motor |
|---|---|---|
| `games/circleandsnap/js/personajes.js` (`CSPersonajes.Guia`) | Guías con poses (reposo, hablar, señalar, saludar, sorpresa, alegria, celebrar, parpadeo), saltos con aplastado, parpadeo, boca con el audio y cara procedural. Usa tres paquetes: los privados (`personajes.json`, imágenes completas), las guías ilustradas y los cachorros por capas. | **Se conservan** los mismos nombres de pose, el contrato de privados (`desdeContratoPrivado`, importador `privados`), la cara procedural (los mismos parámetros que `RIGS`) y la forma de la Guía (`games/circleandsnap/js/guias.js`). **Se amplía** con piezas articuladas, IK, muelles, clips por fotogramas clave, hojas y expresiones combinables. |
| `CSArte.RIGS` y `arte-personajes.js` | Las piezas y articulaciones de los cachorros provisionales. | Los paquetes de prueba (`cachorro-a`, `cachorro-b`) salen de ahí, pintados con el motor 2d de la fábrica (`assets/test-characters/`). |
| `public/lib/efectos.js` (`MesaEfectos`) | Partículas comunes. | La demo lanza estrellitas al saltar y confeti al aterrizar con los **eventos** del motor. El motor no depende de él. |
| `public/lib/sprites.js` (`MesaSprites`) | Carga por manifest y dibujo con caja. | **No** se usa en el motor: un paquete lleva su propio manifest y su caché con cuenta de usos (para liberar al cambiar de juego). El formato de caja (`[x0, y0, x1, y1]` alrededor del apoyo) es el mismo. |
| `tools/fabrica-sprites` (motor 2d, `procesar.a_webp`) | Pinta formas y pasa a WebP. | Pinta las piezas de prueba. |
| `test/e2e/navegador.js` | Playwright y el marco de pruebas. | Lo usan la prueba de la demo y las hojas horneadas. |
| `server.js` | Sirve `games/` y `public/lib/`. | Sirve también `experiments/` (la demo). |

## Diseño

- **`public/lib/personaje.js` (`MesaPersonaje`):** UMD, sin dependencias. El núcleo no usa el DOM (clips, poses, IK, muelles, capacidades y validación de nombres), así que se prueba en Node. El dibujo recibe un contexto de Canvas 2D con la transformación que tenga (vista escalada o girada), como `MesaEfectos`.
- **Unidades:** px del mundo y y hacia abajo; ángulos en grados en el sentido de las agujas del reloj (como Canvas). El apoyo (0, 0) va entre los pies.
- **Niveles y estrategia por animación** (`estrategia(P, anim)`): `rig` (piezas con fotogramas clave propios o el catálogo sobre su esqueleto), `hoja`, `pose` (una imagen propia más movimiento) y `procedural` (la imagen de reposo más movimiento). Prioridad: rig > hoja > pose > procedural. El juego no sabe cuál usa; `capacidades()` lo dice.
- **Catálogo** (`catalogo(caracter)`): clips por fotogramas clave para el esqueleto «bípedo» (raíz, torso, cabeza, brazos, piernas, cola y orejas). Los huesos que falten se ignoran.

  | Clip | Duración | Qué hace |
  |---|---|---|
  | reposo | 3 s, bucle | Respira, se balancea y parpadea. |
  | señalar | 1,2 s | Anticipación, extensión con rebote e IK hacia el objetivo, con inclinación. |
  | pensar | 2 s, bucle | Brazo a la barbilla, cabeza ladeada y mirada arriba. |
  | alegria | 1 s | Saltito con los brazos arriba. |
  | celebrar | 2 s | Anticipación, salto con estiramiento, brazos en V, aterrizaje con aplastado y baile de brazos; eventos `salta` y `aterriza`. |
  | animar | 1,5 s | Puño arriba dos veces, asintiendo. |
  | andar | 0,8 s, bucle | Ciclo con dos botes y brazos y piernas alternos; eventos `paso`. |
  | hablar | bucle | Lo que dure la frase. |
  | saludar, sorpresa | — | Las del juego. |

  **Personalidad:** el `caracter` del paquete escala las amplitudes (`energia`), el tiempo (`tempo`), el rebote y la ternura. El enérgico salta más alto y va más rápido que el tierno (probado).
- **Mezclas:** al cambiar de clip, la pose anterior se funde con la nueva en 0,18 s. Si estaba en el aire, durante lo que tardaría en bajar, así que no hay cortes (probado: ≤ 10 px por fotograma al cambiar).
- **Capas sobre la pose del clip:**
  - **IK de un hueso** para señalar con el brazo del lado del objetivo, con límites, anticipación y un poco de sobrepaso;
  - **mirada** (cabeza y pupilas);
  - **muelles** de seguimiento en orejas y cola (follow-through al girar o saltar).
- **Expresiones** (`EXPRESIONES`): neutra, alegre, emocionada, pensativa, sorprendida, animando, hablando y parpadeo.
  - Se combinan con cualquier clip **sin reiniciarlo**.
  - Encima van el parpadeo natural y la boca (la del audio, `p.boca`, o la que se mueve al `decir`).
  - Se dibujan por capas de imagen o procedurales. En el nivel 1 cambian de pose si el paquete lo dice; si no, no hacen nada y no fallan.
- **Eventos:** `fin`, `evento` (salta, aterriza, paso: para sincronizar sonidos o partículas) y `llega` (al acabar `moverA`).
- **Memoria:** una caché de imágenes con cuenta de usos. Dos personajes del mismo paquete comparten imágenes, y `liberar()` las suelta cuando nadie las usa (probado en Node y en Chromium).
- **Varios personajes:** cada uno con su estado. 12 a la vez cuestan 0,5 ms por fotograma en Chromium (ver la comparativa).

## API

```js
const p = await MesaPersonaje.cargar("paquetes/cachorro-a/manifest.json");   // o el objeto: cargar(manifest, { base })
p.x = 400; p.y = 900; p.escala = 1;
p.reproducir("celebrar");              // play("celebration")
p.señalar(1200, 500);                  // pointAt
p.mirar(800, 300);                     // lookAt (null: deja de mirar)
p.expresion("alegre");                 // setExpression("happy"); null: la del clip
p.decir("Find the apple!");            // say; p.boca = 0..1 desde el audio
await p.moverA(900, 950);              // moveTo (anda y vuelve a reposo)
p.velocidad = 1.2;                     // setAnimationSpeed
p.soporta("pensar"); p.animaciones(); p.expresiones();   // supports, getAvailableAnimations/Expressions
p.on("evento", ({ nombre }) => sonidos[nombre]?.());
p.actualizar(dt); p.dibujar(ctx, { huesos: false, articulaciones: false });
p.liberar();                           // dispose
```

## Cómo se añade…

- **Una animación al catálogo:** un `clip(...)` en `catalogo()` con sus pistas. O, para un solo personaje, `animaciones` en su manifest (o importada de OpenBone).
- **Un personaje:** un paquete y `cargar`. Si usa otros nombres de hueso, sus propias `animaciones`.
- **Una expresión:** una entrada en `EXPRESIONES` y, para la cara por capas, sus imágenes.

## En la plataforma

Ya lo usa Circle & Snap:
- `personaje.js` y `validar.js` están en `public/lib/` (`personaje.js` y `validar-personaje.js`, como `MesaPersonaje` y `MesaValidarPersonaje`) y entran en la tabla «Componentes reutilizables» del README raíz;
- el adaptador está en `games/circleandsnap/js/guias.js`, y los paquetes de los guías en `games/circleandsnap/personajes/`;
- las pruebas del motor siguen aquí y se ejecutan con `npm test` y `npm run e2e`; las del juego, en `test/circleandsnap.js` y `test/e2e/circleandsnap.js`.
