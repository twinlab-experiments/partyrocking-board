# Personajes animados (experimento)

Motor reutilizable de personajes 2D para los juegos de PartyRocking Board. Hace dos cosas:
- **combina** poses completas, hojas de sprites, piezas articuladas con su rig y animaciones por fotogramas clave;
- **se adapta** a lo que traiga cada paquete.

**Ya lo usa Circle & Snap** para sus dos guías ([integración](docs/integracion.md)). El motor y su validador están en `public/lib/` y el adaptador en el juego. Aquí quedan la demo, los importadores, el validador de disco, las hojas, el rig de OpenBone y las pruebas.

```bash
npm start                    # y abre http://localhost:8080/experiments/character-rigging/demo/
node experiments/character-rigging/tests/motor.test.js     # 15 pruebas sin navegador (también en npm test)
node experiments/character-rigging/tests/demo.e2e.js       # 6 pruebas de la demo en Chromium (también en npm run e2e)
node experiments/character-rigging/validators/cli.js experiments/character-rigging/character-packages/examples/*
```

## Qué hay

| Carpeta | Qué es |
|---|---|
| `public/lib/personaje.js` | **El motor** (`MesaPersonaje`, componente común): niveles, catálogo de animaciones con personalidad, mezclas, IK de señalar con límites, mirada, muelles, expresiones, eventos, andar, caché con liberación y API en español con alias en inglés. Ver [arquitectura](docs/arquitectura.md). |
| `public/lib/validar-personaje.js` + `validators/cli.js` | El validador de paquetes (el mismo en Node y en el navegador) y su línea de órdenes. |
| `importers/importar.js` | Importadores: contrato de Circle & Snap, carpeta de poses, piezas con rig, hojas (del motor, TexturePacker o Aseprite) y proyectos de OpenBone. |
| `games/circleandsnap/js/guias.js` | `GuiaAnimada`, con la misma forma que la Guía del juego, la carga de paquetes por hueco y la correspondencia de sucesos del juego a animaciones. **Activado**: ver [integración](docs/integracion.md). |
| `character-packages/` | `templates/`: manifest de cada nivel y el contrato de privados. `examples/`: los paquetes de hoja y de OpenBone, y el índice de la demo, que incluye los cuatro de los guías (en `games/circleandsnap/personajes/`). Todos con **arte propio** (ver [paquetes](docs/paquetes.md)). |
| `assets/test-characters/` | Cómo se hacen las piezas de los cachorros del juego: los provisionales, pintados con el motor 2d de la fábrica (`generar.js` y `pintar.py`), y el azul y el naranja, separados de sus sprites (`despiezar.py`, que con `--comprobar` despieza también el provisional A y lo compara con el pintado). |
| `rigs/openbone/` | El rig de prueba hecho con el MCP de OpenBone (JSON y GIF). |
| `exports/hojas/` | Hojas de sprites horneadas desde el rig por la demo (alternativa B). |
| `demo/` | La página de demostración. |
| `tests/` | Pruebas del motor (Node) y de la demo (Playwright), con el patrón de OpenBone para comparar. |
| `screenshots/` | Capturas de la demo y `metricas.json`; en `juego/`, capturas de Circle & Snap antes (`?motor=0`) y después, y dos grabaciones. |
| `docs/` | [Herramientas evaluadas](docs/herramientas.md), [arquitectura](docs/arquitectura.md), [paquetes](docs/paquetes.md), [comparativa A/B/C](docs/comparativa.md) e [integración](docs/integracion.md). |

## La demo

**Qué carga:**
- los paquetes de ejemplo, o una **carpeta de paquete** local (con el manifest y sus imágenes, sin subir nada);
- varios personajes a la vez (también ×6 para medir).

**Qué se puede probar:**
- cada **animación** y **expresión**;
- reproducir en bucle, pausa (espacio), fotograma a fotograma (→), reiniciar, velocidad y escala;
- tocar el escenario para **señalar**, **mirar** o **andar hasta ahí**, y decir una frase con la boca animada.

**Qué se puede ver:**
- **huesos**, **articulaciones** (rojo con límites) y **piezas sueltas** con su pivote;
- **comparación** con la imagen completa;
- fondos blanco, oscuro, cuadrícula de transparencia o el fondo ilustrado de **The Kitchen**;
- FPS y milisegundos por fotograma;
- el **validador** del paquete;
- la exportación de la animación a **hoja de sprites**.

Las partículas de celebración son las de la plataforma (`MesaEfectos`), lanzadas con los eventos `salta` y `aterriza` del motor.

## Personajes

Los paquetes de ejemplo usan solo arte propio del proyecto:
- los dos cachorros provisionales originales (nivel 3, articulados);
- el zorro y la liebre ilustrados (nivel 1);
- una versión en hojas (nivel 2);
- una versión hecha con OpenBone (nivel 4).

Sirven para validar el motor, no para sustituir a los guías definitivos. Los personajes autorizados de la versión familiar entran como **paquetes que aporta quien tenga los derechos**. [`docs/paquetes.md`](docs/paquetes.md) dice exactamente qué ficheros harían falta en cada nivel. Este experimento no ha recortado, vectorizado ni redibujado imágenes de esos personajes. Las referencias de `ejemplos/circleandsnap/referencias-privadas/` no se han usado.

## Resultados

| Qué | Resultado |
|---|---|
| Herramientas | OpenBone, con su MCP probado de punta a punta (43 llamadas reales: rig, animación, física, GIF, exportación) y un importador con conformidad comprobada contra su propio motor (< 0,6°, < 0,6 px). Rigby2D, MCP conectado (61 herramientas). Bone-2D no tiene MCP. Ver [herramientas](docs/herramientas.md). |
| Animaciones | Las ocho del encargo y las de Circle & Snap, con personalidad distinta en cada personaje. Bucles sin saltos, transiciones sin cortes y eventos para sonidos (probado). |
| Rendimiento (Chromium de este equipo, **no la Lenovo**) | 60 FPS con 12 personajes articulados: 0,5 ms por fotograma entre actualizar y dibujar. Las hojas cuestan unas 15 veces más al dibujar y unas 120 veces más en memoria. Ver [comparativa](docs/comparativa.md). |
| Memoria | Las imágenes se comparten entre personajes del mismo paquete y se sueltan al liberar el último: 0 en caché tras `liberarTodo`. |
| Pruebas | 15 del motor y 6 de la demo, sin errores de consola; y en el juego, 4 en Node y 6 en Chromium (guías, paquetes, respaldos, liberar y rendimiento). |

## Pendiente

- Probarlo en la Lenovo: FPS con el juego entero, el tacto y la memoria.
- Un importador de JSON tipo Spine o DragonBones (vía Bone-2D o Rigby2D).
- Deformación de mallas (OpenBone la tiene; este motor usa piezas rígidas).
- Cinemática inversa de dos huesos (codo y rodilla), para paquetes con antebrazos.
- Los paquetes autorizados de los guías definitivos (ver [paquetes](docs/paquetes.md)).
