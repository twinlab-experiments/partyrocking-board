# Paper Ball, fábrica de sprites: las máquinas (elementos.js), de papel y cartulina.
#
# El muelle, la cinta y el ventilador tienen el ancho que diga cada nivel. Por eso:
#   - el muelle se estira a lo ancho (sus anchos están entre 140 y 170: medido a 150);
#   - la cinta y el ventilador van por trozos: los dos extremos (machines/extremos/, recortados
#     justo donde empieza el tramo) y el tramo del medio, una tira que se repite (textures/).
# Lo que se mueve lo pone el juego: el muelle se aplasta (base, resortes y tapa por separado), los
# rodillos y las hélices giran (sprites sueltos) y las flechas de la cinta y el viento son dibujo.
# Las medidas y los puntos de apoyo son los del dibujo por código (render.js: _elementos).
# Sin sombra en la hoja, salvo lo que no se mueve ni gira: la sombra la pone el juego.
import math

import estilo as E
from registro import recurso
from vista import alambre, circulo, elipse, lienzo, papel, rect_redondo, recorte, tam

# muelle (apoyo: su centro; base abajo, tapa arriba; ancho de referencia 150)
MUELLE_BASE = (-80, 8, 86, 32)
MUELLE_RESORTES = (-56, 0, 56, 18)
MUELLE_TAPA = (-84, -6, 84, 10)
# cinta (apoyo: su esquina de arriba a la izquierda, o la de la derecha; 26 de alto)
CINTA_IZQ = (-2, -2, 26, 28)
CINTA_DER = (-26, -2, 2, 28)
CINTA_PERIODO = 32
RODILLO = (-10, -10, 10, 10)
# ventilador (apoyo: el centro de su lado de abajo… de la caja: y de 0 a 46; los extremos, en sus lados)
VENT_IZQ = (-2, -2, 12, 48)
VENT_DER = (-12, -2, 2, 48)
VENT_PERIODO = 28
HELICE = (-22, -22, 22, 22)
# botón (apoyo: el centro de su base; ancho de referencia 120)
BOTON_BASE = (-72, -10, 80, 10)
BOTON_TAPA = (-66, -20, 66, 0)


def _metal():
    return E.material("metal", "#5d6b78", 0.45, metal=0.3)


@recurso("maquinas/muelle-base", "machines/muelle-base.png", tam(*MUELLE_BASE), "procedural", categoria="maquinas", notas="la base del trampolín (ancho 150, se estira)")
def muelle_base():
    recorte("base", rect_redondo(-75, 15, 75, 22, 2), papel("base", "#8d99a6"), grosor=3.5)
    lienzo(*MUELLE_BASE)


@recurso("maquinas/muelle-resortes", "machines/muelle-resortes.png", tam(*MUELLE_RESORTES), "procedural", categoria="maquinas", notas="los dos resortes del trampolín (se aplastan)")
def muelle_resortes():
    for x in (-45, 45):
        pts = []
        vueltas, n = 4, 4 * 24
        for i in range(n + 1):
            a = i / n * vueltas * 2 * math.pi
            pts.append((x + 7 * math.cos(a), 15 - 11 * i / n, 5 + 4 * math.sin(a)))
        alambre("resorte", pts, 2.0, _metal())
    lienzo(*MUELLE_RESORTES, sombra=False)


@recurso("maquinas/muelle-tapa", "machines/muelle-tapa.png", tam(*MUELLE_TAPA), "procedural", categoria="maquinas", notas="la tapa roja del trampolín")
def muelle_tapa():
    recorte("tapa", rect_redondo(-79, -2, 79, 6, 4), papel("tapa", "#e4572e"), desde=3, grosor=3.5, bisel=1.2)
    recorte("brillo", rect_redondo(-70, -1, 30, 1.5, 1.2), papel("tapa_brillo", "#f08a68"), desde=6.5, grosor=0.6, bisel=0.3)
    lienzo(*MUELLE_TAPA, sombra=False)


def _cinta(s):
    """La cinta (s = 1: el extremo izquierdo; −1: el derecho, hacia la izquierda), un poco más larga
    que su trozo: el encuadre la corta donde empieza el tramo."""
    def x(v):
        return v * s
    cuerpo = rect_redondo(min(x(0), x(60)), 0, max(x(0), x(60)), 26, 13)
    pista = rect_redondo(min(x(6), x(60)), 3, max(x(6), x(60)), 23, 10)
    recorte("cuerpo", cuerpo, papel("cinta", "#6f7782"), grosor=3)
    recorte("pista", pista, papel("pista", "#525963"), desde=3, grosor=0.8, bisel=0.4)


@recurso("maquinas/cinta-izq", "machines/extremos/cinta-izq.png", tam(*CINTA_IZQ), "procedural", categoria="maquinas", notas="el extremo izquierdo de la cinta")
def cinta_izq():
    _cinta(1)
    lienzo(*CINTA_IZQ, sombra=False)


@recurso("maquinas/cinta-der", "machines/extremos/cinta-der.png", tam(*CINTA_DER), "procedural", categoria="maquinas", notas="el extremo derecho de la cinta")
def cinta_der():
    _cinta(-1)
    lienzo(*CINTA_DER, sombra=False)


