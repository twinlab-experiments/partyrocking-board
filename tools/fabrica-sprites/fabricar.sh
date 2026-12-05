#!/usr/bin/env bash
# Fábrica de sprites de PartyRocking Board: genera los sprites de un juego (todos o los que se
# pidan), limpia sus sombras, los pasa a WebP, actualiza el manifest y revisa el resultado.
#
#   tools/fabrica-sprites/fabricar.sh <juego> [--solo id1,id2 | --categoria cat]
#
# <juego>: una carpeta de juegos/ (tinychefs…). BLENDER: ruta de blender (por defecto, la de PATH).
# Los juegos con «motor»: "2d" en su juego.json no usan Blender (ver nucleo/dibujo2d.py). Si el
# juego tiene juegos/<juego>/importar.py (arte importado con su receta, p. ej. el ilustrado de
# Circle & Snap), se ejecuta después del dibujo.
set -e
cd "$(dirname "$0")"
JUEGO="${1:?uso: fabricar.sh <juego> [--solo …|--categoria …]}"
shift
BLENDER="${BLENDER:-blender}"
mkdir -p "salida/$JUEGO"
# Motor 2d (Circle & Snap): sin Blender. Pillow pinta las figuras planas que describe el juego.
if [ "$(node -e "console.log(require('./juegos/$JUEGO/juego.json').motor || 'blender')")" = "2d" ]; then
  node "juegos/$JUEGO/exportar.js" > "salida/$JUEGO/figuras.json"
  python nucleo/dibujo2d.py "$JUEGO" "$@"
  xargs -a "salida/$JUEGO/generados.txt" -d '\n' python nucleo/procesar.py "$JUEGO" webp
  # (el arte importado con receta: restaura lo que falte y no reescribe lo que ya está bien)
  if [ -f "juegos/$JUEGO/importar.py" ]; then python "juegos/$JUEGO/importar.py" "$@"; fi
  node generar-manifest.js "$JUEGO"
  python nucleo/procesar.py "$JUEGO" revisar
  exit
fi
"$BLENDER" --background --factory-startup --python-exit-code 1 --python nucleo/generar.py -- --juego "$JUEGO" "$@" | grep -E "✓|generados|Error|Traceback|no hay juego" || true
xargs -a "salida/$JUEGO/generados.txt" -d '\n' python nucleo/procesar.py "$JUEGO" sombras
xargs -a "salida/$JUEGO/generados.txt" -d '\n' python nucleo/procesar.py "$JUEGO" webp
node generar-manifest.js "$JUEGO"
python nucleo/procesar.py "$JUEGO" revisar
