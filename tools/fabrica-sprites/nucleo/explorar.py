# Fábrica de sprites: renderiza modelos sueltos del pack de Kenney de un juego con el estilo
# común, para elegir cuáles sirven (no genera sprites del juego).
#   blender --background --factory-startup --python nucleo/explorar.py -- --juego tinychefs tomato cabbage …
# Deja los PNG en salida/<juego>/explorar/ (luego procesar.py hace una hoja de contacto).
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import juego as JG  # noqa: E402
import estilo as E  # noqa: E402

args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
J = JG.cargar(JG.nombre_de(args))
E.configurar(J)
nombres = [a for i, a in enumerate(args) if a != "--juego" and (i == 0 or args[i - 1] != "--juego")]
salida = os.path.join(J["salida"], "explorar")
E.escena_nueva()
for n in nombres:
    E.limpiar_objetos()
    o = E.kenney(n)
    E.escalar_a(o, 1.0)
    E.al_suelo(o)
    E.camara(240, 240, 1.5, (0, 0, 0.2), elevacion=E.CAMARA.get("explorar", 42.0))
    E.render(os.path.join(salida, n + ".png"))
    print("explorado", n, [round(x, 2) for x in E.medidas(o)])
