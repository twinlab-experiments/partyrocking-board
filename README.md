# PartyRocking Board

Una **mesa de juegos**: una pantalla táctil grande tumbada sobre la mesa, los jugadores sentados alrededor y **piezas físicas** (fichas, peones, selectores…) que se colocan encima de la pantalla. La pantalla reconoce qué pieza es, dónde está y hacia dónde mira, y el juego responde. Sin mandos, sin móviles, sin internet y sin cuentas.

Este documento es la **definición viva del proyecto**: qué queremos construir, qué decisiones hemos tomado y qué queda por decidir. Se actualiza a medida que avanza.

## Estado

**Fase 1: juegos con fichas en pantalla.** Los primeros juegos **no necesitan piezas físicas**. Se implementan y se prueban con **fichas dibujadas en la pantalla** que se tocan y se arrastran, con el ratón o con el dedo. Las piezas físicas llegan después (fase 2).

Para que ese cambio sea fácil, las fichas en pantalla se comportan como piezas: emiten los mismos sucesos `pieza:*` y salen en `mesa.piezas()`. Un juego escrito ahora debería pasar a funcionar con piezas reales sin reescribirse.

Ya está hecho:

- servidor local sin dependencias;
- SDK de la mesa (`mesa.js`), con **fichas en pantalla** (`fichas.js`) para arrastrar y soltar;
- cinco juegos: ✏️ **Paper Ball Physics**, 🐣 **Tiny Rescue**, 🍳 **Tiny Chefs**, 🚀 **Starship Arena** (el primero físico-digital, para piezas que se mueven sobre la pantalla) y 📷 **Circle & Snap** (inglés para peques: rodear y fotografiar); ver [Juegos](#juegos);
- piezas comunes para los juegos: gestor de niveles y progreso (`gestor-niveles.js`), sintetizador de sonido (`sonido.js`), sprites (`sprites.js` y la fábrica `tools/fabrica-sprites/`, también con un motor 2d sin Blender), efectos visuales (`efectos.js`), geometría de trazos (`geometria.js`) y personajes animados (`personaje.js`, con su validador); ver [Componentes reutilizables](#componentes-reutilizables);
- un juego de ejemplo (🏠 **Cada una a su casa**) que sirve de plantilla;
- menú principal;
- para la fase 2, ya preparado:
  - reconocimiento y seguimiento de piezas físicas de tres patas, con pruebas automáticas;
  - **piezas de dos contactos** (experimental, `parejas.js`): las que la Lenovo ve mientras se sujetan, con su eje, su rumbo, sus pérdidas y su recuperación;
  - simulador de piezas;
  - 🔍 **Detector de piezas**, con calibración.

Ver [Hoja de ruta](#hoja-de-ruta).

## Arrancar

Necesitas [Node.js](https://nodejs.org) 18 o superior. No hay que instalar nada más.

```bash
npm start        # http://localhost:8080/
npm test         # pruebas sin navegador (reconocimiento de piezas + servidor + los juegos)
npm run e2e      # pruebas de Tiny Chefs y Starship Arena en el navegador (necesita Playwright, ver test/e2e/navegador.js)
```

- **En tu ordenador:** abre `http://localhost:8080/` y juega con el ratón: un clic es un toque y arrastrar mueve las fichas. Es todo lo que hace falta en la fase 1.
- **En una pantalla táctil:** lo mismo, pero con los dedos. Varios jugadores pueden arrastrar fichas a la vez. Para la mesa, abre Chrome o Edge en modo kiosco (pantalla completa, sin barras y sin gestos del navegador):
  `chrome --kiosk --app=http://localhost:8080/ --overscroll-history-navigation=0 --disable-pinch`
- **Piezas físicas simuladas (fase 2):** `http://localhost:8080/?sim=1` o **F2** (ver [Simulador](#simulador-de-piezas)).

`PORT=3000 npm start` cambia el puerto. Por defecto el servidor solo escucha en `127.0.0.1`, porque la mesa es a la vez el servidor y la pantalla. `HOST=0.0.0.0` lo abre a la red local, por ejemplo para probar desde otro equipo.

## Juegos

| Juego | Jugadores | De qué va |
|---|---|---|
| ✏️ **Paper Ball Physics** | 1–4 | Lo que dibujas cobra vida: rampas, puentes, barreras y pesos con físicas reales (Matter.js) para meter una bola de papel en la papelera. Chinchetas para clavar dibujos, estrellas según los dibujos usados y una ayuda que aparece si te atascas. 15 niveles en 3 mundos (cuaderno, máquinas y noche) con trampolines, cintas, ventiladores, botones, compuertas y una papelera que se mueve, un modo libre sin objetivo, un duelo para dos jugadores enfrentados (cada uno en su mitad de la pantalla, orientada hacia él) y un editor de niveles. Varios jugadores pueden dibujar a la vez, cada uno con su cera, y la vista se gira 180° para el otro lado de la mesa. Detalles en [`games/paperball/README.md`](games/paperball/README.md). |
| 🐣 **Tiny Rescue** | 1–4 | Los tinis salen de casa y andan solos: hay que colocar piezas (puente, rampa, escalera, barrera, trampolín, ventilador, flecha, colchón, globo y portal) para llevarlos a la meta. 14 niveles con dificultad progresiva y varias soluciones, botones que abren puertas, cintas, charcos, erizos dormidos y tinis de colores que van cada uno a su casa, un modo cooperativo con un inventario a cada lado de la mesa, una carrera para dos con la pantalla partida (11 niveles, gana quien lleva antes sus tinis a casa en 3 rondas), un editor de niveles (se prueban, graban su solución y se juegan en «Mis niveles»), la vista que se gira 180°, inventario lateral con arrastrar y soltar, bayas para la tercera estrella, una línea de puntos que enseña por dónde irán y una mano que enseña en los primeros niveles. Pensado para piezas físicas: toda la entrada pasa por un gestor de piezas (`colocar`, `mover`, `rotar`, `quitar`) y ya escucha los sucesos `pieza:*` de la mesa. Detalles en [`games/tinyrescue/README.md`](games/tinyrescue/README.md). |
| 🍳 **Tiny Chefs** | 1–4 | Cocina cooperativa sin personajes que manejar: los comensales piden platos con dibujos y los jugadores tocan la cocina directamente. Se arrastran ingredientes de la despensa a las estaciones, se corta con toques, se bate y se remueve manteniendo pulsado, y la sartén, la olla, la parrilla y el horno cocinan solos (y se queman si se olvidan). Cuatro locales que cambian al subir de nivel (cocina casera, hamburguesería, pizzería y braserí, cada uno con sus estaciones y su aspecto) y un restaurante final, 16 recetas con extras, platos que vuelven sucios al fregadero, utensilios opcionales (cuchillo, batidor, espátula, cuchara, molinillo y esponja), 13 niveles que abren las estaciones poco a poco, una cocina libre sin prisas, un recetario en dibujos, hora punta y rachas, música por nivel, un editor de niveles, la vista que se gira 180°, un modo para los dos lados de la mesa, estrellas y cocina que se adaptan a cuántos cocinan y varias manos a la vez. Toda la entrada pasa por operaciones semánticas (`coger`, `soltar`, `tocar`, `empezarAccion`, `utensilio`) que ya escuchan también los utensilios físicos. Detalles en [`games/tinychefs/README.md`](games/tinychefs/README.md). |
| 🚀 **Starship Arena** | 1–2 | Acción espacial físico-digital: cada jugador gira (y mueve) su nave de juguete sobre la pantalla (o una ficha), que dispara sola. Los jugadores se sientan en los **lados estrechos** de la mesa, frente a frente. **⚔️ Duelo** (el modo de entrada): cada uno en su mitad del tablero, dispara a los meteoritos que se le acercan y a la nave rival, al mejor de 3 rondas; con un solo jugador, el rival es el ordenador. **Misiones** cooperativas: Hay que esquivar meteoritos que se parten y drones que persiguen, recoger energía, recargarse, evitar agujeros negros y proteger juntos el núcleo durante varias oleadas. 5 misiones, súper automático (ráfaga o escudo), bases que son hangar y taller, HUD hacia cada jugador, sprites de juguete y partículas que salen de fuera de las piezas, en una **estética neón** de arcade de los 80 (rejilla de luz que reacciona a naves, impactos y toques, estelas de luz, muro láser, haces y explosiones de neón). Funciona con fichas, piezas de **dos contactos** (experimental), de tres patas (tipo y orientación) y un contacto. Detalles en [`games/starshiparena/README.md`](games/starshiparena/README.md). |
| 📷 **Circle & Snap** | 1–2 | Juego educativo de inglés para peques (a partir de 4 años): dos guías piden «Find the apple!», la niña busca, **rodea con el dedo** (vale un círculo irregular o casi cerrado) y hace la foto: el trazo se convierte en marco, enfoque, obturador y destello local, sale la foto instantánea recortada de la escena real, se revela, se dice la palabra y vuela al **álbum** (persistente, con pegatinas; tocar una foto dice su nombre). Tres destinos de seis palabras (The Kitchen, The Farm y The Safari) con animales que pasean y props que reaccionan, sin tiempo ni vidas, pistas progresivas, fallos que nombran lo rodeado, dos niveles (con dibujo o solo escuchar), voces en cola con la música que baja, música original por destino, arte ilustrado de producción importado por la fábrica con su receta (escenas, portada, mapa, álbum, iconos, efectos de la foto y dos guías originales, un zorro y una liebre; sustituibles por recursos autorizados locales) y, de respaldo, el arte 2D plano del motor 2d (`?sprites=0`). Detalles en [`games/circleandsnap/README.md`](games/circleandsnap/README.md). |
| 🏠 **Cada una a su casa** | 1–4 | Ejemplo y plantilla de fichas en pantalla: lleva cada ficha a su casa. |
| 🔍 **Detector de piezas** | — | Herramienta para la fase 2: toques, piezas reconocidas y calibración. |

### 🚀 Starship Arena — diseño y referencias

**Estado: MVP cooperativo implementado** (ver [`games/starshiparena/README.md`](games/starshiparena/README.md)); las piezas físicas, **por validar en la Lenovo**. Lo que sigue es el diseño de partida y las referencias, que siguen valiendo para lo que falta. Arena espacial cenital de acción físico-digital. Cada jugador pilota una nave de juguete desplazándola y, cuando el reconocimiento lo permita, girándola sobre la mesa. Los disparos, escudos, estelas y peligros son digitales. La pieza es el protagonista y no un mando convencional.

#### Jugabilidad

- **Jugadores:** 1–2 en el MVP, explorar 3 tras probar el espacio de la pantalla de 24". Edad objetivo: 4 años en adelante, también para adultos. Partidas cortas (2–4 minutos como objetivo), sin lectura obligatoria.
- Cada jugador vincula su nave en una base junto a su borde. Se mueve libremente por la arena compartida; la dirección inicial del disparo sigue el último movimiento válido. Disparo automático en el modo infantil; giro físico y habilidad especial mediante un botón junto al borde cuando estén disponibles.
- El mundo está vivo: meteoritos móviles, enemigos que persiguen a las naves, agujeros negros, portales y estaciones de recarga. Los peligros tienen avisos anticipados y obligan a moverse. Recoger energía, esquivar, proteger al compañero y completar la misión.
- Los impactos reducen escudo o energía; nunca desplazan físicamente el juguete. Al agotar la energía, volver a la base para reaparecer según el modo. Los portales de jugadores físicos indican dónde trasladar la pieza. No incentivar golpes, choques físicos o movimientos bruscos entre manos.

| Modo | Objetivo |
|---|---|
| Cooperativo / supervivencia (MVP) | Resistir oleadas de enemigos y meteoritos, recoger energía y ganar juntos; también jugable en solitario. |
| Duelo | Dos jugadores compiten por puntos o rondas en la misma arena con peligros neutrales. |
| Campo de meteoritos | Esquivar obstáculos móviles de dificultad creciente. |
| Jefe espacial | Derrotar un enemigo grande con patrones de ataque anunciados y habilidades complementarias. |
| Escolta | Proteger un transporte digital que atraviesa la arena. |

| Nave | Habilidad |
|---|---|
| Interceptor | Disparo rápido. |
| Tanque espacial | Escudo que puede proteger al compañero. |
| Ingeniero | Reparación de aliados y torretas digitales. |
| Explorador | Recoge energía y utiliza portales. |
| Caza pesado | Disparo de mayor alcance y menor cadencia. |

Empezar con dos naves equivalentes. Las clases asimétricas llegan después: por ejemplo, un jugador protege al otro mientras este ataca al jefe.

#### Piezas físicas y adaptación al hardware

La Lenovo ThinkVision T24D-4t de 23,8" declara 120 Hz de imagen y 20 contactos. Las pruebas iniciales descritas en el proyecto muestran funcionamiento táctil con dedos y detección intermitente de dos contactos de una pieza experimental mientras se sujeta. No está validado el reconocimiento estable de tres patas, la orientación, los 20 contactos efectivos, la frecuencia de muestreo ni la detección pasiva. El juego no debe depender de detectar una pieza después de soltarla.

- Fichas en pantalla con `mesa.ficha()` para ratón y multitáctil; F2 para probar patrones físicos con el reconocedor existente.
- Prototipo de nave con base blanda conductora y acoplamiento a la mano. Si solo se detecta un contacto, adaptador experimental de `dedo:*` que vincula un puntero por zona inicial; no equivale a reconocer automáticamente el tipo. Orientar por el último desplazamiento válido y filtrar el ruido.
- Dos contactos definen un eje (no frente y atrás inequívocos); tres patas en triángulo escaleno permiten usar `catalogo.js` y `piezas.js` para tipo y orientación, cuando se valide físicamente.
- Pérdida breve: conservar posición y orientación durante la gracia del Seguidor (250 ms por defecto). Pérdida prolongada: detener disparos, mostrar reconexión, protección temporal limitada sin acumular puntos. Reasociar explícitamente si cambia el uid sin correspondencia inequívoca.
- Piezas redondeadas, ligeras, sin puntas metálicas ni componentes pequeños separables; bases blandas para proteger el cristal. Validar montaje y espacio de manos.

#### Arquitectura y desarrollo previsto

Seguir el [stack común](#stack-arquitectura-y-convenciones): JavaScript sin compilar, Canvas 2D con sprites low-poly 2.5D prerenderizados, sin dependencias nuevas ni servicios externos. Carpeta prevista `games/starshiparena/`, con `game.json`, `index.html`, `estilo.css`, `js/` y README propio cuando se implemente. Prefijo global `SA*`, depuración `window.starshiparena`, almacenamiento `starshiparena.*`.

- Reglas UMD sin DOM (`config.js`, `niveles.js`, `partida.js`), mundo lógico inicial 1920 × 1080, paso fijo 1/60 s y render con requestAnimationFrame; aprovechar refresco de imagen sin duplicar la velocidad de simulación. Colisiones sencillas, sin motor externo inicialmente.
- Adaptadores en `entrada.js`: fichas (`pieza:cogida`, `pieza:movida`, `pieza:soltada`), físicas (`pieza:puesta`, `pieza:movida`, `pieza:quitada`) y opción experimental de un contacto a las mismas operaciones semánticas (`vincularNave`, `moverNave`, `orientarNave`, `activarHabilidad`, `perderContacto`, `recuperarContacto`). Estado independiente por jugador.
- Reutilizar MesaGestorNiveles, MesaSonido, MesaSprites, fábrica Blender/Pillow y MesaEfectos. Sucesos de reglas para audio y partículas, fondo en caché, dibujo por código de respaldo, `?sprites=0` y `?efectos=poco|nada`. Botones con `mesa.alTocar`, HUD orientado hacia ambos bordes, giro de 180°.
- [x] MVP: arena para 1–2 jugadores, fichas arrastrables, disparo automático, drones, meteoritos, escudo, energía, recarga, agujero negro, oleadas, 5 misiones, final y reinicio.
- [x] Piezas de dos contactos (`public/lib/parejas.js`): reconocimiento por distancia en mm, eje, rumbo (180° resueltos por la base, la continuidad y el movimiento), pérdidas breves y de un contacto, sin intercambiar identidades; el Detector y el simulador las diagnostican. Modo experimental de un contacto. Naves de tres patas en el catálogo (tipo y orientación).
- [ ] Validación física en la Lenovo: medir la pieza de dos contactos, ajustar tolerancia y tiempos, dos naves a la vez, dedos y manos, tamaño y 120 Hz (lista en el README del juego, «Pruebas pendientes en la mesa»).
- [x] Duelo: un jugador en cada lado estrecho de la mesa, cada uno en su mitad; girar y disparar a los meteoritos y a la nave rival; rondas al mejor de 3; rival del ordenador si juega uno solo. Es el modo de entrada.
- [ ] Ampliación: jefes, clases complementarias elegibles, escolta y nuevos peligros.
- [x] Pulido: sprites propios con la fábrica, audio, progresión y estrellas, README y ASSETS.md propios. [ ] Editor de misiones.
- [x] Pruebas: `test/starshiparena.js` y `test/parejas.js` en `npm test`; e2e con ratón, dos dedos, piezas de dos contactos hechas con toques reales y F2. **El hardware no está validado por el simulador.**

#### Referencias visuales para el desarrollo (Claude Code)

**Dirección artística:** juguetes espaciales low-poly de colores vivos sobre una arena oscura y legible. Cámara ortográfica cenital, estética 2.5D, siluetas contundentes y redondeadas, partículas luminosas y sensación de maqueta interactiva. No copiar arte, personajes, marcas ni niveles de terceros. Las capturas son referencias externas; los packs CC0 son candidatos a recursos reutilizables con licencia registrada en ASSETS.md.

##### Láminas originales disponibles localmente

Estas tres imágenes forman parte del repositorio y se pueden consultar sin internet. Son bocetos originales de dirección artística, no capturas de los juegos comerciales ni sprites finales.

![Arena cooperativa con dos jugadores, HUD enfrentados y peligros dinámicos](ejemplos/starshiparena/01-arena-cooperativa.svg)

![Familias de naves y concepto de base física](ejemplos/starshiparena/02-familias-de-naves.svg)

![Objetos, peligros y efectos visuales](ejemplos/starshiparena/03-objetos-y-efectos.svg)

##### 1. Arena espacial, proyectiles y peligros — Asteroids: Recharged

[![Asteroids Recharged: meteoritos, proyectiles y espacio negativo](https://atari.com/cdn/shop/files/asteroids-recharged-screenshots-02.jpg?v=1657169070)](https://atari.com/products/asteroids-recharged)

Fuente: [Atari — Asteroids: Recharged](https://atari.com/products/asteroids-recharged). Tomar como referencia la claridad de los proyectiles, meteoritos y peligros móviles sobre un fondo oscuro; no reproducir su estética vectorial literalmente. Mantener el escenario despejado, con avisos de entrada de meteoritos y zonas de peligro antes de activarse.

##### 2. Color, escudos y efectos cooperativos — Lovers in a Dangerous Spacetime

[![Lovers in a Dangerous Spacetime: escudos y disparos de colores](https://cdn.akamai.steamstatic.com/steam/apps/252110/ss_2c9c01c79209fa70ffbbd8f8d67690d36f3427bf.1920x1080.jpg?t=1646189638)](https://store.steampowered.com/app/252110/Lovers_in_a_Dangerous_Spacetime/)

Fuente: [galería oficial en Steam](https://store.steampowered.com/app/252110/Lovers_in_a_Dangerous_Spacetime/). Inspiración para escudos, destellos, código cromático, enemigos expresivos y cooperación. No copiar la nave circular ni su interfaz de estaciones: cada jugador controla su propia nave física.

##### 3. Naves low-poly y modelos base — Kenney

| Nave compacta | Nave de minería |
|---|---|
| [![Spacecraft Speeder](https://static.poly.pizza/c5f96da5-4aeb-4519-9016-113849f77d80.jpg)](https://poly.pizza/m/PbD0M5Y6pS) | [![Mining Spacecraft](https://static.poly.pizza/8c95e61a-e02c-4f78-9949-9d51afb70845.jpg)](https://poly.pizza/m/wJQEGUHttY) |

Modelos de Kenney, vistas previas en Poly Pizza. Referencia para crear siluetas claramente diferentes, cabinas grandes, alas robustas y propulsores visibles. Preferir [Space Kit de Kenney (CC0)](https://kenney.nl/assets/space-kit) como fuente de modelos; adaptar colores y renderizar con la fábrica Blender/Pillow del repositorio. Para la pieza física, rediseñar puntas y salientes, usar una base estable y validar su geometría de contactos antes de fabricar.

##### 4. Inventario de sprites y feedback — Kenney Space Shooter

[![Kenney Space Shooter: hoja de sprites](https://georgebrackpool.github.io/Space-Tracer-Website/images/kenney-spritesheet.png)](https://kenney.nl/assets/space-shooter-remastered)

La hoja es una referencia del repertorio visual (naves, meteoritos, disparos, escudos, recogibles e iconos). Descargar recursos desde [Space Shooter Remastered (CC0)](https://kenney.nl/assets/space-shooter-remastered) o [Space Shooter Extension (CC0)](https://kenney.nl/assets/space-shooter-extension), no extraer los sprites de la captura. El aspecto final debe ser coherente con los sprites 2.5D de PartyRocking.

##### 5. Referencias complementarias

- [Board.fun — catálogo de juegos](https://board.fun/pages/games): interacción tangible sobre una pantalla compartida; consultar sus vídeos e imágenes para observar cómo las manos y piezas ocupan la mesa.
- [Boomerang Fu](https://www.boomerangfu.com/): arenas compactas, peligros dinámicos y lectura instantánea de partidas locales.
- [Kenney Planets (CC0)](https://kenney.nl/assets/planets), [Skyboxes Space (CC0)](https://kenney.nl/assets/skyboxes-space) y [Modular Space Kit (CC0)](https://kenney.nl/assets/modular-space-kit): fondos, planetas y estaciones espaciales; reducir contraste del decorado para no confundirlo con peligros activos.

##### Guía concreta de composición para Claude Code

- Arena compartida horizontal 16:9, fondo azul noche (#10182E), estrellas discretas, nebulosas de bajo contraste, sin cámara que siga a un solo jugador.
- Jugador 1 cian (#39D6FF), jugador 2 naranja (#FFAD54); distinguir también por formas e iconos. Enemigos violetas/magenta, energía verde, peligros con anillo ámbar y patrón reconocible. No depender solo del color.
- Dos bases de salida en bordes opuestos, indicadores de escudo y habilidad orientados hacia cada jugador, objetivo común en el centro o duplicado. HUD fuera del área de desplazamiento principal.
- La nave física tapa su centro: dibujar halo, escudo, marcas de dirección, estela y proyectiles **fuera de su silueta**, a escala calibrada en mm. En modo ficha virtual mostrar el sprite completo. No duplicar visualmente el juguete real.
- Meteoritos facetados con variantes de tamaño, drones con siluetas amistosas, agujero negro con anillos concéntricos, estaciones con halo de recarga, señales anticipadas de impacto. Explosiones digitales de chispas y estrellas, sin violencia gráfica.
- Inventario inicial: dos naves (capas teñibles), tres meteoritos, un dron enemigo, proyectil, escudo, energía, estación de recarga, fondo, iconos y partículas. Crear con la fábrica común, con fallback Canvas y manifest; documentar fuentes/licencias en ASSETS.md.
- Antes de pulir arte, construir una escena de prueba con dos naves en movimiento y peligros visibles. Revisar a tamaño real en la Lenovo, desde los dos lados de la mesa y con las piezas tapando parte de la pantalla.

**Nota:** las capturas comerciales se enlazan desde sus fuentes externas; las tres láminas SVG originales sí están almacenadas localmente. Todas son material de inspiración y no assets del juego. Claude Code puede consultar los enlaces originales; el juego final debe funcionar sin internet y usar recursos locales de licencia compatible o arte propio.

### 📷 Circle & Snap — My Little Photo Album

Juego educativo de inglés para una niña de cinco años: Bluey y Bingo como referencia reconocible del prototipo familiar guían la exploración de cocina, granja y safari. Escuchar «Find the apple!», rodear el objeto con el dedo, efecto fotográfico y añadir la captura al álbum. Sin presión de tiempo, con ayudas, voces diferenciadas y música instrumental. Prioridad: fidelidad de arte 2D cuando existan derechos, animaciones por poses/fotogramas, efectos de fotografía y celebración, audio claro. Reutilizar geometría de Paper Ball, sprites y fábrica común (adaptación 2D/Pillow), MesaEfectos y MesaSonido. MVP sin piezas físicas; cooperación y cantidades después.

- [Diseño completo y criterios de implementación](ejemplos/circleandsnap/DISENO.md).
- [Referencias visuales, voces, música y descarga local](ejemplos/circleandsnap/README.md).
- [Evaluación de los cuatro PDF oficiales y guía para Claude Code](ejemplos/circleandsnap/recursos-graficos/README.md): referencias visuales; no son recursos del juego ni se incluyen en el repositorio.
- [Boceto original de cocina y captura](ejemplos/circleandsnap/01-cocina-y-captura.svg).
- [Paquete de producción gráfica e inventario](ejemplos/circleandsnap/produccion/README.md): originales Warm Cartoon 2D para Kitchen, interfaz, Farm y Safari. Son los másteres de la fábrica: su receta (`tools/fabrica-sprites/juegos/circleandsnap/receta.json`) los recorta, los limpia y los encaja como sprites del perfil ilustrado; el juego nunca carga las hojas maestras.

![Flujo de Circle & Snap](ejemplos/circleandsnap/01-cocina-y-captura.svg)

Estado: **jugable** (los tres destinos, el mapa, el álbum, las voces, la música y la foto; ver [`games/circleandsnap/README.md`](games/circleandsnap/README.md)).
- **Arte ilustrado integrado:** portada, mapa, álbum, iconos, efectos de la foto y las tres escenas con su perfil ilustrado. Su fondo, sus sitios, sus props y sus figuras van juntos, y el perfil clásico de dibujo por código queda de respaldo, sin mezclarse.
- **Guías:** dos cachorros originales articulados, uno azul y otro naranja (el zorro y la liebre ilustrados, con `?guias=ilustradas` o de respaldo). Los personajes autorizados se ponen en `games/circleandsnap/assets/privados/` (fuera de Git) y el juego los usa sin tocar código.
- **Contenido:** el repositorio solo contiene arte, música y sonidos del proyecto. Las locuciones se generan en cada equipo con `tools/locuciones/` (también fuera de Git).
- **Pendiente:** probarlo en la Lenovo con la niña.

## Inspiración y diferencias

La idea se inspira en [Board](https://board.fun), una consola de mesa con una pantalla táctil de 24" que reconoce piezas físicas con marcas conductoras en la base. **PartyRocking Board es un diseño propio:** no copia su nombre, su arte, sus piezas, sus juegos ni su aspecto. Tomamos la idea del género (juego cara a cara alrededor de una pantalla compartida, con piezas que se pueden coger) y la construimos con hardware corriente y tecnología web.

Es el proyecto hermano de [partyrocking-web](https://github.com/twinlab-experiments/partyrocking-web) y comparte su filosofía: todo local, JavaScript sin compilar ni frameworks, textos en español y una plataforma con varios juegos y un menú. Cambia la forma de jugar:

| | partyrocking-web | partyrocking-board |
|---|---|---|
| Pantalla | Tele u ordenador, en vertical, que todos miran de frente | Pantalla táctil **tumbada**, con jugadores a todos los lados |
| Entrada | Móviles como mandos (WebSocket) | Fichas y dedos sobre la propia pantalla. Más adelante, **piezas físicas** |
| Servidor | Relé de salas entre pantalla y móviles | Solo sirve ficheros: todo pasa en el navegador de la mesa |
| Información secreta | Fácil: va al móvil de cada uno | Difícil: todo está a la vista (ver [Preguntas abiertas](#preguntas-abiertas)) |
| Unirse | QR + código de 4 cifras | Sentarse a la mesa |

## Fichas en pantalla (fase 1)

Las fichas son elementos dibujados en la pantalla que se cogen y se arrastran con el dedo o el ratón (`public/lib/fichas.js`). Cada ficha sigue su propio dedo, así que **varios jugadores pueden mover fichas a la vez**.

```js
const f = mesa.ficha({
  tipo: "ficha-roja",      // si es del catálogo, toma su nombre, color y tamaño
  x: 300, y: 200,          // px, el centro
  contenido: "★",          // texto o un Element que se dibuja dentro (opcional)
  tamano: 40,              // mm de diámetro (opcional)
  girable: true,           // se gira con la rueda del ratón (opcional)
  arrastrable: true,       // false: solo se puede tocar (opcional)
  datos: { jugador: 1 },   // lo que quiera guardar el juego (opcional)
});
f.mover(x, y, angulo);     // colocarla por código
f.quitar();                // retirarla
```

Sucesos que provoca el jugador; lo que hace el juego por código no emite nada:

| Suceso | Cuándo |
|---|---|
| `pieza:cogida` | Al poner el dedo encima o pulsar con el ratón. |
| `pieza:movida` | Mientras se arrastra o se gira. |
| `pieza:tocada` | Al soltarla sin haberla movido: un toque o un clic. |
| `pieza:soltada` | Al soltarla. Siempre llega después de `cogida`, así que van en pareja. **Es el suceso para "jugada hecha".** |

Los sucesos traen la misma forma que una pieza física (`uid`, `tipo`, `x`, `y`, `angulo`…), con `origen: "pantalla"` y además `ficha`, la propia ficha, para poder llamar a `mover()`.

**Diseña como si fueran físicas.** En la fase 2 las fichas serán piezas de verdad y el juego no podrá moverlas: solo podrá pedir a los jugadores que lo hagan. Por eso, usa `mover()` y `quitar()` con cabeza (para colocar al empezar, encajar en una casilla o devolver una ficha tras un movimiento no válido) y no como parte esencial de la mecánica. Si un juego necesita mover fichas solo, márcalo en las [Preguntas abiertas](#preguntas-abiertas).

## Hardware

**En la fase 1** basta un ordenador con ratón, o cualquier pantalla táctil con Chrome o Edge.

**Para piezas físicas (fase 2):** una pantalla táctil capacitiva multitáctil conectada a un ordenador con Chrome o Edge. También sirve un portátil táctil, aunque se queda pequeño.

**La mesa objetivo:**

- **Pantalla:** táctil capacitiva (PCAP) de 24" a 32", con el mayor número posible de **puntos de toque simultáneos**. Cada pieza ocupa 3 puntos: con 10 puntos caben 3 piezas, y con 20, 6 piezas más algún dedo. Esto es lo que más limita los juegos.
- **Ordenador:** un mini PC (o un todo en uno táctil) con Windows o Linux y Chrome en modo kiosco que arranque solo al encender.
- **Montaje:** la pantalla horizontal, sobre una base estable, con un marco ancho para apoyar las manos sin tocar el cristal. Altavoces integrados o externos.

> ⚠️ Aún no hemos probado ninguna pantalla concreta. Antes de comprar, hay que comprobar con el Detector cuántos puntos reconoce de verdad y cómo se porta con piezas pasivas (ver [Riesgos](#riesgos-del-hardware)).

## Piezas físicas (fase 2)

Todo lo de esta sección ya está programado y probado, pero **no hace falta en la fase 1**. Está listo para cuando haya pantalla y piezas.

### Cómo se reconocen

Cada pieza lleva en la base **tres patas conductoras** que tocan la pantalla y forman un **triángulo escaleno** (tres lados distintos):

- el **tamaño** del triángulo (sus tres lados, en mm) dice **qué pieza es**;
- su **forma**, como no es simétrico, dice **hacia dónde mira**. El frente es la pata opuesta al lado más corto.

Así, la pantalla ve tres toques a la vez, y `piezas.js` busca entre todos los toques los tríos que encajan con alguna pieza del catálogo. Calcula su posición (el centro del triángulo) y su ángulo, y deja el resto de toques como dedos.

```
           A  ← frente (pata opuesta al lado corto)
          / \
       b /   \ c         lados a < b < c, en mm
        /     \          a, b, c identifican la pieza
       C ───── B
           a
```

Como todo se mide en milímetros, la pantalla tiene que estar **calibrada**: hay que saber cuántos mm mide cada píxel. Eso se hace en el Detector (ver [Calibración](#calibración)).

### Piezas de dos contactos (experimental)

Las pruebas en la Lenovo T24D-4t muestran que una pieza con dos patas conductoras se ve **mientras se sujeta** (la mano cierra el circuito), a ratos con un solo contacto, y desaparece al soltarla. Para ellas está `public/lib/parejas.js` (`MesaParejas`, sin DOM, `test/parejas.js`), que el Seguidor usa con los toques que no son de una pieza de tres patas (`new Mesa({ parejas: true })`):

- **Qué es una pieza:** dos toques a la distancia de un tipo (30 mm ± 3 por defecto) que la mantienen 100 ms. La distancia, la tolerancia y si los contactos van a lo largo o de ala a ala se ajustan en el Detector («Usar medida») y se guardan en `localStorage` («mesa.parejas»). Si dos «contactos» se separan después más del doble de la tolerancia, eran dedos: la pieza se rompe.
- **Pose:** centro, eje (0–180°), **rumbo** (0–360°) y velocidad.
- **Los 180°:** dos contactos no dicen cuál es el frente. El rumbo sigue la **continuidad** (el sentido más cercano al anterior). Al ponerla, lo fija el juego (`mesa.fijarRumbo(uid, grados)`, p. ej. hacia la arena desde su base). Tras una pérdida larga queda `dudoso` y lo corrige la **dirección del movimiento**. `mesa.voltear(uid)` le da la vuelta.
- **Pérdidas:**
  - con un solo contacto, se sigue con él (`parcial`), y el otro se reengancha al volver;
  - sin ninguno, la pieza queda `perdida` con su última pose y vuelve con el **mismo uid** si reaparece cerca (con un contacto basta si ha sido breve);
  - tras 4 s, se da por quitada.
- **Sin intercambiar identidades:** al recuperar, se reparte primero lo más cercano.
- **Para el juego:** las zonas de salida (de quién es cada pieza) y qué hacer con las pérdidas largas los decide el juego (ver Starship Arena).

Sucesos: `pieza:puesta`, `pieza:movida`, `pieza:perdida`, `pieza:recuperada` y `pieza:quitada` (con `rota: true` si eran dedos). La pieza lleva `puntos: 2`, `eje`, `velocidad`, `parcial`, `dudoso` y `contactos`.

### Catálogo

Las piezas que la mesa conoce están en `public/lib/catalogo.js`:

| id | Nombre | Lados (mm) |
|---|---|---|
| `ficha-roja` | Ficha roja | 16 · 22 · 28 |
| `ficha-azul` | Ficha azul | 16 · 27 · 34 |
| `ficha-verde` | Ficha verde | 21 · 26 · 36 |
| `ficha-amarilla` | Ficha amarilla | 21 · 31 · 40 |
| `comodin` | Comodín | 26 · 32 · 44 |

Se pueden poner **varias piezas del mismo tipo** a la vez (por ejemplo, dos fichas rojas): cada una recibe su propio `uid`.

Reglas para añadir piezas (`npm test` las comprueba):
- lados entre **15 y 45 mm**: más cerca de unos 12 mm, la pantalla junta dos toques en uno;
- los tres lados de una pieza deben diferir **al menos 3 mm** entre sí, o no se sabría hacia dónde mira;
- dos piezas distintas deben diferir **al menos 4 mm** en algún lado (2 × la tolerancia de 2 mm).

Con estas reglas caben unas 15 o 20 piezas distintas. Si hacen falta más, ver [Preguntas abiertas](#preguntas-abiertas).

### Cómo fabricarlas (por probar)

La idea de partida, todavía sin probar:

1. **Cuerpo** impreso en 3D (o de madera) con la forma de la pieza y una base de unos 50 mm.
2. **Tres patas** de unos 6 a 8 mm de diámetro, de filamento conductor, de silicona conductora o de goma forrada con cinta de cobre, colocadas en el triángulo de su tipo.
3. **Unidas eléctricamente** entre sí y con la parte de arriba de la pieza (por ejemplo, con una cinta de cobre interior hasta una tapa metálica). Al tocar la pieza con la mano, la pantalla detecta las patas.

Más adelante habrá un generador de plantillas (SVG o STL) que saque de `catalogo.js` la posición exacta de las patas de cada pieza.

### Riesgos del hardware

- **Piezas sin tocar:** las pantallas capacitivas detectan los toques por el acoplamiento con el cuerpo. Una pieza pasiva puede dejar de detectarse cuando nadie la toca, o tardar en detectarse. Es el **primer experimento** que hay que hacer. Posibles salidas: patas más grandes, piezas con más masa metálica, pantallas que admitan objetos pasivos o guantes (algunas tienen "glove mode"), o juegos donde la pieza solo importe mientras se mueve.
- **Puntos de toque:** muchas pantallas baratas se quedan en 10 puntos (3 piezas). Hay que elegir pantalla pensando en esto.
- **Filtros del sistema:** Windows puede tratar tres toques juntos como un gesto o mostrar animaciones de toque. Hay que desactivarlo en la configuración de entrada táctil y probarlo.

El software ya tolera parte de esto: una pieza puede perder contacto 250 ms sin darse por quitada, y las patas que quedan sueltas nunca se confunden con dedos. Los juegos pueden ampliar esa tolerancia.

## Arquitectura

```
 fase 1:  ratón / dedo ──► fichas.js (fichas en pantalla) ───────────────────┐
                                                                            ▼
 fase 2:  pantalla táctil ──► Pointer Events ──► mesa.js ──► Seguidor ──► sucesos pieza:* y dedo:*
          simulador (F2) ──── toques virtuales ──┘   (piezas.js + catalogo.js)   │
                                                                                 ▼
                                                            juego (games/<id>/index.html)
 server.js: solo sirve los ficheros y GET /api/games
```

- **`server.js`**: un servidor HTTP sin dependencias. Sirve `public/` y `games/`, y responde a `GET /api/games` con la lista de juegos. `/` lleva al menú. **No sabe nada de piezas ni de juegos.**
- **`public/lib/piezas.js`** (`MesaPiezas`, sin DOM, funciona en navegador y en Node):
  - `reconocer(toques, plantillas)` busca piezas en un instante dado;
  - `Seguidor` las sigue en el tiempo y produce sucesos.

  Resuelve lo que hace la pantalla real: las patas no llegan a la vez al apoyar la pieza, a veces una pata parpadea y un dedo puede ser la primera pata de una pieza.
- **`public/lib/catalogo.js`** (`MesaCatalogo`): las piezas que existen.
- **`public/lib/mesa.js`** (`Mesa`): el SDK que cargan todas las páginas. Recoge los toques, alimenta al Seguidor, reparte los sucesos y añade el simulador, la calibración, el botón ⌂ para volver al menú y `alTocar()` para los botones.
- **`public/lib/fichas.js`** (`MesaFicha`): las fichas en pantalla de la fase 1. Se crean con `mesa.ficha()`. Los toques sobre una ficha (`data-ficha`) los gestiona ella y no cuentan como dedos de la mesa.
- **`public/lib/parejas.js`** (`MesaParejas`, sin DOM): las piezas de dos contactos (experimental): reconocimiento por distancia, eje, rumbo, pérdidas y recuperación. Lo usa el Seguidor si la mesa se crea con `parejas: true` (Starship Arena y el Detector).
- **`public/lib/simulador.js`**: las piezas virtuales con el ratón. Generan sus tres toques en la posición exacta de sus patas, así que pasan por el mismo reconocedor que las reales.
- **`public/lib/mesa.css`**: los estilos comunes (pantalla completa, sin selección, sin zoom ni scroll con los dedos).
- **`public/lib/gestor-niveles.js`** (`MesaGestorNiveles`, sin DOM): orden, desbloqueo y mejores estrellas de los niveles de un juego, guardados en `localStorage` con la clave de cada juego. Lo usan Tiny Rescue y Tiny Chefs.
- **`public/lib/sprites.js`** (`MesaSprites`): las imágenes de un juego, del `manifest.json` de su carpeta `assets/` (WebP o PNG, que los juegos piden siempre por su nombre `.png`), decodificadas antes de usarse, con `?sprites=0` para verlas apagadas, `enRect` para las hechas con el encuadre de un rectángulo del escenario, `enCaja` para las que cubren un trozo del mundo alrededor de su punto de apoyo, `patron` para las texturas que se repiten y `tenida` para las capas en gris que se tiñen de un color. Si una imagen no está, cada juego usa su dibujo por código. Las genera la **fábrica de sprites** (`tools/fabrica-sprites/`: Blender sin ventana y Pillow, con un núcleo común y un módulo por juego). La usan Tiny Chefs, Tiny Rescue y Paper Ball.
- **`public/lib/sonido.js`** (`MesaSonido`): sintetizador con WebAudio (tonos, ruido filtrado, tiempo mínimo entre repeticiones, silencio guardado y una musiquilla pentatónica que se puede cambiar sobre la marcha con `musica({base, escala, paso…})`). Cada juego lo extiende con sus efectos. Lo usan Tiny Rescue y Tiny Chefs.
- **`public/lib/efectos.js`** (`MesaEfectos`, sin DOM): partículas y efectos visuales (fuego, humo, vapor, ascuas, chispas, purpurina, confeti, polvo, gotas, virutas, estelas, ondas, destellos), sin dependencias y sin efectos secundarios: el juego le dice cuándo avanzar y dónde dibujar. Lo usan los tres juegos.
- **`games/<id>/`**: un juego, formado por `index.html` y `game.json`. El servidor lista solo cualquier carpeta que tenga `index.html`.
- **`games/_menu/`**: el menú principal. Las carpetas que empiezan por `_` no salen en la lista.

## Principios de diseño

1. **La mesa no tiene "arriba".** Los jugadores se sientan alrededor. Lo que tenga que leer un jugador se orienta hacia su lado, y lo común va duplicado o centrado (mira el título del menú, que sale para los dos lados). Los juegos deben pensar en **zonas por jugador** junto a cada borde.
2. **Las piezas son la entrada principal; los dedos, la secundaria.** Un juego debería poder jugarse moviendo piezas (en la fase 1, fichas en pantalla), y usar los dedos para botones y gestos sencillos.
3. **Para botones, `mesa.alTocar()` en vez de `click`.** Funciona igual con un clic de ratón o con el dedo, y cuando lleguen las piezas físicas no se disparará con sus patas, que también generan clics. Para lo demás, usa los sucesos `dedo:*` y `pieza:*`.
4. **Escucha sucesos, no toques.** Los juegos reaccionan a los sucesos `pieza:*`, que funcionan igual con fichas en pantalla y con piezas físicas, y no a los Pointer Events en bruto. Los juegos con gestos propios (arrastrar piezas a un mundo, cocinar) usan un adaptador de Pointer Events que traduce los toques a sus operaciones, y otro adaptador para las piezas físicas que llama a las mismas (ver [Stack, arquitectura y convenciones](#stack-arquitectura-y-convenciones)).
5. **Todo local.** Sin internet, sin cuentas y sin recursos de CDN. Si un juego necesita sonido, imágenes o una librería, van en su carpeta. Por ejemplo, Paper Ball Physics trae Matter.js en `games/paperball/vendor/`.
6. **Diseños propios.** Los juegos pueden inspirarse en géneros conocidos, pero no copian nombres, arte, personajes ni niveles de juegos existentes.

## Stack, arquitectura y convenciones

Las decisiones que comparten la plataforma y los juegos. Si una cambia, se actualiza aquí.

### Stack

| | Qué se usa | Por qué |
|---|---|---|
| Lenguaje | **JavaScript sin compilar** (ES2020+), sin TypeScript ni bundler | Se abre el fichero y se edita: sin paso de compilación, sin `node_modules` y sin configuración. |
| Dependencias | **Ninguna** (`package.json` sin `dependencies`) | La mesa funciona sin internet y sin instalar nada. Si hace falta una librería, se copia en `games/<id>/vendor/` (Matter.js en Paper Ball). |
| Servidor | `server.js` con Node 18+ y solo módulos de Node | Sirve ficheros y la lista de juegos. Nada más. |
| Gráficos | **Canvas 2D** (dibujos por código) + HTML/CSS para la interfaz | Sin motor de juegos: ni Phaser, ni Pixi, ni Three.js. Los juegos son 2D o 2.5D y el Canvas basta para 60 fps. Los gráficos se pueden cambiar por imágenes sin tocar la lógica. Los sprites 3D prerenderizados los hace la fábrica común (`tools/fabrica-sprites/`, Blender y Pillow fuera del navegador) y los carga `public/lib/sprites.js`; si falta alguno, se vuelve al dibujo por código. Ahora los usan Tiny Chefs, Tiny Rescue y Paper Ball. Las partículas y los efectos (fuego, humo, purpurina…) son del módulo propio `public/lib/efectos.js`: sin motor de partículas externo. |
| Físicas | Solo donde hacen falta: **Matter.js** en Paper Ball | Tiny Rescue tiene sus propias colisiones sencillas y Tiny Chefs no necesita físicas (zonas, estados y temporizadores). |
| Entrada | **Pointer Events** (ratón, dedos y lápiz, varios a la vez) a través de `mesa.js` | Un mismo código para ratón y pantalla táctil, con un `pointerId` por dedo. |
| Sonido | **WebAudio sintetizado** (`public/lib/sonido.js`), sin ficheros de audio | Todo local y ligero. |
| Datos guardados | `localStorage`, con la clave de cada juego (`paperball.*`, `tinyrescue.*`, `tinychefs.*`, `mesa.*`) | Sin cuentas ni servidor de datos. |
| Pruebas | `node test/*.js` con `assert` (sin frameworks) y, opcional, **Playwright** para el navegador (`npm run e2e`) | Las reglas se prueban sin pantalla. Playwright no es una dependencia: se usa si está instalado. |

### Arquitectura de un juego

Todos los juegos siguen las mismas capas. Las de arriba no saben nada de pantallas y se prueban en Node; las de abajo son las únicas que tocan el DOM:

```
 datos y reglas (UMD, sin DOM, probados en Node)
   config.js · niveles.js · gestor de niveles · reglas del juego (física, tinis, cocina…)
          ▲ operaciones (colocar, mover, coger, soltar, tocar…)        │ sucesos (on/emitir)
          │                                                             ▼
 entrada (adaptadores)                       escena (Canvas 2D)        efectos (sonido, partículas)
   ratón y dedos (Pointer Events)              fondo en caché            interfaz (HTML + mesa.alTocar)
   piezas físicas (sucesos pieza:*)            + lo que cambia
          └──────────────── juego.js: une las piezas, bucle a paso fijo, escala y giro ────────────────┘
```

- **Las reglas no dependen de la entrada.** Todo cambio pasa por unas pocas operaciones (el *gestor de piezas* de Tiny Rescue, las *operaciones semánticas* de la cocina de Tiny Chefs, las de la partida en Paper Ball). Ratón, dedos y piezas físicas son adaptadores distintos que llaman a las mismas operaciones; así la fase 2 no obliga a reescribir los juegos.
- **Sucesos hacia fuera.** Las reglas emiten sucesos (`on("transformado")`, `on("tini")`, `on("impacto")`…) y los efectos deciden cómo se ven y cómo suenan. La lógica nunca llama al sonido ni al Canvas.
- **Bucle a paso fijo** de 1/60 s para la simulación (igual en el navegador y en las pruebas) y dibujo con `requestAnimationFrame`.
- **Mundo lógico fijo.** Cada juego trabaja en su propio sistema de coordenadas (1920 × 1080 en Paper Ball y Tiny Chefs, 1600 × 1000 en Tiny Rescue) y se escala a la pantalla. Lo que se guarda (niveles, soluciones) no depende del tamaño de la pantalla.

### Convenciones generales

- **Idioma:** español en la interfaz, los comentarios, los nombres (variables, funciones, ficheros, sucesos) y los mensajes de commit. Los nombres de patrones conocidos (Level Manager, Input Adapter…) se citan en inglés en los comentarios para que se reconozcan.
- **Módulos UMD** para todo lo que no toca el DOM: el mismo fichero vale con `<script>` (deja un global) y con `require` en Node. Sin `import`/`export`: así funciona abriendo el HTML tal cual.
- **Globales con prefijo** por juego o plataforma: `Mesa*` (plataforma: `Mesa`, `MesaFicha`, `MesaGestorNiveles`, `MesaSonido`), `PB*` (Paper Ball), `TR*` (Tiny Rescue), `TC*` (Tiny Chefs). Para depurar y para las pruebas en el navegador, cada juego deja su estado en `window.paperball`, `window.tinyrescue` o `window.tinychefs`.
- **Unidades:** px de CSS para la pantalla, mm para la geometría de las piezas, unidades del mundo de cada juego para el juego, segundos para los tiempos y grados para los ángulos (en el sentido de las agujas del reloj, 0 hacia arriba).
- **Botones con `mesa.alTocar`**, nunca con `click` (las patas de las piezas físicas también hacen clic). Toques, arrastres y piezas: con sucesos `pieza:*`/`dedo:*` o, en los juegos con gestos propios, con un adaptador de Pointer Events que tiene en cuenta `pointerId` (un gesto por dedo, nunca una variable global de «lo que se arrastra»).
- **Sin gestos del navegador:** `touch-action: none`, sin selección ni menú contextual (`mesa.css`). Nada de scroll en la mesa: todo tiene que caber.
- **La mesa no tiene "arriba":** cada juego ofrece girar la vista 180° (y, si se juega por los dos lados a la vez, textos para cada lado: duelo, carrera, modo «dos lados»).
- **Todo local:** sin CDN, sin fuentes externas, sin peticiones a internet.
- **Diseños propios:** se toma la idea de un género, nunca nombres, arte, personajes ni niveles de otros juegos. Las imágenes que sirvieron de referencia se guardan en `ejemplos/` con su explicación.
- **Documentación viva:** este README define el proyecto y cada juego tiene el suyo (`games/<id>/README.md`) con cómo se juega, su arquitectura, cómo añadir cosas y lo pendiente. Se actualizan en el mismo cambio que el código. `CLAUDE.md` resume lo necesario para seguir desarrollando.
- **Pruebas:** toda regla nueva lleva su prueba en `test/<juego>.js`. `npm test` tiene que pasar entero antes de cada commit. Los cambios de interfaz de Tiny Chefs se comprueban también con `npm run e2e`.
- **Git:** commits en español, con un título que diga qué cambia y una lista de los cambios. Nada de capturas ni ficheros temporales en el repositorio (`capturas/` está en `.gitignore`).

### Convenciones de los juegos

Comunes a los tres juegos:

| | Convención |
|---|---|
| Carpeta | `games/<id>/`: `index.html`, `game.json` (nombre, icono, orden, descripción, jugadores), `estilo.css`, `js/` y `README.md`. Recursos propios en `vendor/` o `assets/`. |
| Ficheros | `config.js` (parámetros), `niveles.js` (niveles como **datos**), `partida.js` (estado), `entrada.js`/`arrastre.js` (entrada), `render.js`/`escena.js` (dibujo), `audio.js`, `ui.js`, `juego.js` (arranque). |
| Niveles | Datos en `niveles.js`, con un `id` estable (las estrellas se guardan por `id`). Progreso con un gestor de niveles: se desbloquean en orden y el mejor resultado se guarda en `<juego>.progreso`. |
| Estrellas | De 1 a 3 en cada nivel, con un criterio que se explica al jugador en la tarjeta del final. |
| Niveles comprobados | `npm test` demuestra que cada nivel **se puede ganar** y que no se gana sin hacer nada: con sus soluciones grabadas (Paper Ball, Tiny Rescue) o con cocineros de prueba que lo juegan (Tiny Chefs). |
| Modos | Por la URL, `?modo=…` (`duelo`, `carrera`, `editor`). `?nivel=<id>` abre un nivel. |
| Editor | Cada juego tiene un editor de niveles (`?modo=editor`). Lo que se guarda va a «Mis niveles» (`<juego>.mios`), sale en el selector después de los niveles normales, siempre abierto, y se puede exportar en el formato de `niveles.js`. |
| Interfaz | Botones grandes con iconos SVG y poco texto, el botón ⌂ de la plataforma arriba a la izquierda y un selector de niveles con las estrellas conseguidas. Atajos de teclado para probar con el ordenador (espacio, R, M, G…). |
| Sonido | Sintetizado, con un tiempo mínimo entre repeticiones y un botón de silencio que se recuerda (`<juego>.silencio`). |

Propias de cada juego:

| Juego | Convenciones propias |
|---|---|
| ✏️ **Paper Ball Physics** | Lo dibujado se convierte en **cuerpos dinámicos** de Matter.js (`fisica.js` envuelve Matter.js y es lo único que lo conoce). Mundo de 1920 × 1080 con subpasos para que nada atraviese los trazos finos. Cada nivel guarda sus soluciones como trazos. Todavía usa su propio gestor de niveles y su sonido (pasarlos a los comunes está en la hoja de ruta). |
| 🐣 **Tiny Rescue** | **Toda la entrada pasa por el gestor de piezas** (`colocar`, `mover`, `rotar`, `quitar`): arrastre, piezas físicas y editor. Mundo de 1600 × 1000 con rejilla de 20, y de 1600 × 560 en la carrera (dos mundos, uno en cada mitad de la pantalla). Los tinis andan solos: la partida solo cambia por las piezas. Una línea de puntos prevé el recorrido con las mismas reglas. |
| 🍳 **Tiny Chefs** | **Operaciones semánticas** de la cocina (`coger`, `soltar`, `tocar`, `empezarAccion`, `utensilio`), cada una con su `quien` (una mano: un puntero o una pieza), así varias personas cocinan a la vez sin pisarse y nada se duplica. Recetas **solo como datos** (transformaciones, montajes, requisitos y extras): la guía y el recetario salen del plan de cada receta. Escenario de 1920 × 1080 escalado entero (HTML y Canvas juntos). Las estrellas se calibran con cocineros de prueba (`js/cocinero.js`) y se escalan según cuántos juegan. Sprites low-poly renderizados con una fábrica reproducible (`tools/fabrica-sprites/`: Blender sin ventana, Kenney CC0 y modelos propios), con el mismo encuadre que las zonas de `config.js`, `manifest.json` generado y el dibujo por código de reserva (`?sprites=0`). Inventario y licencias en `ASSETS.md`. |

## SDK de la mesa

```html
<link rel="stylesheet" href="/lib/mesa.css">
<script src="/lib/catalogo.js"></script>
<script src="/lib/piezas.js"></script>
<script src="/lib/fichas.js"></script>
<script src="/lib/mesa.js"></script>
<script>
  const mesa = new Mesa();          // opciones: { botonMenu: false, seguidor: { gracia, esperaDedo, tolerancia },
                                    //   parejas: true (piezas de dos contactos; carga antes /lib/parejas.js) }

  mesa.ficha({ tipo: "ficha-roja", x: 200, y: 300 });
  mesa.on("pieza:soltada", (p) => { /* p = {uid, tipo, nombre, color, x, y, angulo, xMm, yMm, origen, ficha, …} */ });
  mesa.on("pieza:tocada", (p) => { … });
  mesa.on("dedo:abajo", (d) => { /* d = {id, x, y} */ });
  mesa.alTocar(miBoton, () => …);   // botón: clic o dedo
</script>
```

| | Qué hace |
|---|---|
| `on(suceso, fn)` / `off(suceso, fn)` | Escucha un suceso. `on` devuelve una función para dejar de escuchar. |
| `ficha(op)` / `fichas()` | Crea una ficha en pantalla y la lista de las que hay (ver [Fichas en pantalla](#fichas-en-pantalla-fase-1)). |
| Sucesos de fichas en pantalla | `pieza:cogida`, `pieza:movida`, `pieza:tocada`, `pieza:soltada` |
| Sucesos de piezas físicas | `pieza:puesta`, `pieza:movida`, `pieza:quitada`; las de dos contactos, además, `pieza:perdida` y `pieza:recuperada` |
| `fijarRumbo(uid, grados)` / `voltear(uid)` | Piezas de dos contactos: fija hacia dónde mira (resuelve los 180°) o le da la vuelta. |
| Sucesos de dedos | `dedo:abajo`, `dedo:movido`, `dedo:arriba`, `dedo:cancelado` (aquel "dedo" era en realidad la primera pata de una pieza). Los toques sobre una ficha en pantalla no son dedos. |
| `suceso` | Cualquiera de los anteriores, como `{tipo, pieza \| dedo}` |
| `piezas()` / `dedos()` / `toques()` | Lo que hay ahora sobre la mesa. `piezas()` incluye las fichas en pantalla (`origen: "pantalla"`) y las físicas (`origen: "fisica"`). Las físicas con `perdida: true` están en su periodo de gracia. |
| `tipo(id)` | La plantilla de un tipo de pieza: `nombre`, `color`, `lados`, `patas` (en mm) y `radio`. |
| `alTocar(el, fn)` | Llama a `fn` cuando un dedo (o el ratón) baja y sube dentro de `el` sin moverse más de 12 mm. |
| `mmPorPx`, `mmAPx(mm)`, `pxAMm(px)` | La escala de la pantalla (calibrada). Úsala para dibujar a tamaño real. |
| `menu()` / `juego(id)` | Vuelve al menú o abre otro juego. |
| `activarSimulador()` / `desactivarSimulador()` | Lo mismo que F2. |

**Unidades:** las posiciones `x, y` van en px de CSS (coordenadas de la ventana), y `xMm, yMm` en mm. Los ángulos van en grados, de 0 a 360, en el sentido de las agujas del reloj, y 0 significa que el frente de la pieza mira hacia arriba de la pantalla.

**Tiempos del Seguidor** (piezas físicas), que se pueden cambiar con `new Mesa({ seguidor: {…} })`:
- `gracia` (250 ms): cuánto puede perder contacto una pieza sin darse por quitada;
- `esperaDedo` (90 ms): cuánto espera un toque suelto antes de anunciarse como dedo;
- `tolerancia` (2 mm): cuánto puede desviarse cada lado medido.

## Añadir un juego

1. Crea `games/mi-juego/game.json`:
   ```json
   { "name": "Mi juego", "icon": "🎲", "order": 10,
     "description": "Una frase que se lea en el menú.",
     "minPlayers": 2, "maxPlayers": 4,
     "pieces": ["ficha-roja", "ficha-azul"] }
   ```
2. Crea `games/mi-juego/index.html` con el SDK (ver arriba) y la lógica del juego. Lo más rápido es copiar `games/ejemplo/`: crea fichas, escucha `pieza:cogida`, `pieza:soltada` y `pieza:tocada`, y tiene un botón con `alTocar` y un aviso que se lee desde los dos lados de la mesa.
3. Abre `http://localhost:8080/` y sale en el menú.

Si el juego tiene reglas que se puedan probar sin pantalla, ponlas en un fichero aparte sin DOM (como `piezas.js`) y añade sus pruebas a `npm test`.

Para un juego completo, sigue las capas y las convenciones de [Stack, arquitectura y convenciones](#stack-arquitectura-y-convenciones): reglas UMD sin DOM con sus pruebas, niveles como datos con el gestor de niveles común, entrada por adaptadores, sonido con `MesaSonido`, sprites con `MesaSprites` y la fábrica, efectos con `MesaEfectos`, un `README.md` propio y un prefijo para sus globales. Lo común está en [Componentes reutilizables](#componentes-reutilizables).

## Simulador de piezas

Para probar el reconocimiento de **piezas físicas** (fase 2) sin pantalla táctil ni piezas. No hace falta para jugar con fichas en pantalla. Se activa con `?sim=1` o **F2**, y se queda activo (también al cambiar de juego) hasta `?sim=0` o F2 otra vez.

- Arrastra una pieza desde la **bandeja** para ponerla en la mesa. Va "en el aire" hasta que la sueltas.
- Arrastra una pieza ya puesta para **moverla**.
- Con la **rueda**, o con **Q / E** con el ratón encima, la **giras** 15° (con Mayús, 1°).
- Con **clic derecho**, o soltándola en la bandeja, la **quitas**.
- Un clic en la mesa es un **dedo**.

Las piezas virtuales generan sus tres toques, así que prueban el reconocedor de verdad. Sin el simulador, el ratón también funciona como un dedo.

Si la página usa piezas de dos contactos (Starship Arena, el Detector), la bandeja también las tiene, con dos opciones para parecerse a la Lenovo:
- **«solo al sujetarla»** (por defecto): sus dos contactos solo se ven mientras se arrastra, y al soltarla desaparecen;
- **«parpadeo»**: a ratos se pierde un contacto, o los dos, y vuelve con otro id.

El Detector, además de calibrar, **mide la distancia entre dos toques** (para ajustar la pieza de dos contactos), enseña su variación, la **estabilidad** de cada pieza (cuánto tiempo con dos contactos, uno o ninguno), su rumbo y su velocidad, y el tamaño de cada contacto si la pantalla lo da.

## Calibración

Hace falta para las piezas físicas. Las fichas en pantalla también la usan para su tamaño en mm, pero funcionan sin calibrar.

El reconocimiento mide en mm, así que hace falta saber cuántos mm mide cada píxel de **esta** pantalla. En 🔍 **Detector de piezas**:

1. Pon una tarjeta de crédito (85,6 × 54 mm) encima del recuadro naranja.
2. Toca **−** y **+** hasta que el recuadro coincida con la tarjeta.

El valor se guarda en el navegador (`localStorage`, `mesa.mmPorPx`) y lo usan todos los juegos. La cuadrícula del fondo marca cada centímetro, para comprobarlo con una regla.

## Componentes reutilizables

Lo que ya existe para no empezar de cero en un juego nuevo ni en una mejora. Están todos en `public/lib/` (se cargan con `<script src="/lib/…">`) o en `tools/`. Antes de escribir algo parecido dentro de un juego, mira si está aquí. Si un juego necesita algo que podría servir a otro, va aquí y se documenta en esta tabla.

| Componente | Global | Para qué | Cómo se usa | Lo usan | Pruebas |
|---|---|---|---|---|---|
| `mesa.js` + `mesa.css` | `Mesa` | El SDK: toques → sucesos `pieza:*` y `dedo:*`, `alTocar` para botones, calibración, simulador (F2) y botón ⌂ | `const mesa = new Mesa(); mesa.on("pieza:soltada", …)` | todas las páginas | `npm test` (piezas) |
| `fichas.js` | `MesaFicha` | Fichas en pantalla que se arrastran y emiten los mismos sucesos que las piezas físicas (fase 1) | `mesa.ficha({…})` | ejemplo, Starship Arena (las naves en pantalla) | a mano y e2e |
| `piezas.js` + `catalogo.js` | `MesaPiezas`, `MesaCatalogo` | Reconocer piezas físicas (tríos de toques) y seguirlas en el tiempo (fase 2) | lo usa `mesa.js` | todas las páginas (a través de `mesa.js`); el Detector, directamente | `test/piezas.js` |
| `parejas.js` | `MesaParejas` | **Piezas de dos contactos** (experimental): reconocimiento por distancia en mm, centro, eje, rumbo (180° resueltos por el juego, la continuidad y el movimiento), velocidad, pérdidas breves y de un contacto, recuperación sin intercambiar identidades. Sin DOM | `new Mesa({ parejas: true })`; sucesos `pieza:*` con `puntos: 2`; `mesa.fijarRumbo(uid, g)` | Starship Arena, el Detector | `test/parejas.js` |
| `simulador.js` | — | Piezas físicas virtuales con el ratón, que pasan por el mismo reconocedor; también de dos contactos («solo al sujetarla», «parpadeo») | `?sim=1` o F2 | todas | a mano y e2e |
| `gestor-niveles.js` | `MesaGestorNiveles` | Orden, desbloqueo y mejores estrellas de los niveles, en `localStorage` con la clave de cada juego. Sin DOM | `new MesaGestorNiveles(niveles, almacen, "<juego>.progreso")` | Tiny Rescue, Tiny Chefs, Starship Arena | en las pruebas de cada juego |
| `sonido.js` | `MesaSonido` | Sintetizador WebAudio (tonos, ruido, repeticiones mínimas, silencio guardado) y musiquilla pentatónica que cambia sobre la marcha. Sin ficheros de audio | cada juego lo extiende con sus sonidos (`js/audio.js`); Circle & Snap le añade voces en cola (audio local, voz del sistema o texto), atenuación de la música y un secuenciador con acordes (`musica: false`) | Tiny Rescue, Tiny Chefs, Starship Arena, Circle & Snap | a mano y e2e |
| `geometria.js` | `MesaGeometria` (y `PBGeometria`) | Geometría de los trazos con el dedo: longitud, área, centroide, simplificación (Ramer-Douglas-Peucker), polígono simple, punto en polígono, `prepararTrazo` (punto, abierto o cerrado). Sin DOM | `<script src="/lib/geometria.js">`; en Node, `require` | Paper Ball (sus trazos), Circle & Snap (el reconocimiento del círculo) | `test/paperball.js`, `test/circleandsnap.js` |
| `sprites.js` | `MesaSprites` | Imágenes de `assets/` (manifest, WebP), decodificadas antes de usarse, con el dibujo por código de respaldo y `?sprites=0` | `centrada`, `enRect`, `enCaja` (alrededor de un apoyo), `patron` (texturas que se repiten), `tenida` (capas grises teñidas); si devuelve `false`, se dibuja por código | los cinco | la validación de cada juego |
| `efectos.js` | `MesaEfectos` | Partículas y efectos visuales: fuego, llamarada, ascuas, humo, vapor, chispas (también en cono, con `angulo`), estrellitas, purpurina, confeti (también de papel), polvo, gotas, trozos, virutas, corazones, **propulsor** (emisor direccional, con `angulo`), **fragmentos** (trazos de neón), estela, onda y destello. Sin dependencias y **sin efectos secundarios**: no crea lienzos, no tiene bucle propio, no escucha toques, no deja nada global; dibuja con la transformación que ya tenga el juego. Sin DOM | `const ef = new MesaEfectos()`; `ef.lanzar("purpurina", x, y, {n, color, colores, fuerza, escala, capa})` para una ráfaga; `ef.seguir(clave, "fuego", x, y, op)` en cada fotograma para lo continuo (se apaga solo); `ef.actualizar(dt)` y `ef.dibujar(ctx, capa)`. Un juego puede poner sus texturas con `imagen(textura, color)` | los cuatro | `test/efectos.js` |
| `personaje.js` | `MesaPersonaje` | **Personajes animados 2D** que se adaptan a lo que trae su paquete (`manifest.json`): poses completas (nivel 1), hojas de sprites (2), piezas con rig (3) y animaciones propias por fotogramas clave (4). Catálogo de animaciones con personalidad (reposo, señalar, pensar, alegría, celebrar, animar, andar, hablar, saludar, sorpresa), transiciones suaves, IK de señalar con límites, mirada, muelles en orejas y cola, expresiones, boca con el audio, eventos (`salta`, `aterriza`, `paso`), andar hasta un punto, caché de imágenes compartida que se suelta al `liberar`. El núcleo, sin DOM | `const p = await MesaPersonaje.cargar("…/manifest.json")`; `p.reproducir("celebrar")`, `p.señalar(x, y)`, `p.expresion("alegre")`, `p.on("evento", fn)`, `p.actualizar(dt)`, `p.dibujar(ctx)`; alias en inglés | Circle & Snap (`js/guias.js`), la demo de `experiments/character-rigging/` | `experiments/character-rigging/tests/` (Node y e2e), `test/circleandsnap.js` |
| `validar-personaje.js` | `MesaValidarPersonaje` | Valida un paquete de personaje: ficheros, transparencia, proporciones, apoyos, rig, animaciones, cara y derechos, y dice qué hará el motor con cada animación. Sin DOM ni `fs` | `validar(manifest, info)`; en disco, `node experiments/character-rigging/validators/cli.js <paquete>` | la demo, `npm test` | `experiments/character-rigging/tests/motor.test.js` |
| `tools/fabrica-sprites/` | — | Fábrica de sprites: Blender sin ventana y Pillow, con un núcleo común y un módulo por juego; y un **motor 2d** sin Blender (`nucleo/dibujo2d.py`) que pinta con Pillow las formas que describe el juego, las mismas de su dibujo por código. Un juego puede traer además una **receta de arte importado** (`juegos/<juego>/importar.py` y `receta.json`; Circle & Snap: sus ilustraciones de producción), que `fabricar.sh` ejecuta después: comprueba el sha256 de cada máster, recorta, limpia el alfa y encaja en la caja lógica, y no reescribe lo que ya está bien. Escribe el manifest (sin las carpetas `privados/`), revisa cada sprite y hace hojas de contacto. No la usa el navegador | `fabricar.sh <juego>` (ver su [README](tools/fabrica-sprites/README.md)) | los cinco (Circle & Snap con el motor 2d) | `validar-assets.js` en `npm test` |
| `tools/locuciones/` | — | Locuciones en cada equipo con la voz del sistema de Windows (sin internet): una voz por guía (tono), sin silencios y con el volumen igualado, a `assets/voces/` con su manifest (fuera de Git) | `tools/locuciones/generar.sh` (ver su [README](tools/locuciones/README.md)) | Circle & Snap | e2e (que suenan) |

**Ajustes comunes por la dirección o por la mesa:**
- `?sprites=0`: sin sprites, todo con el dibujo por código.
- `?efectos=poco` o `?efectos=nada` (o `localStorage["mesa.efectos"]`, para toda la mesa): menos partículas, o ninguna. Con «nada», tampoco se mueven los decorados.
- `?sim=1` o F2: el simulador de piezas.

**Patrones que repiten los juegos** (cópialos en un juego nuevo):
- **Reglas sin DOM y en UMD**, probadas en Node. El dibujo y la entrada van aparte.
- **El dibujo por código siempre queda de respaldo.** Los sprites y los efectos lo mejoran, pero si faltan, el juego se ve y se juega igual.
- **Fondo fijo en caché**, pintado una vez por nivel, y en cada fotograma solo lo que se mueve. Lo que se mueve del fondo (los decorados de Paper Ball, las nubes de Tiny Rescue) se pinta una vez en su propio recorte y se mueve en cada fotograma; si va detrás de algo fijo, el fondo se parte en dos capas.
- **Los sucesos de la lógica deciden los efectos** en un solo sitio (`js/efectos.js` en Tiny Rescue y Tiny Chefs, `js/lado.js` en Paper Ball): la lógica emite «se ha quemado», «ha llegado a casa», «ha chocado», y ahí se elige el sonido, la partícula y la animación.
- **Las animaciones de reacción solo cambian el dibujo**, nunca la física ni las reglas: la bola que se aplasta al chocar, la papelera que se tambalea, el muelle que se aplasta.
- **Un asa para depurar en la consola**: `window.paperball`, `window.tinyrescue`, `window.tinychefs`, `window.starshiparena`, `window.circleandsnap`.
- **Arte como datos** (Circle & Snap): las figuras 2D son formas en un módulo sin DOM que pintan igual la fábrica (sprites) y el juego (respaldo); los personajes y animales van por capas con sus articulaciones (`RIGS`).
- **Recursos con derechos fuera de Git** (Circle & Snap): una carpeta `privados/` ignorada que el juego usa si existe, sin tocar código, y que no entra en el manifest.
- **Perfiles de arte coherentes** (Circle & Snap): cada escena tiene un perfil ilustrado (sprites importados) y uno clásico (dibujo por código). El juego elige el ilustrado solo si están todos sus sprites; su fondo, sus sitios, sus zonas de toque y sus figuras van siempre juntos.
- **Operaciones semánticas para toda la entrada** (Tiny Chefs, Tiny Rescue, Starship Arena): fichas, dedos y piezas físicas de dos o de tres contactos pasan por las mismas operaciones, y un adaptador sin DOM (`js/entrada.js`) las traduce, con sus pruebas en Node.
- **Zonas de salida para piezas que se mueven** (Starship Arena): una pieza es del jugador en cuya base se pone; fuera de las bases solo recupera una nave perdida cercana sin dudas; tras una pérdida larga, deja de actuar sin perder su sitio.

**Candidatos a común** (están en un juego o en un experimento; pasarlos a `public/lib/` cuando otro juego los necesite): el motor de personajes animados de `experiments/character-rigging/` (`MesaPersonaje`: poses, hojas, piezas con rig, catálogo de animaciones con personalidad, IK de señalar, expresiones, eventos y liberación de memoria; con validador e importadores); de Circle & Snap, la cola de voces con atenuación de la música y el secuenciador de `js/audio.js`, el álbum con miniaturas en IndexedDB (`js/album.js`) y el formato de arte 2D con su pintor (`js/arte.js`, `js/pintor.js`); de Starship Arena, `js/fisica.js` (choques rápidos de segmento contra círculo, campos de fuerza, asistencia de puntería, direcciones con los ángulos de la mesa), los proyectiles y las habilidades por clase de nave (datos en `config.js`), y su `js/entrada.js` como plantilla de entrada para piezas que se mueven.

## Pruebas

- `npm test` comprueba, sin navegador:
  - el catálogo;
  - el reconocimiento de cada pieza en 200 posiciones y giros al azar con ruido;
  - varias piezas a la vez, piezas en espejo, el seguimiento (patas que parpadean, piezas que se apoyan pata a pata, toques rápidos);
  - el servidor;
  - las piezas de dos contactos (`parejas.js`): distancia y tolerancia, dedos que no mantienen la distancia, pose y velocidad, rumbo continuo, los 180° (fijados y por el movimiento), parcial y reenganche, pérdidas breves y largas, dos piezas que se cruzan sin cambiarse, y que las de tres patas y los dedos siguen igual;
  - los efectos comunes (`efectos.js`): que cada efecto da partículas válidas y todas mueren, la semilla, los efectos continuos que se apagan solos, el máximo, el nivel «poco» y «nada», las capas, las texturas propias de un juego y que no toca nada global;
  - Paper Ball Physics:
    - la geometría de los trazos;
    - que los dibujos sean cuerpos dinámicos que conservan su forma;
    - las reglas de la partida;
    - los elementos de los niveles (trampolín, cinta, ventilador, botón, compuerta, papelera móvil) y el modo libre;
    - las operaciones del editor de niveles;
    - que cada nivel (también los del duelo) no se gane sin dibujar y sí con sus soluciones.
  - Tiny Rescue:
    - el catálogo de piezas y el gestor de piezas (colocar, mover, girar, quitar, pérdida de contacto);
    - el comportamiento de los tinis con cada pieza;
    - que cada nivel (también los de la carrera) no se supere sin piezas y sí con sus soluciones;
    - las operaciones del editor de niveles y «Mis niveles».
  - Tiny Chefs:
    - que cada receta se puede preparar y que cada nivel tiene sus estaciones e ingredientes;
    - cada estación (cortar, batir, voltear, saltear, hervir, hornear, quemarse), los platos, el fregadero y la papelera;
    - varias manos a la vez sin duplicar nada;
    - comensales, paciencia, puntos, estrellas y modos;
    - unos cocineros de prueba que juegan cada nivel con las operaciones semánticas (estrellas ajustadas según cuántos cocinan).
- Starship Arena (`test/starshiparena.js`): reglas de las misiones y del duelo (mitades, rondas, el robot, que siempre termina), entrada de todos los orígenes, pérdidas y recuperación, colisiones rápidas, que cada misión se gana con un piloto de prueba y no sin hacer nada, puntuación y reinicio.
- Circle & Snap (`test/circleandsnap.js`): el reconocimiento del círculo (perfecto, irregular, casi cerrado, pasado de largo, línea, zigzag, enorme, ambiguo, «casi», vacío, encima), el reparto de objetos (sin solapes, fuera de guías y botones, distinto entre partidas), la cocina entera, fallos y pistas, dos dedos sin duplicados, cancelación, animales, álbum (persistencia, medalla, borrar, cuota llena), vocabulario, retos futuros, datos, arte y sprites; y el perfil ilustrado (sin mezclarse con el clásico, solo con todos sus sprites, sin solapes en 25 semillas, cada objetivo fotografiable, props sobre lo que se ve, receta y catálogo).
- Personajes animados (`experiments/character-rigging/tests/motor.test.js`): niveles y capacidades de los paquetes, catálogo y alias, personalidad, bucles sin saltos, transiciones sin cortes, IK de señalar con límites, expresiones sin reiniciar el cuerpo, alternativas, eventos y andar, memoria compartida y liberada, el contrato de privados de Circle & Snap, el adaptador, el importador de OpenBone (comparado con su propio motor) y el validador.
- `npm run e2e` juega Tiny Chefs, Starship Arena y Circle & Snap en Chromium (en Circle & Snap: la cocina entera rodeando con el ratón, fotos capturadas, álbum tras recargar, fallos, dos dedos con toques reales, sin sprites ni efectos, voces y álbum; y el arte ilustrado: activo en los tres destinos, la foto recorta el fondo ilustrado, un sprite que falta lleva al perfil clásico, vista girada, foto pegada al borde y `?efectos=nada`) con el ratón y con dedos (eventos táctiles reales; en Starship Arena, también piezas de dos contactos hechas con toques reales y el simulador F2) y comprueba que no hay errores en la consola. Usa Playwright, que **no** es una dependencia del proyecto: `npm i --no-save playwright && npx playwright install chromium`.
- A mano: los juegos con el ratón o en una pantalla táctil, y el Detector, con el simulador o con piezas de verdad.

## Estructura

```
server.js               servidor local (sin dependencias)
public/lib/
  mesa.js               SDK: toques → sucesos, fichas, alTocar, calibración, simulador, botón ⌂
  fichas.js             fichas en pantalla para arrastrar y soltar (fase 1)
  piezas.js             reconocimiento y seguimiento de piezas físicas (sin DOM, probado en Node)
  catalogo.js           piezas que existen
  parejas.js            piezas de dos contactos (experimental; sin DOM, probado en Node)
  simulador.js          piezas físicas virtuales con el ratón
  mesa.css              estilos comunes
  gestor-niveles.js     niveles, desbloqueo y estrellas guardadas (lo comparten los juegos)
  sonido.js             sintetizador WebAudio (lo comparten los juegos)
  sprites.js            cargador de sprites con su dibujo por código de respaldo (lo comparten los juegos)
  efectos.js            partículas y efectos visuales (fuego, humo, purpurina, confeti…; sin DOM, lo comparten los juegos)
  geometria.js          geometría de los trazos con el dedo (sin DOM; Paper Ball y Circle & Snap)
games/
  _menu/                menú principal
  paperball/            ✏️ Paper Ball Physics (js/ módulos, vendor/ Matter.js, README.md propio)
  tinyrescue/           🐣 Tiny Rescue (js/ módulos, README.md propio)
  tinychefs/            🍳 Tiny Chefs (js/ módulos, assets/ sprites, README.md e inventario de gráficos ASSETS.md)
  starshiparena/        🚀 Starship Arena (js/ módulos, assets/ sprites, README.md y ASSETS.md)
  circleandsnap/        📷 Circle & Snap (js/ módulos y arte como formas, assets/ sprites; assets/privados/ y assets/voces/ fuera de Git; README.md y ASSETS.md)
  ejemplo/              🏠 Cada una a su casa: juego de ejemplo y plantilla
  detector/             diagnóstico de piezas físicas y calibración
ejemplos/               imágenes de referencia de diseño de los juegos (ver su README.md)
experiments/
  character-rigging/    motor de personajes animados (poses, hojas, piezas con rig, IK, expresiones) con su demo,
                        validador, importadores (contrato de Circle & Snap, OpenBone…) y pruebas; aislado: ningún
                        juego lo usa aún (ver su README.md; la demo en /experiments/character-rigging/demo/)
tools/
  fabrica-sprites/      fábrica de sprites de los juegos (Blender + Pillow, y el motor 2d solo con Pillow; nucleo/ común y juegos/<juego>/; no la usa el navegador, ver su README.md)
  locuciones/           voces de Circle & Snap generadas en cada equipo (voz del sistema de Windows; ver su README.md)
test/
  piezas.js             pruebas del reconocimiento y el seguimiento
  servidor.js           pruebas del servidor
  efectos.js            pruebas de los efectos comunes
  parejas.js            pruebas de las piezas de dos contactos
  starshiparena.js      pruebas de Starship Arena (reglas, entrada, pérdidas y misiones con un piloto de prueba)
  circleandsnap.js      pruebas de Circle & Snap (círculos, reparto, misiones, pistas, dos dedos, álbum, datos y arte)
  paperball.js          pruebas de Paper Ball Physics (físicas, reglas y niveles)
  tinyrescue.js         pruebas de Tiny Rescue (piezas, tinis y niveles)
  tinychefs.js          pruebas de Tiny Chefs (recetas, estaciones, comensales, editor y niveles con cocineros de prueba)
  e2e/                  pruebas en el navegador (npm run e2e): navegador.js (Playwright, servidor), tinychefs.js, starshiparena.js y circleandsnap.js
```

## Hoja de ruta

- [x] **Fase 0: esqueleto.** Servidor, SDK, reconocimiento de piezas, simulador, menú, detector y calibración.
- [ ] **Fase 1: juegos con fichas en pantalla.** Sin piezas físicas: se juega y se prueba con clics y arrastrando fichas (ratón o dedo).
  - [x] Fichas en pantalla en el SDK (`fichas.js`) y juego de ejemplo.
  - [x] Primer juego de verdad: ✏️ Paper Ball Physics (dibujo con físicas, 5 niveles).
  - [x] Paper Ball: chinchetas, borrar un dibujo concreto, estrellas y ayuda progresiva.
  - [x] Paper Ball: 15 niveles en 3 mundos con máquinas, modo libre, estuche de ceras, vista girada 180°, música y un sonido por color.
  - [x] Paper Ball: duelo para dos jugadores enfrentados y editor de niveles.
  - [x] Segundo juego: 🐣 Tiny Rescue (personajes autónomos y piezas que se colocan, 14 niveles, cooperativo, carrera para dos con la pantalla partida, editor de niveles, vista girada, preparado para piezas físicas).
  - [x] Efectos visuales comunes (`public/lib/efectos.js`, sin dependencias) en los tres juegos: fuego de partículas, llamaradas, ascuas, humo y aceite en Tiny Chefs; purpurina, confeti de papel, virutas de cera, estela y golpes de la bola, papelera que reacciona, decorados que se mueven y pasar página en Paper Ball; nubes que pasan, chispas de los portales, llegada a casa y fiesta en Tiny Rescue. Con `?efectos=poco|nada`.
  - [x] Paper Ball: sprites de papel recortado con la fábrica común (bola, papelera en dos capas, máquinas por trozos, chinchetas, decorados, cera con cara, lápiz y cartulina teñida); los trazos de cera siguen por código, y el dibujo por código queda de respaldo.
  - [x] Tiny Rescue: sprites 3D low-poly con la fábrica común (tinis, piezas, casas, elementos, decoración y terreno con texturas teñidas por paisaje), con el dibujo por código de respaldo.
  - [ ] Tiny Rescue: probarlo en la pantalla de 24" (también el sonido), editor con varias casas y niveles de carrera, niveles cooperativos con la pantalla partida, ascensor y piezas físicas propias (detalle en «Propuestas pendientes» de su README).
  - [x] Tercer juego: 🍳 Tiny Chefs (cocina cooperativa multitáctil, 5 recetas, 6 niveles, cocina libre, utensilios, preparado para utensilios físicos) y piezas comunes en `public/lib/` (gestor de niveles y sintetizador).
  - [x] Tiny Chefs V2.1: sprites low-poly 2.5D de comida, platos, utensilios, estaciones, muebles, comensales (capas teñidas), efectos y fondos con una fábrica reproducible (`tools/fabrica-sprites/`).
  - [x] Tiny Chefs: tres recetas más (bocadillo, crep y crema de zanahoria) y el nivel 7, Merendero.
  - [x] Tiny Chefs V2.3: una forma de cocina por local (línea de plancha en la hamburguesería, horno grande al fondo en la pizzería, la brasa en el centro del braserí), con sprites a medida que genera la fábrica.
  - [x] Tiny Chefs V2.2 (lo que no necesita la mesa): sprites en WebP (de 13 a 1,8 MB), 60 fps en 4K con gráfica, música con el carácter de cada local, comensales del lado derecho con su luz y un diario de partidas (`games/tinychefs/diario.html`) para ajustar los niveles tras la prueba en la mesa.
  - [x] Tiny Chefs: cuatro locales que cambian al subir de nivel (cocina casera, hamburguesería, pizzería, braserí) con su cocina, su aspecto y sus estaciones nuevas (tostadora, freidora, batidora, mesa de amasar, brasa), 16 recetas y 13 niveles.
  - [ ] Tiny Chefs: probarlo en la pantalla de 24" con varios jugadores y ajustar con el diario (V2.2), más locales y retos (V2.4) y utensilios físicos (V3.0); ver «Hoja de ruta» en su README (detalle en «Propuestas pendientes» de su README).
  - [ ] Probar Paper Ball Physics en la pantalla táctil de 24" y ajustar trazos y botones.
  - [ ] Girar fichas con el dedo (ahora solo con la rueda del ratón).
  - [x] Cuarto juego: 🚀 Starship Arena (MVP cooperativo físico-digital para 1–2 jugadores: 5 misiones con oleadas, meteoritos, drones, energía, recarga, agujero negro y núcleo; fichas, piezas de dos contactos, de tres patas y un contacto por las mismas operaciones; sprites de juguete con la fábrica, sonido y efectos).
  - [x] Starship Arena: duelo (un jugador en cada lado estrecho de la mesa; girar y disparar a los meteoritos y al rival; rondas; rival del ordenador).
  - [ ] Starship Arena: validar las piezas de dos contactos y el duelo en la Lenovo (README del juego, «Pruebas pendientes en la mesa»), jefes, clases elegibles y escolta.
- [ ] **Fase 2: piezas físicas.**
  - [x] Piezas de dos contactos en el SDK (`parejas.js`), el simulador y el Detector (experimental; por validar con la pieza real);
  - elegir y probar una pantalla;
  - fabricar las primeras piezas y medir con el Detector si se reconocen sin tocarlas, cuánto tardan y cuántas caben;
  - ajustar la tolerancia y los tiempos del Seguidor con datos reales;
  - que el Seguidor emita también `pieza:cogida` y `pieza:soltada` (al empezar y al terminar de moverse), para que los juegos de la fase 1 funcionen igual;
  - generador de plantillas de piezas (SVG/STL).
- [ ] **Fase 3: plataforma.**
  - zonas de jugador por borde y textos orientados hacia cada jugador;
  - sonido: el sintetizador común (`public/lib/sonido.js`) ya lo usan Tiny Rescue y Tiny Chefs; falta pasar Paper Ball;
  - sprites: la fábrica común (`tools/fabrica-sprites/`) y el cargador (`public/lib/sprites.js`) ya los usan los tres juegos (Tiny Chefs, Tiny Rescue y Paper Ball); los modelos de las piezas de Tiny Rescue podrían exportarse a STL para imprimir las físicas;
  - efectos: el módulo común (`public/lib/efectos.js`) ya lo usan los tres juegos; falta ajustar en la mesa cuántos efectos son agradables (`?efectos=poco`) y, si hace falta, texturas de partículas hechas con la fábrica (o con [Proton](https://github.com/drawcall/Proton), si algún juego necesitara un motor de partículas completo);
  - elegir juego desde el menú poniendo una pieza en vez de tocando;
  - número de jugadores al empezar;
  - arranque automático en modo kiosco.
- [ ] **Fase 4: más juegos.** Ideas por explorar:
  - [x] 📷 **Circle & Snap**: inglés para peques con el gesto de rodear, la foto y el álbum; cocina, granja y safari, guías animados (cachorros originales azul y naranja articulados, zorro y liebre ilustrados y cachorros provisionales de respaldo, y paquete autorizado local), voces en cola, música original, arte ilustrado de producción con su receta y motor 2d de respaldo. Ver [README del juego](games/circleandsnap/README.md) y [diseño](ejemplos/circleandsnap/DISENO.md).
  - [ ] Circle & Snap: probarlo en la Lenovo con la niña (tamaños, comodidad de dibujar, comprensión oral, volumen), retos de colores y cantidades, más destinos y locuciones grabadas con permiso.
  - carreras con piezas;
  - defensa de torres colocando fichas;
  - exploración de un mapa que se descubre bajo las piezas;
  - juego de memoria;
  - fiesta de reflejos ("¡pon tu ficha en el círculo!").

## Preguntas abiertas

- **¿Cuándo está "soltada" una pieza física?** Con fichas en pantalla es fácil: cuando se levanta el dedo. Con una pieza física, la pantalla no ve la mano. Podría ser cuando la pieza deja de moverse un momento, o cuando deja de detectarse al soltarla (ver [Riesgos](#riesgos-del-hardware)). Hay que resolverlo en la fase 2 sin cambiar el suceso.
- **¿Qué pantalla?** Tamaño, número de puntos de toque y si detecta objetos pasivos. Es la decisión que más condiciona todo lo demás.
- **¿Piezas pasivas o activas?** Si las pasivas no se detectan al soltarlas, ¿aceptamos juegos donde solo cuenta la pieza mientras se toca, o buscamos otra técnica?
- **¿Cuántos tipos de piezas?** Con triángulos caben unas 15 o 20. Si hacen falta más, hay opciones: 4 patas, distinguir piezas en espejo o combinar la pieza con su posición en la mesa.
- **Información secreta.** En la mesa todo está a la vista. Opciones: tapar con la mano o con la pieza (mostrar solo bajo la pieza), turnos con la pantalla girada, o volver a usar el móvil como pantalla privada reutilizando partyrocking-web.
- **¿Dados?** Un dado con patas en cada cara se podría leer: cada cara sería un triángulo distinto. Hay que ver si es práctico.
- **¿Unity, como SuperBoxParty?** De momento todo es web (canvas 2D). Si algún juego necesita 3D, se puede integrar como en partyrocking-web, con el mismo SDK como puente.
