#!/usr/bin/env bash
# Tiny Chefs: genera los sprites (todos o los que se pidan), limpia sus sombras, actualiza el
# manifest y revisa el resultado. Los sprites se guardan en WebP (procesar.py webp).   tools/tinychefs-assets/fabricar.sh [--solo …|--categoria …]
# BLENDER: ruta de blender (por defecto, la de PATH).
set -e
cd "$(dirname "$0")"
BLENDER="${BLENDER:-blender}"
mkdir -p salida
"$BLENDER" --background --factory-startup --python-exit-code 1 --python generar.py -- "$@" | grep -E "✓|generados|Error|Traceback" || true
xargs -a salida/generados.txt -d '\n' python procesar.py sombras
xargs -a salida/generados.txt -d '\n' python procesar.py webp
node generar-manifest.js
python procesar.py revisar