@recurso("maquinas/cinta-tramo", "textures/cinta.png", tam(0, 0, CINTA_PERIODO, 26), "procedural", categoria="maquinas", notas="el tramo de la cinta (se repite a lo ancho)")
def cinta_tramo():
    recorte("cuerpo", rect_redondo(-200, 0, 232, 26, 13), papel("cinta", "#6f7782"), grosor=3)
    recorte("pista", rect_redondo(-200, 3, 232, 23, 10), papel("pista", "#525963"), desde=3, grosor=0.8, bisel=0.4)
    lienzo(0, 0, CINTA_PERIODO, 26, sombra=False)


@recurso("maquinas/rodillo", "machines/rodillo.png", tam(*RODILLO), "procedural", categoria="maquinas", notas="un rodillo de la cinta (gira)")
def rodillo():
    recorte("disco", circulo(0, 0, 8, 40), papel("rodillo", "#c9ced6"), desde=4, grosor=2, bisel=0.6)
    radio = papel("radio", "#8f98a3")
    for k in range(3):
        a = k * 2 * math.pi / 3
        c, s = math.cos(a), math.sin(a)
        pts = [(c * 1 - s * -0.8, s * 1 + c * -0.8), (c * 6.5 - s * -0.8, s * 6.5 + c * -0.8),
               (c * 6.5 - s * 0.8, s * 6.5 + c * 0.8), (c * 1 - s * 0.8, s * 1 + c * 0.8)]
        recorte(f"radio{k}", pts, radio, desde=6, grosor=0.6, bisel=0.2)
    recorte("eje", circulo(0, 0, 2.2, 24), papel("eje", "#4a4038", fibras=0), desde=6, grosor=1.2, bisel=0.4)
    lienzo(*RODILLO, sombra=False)


def _ventilador(desde_x, hasta_x, rejilla=()):
    """La caja del ventilador (en gris: el juego la tiñe, encendido o apagado) de desde_x a hasta_x,
    con el hueco de la rejilla y sus láminas en las x de `rejilla`."""
    recorte("caja", rect_redondo(desde_x, 0, hasta_x, 46, 10), papel("caja", "#f2f2f2"), grosor=3)
    recorte("hueco", rect_redondo(desde_x + 6 if desde_x > -100 else desde_x, 6, hasta_x - 6 if hasta_x < 100 else hasta_x, 40, 4),
            papel("hueco", "#bdbdbd"), desde=3, grosor=0.3, bisel=0.1)
    lamina = papel("lamina", "#e8e8e8")
    for x in rejilla:
        recorte("lamina", rect_redondo(x - 1.3, 6, x + 1.3, 40, 1.2), lamina, desde=3.3, grosor=1.2, bisel=0.4)


@recurso("maquinas/ventilador-izq", "machines/extremos/ventilador-izq.png", tam(*VENT_IZQ), "procedural", categoria="maquinas", notas="el extremo izquierdo del ventilador (gris: se tiñe)")
def ventilador_izq():
    _ventilador(0, 200)
    lienzo(*VENT_IZQ, sombra=False)


@recurso("maquinas/ventilador-der", "machines/extremos/ventilador-der.png", tam(*VENT_DER), "procedural", categoria="maquinas", notas="el extremo derecho del ventilador (gris: se tiñe)")
def ventilador_der():
    _ventilador(-200, 0)
    lienzo(*VENT_DER, sombra=False)


@recurso("maquinas/ventilador-tramo", "textures/ventilador.png", tam(0, 0, VENT_PERIODO, 46), "procedural", categoria="maquinas", notas="el tramo del ventilador con su rejilla (se repite; gris: se tiñe)")
def ventilador_tramo():
    _ventilador(-200, 228, rejilla=[14 * k for k in range(-4, 7)])
    lienzo(0, 0, VENT_PERIODO, 46, sombra=False)


@recurso("maquinas/helice", "machines/helice.png", tam(*HELICE), "procedural", categoria="maquinas", notas="la hélice del ventilador (gira)")
def helice():
    aspa = papel("aspa", "#f2f4f7")
    for k in range(3):
        a = k * 2 * math.pi / 3
        recorte(f"aspa{k}", elipse(math.cos(a) * 9, math.sin(a) * 9, 10.5, 5.5, a), aspa, desde=5 + 0.3 * k, grosor=1.2, bisel=0.4)
    recorte("buje", circulo(0, 0, 4, 28), papel("buje", "#4a4038", fibras=0), desde=6.4, grosor=1.6, bisel=0.6)
    lienzo(*HELICE, sombra=False)


@recurso("maquinas/boton-base", "machines/boton-base.png", tam(*BOTON_BASE), "procedural", categoria="maquinas", notas="la base del botón (ancho 120, se estira)")
def boton_base():
    recorte("base", rect_redondo(-66, -4, 66, 0, 1.5), papel("base", "#8d99a6"), grosor=3)
    lienzo(*BOTON_BASE)


@recurso("maquinas/boton-tapa", "machines/boton-tapa.png", tam(*BOTON_TAPA), "procedural", categoria="maquinas", notas="la tapa del botón (gris: roja o verde; se hunde)")
def boton_tapa():
    recorte("tapa", rect_redondo(-60, -16, 60, -4, 5), papel("tapa", "#f2f2f2"), desde=1, grosor=4, bisel=1.4)
    recorte("brillo", rect_redondo(-52, -14.5, 8, -12, 1.2), papel("brillo", "#ffffff"), desde=5, grosor=0.6, bisel=0.3)
    lienzo(*BOTON_TAPA, sombra=False)
