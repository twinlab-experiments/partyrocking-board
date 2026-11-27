# ✏️ Paper Ball Physics

Un juego de puzles con físicas: **lo que dibujas cobra vida**. Hay que meter una bola de papel arrugado en la papelera, pero no se puede mover la bola. Se dibujan rampas, puentes, barreras, piedras o pesos que caen, ruedan, empujan y hacen de palanca. Cada nivel admite muchas soluciones.

Pertenece al género de los puzles de dibujar objetos con físicas y se inspira en Crayon Physics Deluxe. Es un diseño propio: nombre, arte, niveles y código son originales, y la estética es la de una hoja de cuaderno con lápiz y ceras.

## Cómo se juega

- **Arrastrar** (ratón o dedo) dibuja. **Al soltar**, el dibujo se convierte en un objeto sólido con peso que cae, gira y choca.
  - Una línea es una tabla con su forma.
  - Si cierras la forma (acabas cerca de donde empezaste), queda rellena.
  - Un toque es una piedrecita.
- Un trazo **no puede atravesar** nada: se para al tocar un objeto.
- Al empezar, el mundo está **quieto** para pensar con calma: lo que dibujas se queda donde está. **▶** lo pone en marcha y **⏸** lo vuelve a parar. Se puede seguir dibujando durante la partida, y lo nuevo cae al momento.
- **↶** quita el último dibujo, **↺** empieza el nivel otra vez y 🔊 silencia el sonido. Los números de arriba sirven para cambiar de nivel (se desbloquean al superar el anterior).
- Si la bola se sale, vuelve a su sitio y el mundo se para otra vez. Lo dibujado se queda.
- Atajos de teclado: espacio (▶/⏸), Z (deshacer), R (reiniciar), N o Intro (siguiente nivel, al ganar) y M (sonido).

Varios jugadores pueden dibujar a la vez en una pantalla táctil: cada dedo hace su trazo.

## Niveles

| # | Nombre | Qué enseña |
|---|---|---|
| 1 | El primer dibujo | Un puente sobre el hueco. Un lápiz enseña dónde dibujar. |
| 2 | El precipicio | La bola llega lanzada y salta la papelera. Hay que ponerle una barrera. |
| 3 | El empujón | La bola está quieta: algo tiene que rodar o caer para empujarla. |
| 4 | La palanca | Un balancín con la bola en la cuchara. Algo pesado en el otro extremo la lanza. |
| 5 | El gran desafío | Repisa, cuesta, hoyo, muro y nube: puente largo, apoyo en la nube… |

`npm test` comprueba que **ningún nivel se gana sin dibujar** y que **cada nivel se gana con sus soluciones de ejemplo**.

## Arquitectura

Las reglas, los datos y la física no tocan el DOM: funcionan igual en el navegador y en Node (`test/paperball.js`). Así se pueden probar sin pantalla, y servirán de referencia para la futura versión en Unity.

| Módulo | Fichero | Qué hace |
|---|---|---|
| Configuración | `js/config.js` | Todos los parámetros: mundo, bola, trazos, papelera, tiempos. |
| Geometría | `js/geometria.js` | Simplificar trazos (Ramer-Douglas-Peucker), detectar formas cerradas y polígonos simples, áreas y centroides. |
| Niveles (datos) | `js/niveles.js` | Los 5 niveles como datos. |
| Level Manager | `js/gestor-niveles.js` | Orden, desbloqueo y progreso guardado. |
| Physics Engine | `js/fisica.js` | Envuelve Matter.js: monta el nivel y convierte los trazos en cuerpos dinámicos. Paso fijo, límites y sucesos de choque. |
| Game State Manager | `js/partida.js` | Estados (`preparando`, `jugando`, `pausado`, `ganado`), victoria, bola perdida y deshacer. |
| Drawing System | `js/dibujo.js` | Trazos en curso (uno por puntero), bloqueo al tocar objetos y paso a cuerpo físico. |
| Input Manager | `js/entrada.js` | Pointer Events, con eventos *coalesced* y varios punteros a la vez. |
| Renderer | `js/render.js` | Canvas 2D: papel, ceras, sombras, sprites estables, papelera con cara, partículas. |
| Audio Manager | `js/audio.js` | Sonidos sintetizados con WebAudio: lápiz, materializar, golpes, papelera y fanfarria. |
| Interfaz | `js/ui.js` + `estilo.css` | Botones grandes con iconos dibujados (usan `mesa.alTocar`) y la tarjeta de fin de nivel. |
| Arranque | `js/juego.js` | Une los módulos y lleva el bucle (física a 60 pasos por segundo fijos; dibujo a cada fotograma). |

