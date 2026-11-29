# Paper Ball, fábrica de sprites: los decorados del escenario, en papel recortado por capas.
#
#   decor/sol.png         sol de radio 70 (el juego lo escala a su r), apoyo: su centro
#   decor/nube.png        nube de tamaño 1 (el juego la escala a su s), apoyo: su centro
#   decor/engranaje.png   engranaje de cartulina de radio 40 con su encuadernador, apoyo: su centro
#   decor/luna.png        luna creciente de radio 60 (el juego la escala a su r), apoyo: su centro
#   decor/estrella.png    estrellita de radio 10, en gris (el juego la tiñe y la escala), apoyo: su centro
#   decor/hierba.png      mata de hierba de papel, apoyo: su base
#   decor/flecha.png      flecha de papel que señala (apoyo: la punta, abajo a la derecha)
# Las medidas son las del dibujo por código (render.js: sol, nube, engranaje).
import math

from registro import recurso
from vista import circulo, lienzo, papel, recorte, tam

SOL = (-126, -126, 140, 142)
ESPUMA = 6      # los decorados van un poco separados de la hoja (como pegados con espuma): sombra visible
NUBE = (-118, -84, 130, 80)
ENGRANAJE = (-48, -48, 58, 60)
LUNA = (-66, -66, 72, 74)
ESTRELLA = (-12, -12, 16, 16)
HIERBA = (-26, -36, 30, 8)
FLECHA = (-84, -56, 16, 18)

# las bolas de la nube (render.js: nube): x, y, radio
BOLAS = [[-70, 10, 36], [-30, -12, 46], [20, -20, 52], [66, 0, 40], [30, 18, 38], [-20, 22, 36]]


@recurso("decorados/sol", "decor/sol.png", tam(*SOL), "procedural", categoria="decorados", notas="sol de papel por capas (radio 70)")
def sol():
    r = 70
    rayos = papel("rayos", "#f6a83a")
    # los rayos: 14 picos de papel, uno largo y uno corto, detrás del disco
    for i in range(14):
        a = i / 14 * 2 * math.pi + 0.1
        largo = r + 36 + (i % 2) * 14
        ab = 0.11
        pts = [(math.cos(a - ab) * (r - 6), math.sin(a - ab) * (r - 6)), (math.cos(a) * largo, math.sin(a) * largo),
               (math.cos(a + ab) * (r - 6), math.sin(a + ab) * (r - 6))]
        recorte(f"rayo{i}", pts, rayos, desde=ESPUMA + 0, grosor=2.5)
    recorte("aro", circulo(0, 0, r + 6, 64), papel("aro", "#f4a72a"), desde=ESPUMA + 2.5, grosor=2.5)
    recorte("disco", circulo(0, 0, r - 2, 64), papel("disco", "#ffd65a"), desde=ESPUMA + 5, grosor=2.5)
    recorte("brillo", circulo(-10, -10, r * 0.55, 48), papel("brillo", "#ffe597"), desde=ESPUMA + 7.5, grosor=2)
    lienzo(*SOL)


@recurso("decorados/nube", "decor/nube.png", tam(*NUBE), "procedural", categoria="decorados", notas="nube de círculos de papel (tamaño 1)")
def nube():
    atras = papel("nube_atras", "#d7e3ee")
    delante = papel("nube", "#ffffff")
    # detrás, la silueta un poco más grande y azulada; delante, los círculos blancos por capas
    for i, (x, y, rr) in enumerate(BOLAS):
        recorte(f"atras{i}", circulo(x + 3, y + 4, rr + 3, 56), atras, desde=ESPUMA + 0.1 * i, grosor=2.5)
    for i, (x, y, rr) in enumerate(sorted(BOLAS, key=lambda b: b[1])):
        recorte(f"bola{i}", circulo(x, y, rr, 56), delante, desde=ESPUMA + 3 + 0.6 * i, grosor=2.5)
    lienzo(*NUBE)


@recurso("decorados/engranaje", "decor/engranaje.png", tam(*ENGRANAJE), "procedural", categoria="decorados", notas="engranaje de cartulina con encuadernador (radio 40)")
def engranaje():
    r, n = 40, 10
    pts = []
    for i in range(n):
        a = i / n * 2 * math.pi
        paso = 2 * math.pi / n
        for da, rr in ((-0.5, 0.76), (-0.3, 0.78), (-0.2, 1.0), (0.2, 1.0), (0.3, 0.78), (0.5, 0.76)):
            pts.append((math.cos(a + da * paso) * r * rr, math.sin(a + da * paso) * r * rr))
    recorte("rueda", pts, papel("carton", "#b9c2cb"), desde=ESPUMA + 0, grosor=3.5)
    recorte("aro", circulo(0, 0, r * 0.5, 48), papel("carton_claro", "#cdd4db"), desde=ESPUMA + 3.5, grosor=1.5)
    # el encuadernador dorado que la sujeta a la hoja
    recorte("encuadernador", circulo(0, 0, 7, 32), papel("laton", "#d9a441", fibras=0), desde=ESPUMA + 5, grosor=2.5, bisel=1.2)
    lienzo(*ENGRANAJE)


