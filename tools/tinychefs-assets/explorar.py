# Tiny Chefs, fábrica de sprites: renderiza modelos sueltos del Food Kit con el estilo común,
# para elegir cuáles sirven (no genera sprites del juego).
#   blender --background --factory-startup --python explorar.py -- tomato cabbage meat-raw …
# Deja los PNG en salida/explorar/ (luego procesar.py hace una hoja de contacto).
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import estilo as E  # noqa: E402

nombres = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
salida = os.path.join(E.AQUI, "salida", "explorar")
E.escena_nueva()
for n in nombres:
    E.limpiar_objetos()
    o = E.kenney(n)
    E.escalar_a(o, 1.0)
    E.al_suelo(o)
    E.camara(240, 240, 1.5, (0, 0, 0.2), elevacion=E.CAMARA["ingredientes"])
    E.render(os.path.join(salida, n + ".png"))
    print("explorado", n, [round(x, 2) for x in E.medidas(o)])
