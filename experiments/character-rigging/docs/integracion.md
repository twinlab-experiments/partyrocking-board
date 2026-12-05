# Integración en Circle & Snap (activada)

El motor ya mueve a los guías del juego. Lo que antes estaba aquí aislado se ha repartido así, sin copias:

| Antes (experimento) | Ahora |
|---|---|
| `runtime/personaje.js` | `public/lib/personaje.js` (`MesaPersonaje`, componente común de la plataforma) |
| `validators/validar.js` | `public/lib/validar-personaje.js` (`MesaValidarPersonaje`); la línea de órdenes sigue en `validators/cli.js` |
| `adapters/circleandsnap.js` | `games/circleandsnap/js/guias.js` (`MesaGuiaAnimada`: `GuiaAnimada`, `EVENTOS`, `aplicarEvento` y la carga de paquetes por hueco) |
| `character-packages/examples/{zorro, liebre, cachorro-a, cachorro-b}` | `games/circleandsnap/personajes/` (el índice de la demo apunta ahí) |

La demo, los importadores, el validador de disco, las hojas, el rig de OpenBone y las pruebas siguen en `experiments/character-rigging/`, y usan los mismos ficheros.

## Qué paquete lleva cada hueco

`MesaGuiaAnimada.cargar(huecos, { privados, ilustrado })`, el primero que cargue entero:

1. `assets/privados/<hueco>/manifest.json`: un paquete autorizado de cualquier nivel.
2. `assets/privados/personajes.json`: el contrato de siempre, como nivel 1 (`desdeContratoPrivado`).
3. `personajes/cachorro-c/` o `personajes/cachorro-d/` (nivel 3): los guías de por defecto, el cachorro azul y el naranja. `?guias=ilustradas` se los salta.
4. `personajes/zorro/` o `personajes/liebre/` (nivel 1), si están los sprites de las guías ilustradas.
5. `personajes/cachorro-a/` o `personajes/cachorro-b/` (nivel 3, articulados).

Un paquete que no carga entero se salta: le falta la imagen de reposo o una pieza del rig. Con `?motor=0`, `?sprites=0` o sin paquetes queda la Guía de siempre (`CSPersonajes.Guia`), y `?privados=0` se salta 1 y 2. `juego.js` crea primero las Guías de siempre, para que se vean mientras carga, y las sustituye al terminar la carga. Lo demás del juego (`poner`, `actualizar`, `dibujar`, `cabeza`, `hablando`, `boca`) no cambia.

## Sucesos

`aplicarEvento(guias, evento, datos)` sirve para las dos clases de guía. A la de siempre le pasa lo más parecido que sabe hacer (`CLASICA`: pensar → reposo, animar → saludar). La tabla con lo que hace cada guía está en el [README del juego](../../../games/circleandsnap/README.md#los-guías-huecos-bluey-y-bingo). Lo nuevo respecto a la propuesta:
- **Presentar el objetivo:** `bluey` señala **la tarjeta** (en el nivel 1), nunca el objeto, porque señalar el objeto es la pista.
- **Pista:** la señala `bingo`, el que ayuda, con un rastro de estrellitas de su mano al objetivo, porque las ilustradas no estiran el brazo. Mientras, `bluey` anima.
- **Cambio de escenario:** los dos entran andando desde fuera (`entrar`), y lo que se les pida mientras lo hacen al llegar.
- **Búsqueda:** tras `guiasBuscando` segundos (9, en `config.js`) sin dibujar ni hablar, piensan un rato; luego, otra vez a esperar.
- **Mirada:** miran la punta del trazo mientras se dibuja (`atender`).
- **Sonidos y partículas por los eventos del motor:** `salta` → `brinco`, `aterriza` → golpecito y estrellitas (confeti si está celebrando), `paso` → pasito. Se añaden en `js/audio.js`.

## Pruebas

- `test/circleandsnap.js`: los paquetes de los guías, el tamaño de las ilustradas, la forma de `GuiaAnimada` y los sucesos.
- `test/e2e/circleandsnap.js`: los guías en el juego, la entrada andando, los cachorros articulados, los paquetes privados de prueba (servidos por la prueba con arte propio), los incompletos, `?motor=0`, `?sprites=0`, `liberar` y el rendimiento.
- Capturas de antes (`?motor=0`) y después, y dos grabaciones cortas en [`screenshots/juego/`](../screenshots/juego/).

## Pendiente en la Lenovo

- FPS con el juego entero. En Chromium de este equipo: 60 FPS y unos 0,03–0,06 ms por fotograma para los dos guías, con la granja ilustrada, efectos y un dedo dibujando. **No es la Lenovo.**
- Si se entiende el señalar del cachorro naranja (brazo y rastro de estrellitas), y si se leen bien los cachorros sobre los fondos ilustrados.
- Si la entrada andando o el «pensar» distraen a la niña.

**Los personajes autorizados** siguen necesitando los recursos de [`paquetes.md`](paquetes.md#qué-haría-falta-para-cargar-los-personajes-autorizados-de-la-familia). Sin ellos, el juego usa sus guías originales.
