# Starship Arena, fábrica de sprites: los planetas lejanos del fondo (el juego los pinta apagados,
# para no confundirlos con peligros).
import estilo as E
from registro import recurso
from vista import cenital, ovalo, toro


@recurso("fondo/planeta-1", "backdrop/planeta-1.png", (360, 360), "procedural", categoria="fondo", notas="planeta violeta con manchas")
def planeta1():
    m = E.material_nodos("planeta1", "#6a5ac8", vetas=("#4a3b9a", 0.42, 0.66), escala_vetas=3.0, rugosidad=0.8)
    ovalo("planeta", (0, 0, 0), (0.98, 0.98, 0.98), m, sub=5)
    cenital(360, ocupa=0.9, sombra=False)


@recurso("fondo/planeta-2", "backdrop/planeta-2.png", (360, 360), "procedural", categoria="fondo", notas="planeta turquesa con anillo")
def planeta2():
    m = E.material_nodos("planeta2", "#2fb3a6", vetas=("#1b6d7a", 0.45, 0.7), escala_vetas=2.5, rugosidad=0.8)
    ovalo("planeta", (0, 0, 0), (0.62, 0.62, 0.62), m, sub=5)
    a = toro("anillo", 0.88, 0.07, 0.0, E.material("anillo", "#bfe8e4", 0.6), escala_z=0.15)
    a.rotation_euler = (1.1, 0.0, 0.5)
    cenital(360, ocupa=0.9, sombra=False)
