# Esqueleto en tiempo real, hojas precalculadas o híbrido

Medido el 5 de diciembre de 2026 con el mismo personaje (`cachorro-a`) en las dos formas. Las medidas son de `tests/demo.e2e.js` (`screenshots/metricas.json`), en este equipo: Chromium de Playwright, Windows, ventana de 1920 × 1080. **No son medidas de la Lenovo**, que queda por probar.

| | A. Esqueleto (nivel 3/4) | B. Hojas (nivel 2) | C. Híbrido (el motor) |
|---|---|---|---|
| Ficheros del personaje | **6 piezas WebP, 42 KB** | 4 animaciones horneadas (reposo, señalar, celebrar, andar): **2,7 MB** | Piezas, más hojas solo donde aporten |
| Memoria de imagen decodificada | **1,1 MB** | **137 MB** (reposo 56, celebrar 37, señalar 25, andar 19) a escala 1 | Como A, más cada hoja que se use |
| Coste por fotograma (Chromium) | 6 personajes: 0,15 ms actualizar y 0,23 ms dibujar. 12: 0,18 y 0,32 ms | 6 personajes: 0,06 ms actualizar y **4,5 ms dibujar** (hojas enormes en la GPU) | Lo que cueste cada estrategia |
| FPS | 60 (también con 12 personajes) | 60 con 6 | 60 |
| Señalar a cualquier sitio (IK) | **Sí**, al punto exacto, con límites | No: una dirección horneada (se puede reflejar) | Sí |
| Expresiones a la vez que el cuerpo | **Sí** | No (horneadas) | Sí |
| Personalidad, velocidad y transiciones | Sí, en tiempo real (mezcla de poses) | Cambio de fps; las transiciones cortan de una hoja a otra | Sí |
| Calidad de dibujo | La de las piezas: costuras en hombros y caderas si las piezas no se completan por debajo | **La de un dibujo hecho a mano** si las hojas las dibuja un animador, y sin costuras | La mejor de cada caso |
| Fácil de producir | Piezas separadas y completas, con pivotes | Fotogramas dibujados o renderizados | — |
| Integración | Este motor | Este motor (o cualquier reproductor de hojas) | Este motor |

**Conclusión:**
- **Base: el híbrido, con el esqueleto como norma.** Pesa unas 60 veces menos en disco y unas 120 veces menos en memoria. Es lo único que deja señalar a un objeto que cambia de sitio en cada partida y combinar caras y cuerpo.
- **Las hojas, para un gesto concreto muy expresivo** que no salga con piezas rígidas (un giro de tres cuartos, un baile), dibujado o renderizado aparte. A tamaño reducido y con pocos fotogramas: 12–15 fps de animación pesan una fracción de lo medido aquí, que son 24 fps a tamaño completo.
- **Las poses completas (nivel 1)**, el contrato actual, siguen siendo el mínimo que siempre funciona: con transformaciones, cada pose y su fundido.

**En la mesa real**, la Lenovo, queda por medir:
- los FPS con el juego entero y 2 guías articulados;
- la memoria de imagen;
- el tiempo de carga desde el disco.
