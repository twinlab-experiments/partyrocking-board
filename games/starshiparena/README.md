# 🚀 Starship Arena

Arena espacial cenital de acción físico-digital para 1 o 2 jugadores de 4 años en adelante. Cada jugador pilota una nave de juguete **girándola (y moviéndola) directamente sobre la pantalla**. Los disparos, los escudos, las estelas y los peligros son digitales. La pieza es la protagonista, no un mando.

**Los jugadores se sientan en los lados estrechos de la mesa**, uno frente al otro a lo largo de la pantalla: el jugador 1 (cian) a la izquierda y el 2 (naranja) a la derecha.
- Cada uno tiene su base junto a su borde, un poco a su izquierda. Así las dos naves quedan en diagonal y no se apuntan solas al empezar.
- Su panel (escudo, súper y rondas u oleadas) va pegado a su borde, a su derecha.
- Los mensajes y los carteles salen en el centro de su mitad, girados hacia él.
- La barra de botones (☰, ↻, 🔊) va en el centro del borde largo de arriba, igual de lejos para los dos.

Dos modos:
- **⚔️ Duelo** (el de entrada): un jugador a cada lado del tablero. Se gira la nave y dispara sola a los meteoritos que se acercan y a la nave rival. Con un solo jugador, el rival lo lleva el ordenador.
- **Misiones** cooperativas (☰, o `?modo=coop`): proteger juntos el núcleo durante varias oleadas.

Se juega con:
- **fichas en pantalla**, con el ratón o los dedos;
- **piezas físicas de dos contactos** (prioridad, experimental);
- **piezas de tres patas** del catálogo, que traen la clase de nave y la orientación completa (evolución, por validar).

Todas pasan por las mismas operaciones de la partida.

