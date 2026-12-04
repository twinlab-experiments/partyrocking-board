# Circle & Snap — My Little Photo Album

**Estado: implementado y jugable** (ver [`games/circleandsnap/README.md`](../../games/circleandsnap/README.md)); falta la prueba en la Lenovo. Aventura educativa familiar no oficial para 4–8 años (prioridad: 5 años). Inspirada en Bluey's Happy Snaps, con Bluey y Bingo como referencias reconocibles del prototipo familiar. Su mecánica propia es escuchar inglés, buscar un objeto, rodearlo, fotografiarlo y completar un álbum. No requiere piezas físicas en el MVP. El juego debe ser divertido sin parecer una ficha escolar.

## Experiencia y alcance

- Menú ilustrado de destinos, álbum compartido y dos personajes guía visibles. Bluey propone retos; Bingo ayuda y celebra. Los personajes no necesitan desplazarse para el MVP.
- Mundo fijo 1920 × 1080, ilustración 2D plana y cálida, vista frontal o ligeramente elevada, objetos grandes, bien separados, siluetas reconocibles y espacio para trazar alrededor. HUD mínimo, botón de repetir audio y álbum, vista girable para la mesa. Sin temporizador ni vidas.
- Primer destino completo: cocina. Después, granja y safari. Seis objetivos por expedición y distractores moderados; variar posiciones compatibles entre partidas para evitar aprender únicamente la ubicación. Sin exigir saber leer.
- Al iniciar: pronunciar la palabra con apoyo visual (nivel 1) o una instrucción oral sin imagen inicial (nivel 2). Ejemplo: «Find the apple!». Repetir a petición; ayuda progresiva con silueta y resaltado suave.
- La niña rodea el objeto con el dedo o ratón. Un trazo suficientemente cerrado y específico activa la captura. Si rodea un objeto incorrecto, nombrarlo amablemente («That's a banana! Can you find the apple?») y permitir otro intento. No marcar con una cruz roja. Si la selección es ambigua, pedir un círculo más pequeño. Un modo libre separado puede permitir fotografiar cualquier elemento.
- Captura: contorno dibujado se convierte en marco, enfoque, obturador y flash suave localizado (sin destello a pantalla completa ni parpadeos repetidos), fotografía recortada del escenario sin HUD ni trazo, polaroid que emerge y vuela al álbum, celebración y pronunciación de la palabra. Siguiente misión después de la locución.
- Álbum por destino: seis huecos, fotos capturadas realmente en la partida, etiquetas inglesas, pegatinas y celebración al completar página. Tocar la foto reproduce su nombre. Miniaturas comprimidas en IndexedDB, metadatos/progreso con claves propias y opción de borrar álbum. No usar cámara ni micrófono reales. Persistencia local, sin cuentas.
- Uno o dos jugadores cooperativos, un álbum común; trazos por pointerId, colores por jugador y deduplicación de aciertos simultáneos. Prioridad inicial: experiencia individual; segunda mano como ayuda, sin competición.

| Destino | Vocabulario inicial | Interacción ambiental |
|---|---|---|
| The Kitchen | apple, banana, milk, bread, cheese, spoon | Puerta de nevera/armario, vapor suave, objetos que aparecen. |
| The Farm | cow, pig, sheep, horse, chicken, duck | Parpadeos, caminar despacio, sonidos de animales. |
| The Safari | lion, elephant, giraffe, zebra, monkey, butterfly | Animales que respiran, pasean, se esconden o asoman. |

Evolución: Bedroom, Park, Beach, Supermarket, City, School, Birthday Party. Retos posteriores: «Find the red apple», «Find two apples», tamaños, posiciones, grupos y pequeñas sumas. No convertir estas extensiones en requisito del MVP.

## Reconocimiento de trazos

Reutilizar la geometría y los patrones de entrada de Paper Ball Physics, sin introducir Matter.js si no hace falta. Reglas UMD sin DOM: trazo por puntero, simplificación de puntos, cierre relativo al tamaño y tolerancia calibrada, área mínima/máxima, polígono no degenerado, punto en polígono y cobertura de la silueta/área de hitbox. Aceptar círculos irregulares y casi cerrados; rechazar líneas, zigzags y rodear toda la pantalla. La selección debe distinguir objetos y no aprobar simplemente porque el objetivo está dentro de un círculo enorme. Resolver candidatos con cobertura y precisión; pedir aclaración si es ambiguo. En animales móviles, evaluar una posición coherente del objetivo al finalizar y limitar su velocidad o estabilizarlo durante el gesto si es necesario. Gestionar cancelaciones y bloquear duplicados mientras se confirma la captura. Separar dibujo, selección, misión y persistencia.

## Dirección artística y animaciones (prioridad P0)

Bluey y Bingo deben ser identificables si se dispone de recursos autorizados: mantener silueta, manchas, colores, proporciones, ojos, orejas, expresiones y tamaños relativos del modelo oficial. Evitar convertirlos a low-poly o reinterpretarlos como modelos 3D. Para un repositorio público, usar personajes originales de reserva y una capa local configurable de recursos autorizados; no incluir archivos protegidos ni presentarlos como CC0. El modo privado debe usar las ilustraciones fieles solo cuando el usuario aporte permiso y recursos apropiados.

- Estética 2D de contornos limpios y colores planos; escenarios cálidos con profundidad por capas, sombras suaves, fondo con contraste inferior a los objetivos. Reutilizar alimentos de Tiny Chefs solo si encajan visualmente o adaptarlos/generar equivalentes 2D.
- Preparar **sprites de poses o fotogramas** para reposo, parpadeo, saludo, señalar, sorpresa, alegría, celebración y hablar. No limitarse a desplazar un PNG estático. Combinar animación por poses (6–12 fps como referencia artística, configurable) con interpolación de posición, escalado/squash-and-stretch y pequeños movimientos a 60 fps. Mantener el punto de apoyo y dimensiones constantes; sincronizar apertura de boca de forma aproximada con duración de locuciones, sin pretender lip-sync realista. Usar animación por capas cuando conserve mejor el dibujo.
- Animar también los escenarios: puerta que abre, alimentos que aparecen, animales con ciclos de andar/reposo, mariposas, pequeñas reacciones al tocar. Hitboxes coherentes con lo visible, objetivos no tapados por HUD/personajes.
- Efectos P0: trazo tipo cera de color, marcador de enfoque con pulso, confirmación que transforma contorno en marco, flash breve local, obturador, foto instantánea con animación de entrada/vuelo al hueco del álbum, estrellas/confeti contenido y reacción del personaje. Objeto incorrecto: animación de atención amable. Pistas con pulso suave. Reducir movimiento y partículas con `?efectos=poco|nada`; siempre conservar feedback funcional y evitar destellos fuertes.
- Usar `MesaEfectos` para partículas, ondas, destellos, confeti y estrellas, y `MesaSprites` para cargar imágenes. Los efectos responden a sucesos de reglas; no cambian hitboxes ni progreso. Render del fondo en caché, animaciones independientes de simulación, límites de partículas.
- Reutilizar la fábrica `tools/fabrica-sprites/` (consultar su README): Blender headless + Pillow, manifest, WebP y validación. Para arte 2D **no forzar Blender/Cycles ni shadow catcher**: añadir una vía de importación/render 2D reproducible (por ejemplo, fuentes SVG/PNG propias o autorizadas y procesado Pillow) que preserve transparencia, colores y encuadre; integrar catálogo, generación de manifest y validación existentes con excepciones justificadas. Registrar fuente/licencia por recurso; los sprites privados no entran en la validación pública ni se etiquetan como procedurales. Mantener dibujo por código de respaldo y `?sprites=0`. Validar primero una escena y un personaje animado mediante captura y hoja de contacto antes de producir todo. No eliminar los recursos o cambiar el estilo de los otros juegos.

## Voces, música y sonidos (prioridad P0)

- Inglés claro, preferiblemente australiano: vocabulario aislado, instrucciones, repetición, pistas y felicitaciones. Dos voces genéricas distintas o narrador original, con licencia; no imitar ni clonar las voces de los menores del reparto. Voces originales únicamente con grabaciones y permisos aportados legítimamente. La disponibilidad de muestras públicas no autoriza su reutilización.
- Audio pregrabado local (OGG/MP3/WAV), manifest de frase → archivo, sin APIs ni CDN en ejecución. Si no existen audios, alternativa original/locución del sistema offline cuando disponible, claramente indicada; no considerar el requisito de audio cumplido si faltan las locuciones.
- Música original cálida y juguetona: piano, pizzicato, percusión ligera, ambientación diferente por destino y álbum. Música oficial solo con licencia aplicable, sin copiar melodías ni extraerlas de vídeos. Usar MesaSonido para efectos sintetizados y ampliar reproducción local si hace falta. Sonidos de animales, dibujo, enfoque, obturador, hojas y celebración.
- Volumen de música, voces y efectos separado; bajar música durante locuciones, cola de voz sin solapamientos, repetir instrucción, desbloquear WebAudio con gesto y respetar silencio persistente. El aprendizaje oral debe seguir siendo comprensible.

## Arquitectura

`games/circleandsnap/`: index.html, game.json, estilo.css, README.md, ASSETS.md, js/ (config, escenarios, vocabulario, reconocimiento, partida, entrada, album, render, audio, ui, juego), assets/ y manifest. Prefijo global CS*, `window.circleandsnap`, claves circleandsnap.*. Ajustar nombres a las convenciones del repo. JavaScript sin compilar, UMD sin DOM para reglas, Canvas 2D y HTML/CSS, paso fijo 1/60 s y requestAnimationFrame, offline. Separar datos de mapas, objetivos, hitboxes, audios y comportamiento. Operaciones semánticas para iniciar/finalizar trazo, seleccionar, confirmar captura y avanzar reto; usar `mesa.alTocar` para botones. Reutilizar MesaSprites, MesaEfectos, MesaSonido, gestor de niveles donde proceda. No activar reconocimiento de parejas para el MVP; futura cámara/lupa física opcional. Capturar únicamente la escena del juego a un canvas auxiliar, con recursos locales para evitar tainted canvas. Proteger progreso frente a errores de cuota.

## Plan y criterios de aceptación

1. Cocina jugable de principio a fin: seis palabras, locuciones, círculo tolerante, reacción de personajes, foto animada, álbum persistente y menú. Probar dirección artística con capturas reales a 1920 × 1080 antes de multiplicar assets.
2. Granja y safari como datos, nuevos comportamientos y audio. Dos niveles de comprensión y pistas.
3. Pulido de animaciones, música, modo cooperativo y expansión a colores/cantidades. Mantener alcance pequeño si falta validación.
4. Pruebas UMD en `test/circleandsnap.js` integradas en npm test: círculos perfectos/irregulares/casi cerrados, trazos inválidos, múltiples candidatos, selección incorrecta, cancelación, dedos simultáneos, no duplicados, progreso y datos válidos. E2E Chromium: jugar cocina, audio/repetición, fotografía y persistencia tras recargar, modo sin sprites y sin efectos; revisar capturas y consola. Ejecutar regresión de los cuatro juegos existentes y validación de assets. Pruebas reales en Lenovo pendientes: tamaño de objetivos, comodidad de dibujo y comprensión oral; no afirmar validación física por simulación.
5. Actualizar README principal, CLAUDE.md si cambia arquitectura compartida, README/ASSETS.md del juego y fábrica. Commits en español. No limitarse a una demo; entregar un juego completo en el primer destino.

## Referencias

Ver [README de referencias](README.md) y [script de descarga](descargar_referencias.py). Las referencias protegidas se consultan localmente, nunca se añaden al repositorio público sin autorización. Las láminas SVG de esta carpeta son bocetos propios, no imágenes oficiales de Bluey ni gráficos definitivos.
