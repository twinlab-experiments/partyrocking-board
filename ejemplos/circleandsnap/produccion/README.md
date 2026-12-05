# Circle & Snap: originales de producción

Estos másteres son la entrada de la renovación artística, **no los assets que carga el juego**. La versión jugable sigue en `games/circleandsnap/` y no se modifica con este paquete. Véanse [el inventario](inventario.json) y el [prompt de integración](PROMPT_CLAUDE_CODE.md).

## Orden recomendado

1. **Kitchen:** fondo sin objetivos, hojas de alimentos y objetos, y solo las capas ambientales que pasen la prueba de alineación en el juego.
2. **Interfaz:** portada, mapa, álbum, iconos, pegatinas y efectos. Texto, fotos, botones y estados se componen en el juego.
3. **Farm y Safari:** maestros de cada animal, variantes y elementos ambientales. Integrar por familia una vez validada Kitchen.
4. **Guías:** usar el zorro y la liebre originales como base de reposo y celebración. El comportamiento actual del motor sigue siendo el respaldo.

Las hojas originales no se copian tal cual a `games/circleandsnap/assets/`. Recortar cada celda, limpiar halos o píxeles aislados sin destruir el alfa suave, respetar el punto de apoyo y convertir a WebP. Los fondos cercanos a 16:9 se adaptan al lienzo de 1920×1080 con encuadre controlado. No tratar las placas ni las poses como animaciones ya integradas.

## Procedencia y alcance

Solo se incluyen recursos gráficos originales del proyecto creados con ChatGPT Images y documentación técnica propia. No se incluyen imágenes, voces ni música de Bluey/Bingo, Material de franquicia, archivos domésticos ni fuentes descargadas de terceros. No se asigna una licencia pública nueva a estos archivos. La autorización del proyecto para publicar los originales no se extiende a material de terceros. La carga local de archivos autorizados sigue fuera de Git.

Validación aquí: archivo PNG legible, dimensiones, transparencia y revisión visual.

**Integración:** la hace la receta de la fábrica, `tools/fabrica-sprites/juegos/circleandsnap/receta.json`, con `importar.py`. Recorta las celdas, limpia el alfa, encaja cada sprite en su caja y lo convierte a WebP; estos másteres no se modifican ni se cargan en el juego. Lo que no se usa y por qué está en `sin_usar` y `descartes` de la receta y en [`games/circleandsnap/ASSETS.md`](../../../games/circleandsnap/ASSETS.md). `npm test` comprueba que los sha256 de la receta son los de este inventario.