> **El hardware no está validado.** Todo lo de las piezas físicas está probado con simulaciones: el simulador (F2), toques reales de Chromium y pruebas en Node. Falta probarlo en la Lenovo con piezas de verdad. Ver [Pruebas pendientes en la mesa](#pruebas-pendientes-en-la-mesa).

## ⚔️ Duelo

Lo más sencillo para empezar, y lo primero que sale al abrir el juego.

- **Cada uno en su lado:**
  - el jugador 1 (cian) en el lado estrecho de la izquierda y el 2 (naranja) en el de la derecha, cada uno con su nave en su base;
  - la línea del medio (vertical) es un campo de fuerza: cada nave se queda en su mitad, y los disparos sí la cruzan y llegan hasta el otro lado.
- **Girar y disparar:** la nave dispara sola hacia donde mira; una línea de puntos enseña la mira.
  - **Con una pieza física,** se gira la pieza (y se puede deslizar por su mitad).
  - **Sin pieza,** se toca o se arrastra el dedo en tu mitad y la nave gira hacia el dedo; tocar tu mitad también la pone en juego.
  - Una pequeña ayuda de puntería lleva el disparo al meteorito o a la nave rival si están cerca de la mira.
- **Los meteoritos** entran por los bordes largos (arriba y abajo), sobre la mitad de la nave a la que le toca, por turnos. Si dan a una nave, le quitan escudo. Llegan cada vez más a menudo (la «tormenta»), así que ninguna ronda se eterniza.
  - En cada mitad aparece **energía**, que devuelve escudo y carga el súper.
- **Rondas:**
  - quien deja sin escudo al otro gana la ronda (si caen los dos a la vez, nadie suma);
  - gana el duelo quien gana **2 rondas**;
  - cada lado lee lo suyo: «¡Ronda para ti!», «¡Has ganado el duelo!», «¡Buen duelo!»;
  - las rondas ganadas salen en estrellas en el panel de cada uno; «Otra vez» es la revancha.
- **Un solo jugador:** la otra nave la lleva el **ordenador** (con una carita de robot). Es un rival tranquilo: gira despacio, apunta con algo de error y defiende su mitad.
  - Sin hacer nada, gana el robot; girando hacia los meteoritos y hacia él, se le gana.
  - Si llega otro jugador y pone su nave en esa base, se la queda.

Las reglas están en `js/duelo.js`: una Partida con otras reglas, las mismas operaciones y lo mismo que dibujar. Los ajustes van en `config.js` (`duelo`): rondas, daños, la tormenta, la energía y el robot.

## Cómo se juegan las misiones (cooperativo)

- **Empezar:** cada jugador pone su nave en **su base**, la plataforma junto a su borde. El jugador 1 (cian) está en el lado estrecho de la izquierda y el 2 (naranja) en el de la derecha. Al ponerla empieza la cuenta atrás, y el otro jugador se puede unir en cualquier momento.
- **Mover y disparar:** la nave **dispara sola** hacia donde mira, con una pequeña ayuda de puntería hacia el enemigo más cercano dentro de un cono.
  - Las piezas físicas dicen hacia dónde miran.
  - Las fichas y los dedos miran hacia donde se mueven; con el ratón, la rueda gira la ficha.
- **El núcleo:** la estación del centro es lo que hay que proteger. Los meteoritos van hacia él y los drones lo atacan, o persiguen a las naves que tienen cerca. Si el núcleo se queda sin energía, se pierde. Su energía se ve en el anillo que lo rodea.
- **Oleadas:** cada misión son 2–4 oleadas. Se avisan antes de entrar, con un anillo ámbar y «!» en el borde (morado si es un dron).
  - Los meteoritos grandes se parten en dos medianos, y estos en dos pequeños.
  - Hay energía para recoger, estaciones de recarga (anillo verde) y agujeros negros (anillos violetas) que quitan escudo y se tragan los meteoritos.
- **Escudo:** los golpes quitan escudo (anillo de su color alrededor de la nave) y **nunca mueven la pieza**.
  - Sin escudo, la nave queda **averiada**: no dispara, echa humo y una línea de puntos la lleva a su base, donde se repara en un momento.
  - **La base es un hangar:** dentro no se dispara ni se recibe daño, y los drones no van a por ella. Para jugar hay que salir a la arena.
- **Súper:** la energía recogida y las recargas llenan el arco amarillo. Lleno, la habilidad se activa sola: **ráfaga** de tres disparos en la nave estándar y el interceptor, o **escudo grande** que protege al compañero y al núcleo en el tanque.
- **Final:** se gana superando la última oleada. Las estrellas dependen de cuánta energía le queda al núcleo (★★ desde el 35 %, ★★★ desde el 70 %). El cartel sale hacia los dos lados, con «Otra vez», «Siguiente» y la lista de misiones.

**Misiones:**

| | Misión | Oleadas |
|---|---|---|
| ☄️ | Primer vuelo | 2: solo meteoritos, energía y una recarga |
| 🌠 | Lluvia de meteoritos | 3: más grandes, que se parten |
| 🛸 | Drones curiosos | 3: drones que persiguen a las naves |
| 🌀 | El agujero negro | 3: agujeros negros y drones que disparan |
| 🚀 | La gran oleada | 4: todo junto |

Con un solo jugador salen menos enemigos (70 %). El progreso y las estrellas se guardan con el gestor de niveles común (`starshiparena.progreso`).

## Arquitectura

Sigue las capas de los demás juegos: reglas sin DOM en UMD y probadas en Node; entrada, dibujo, sonido e interfaz aparte; simulación a paso fijo de 1/60 s; dibujo a lo que dé la pantalla (120 Hz en la Lenovo); depuración en `window.starshiparena`.

| Capa | Fichero | Qué hace |
|---|---|---|
| Configuración | `js/config.js` | Mundo de 1920 × 1080, nave (radio en **mm**, `radioMm`, que se pasa al mundo con la calibración), bases, núcleo, meteoritos, drones, energía, recarga, agujero, clases de nave y qué clase es cada pieza de tres patas. |
| Misiones | `js/niveles.js` | Las misiones como datos: oleadas con meteoritos `[grandes, medianos, pequeños]`, drones, intervalo, energía, recarga y agujero. |
| Geometría | `js/fisica.js` | Direcciones con los ángulos de la mesa, choques rápidos (`cruza`, segmento contra círculo, para que un disparo no atraviese nada), campos de fuerza (`campo`), asistencia de puntería (`apuntar`) y azar con semilla. |
| Reglas | `js/partida.js` | Las misiones: estados, oleadas, naves, disparos, choques, núcleo, súper y pérdidas de contacto. Toda la entrada llega por **operaciones semánticas** (abajo). No mueve nunca las naves: son las piezas. |
| Duelo | `js/duelo.js` | Extiende la partida: cada nave en su mitad, disparos a la nave rival, meteoritos por turnos hacia cada nave, la tormenta, las rondas y el rival del ordenador. |
| Entrada | `js/entrada.js` | Traduce fichas, piezas de dos y tres contactos y dedos a las operaciones. Vincula cada pieza por su **zona de salida** (la base) y la reconecta sin cambiar naves entre jugadores. Sin DOM: se prueba en Node. |
| Dibujo | `js/render.js` | Canvas 2D (detalle debajo de la tabla). |
| Sprites | `js/sprites.js` | Sobre `MesaSprites`: cada sprite con la fracción que ocupa su objeto (`OCUPA`) para dibujarlo a su tamaño del mundo. |
| Efectos | `js/efectos.js` | Sucesos de la partida → sonidos y partículas (`MesaEfectos`). |
| Sonido | `js/audio.js` | Sobre `MesaSonido`: disparos distintos para cada nave, impactos, rocas, drones, energía, avisos, oleadas y una musiquilla espacial. |
| Interfaz | `js/ui.js` | Final y misiones, una vez hacia cada lado de la mesa; botones con `mesa.alTocar`. |
| Arranque | `js/juego.js` | Junta la mesa (`new Mesa({ parejas: true })`), las fichas, la entrada, la partida y el bucle. |

**El dibujo (`js/render.js`):**
- el fondo espacial va en caché;
- las bases, el núcleo con su anillo de energía, los avisos, los peligros, los disparos, las naves y los paneles de cada jugador, girados hacia su borde;
- **las naves de las piezas físicas no se dibujan**: la pieza las tapa, así que solo se pinta lo de fuera de su silueta, a tamaño real en mm (el halo, el anillo del escudo, el arco del súper, la marca del frente, la llama del propulsor y los disparos, que salen del borde);
- las fichas sí llevan su nave.

**Operaciones semánticas** (`js/partida.js`), las mismas para todos los orígenes:

| Operación | Cuándo |
|---|---|
| `vincularNave(j, {x, y, angulo}, {origen, clase})` | Se pone una pieza en la base del jugador `j`. |
| `moverNave(j, x, y)`, `orientarNave(j, angulo)` | La pieza se mueve o gira. |
| `perderContacto(j)` | La mesa deja de verla: se suelta, o falla la detección. |
| `recuperarContacto(j, pose)` | Vuelve a verla: cerca de donde se quedó, o en su base. |
| `activarHabilidad(j)` | El súper, si no es automático. |
| `desvincularNave(j)` | La nave deja la partida. |

### Piezas físicas

**Dos contactos (prioridad, experimental).** La Lenovo solo ve los dos contactos mientras se sujeta la pieza y a ratos pierde uno. Lo resuelve el módulo común `public/lib/parejas.js` (ver el README raíz):
- **Reconocimiento:** dos toques a la distancia configurada (30 mm ± 3, ajustable en el Detector) que la mantienen 100 ms. Dos dedos rara vez la mantienen.
- **Seguimiento:** centro, eje, velocidad y pérdidas breves o de un contacto.
- **El juego decide:**
  - **De quién es:** la base donde se pone. Fuera de las bases, una pieza solo sirve para recuperar una nave perdida cercana, y solo si no hay duda de cuál es. Así no se cambian las naves entre jugadores.
  - **Hacia dónde mira:** al ponerla en su base, el rumbo se fija hacia la arena (`mesa.fijarRumbo`), y luego lo mantiene la continuidad. Al recuperarla, sigue mirando hacia donde miraba.
  - **Al soltarla:** la nave deja de disparar y se queda donde estaba. Si no se la ve durante 2,5 s, queda desconectada: un anillo y una mano que pide «cógela otra vez», con 4 s de protección y luego sin ella, para que soltarla no dé ventaja. Sin contacto tampoco suma puntos.

**Tres patas (evolución, por validar).** Las naves `nave-interceptor` y `nave-tanque` del catálogo (`public/lib/catalogo.js`) se reconocen con `piezas.js`: el triángulo escaleno dice la clase y la orientación completa, sin ambigüedad de 180°.

**Un contacto (experimental, `?uncontacto=1`).** Un dedo, o una pieza que solo da un punto, en una base es una nave que mira hacia donde se mueve. Al levantarlo, se pierde el contacto.

**Ajustes en la dirección:**
- `?modo=duelo|coop`: el duelo (por defecto) o las misiones;
- `?mision=<id>`: empezar en esa misión (cooperativo);
- `?fichas=0`: sin fichas en pantalla, solo piezas físicas;
- `?uncontacto=1`: el modo de un contacto;
- `?sim=1` o F2: el simulador, con la pieza de dos contactos y sus opciones «solo al sujetarla» y «parpadeo»;
- `?sprites=0`: sin sprites;
- `?efectos=poco|nada`: menos partículas, o ninguna;
- teclas: R reinicia, M silencia, D abre el duelo y 1–5 las misiones.

## Estética neón

Inspirada en los arcades de los 80, con luces de neón sobre una arena oscura, y sin copiar ningún juego. Está en `js/render.js` y la disparan los sucesos de `js/efectos.js`.

**El escenario**
- **La rejilla de luz:** el suelo es una rejilla de neón (cada 4 casillas, una línea más brillante) con viñeta de pantalla de tubo.
- **Responde a lo que pasa:** se enciende bajo cada nave, de su color. Hace **ondas** con los impactos, las explosiones, la energía recogida, las naves que llegan y **cada toque** en la arena (del color de la mitad, en el duelo).
- **El marco:** una línea de neón que respira. En el duelo, cada mitad va con el color de su jugador.
- **El muro láser (duelo):** la línea del medio son dos haces de los colores de los jugadores y uno blanco que vibra, con pulsos de energía que lo recorren. Chispea cuando lo cruza un disparo.

**Naves y disparos**
- **Estelas de luz:** cada nave deja una cinta de su color que se apaga en 1,3 s, como las motos de los arcades. Se ve también con las piezas físicas, porque sale de donde pasa la pieza.
- **Disparos:** son haces de luz.
- **Halos:** ámbar en los meteoritos (peligro) y magenta en los drones. El escudo de cada nave es un anillo de neón.

**Golpes y explosiones**
- Las explosiones son **fragmentos de neón** (el efecto común `fragmentos`).
- Los golpes fuertes (una nave alcanzada o averiada, un meteorito grande) traen un **temblor** corto y pequeño y un **destello** de su color.

**Pantalla y música**
- Unas líneas de barrido muy suaves, como una pantalla de tubo.
- La música son arpegios rápidos de onda cuadrada, muy bajitos.

Con `?efectos=nada` no hay ondas, estelas, temblores, destellos ni barrido (la rejilla queda quieta); con `?efectos=poco`, menos partículas. El dibujo cuesta unos 0,4 ms por fotograma, a 60 fps.

## Gráficos

Sprites 3D low-poly prerenderizados por la fábrica común (`tools/fabrica-sprites/juegos/starshiparena/`), en vista cenital, con estética de juguete:
- dos familias de naves (interceptor y tanque) en los dos colores;
- tres meteoritos facetados, el dron, el núcleo, la energía, la estación de recarga, el agujero negro, la base y dos planetas lejanos.

Son 15 imágenes; el detalle está en [`ASSETS.md`](ASSETS.md). Con `?sprites=0`, todo se dibuja por código.

Las partículas son del módulo común `MesaEfectos`: propulsores (el emisor direccional `propulsor`), chispas en cono, trozos de roca, polvo, destellos, ondas, purpurina y confeti. Salen siempre de fuera de las piezas.

## Pruebas

- **`node test/starshiparena.js`**, en `npm test`:
  - las misiones y los datos, y la geometría (choques rápidos, campos de fuerza);
  - dos naves independientes, la cuenta atrás y la orientación del disparo (con la asistencia y sin disparar desde la base);
  - impactos y meteoritos que se parten, escudo, avería y reparación, energía y súper, y el escudo grande del tanque;
  - recarga y agujero negro;
  - pérdida y recuperación del contacto (sin teletransportes ni ventajas);
  - la entrada con fichas, piezas de dos contactos, piezas de tres patas y un contacto, sin cambiar las naves entre jugadores;
  - la cadena entera de toques en px → Seguidor → entrada → partida;
  - que **cada misión se gana con un piloto de prueba** (con uno y con dos jugadores) y **no se gana sin hacer nada**;
  - puntuación y reinicio, la semilla y los sprites;
  - **el duelo:**
    - cada nave en su mitad;
    - disparos a la rival y meteoritos hacia cada nave;
    - rondas y final al mejor de 3;
    - el robot con un solo jugador, y que otro jugador se queda su nave;
    - apuntar con el dedo;
    - que siempre termina: sin hacer nada gana el robot, y girando bien se le gana.
- **`node test/parejas.js`**: el reconocimiento de dos contactos.
- **`npm run e2e`** (`test/e2e/starshiparena.js`):
  - el ratón;
  - **dos dedos a la vez** (eventos táctiles reales);
  - **dos piezas de dos contactos hechas con toques reales**: vincularse en la base mirando a la arena, moverse, girar sin saltos, soltarla y recuperarla;
  - un dedo o dos dedos que no guardan la distancia no son naves;
  - el simulador F2 con la pieza de dos contactos;
  - el final y el reinicio, y sin sprites ni efectos;
  - **el duelo:** tocar cada mitad pone y gira las naves y las dos disparan; una pieza de dos contactos que gira gira la nave, con el robot de rival; el final hacia cada lado y la revancha.

## Pruebas pendientes en la mesa

Lo que la simulación no puede validar. Hay que comprobarlo en la **Lenovo ThinkVision T24D-4t** con dos personas, desde los dos lados.

1. **Calibrar** en el Detector con la tarjeta, y **medir la pieza de dos contactos:**
   - la distancia real («Usar medida»);
   - la variación mientras se sujeta y se mueve;
   - el porcentaje de tiempo con dos contactos, uno o ninguno (barras de estabilidad);
   - si la pantalla informa del tamaño del contacto (w × h), por si sirviera para distinguir el frente.
2. **Ajustar la tolerancia** (±3 mm) y los tiempos de `parejas.js`: `confirmar` 100 ms, `breve` 600 ms, `olvido` 4 s y `radioReencuentro` 60 mm, según los parpadeos reales.
3. **Dos naves a la vez**, cruzándose y soltándose a la vez: que no se cambien la identidad y que vuelvan a su sitio.
4. **Dedos y manos:** que la mano que sujeta la pieza, otros dedos o dos dedos de un niño no se tomen por naves. Si pasa, subir `confirmar` o estrechar la tolerancia.
5. **Tamaño:** que la nave de 60 mm (`radioMm`), el halo, los disparos y los paneles se lean bien con las piezas tapando la pantalla y con las manos encima.
6. **120 Hz:** que el dibujo vaya fluido (el juego dibuja a lo que dé la pantalla; la simulación va siempre a 60 pasos por segundo).
7. **Piezas de tres patas:** fabricarlas (`nave-interceptor` 17/30/42 mm y `nave-tanque` 24/36/45 mm) y comprobar si la Lenovo ve tres contactos estables.
8. **Seguridad:** bases blandas, sin puntas, y que no inviten a golpear ni a chocar las piezas entre manos.

## Pendiente

- Duelo: probarlo en la mesa con niños (¿2 rondas o 3?, ¿el robot demasiado fácil?), y quizá drones neutrales y escudos que se activan girando rápido.
- Jefe espacial, escolta y campo de meteoritos.
- Clases asimétricas en las fichas en pantalla (elegir interceptor, tanque, ingeniero o explorador) y habilidades activadas con un botón junto al borde.
- Un tercer jugador, si cabe en la pantalla de 24".
- Usar el Space Kit de Kenney (CC0) para las naves, si se descarga en `tools/fabrica-sprites/descargas/` (ahora están modeladas en la fábrica).
