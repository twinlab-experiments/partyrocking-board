#!/usr/bin/env bash
# Fábrica de sprites de PartyRocking Board: genera los sprites de un juego (todos o los que se
# pidan), limpia sus sombras, los pasa a WebP, actualiza el manifest y revisa el resultado.
#
#   tools/fabrica-sprites/fabricar.sh <juego> [--solo id1,id2 | --categoria cat]
#
# <juego>: una carpeta de juegos/ (tinychefs…). BLENDER: ruta de blender (por defecto, la de PATH).
set -e
cd "$(dirname "$0")"
JUEGO="${1:?uso: fabricar.sh <juego> [--solo …|--categoria …]}"
shift
BLENDER="${BLENDER:-blender}"
mkdir -p "salida/$JUEGO"
"$BLENDER" --background --factory-startup --python-exit-code 1 --python nucleo/generar.py -- --juego "$JUEGO" "$@" | grep -E "✓|generados|Error|Traceback|no hay juego" || true
xargs -a "salida/$JUEGO/generados.txt" -d '\n' python nucleo/procesar.py "$JUEGO" sombras
xargs -a "salida/$JUEGO/generados.txt" -d '\n' python nucleo/procesar.py "$JUEGO" webp
node generar-manifest.js "$JUEGO"
python nucleo/procesar.py "$JUEGO" revisar