def _creciente(R, a, b, r2, n=160):
    """El contorno de la luna creciente: el círculo (0, 0, R) menos el (a, b, r2)."""
    fuera = [(R * math.cos(t), R * math.sin(t)) for t in (i / n * 2 * math.pi for i in range(n))]
    fuera = [p for p in fuera if math.hypot(p[0] - a, p[1] - b) > r2]
    dentro = [(a + r2 * math.cos(t), b + r2 * math.sin(t)) for t in (i / n * 2 * math.pi for i in range(n))]
    dentro = [p for p in dentro if math.hypot(*p) < R]
    # (los dos arcos van seguidos: el de dentro empieza junto a donde acaba el de fuera)
    if math.dist(dentro[0], fuera[-1]) > math.dist(dentro[-1], fuera[-1]):
        dentro.reverse()
    return fuera + dentro


@recurso("decorados/luna", "decor/luna.png", tam(*LUNA), "procedural", categoria="decorados", notas="luna creciente de papel (radio 60)")
def luna():
    r = 60
    recorte("luna", _creciente(r, r * 0.45, -r * 0.2, r * 0.85), papel("luna", "#f6eec5"), desde=ESPUMA, grosor=3)
    crater = papel("crater", "#e8dca6")
    for cx, cy, cr in ((-0.72, 0.05, 0.1), (-0.5, 0.52, 0.08), (-0.62, -0.4, 0.06)):
        recorte("crater", circulo(cx * r, cy * r, cr * r, 28), crater, desde=ESPUMA + 3, grosor=0.6, bisel=0.3)
    lienzo(*LUNA)


@recurso("decorados/estrella", "decor/estrella.png", tam(*ESTRELLA), "procedural", categoria="decorados", notas="estrellita de papel (gris: se tiñe)")
def estrella():
    pts = []
    for i in range(10):
        a = -math.pi / 2 + i * math.pi / 5
        rr = 10 if i % 2 == 0 else 4.5
        pts.append((rr * math.cos(a), rr * math.sin(a)))
    recorte("estrella", pts, papel("estrella", "#f2f2f2"), desde=2.5, grosor=1.8, bisel=0.6)
    lienzo(*ESTRELLA)


@recurso("decorados/hierba", "decor/hierba.png", tam(*HIERBA), "procedural", categoria="decorados", notas="mata de hierba de papel")
def hierba():
    tonos = ["#5c9e4a", "#6fb35a", "#4f8f3f"]
    for i in range(5):
        x = (i - 2) * 7
        punta = (x + (i - 2) * 4, -18 - (i % 2) * 8)
        pts = [(x - 2.6, 0), (punta[0] - 0.4, punta[1]), (punta[0] + 0.4, punta[1] + 0.6), (x + 2.6, 0)]
        recorte(f"brizna{i}", pts, papel(f"hierba{i}", tonos[i % 3]), desde=2 + 0.4 * (i % 2), grosor=1.4, bisel=0.4)
    lienzo(*HIERBA)


@recurso("decorados/flecha", "decor/flecha.png", tam(*FLECHA), "procedural", categoria="decorados", notas="flecha de papel que señala")
def flecha():
    largo = math.hypot(70, 40)
    a = math.atan2(40, 70)          # hacia abajo a la derecha
    c, s = math.cos(a), math.sin(a)

    def g(u, v):                    # (u: a lo largo de la flecha desde la punta hacia atrás, v: de lado)
        return (-u * c - v * s, -u * s + v * c)
    cuerpo = [g(18, -3.5), g(largo, -3.5), g(largo, 3.5), g(18, 3.5)]
    punta = [g(0, 0), g(22, -12), g(16, 0), g(22, 12)]
    roja = papel("flecha", "#e4572e")
    recorte("cuerpo", cuerpo, roja, desde=ESPUMA, grosor=2.5)
    recorte("punta", punta, roja, desde=ESPUMA + 0.2, grosor=2.5)
    lienzo(*FLECHA)
