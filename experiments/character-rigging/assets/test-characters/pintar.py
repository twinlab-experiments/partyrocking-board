# Pinta las piezas de los personajes de prueba con el motor 2d de la fábrica (el mismo dibujo que el
# juego) y escribe los paquetes: partes/*.webp y manifest.json en games/circleandsnap/personajes/<id>/.
#   node experiments/character-rigging/assets/test-characters/generar.js
#   python experiments/character-rigging/assets/test-characters/pintar.py
import json
import os
import sys

AQUI = os.path.dirname(os.path.abspath(__file__))
EXP = os.path.abspath(os.path.join(AQUI, "..", ".."))
RAIZ = os.path.abspath(os.path.join(EXP, "..", ".."))
sys.path.insert(0, os.path.join(RAIZ, "tools", "fabrica-sprites", "nucleo"))
from dibujo2d import pintar  # noqa: E402
from procesar import a_webp  # noqa: E402

SAL = os.path.join(RAIZ, "tools", "fabrica-sprites", "salida", "personajes-prueba")
figuras = json.load(open(os.path.join(SAL, "figuras.json"), encoding="utf-8"))
manifests = json.load(open(os.path.join(SAL, "manifests.json"), encoding="utf-8"))
for fig in figuras:
    destino = os.path.join(EXP, fig["ruta"])
    os.makedirs(os.path.dirname(destino), exist_ok=True)
    im = pintar(fig, 4)
    im.save(destino)
    a_webp(destino)
    print("  ✓", os.path.relpath(destino, EXP)[:-4] + ".webp", im.size)
for pid, m in manifests.items():
    ruta = os.path.join(EXP, "..", "..", "games", "circleandsnap", "personajes", pid, "manifest.json")
    with open(ruta, "w", encoding="utf-8", newline="\n") as f:
        json.dump(m, f, ensure_ascii=False, indent=1)
        f.write("\n")
    print("  ✓", os.path.relpath(ruta, EXP))
