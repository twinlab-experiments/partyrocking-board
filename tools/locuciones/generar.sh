#!/usr/bin/env bash
# Locuciones de Circle & Snap: todo el proceso (Windows). Deja los audios en
# games/circleandsnap/assets/voces/ (fuera de Git: se generan en cada equipo).
#   tools/locuciones/generar.sh
set -e
cd "$(dirname "$0")"
TMP="${TMPDIR:-/tmp}/locuciones-circleandsnap"
mkdir -p "$TMP"
node frases.js > "$TMP/frases.json"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File generar.ps1 "$(cygpath -w "$TMP/frases.json" 2>/dev/null || echo "$TMP/frases.json")" "$(cygpath -w "$TMP/wav" 2>/dev/null || echo "$TMP/wav")"
python procesar.py "$TMP/frases.json" "$TMP/wav"