**Cómo se convierte un trazo en objeto** (`fisica.js`):
- **Línea abierta:** un rectángulo por tramo (con el grosor del trazo) y un círculo en cada esquina, unidos en un cuerpo compuesto.
- **Forma cerrada:** se divide en piezas convexas con poly-decomp. Cada pieza va en su sitio y todas forman un cuerpo compuesto. Si la forma se cruza consigo misma, se queda como contorno.
- **Puntito:** un círculo.

La masa sale del área por la densidad. Cada cuerpo guarda su forma en coordenadas locales, así que el dibujo y el cuerpo físico coinciden siempre.

**Ajustes de físicas que importan:**
- Matter.js multiplica por 4 la inercia de los cuerpos. Con eso la bola rodaba al 60 % de su velocidad real. La bola usa la inercia de una esfera hueca (0,6·m·r²) y los dibujos 1,5 veces la real, para que vuelquen y rueden con naturalidad.
- Cada paso de 1/60 s se divide en 2 subpasos y las velocidades tienen un tope, para que nada atraviese los trazos finos ni salga disparado tras un choque raro.
- Como mucho hay 40 dibujos (el más antiguo desaparece). Lo que sale del escenario se elimina.

**Librerías:** Matter.js 0.20 y poly-decomp 0.3, copiadas en `vendor/` (licencia MIT, ver `vendor/LICENCIAS.txt`) para que todo funcione sin internet.

## Añadir un nivel

1. En `js/niveles.js`, copia un nivel y cámbialo. Usa coordenadas del mundo (1920 × 1080, con y hacia abajo):
   - `bola` (centro, radio 28);
   - `papelera` (centro de la base);
   - `solidos` (polígonos fijos, pueden ser cóncavos);
   - `objetos` dinámicos (`poligono` o `circulo`, con `pivote` opcional para balancines);
   - `decoracion` (solo se ve: `sol`, `nube`, `hierba`, `flecha`);
   - `pista` (dos o tres palabras);
   - `ayuda` (trazo fantasma, opcional).
2. Añade al menos una entrada en `soluciones`: los trazos tal como los dibujaría un jugador.
3. Añádelo a la lista que devuelve el fichero y ejecuta `npm test`. Te dirá si se gana sin dibujar (mal) y si tus soluciones lo resuelven (bien).
4. Juégalo: `npm start` → http://localhost:8080/games/paperball/

Consejos de diseño, aprendidos al ajustar estos niveles:
- La bola rueda mal contra el extremo de un trazo apoyado en el suelo, porque el grosor del trazo hace de escalón. Funciona mejor que la bola **caiga sobre** lo dibujado (un saliente donde apoyar un puente, por ejemplo).
- Los trazos son objetos con peso: un puente necesita apoyo en los dos extremos.
- Deja libre la franja de arriba (números de nivel, pista y botones).

## Pendiente

- Probarlo en la pantalla táctil de 24" y ajustar el grosor de los trazos y el tamaño de los botones.
- Chinchetas para fijar dibujos al fondo y cuerdas: amplían mucho las soluciones.
- Editor de niveles: el formato de datos y las soluciones ya están preparados.
- Versión en Unity reutilizando `niveles.js`, `config.js` y las reglas de `partida.js`.
