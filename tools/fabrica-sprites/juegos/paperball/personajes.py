# Paper Ball, fábrica de sprites: los personajes que dibujan (render.js: ceraPersonaje y lapiz).
#
#   characters/cera.png         la cera con cara que va en la punta del trazo, en gris (el juego la
#                               tiñe del color de la cera); apoyo: la punta, mirando hacia abajo
#   characters/cera-papel.png   su envoltorio de papel (no se tiñe; las rayas y la cara, por código)
#   characters/lapiz.png        el lápiz de la ayuda; apoyo: la punta
# El juego los gira, así que no llevan sombra.
import estilo as E
from registro import recurso
from vista import lienzo, papel, rect_redondo, recorte, tam

CERA = (-16, -96, 16, 4)
LAPIZ = (-14, -116, 14, 4)


@recurso("personajes/cera", "characters/cera.png", tam(*CERA), "procedural", categoria="personajes", notas="la cera con cara (gris: se tiñe)")
def cera():
    m = papel("cera", "#f2f2f2", fibras=0.04, rugosidad=0.55)
    recorte("punta", [(0, -1), (11, -20), (-11, -20)], m, grosor=5, bisel=2)
    recorte("cuerpo", rect_redondo(-13, -92, 13, -18, 6), m, grosor=7, bisel=3.2)
    lienzo(*CERA, sombra=False)


@recurso("personajes/cera-papel", "characters/cera-papel.png", tam(*CERA), "procedural", categoria="personajes", notas="el envoltorio de papel de la cera")
def cera_papel():
    recorte("papel", rect_redondo(-13.6, -74, 13.6, -38, 1), papel("envoltorio", "#fbfaf5"), desde=6.6, grosor=0.8, bisel=0.3)
    lienzo(*CERA, sombra=False)


@recurso("personajes/lapiz", "characters/lapiz.png", tam(*LAPIZ), "procedural", categoria="personajes", notas="el lápiz de la ayuda")
def lapiz():
    recorte("madera", [(0, -1), (10, -22), (-10, -22)], papel("madera", "#f6d38a"), grosor=5, bisel=1.5)
    recorte("mina", [(0, -1), (4, -8), (-4, -8)], papel("mina", "#3a3a3a", fibras=0), desde=5, grosor=0.8, bisel=0.3)
    # el cuerpo de seis caras: tres franjas de amarillo
    for i, (x0, x1, c) in enumerate(((-10, -3.3, "#e6a32a"), (-3.3, 3.3, "#f4b63a"), (3.3, 10, "#d89422"))):
        recorte(f"cara{i}", [(x0, -92), (x1, -92), (x1, -22), (x0, -22)], papel(f"amarillo{i}", c), grosor=6 if i == 1 else 5, bisel=0.6)
    recorte("virola", rect_redondo(-10.5, -97, 10.5, -91, 1), E.material("virola", "#c9ced6", 0.35, metal=0.6), grosor=6, bisel=1)
    recorte("goma", rect_redondo(-10, -112, 10, -96, 4), papel("goma", "#e88a9a"), grosor=6, bisel=2.2)
    lienzo(*LAPIZ, sombra=False)

