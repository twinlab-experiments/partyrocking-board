# Fábrica de sprites: el registro de recursos (lo rellenan los módulos de cada juego al importarse).
#
#   @recurso("ingredientes/tomate", "ingredients/raw/tomate.png", (180, 180), fuente="kenney:tomato")
#   def tomate(): …monta la escena y la cámara…
#
# `fuente` dice de dónde sale el modelo (para el inventario de licencias de ASSETS.md):
#   "kenney:<modelo>"   el pack de Kenney del juego, CC0 (juego.json, «kenney»)
#   "procedural"        hecho con primitivas en estos scripts (propio)
RECURSOS = []
LICENCIAS = {
    "kenney": "CC0 1.0 (Kenney)",                       # (generar.py pone el nombre y la web del pack del juego)
    "procedural": "propio (scripts de tools/fabrica-sprites)",
}


def recurso(id_, ruta, tam, fuente="procedural", categoria=None, notas=""):
    def registrar(fn):
        # (una fuente puede combinar varias: "procedural+kenney:burger-cheese")
        origenes = sorted({parte.split(":")[0] for parte in fuente.split("+")})
        licencia = " + ".join(LICENCIAS.get(o, "?") for o in origenes)
        RECURSOS.append({
            "id": id_, "ruta": ruta, "tam": list(tam), "categoria": categoria or id_.split("/")[0],
            "fuente": fuente, "licencia": licencia if "?" not in licencia else "?", "notas": notas, "montar": fn,
        })
        return fn
    return registrar
