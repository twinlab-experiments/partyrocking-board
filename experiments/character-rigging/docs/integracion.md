# Integración en Circle & Snap (preparada, sin activar)

El juego **no se ha tocado**. El adaptador (`adapters/circleandsnap.js`) y su correspondencia de eventos están listos y probados en Node (`tests/motor.test.js`).

## Lo que hace hoy el juego con los guías (`games/circleandsnap/js/juego.js`)

| Momento (código) | Hoy |
|---|---|
| Al cargar: `CSPersonajes.cargarPrivados()` y `ilustradaPara` | Paquete privado, guías ilustradas o cachorros por capas |
| `sonido.alHablar` / `alCallar` | `g.hablando` y `g.boca` (la boca con el audio) |
| `partida.on("mision")` | bluey `saludar` (la primera) o `reposo` |
| `on("acierto")` | bingo `sorpresa`; al revelar la foto, los dos `alegria` |
| `on("fallo")` | bingo `sorpresa` (rodeó otra cosa) o `hablar` |
| `on("pista")` nivel ≥ 2 | bingo `señalar` hacia el objetivo |
| `on("completada")` | los dos `celebrar` 3,5 s |
| Mapa → escena, álbum | Transición; bluey `saludar` o `alegria` |

## La propuesta (siempre positiva: un fallo anima a seguir, nunca regaña)

| Evento | bluey (propone, enérgico) | bingo (ayuda, tierno) |
|---|---|---|
| Inicio de partida (`mision`, n = 0) | `alegria` + alegre | `animar` + animando |
| Presentar el objetivo (`mision`) | `hablar` y luego `señalar` + pensativa | `reposo` + alegre |
| Instrucciones (`alHablar`) | `hablar` (boca con el audio) | — |
| Espera | `reposo` (respira, parpadea, mira) | `reposo` |
| Buscando (sin trazo durante ~5 s) | `pensar` + pensativa | `pensar` |
| Acierto (`acierto`, `alRevelar`) | `alegria` + emocionada | `alegria` + emocionada |
| Fallo (`fallo`) | `reposo` + alegre | `animar` + animando («¡Otra vez!») |
| Pista (`pista` ≥ 2) | `señalar` al objetivo | `animar` |
| Reto completado (`completada`) | `celebrar` + emocionada (confeti con el evento `aterriza`) | `celebrar` |
| Cambio de escenario (`irA`) | `andar` hasta el borde y vuelta | `andar` |

`EVENTOS` y `aplicarEvento(guias, evento, {objetivo})` lo implementan. Los sonidos se pueden colgar de los eventos del motor: `salta`, `aterriza` y `paso`.

## Pasos para activarlo (cuando se decida)

1. En `juego.js`, al cargar, crear las guías con el adaptador. Así sigue funcionando todo lo que ya llama a `poner`, `actualizar`, `dibujar`, `cabeza`, `hablando` y `boca`:
   - si hay un paquete por hueco, `assets/privados/<hueco>/manifest.json`, cargarlo;
   - si no, usar el contrato `personajes.json` con `desdeContratoPrivado`, que da el nivel 1, igual que hoy.

   ```js
   const pq = await MesaPersonaje.cargar("assets/privados/bluey/manifest.json").catch(() => null);
   if (pq) guias.bluey = new MesaGuiaAnimada.GuiaAnimada("bluey", C.guias.bluey, pq);
   ```

2. Cambiar los `poner(...)` de los sucesos por `aplicarEvento(guias, "acierto")`… según la tabla, y añadir el estado «buscando» (un temporizador sin interfaz).
3. Mantener `?privados=0` y el respaldo: sin paquete, las guías de siempre.
4. Llevar `personaje.js` y `validar.js` a `public/lib/`, y el adaptador a `games/circleandsnap/js/`. Añadir sus pruebas a `npm test` y una prueba e2e del juego con un paquete de prueba propio, porque en Git no puede haber uno privado.
5. Probar en la Lenovo: FPS con dos guías articulados, legibilidad del señalar y comprensión de las expresiones por la niña.

**Recursos necesarios para los personajes autorizados:** ver `paquetes.md`, apartado «Qué haría falta». Sin ellos, el juego sigue con sus guías originales.
