# Tiny Chefs, fábrica de sprites: genera los PNG del juego con Blender.
#
#   blender --background --factory-startup --python-exit-code 1 --python generar.py -- [opciones]
#     (sin opciones)          todos los recursos
#     --solo id1,id2,…        solo esos (ids del catálogo, p. ej. ingredientes/tomate)
#     --categoria platos      solo una categoría
#     --lista                 escribe catalogo.json y no renderiza
#
# Cada recurso está registrado por su módulo (ingredientes.py, estaciones.py, platos.py…) con su
# ruta dentro de games/tinychefs/assets/, su tamaño, su fuente (Kenney CC0 o procedural) y una
# función que monta la escena. Este fichero solo los recorre: limpia, monta, encuadra y renderiza.
# Después: node generar-manifest.js (actualiza assets/manifest.json) y python procesar.py revisar.
import json
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import estilo as E  # noqa: E402
import registro as REG  # noqa: E402
import ingredientes  # noqa: E402,F401  (registran sus recursos al importarse)
import estaciones  # noqa: E402,F401
import platos  # noqa: E402,F401
import utensilios  # noqa: E402,F401
import mobiliario  # noqa: E402,F401
import comensales  # noqa: E402,F401
import efectos  # noqa: E402,F401
import fondos  # noqa: E402,F401
import temas  # noqa: E402,F401


def opciones():
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    op = {"solo": None, "categoria": None, "lista": False}
    i = 0
    while i < len(args):
        if args[i] == "--solo":
            op["solo"] = set(args[i + 1].split(",")); i += 1
        elif args[i] == "--categoria":
            op["categoria"] = args[i + 1]; i += 1
        elif args[i] == "--lista":
            op["lista"] = True
        i += 1
    return op


def catalogo():
    datos = [{k: v for k, v in r.items() if k != "montar"} for r in REG.RECURSOS]
    with open(os.path.join(E.AQUI, "catalogo.json"), "w", encoding="utf-8") as f:
        json.dump(datos, f, ensure_ascii=False, indent=1)


def main():
    op = opciones()
    catalogo()
    if op["lista"]:
        print(f"catálogo: {len(REG.RECURSOS)} recursos")
        return
    E.escena_nueva()
    hechos = 0
    hechas = []
    t0 = time.time()
    for r in REG.RECURSOS:
        if op["solo"] and r["id"] not in op["solo"]:
            continue
        if op["categoria"] and r["categoria"] != op["categoria"]:
            continue
        E.limpiar_objetos()
        E.suelo_visible(True)
        E.bpy.data.objects["suelo"].location.z = 0
        r["montar"]()
        destino = os.path.join(E.SALIDA_JUEGO, r["ruta"])
        E.render(destino)
        hechos += 1
        print(f"  ✓ {r['ruta']} ({r['tam'][0]}×{r['tam'][1]})")
        hechas.append(destino)
    print(f"generados {hechos} sprites en {time.time() - t0:.0f} s")
    # la lista de lo generado, para limpiar sus sombras una sola vez (procesar.py sombras)
    with open(os.path.join(E.AQUI, "salida", "generados.txt"), "w", encoding="utf-8") as f:
        f.write(chr(10).join(hechas))


main()
