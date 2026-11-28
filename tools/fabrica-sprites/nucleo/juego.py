# Fábrica de sprites: la configuración de cada juego (juegos/<juego>/juego.json). Sin bpy: la usan
# tanto los scripts de Blender (generar.py, explorar.py) como los de Pillow (procesar.py).
#
#   J = cargar("tinychefs")         → dict con lo del juego.json y:
#       J["id"], J["dir"] (juegos/<juego>/), J["assets_abs"] (la carpeta de sprites del juego),
#       J["salida"] (salida/<juego>/, para lo temporal)
#   nombre_de(argv)                 → el juego de `--juego X` (o de la variable JUEGO)
#
# juego.json:
#   assets      carpeta de sprites del juego, desde la raíz del repositorio (games/<id>/assets)
#   modulos     los módulos de juegos/<juego>/ que registran recursos (@recurso), en orden
#   kenney      el pack de Kenney que usa ({pack, nombre, url}; se descarga en descargas/kenney-<pack>/)
#   camara      elevación por defecto ("elevacion") y por categoría, en grados
#   tamanos     tamaño de fichero por categoría (la validación lo comprueba)
#   revision    excepciones de procesar.py revisar: borde_libre (carpetas que pueden tocar el
#               borde), poco_visible ({carpeta: fracción mínima}), variantes_iguales (carpeta
#               cuyas variantes <cosa>-<estado> deben medir lo mismo)
import json
import os

NUCLEO = os.path.dirname(os.path.abspath(__file__))
FABRICA = os.path.dirname(NUCLEO)
RAIZ = os.path.abspath(os.path.join(FABRICA, "..", ".."))


def cargar(nombre):
    carpeta = os.path.join(FABRICA, "juegos", nombre)
    ruta = os.path.join(carpeta, "juego.json")
    if not os.path.exists(ruta):
        disponibles = sorted(d for d in os.listdir(os.path.join(FABRICA, "juegos")) if os.path.isdir(os.path.join(FABRICA, "juegos", d)))
        raise SystemExit(f"no hay juego «{nombre}» en la fábrica (hay: {', '.join(disponibles)})")
    with open(ruta, encoding="utf-8") as f:
        J = json.load(f)
    J["id"] = nombre
    J["dir"] = carpeta
    J["assets_abs"] = os.path.join(RAIZ, J["assets"])
    J["salida"] = os.path.join(FABRICA, "salida", nombre)
    J.setdefault("modulos", [])
    J.setdefault("camara", {"elevacion": 70.0})
    J.setdefault("tamanos", {})
    J.setdefault("revision", {})
    return J


def nombre_de(argv):
    if "--juego" in argv:
        return argv[argv.index("--juego") + 1]
    if os.environ.get("JUEGO"):
        return os.environ["JUEGO"]
    raise SystemExit("falta el juego: --juego <id> (o JUEGO=<id>)")
