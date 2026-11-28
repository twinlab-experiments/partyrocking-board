# CLAUDE.md: guía para seguir desarrollando PartyRocking Board

PartyRocking Board es una mesa de juegos: una pantalla táctil tumbada, jugadores alrededor y piezas físicas que la pantalla reconoce (tres patas conductoras en triángulo). Está inspirada en board.fun, pero es un diseño propio. Es el proyecto hermano de `../partyrocking-web` (la misma plataforma con móviles como mandos) y sigue su estilo: JavaScript sin compilar, sin frameworks y sin dependencias.

El usuario escribe en **español**. Mantén los textos de la interfaz, los comentarios, los nombres del SDK y los mensajes de commit en español.

**Fase actual: 1, juegos con fichas en pantalla.** Los juegos se implementan y se prueban con clics y arrastrando fichas dibujadas (`mesa.ficha()`, en `fichas.js`), con el ratón o con el dedo. No hacen falta piezas físicas. El reconocimiento de piezas (`piezas.js`, el simulador y el detector) ya existe, pero es para la fase 2. Las fichas emiten los mismos sucesos `pieza:*` que darán las piezas físicas. Escribe los juegos contra esos sucesos, para que la fase 2 no obligue a reescribirlos.

**El `README.md` es la definición viva del proyecto.** Cuando cambie una decisión, la arquitectura, el SDK, el catálogo o la hoja de ruta, actualízalo en el mismo cambio.

## Comandos

```bash
npm start   # http://localhost:8080/  (?sim=1 o F2: simulador con ratón)
npm test    # test/piezas.js (reconocimiento y seguimiento) + test/servidor.js + los juegos
npm run e2e # Tiny Chefs en el navegador (Playwright, que no es dependencia: ver test/e2e/navegador.js)
```

## Dónde está cada cosa

- `server.js`: solo sirve ficheros y `GET /api/games`. No sabe nada de juegos ni de piezas. Sin dependencias.
- `public/lib/piezas.js`: `reconocer` (tríos de toques → piezas) y `Seguidor` (sucesos en el tiempo). UMD y sin DOM: todo lo que se pueda probar en Node va aquí o en ficheros parecidos.
- `public/lib/catalogo.js`: las piezas. Si añades una, `validarCatalogo` debe seguir pasando y la tabla del README debe reflejarla.
- `public/lib/mesa.js`: el SDK del navegador (`Mesa`). Recoge los Pointer Events, llama a `seguidor.actualizar` en cada fotograma y emite `pieza:*` / `dedo:*`. Ofrece `alTocar`, la calibración (`mmPorPx` en `localStorage`), el simulador y el botón ⌂.
- `public/lib/fichas.js`: `MesaFicha`, las fichas en pantalla (fase 1). Sucesos `pieza:cogida/movida/tocada/soltada`, y `cogida` y `soltada` siempre van en pareja. Lo que el juego hace por código (`mover`, `quitar`) no emite sucesos. Los elementos con `data-ficha` quedan fuera de los toques de la mesa.
- `public/lib/simulador.js`: piezas físicas virtuales con el ratón. Los elementos con `data-sim` quedan fuera de los toques de la mesa.
- `games/paperball/`: ✏️ Paper Ball Physics. Lee su `README.md` antes de tocarlo. Las reglas, los datos y la física (`config`, `geometria`, `niveles`, `niveles-duelo`, `gestor-niveles`, `elementos`, `fisica`, `partida`, `dibujo`, `editor-nivel`) son UMD y sin DOM, y `test/paperball.js` los prueba en Node. Si cambias un nivel o un parámetro de `config.js`, `npm test` dice si los niveles siguen teniendo solución y si se pueden ganar sin dibujar. Matter.js y poly-decomp están copiados en `vendor/`.
- `games/tinyrescue/`: 🐣 Tiny Rescue. Lee su `README.md` antes de tocarlo. Las reglas, los datos y las colisiones (`config`, `piezas`, `mundo`, `gestor-piezas`, `criaturas`, `partida`, `prevision`, `niveles`, `niveles-carrera`, `gestor-niveles`, `editor-nivel`) son UMD y sin DOM, y `test/tinyrescue.js` los prueba en Node. La carrera para dos (`?modo=carrera`, `carrera.js`) monta dos juegos completos, uno en cada mitad de la pantalla, en un mundo más bajo (1600 × 560). El editor (`?modo=editor`, `editor.js`) guarda «Mis niveles» en `localStorage` (`tinyrescue.mios`), que el juego añade detrás de los de la aventura. Toda la entrada (arrastre, piezas físicas) pasa por el gestor de piezas: no cambies piezas por otro camino. Los gráficos son sprites (`js/sprites.js`: cada uno con su caja alrededor de su apoyo, en `CAJAS`) con el dibujo por código de respaldo; los genera la fábrica (`tools/fabrica-sprites/juegos/tinyrescue/`) y `ASSETS.md` es su inventario.
- `games/tinychefs/`: 🍳 Tiny Chefs. Lee su `README.md` antes de tocarlo. Las reglas y los datos (`config`, `recetas`, `cocina`, `comensales`, `partida`, `niveles`, `cocinero`, `editor-nivel`) son UMD y sin DOM, y `test/tinychefs.js` los prueba en Node, también con unos cocineros de prueba que juegan cada nivel (si cambias tiempos, puntos o niveles, `INFORME=1 node test/tinychefs.js` enseña sus puntos para ajustar las estrellas). Cada nivel pasa en un local (`locales.js`: casera, hamburguesería, pizzería, braserí, restaurante), que pone sus estaciones en las casillas de la cocina (`config.js`: `casillas`, `formas`, `colocar`; desde la V2.3 cada local puede traer sus propias casillas, formas y huecos, y sus estaciones a medida tienen sprite en `stations/<local>/`) y tiene su aspecto (`escena-locales.js`); las estaciones de un nivel deben estar en su local (lo comprueba `npm test`). Toda la entrada (dedos, ratón, utensilios físicos) pasa por las operaciones semánticas de `TCCocina` (`coger`, `soltar`, `tocar`, `empezarAccion`, `utensilio`), cada mano con su `quien`: no cambies la cocina por otro camino. El escenario mide siempre 1920 × 1080 y se escala entero. La escena está repartida en `escena.js` (+ `escena-fondo/cocina/comedor.js`, métodos de la misma clase). El editor (`?modo=editor`) guarda «Mis niveles» en `localStorage` (`tinychefs.mios`) y propone las estrellas con un cocinero de prueba. Si cambias algo de la interfaz, `npm run e2e` lo juega en el navegador. Los gráficos son sprites de `assets/` (los que estén en `assets/manifest.json`, `js/sprites.js`) con el dibujo por código de reserva (`?sprites=0`): no quites nunca el dibujo por código. Los sprites no se tocan a mano: los genera la fábrica `tools/fabrica-sprites/` (Blender sin ventana + Pillow, ver su README), que también escribe el manifest; `npm test` los valida. `ASSETS.md` es el inventario y las licencias. Los sprites son WebP, pero el código los pide por su nombre `.png` (lo resuelve `sprites.js`). El diario de partidas (`js/diario.js`, `diario.html`) apunta cada partida terminada para ajustar los niveles tras probar en la mesa.
- `public/lib/gestor-niveles.js`, `public/lib/sonido.js` y `public/lib/sprites.js`: piezas comunes de los juegos (niveles y progreso; sintetizador WebAudio; sprites con su dibujo por código de respaldo). Si un juego nuevo necesita algo así, úsalas en vez de copiarlas.
- `tools/fabrica-sprites/`: la fábrica de sprites de los juegos (Blender sin ventana + Pillow; no la usa el navegador). `nucleo/` es común (estilo, registro, generar, procesar); cada juego tiene `juegos/<id>/` con su `juego.json` (carpeta de sprites, módulos, cámaras, tamaños), sus módulos `@recurso` y, si hace falta, `validar.js`. `fabricar.sh <juego>` lo hace todo; `npm test` valida los sprites. Lee su `README.md` antes de tocarla.
- `games/<id>/index.html` + `game.json`: un juego. `games/_menu/` es el menú (las carpetas con `_` no se listan). `games/ejemplo/` es la plantilla de un juego con fichas, y `games/detector/` la herramienta de piezas físicas.

## Reglas (no romperlas)

- Para botones, usa `mesa.alTocar`, no `click`: funciona con ratón y dedo, y no se disparará con las patas de las piezas físicas.
- Los juegos reaccionan a los sucesos `pieza:*` y `dedo:*`, no a Pointer Events en bruto. "Jugada hecha" = `pieza:soltada`.
- Diseña como si las fichas fueran físicas: el juego no puede moverlas en la mesa real. `ficha.mover()` sirve para colocar, encajar o devolver, no como mecánica principal.
- La mesa no tiene "arriba": piensa en jugadores a todos los lados.
- Todo local: sin CDN ni internet. Los recursos van en la carpeta del juego.
- Unidades: px de CSS para la posición en pantalla y mm para la geometría de las piezas. Los ángulos van en grados, en el sentido de las agujas del reloj, con 0 hacia arriba de la pantalla.
- Juegos originales: se puede tomar un género como inspiración, pero sin copiar nombres, arte, personajes ni niveles.
