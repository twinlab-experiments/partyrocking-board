# Starship Arena, fábrica de sprites: lo que no se mueve solo. El núcleo que hay que proteger, la
# energía que se recoge, la estación de recarga, el agujero negro y la base de cada jugador.
import math

import estilo as E
from registro import recurso
from vista import brillo, cenital, disco, losa, ovalo, poligono_redondo, toro


@recurso("objetos/nucleo", "objects/nucleo.png", (420, 420), "procedural", categoria="objetos", notas="la estación-núcleo (el juego la gira despacio)")
def nucleo():
    base = E.material("nucleo_base", "#34447a", 0.5)
    claro = E.material("nucleo_claro", "#c9d4f2", 0.4, 0.3)
    panel = E.material("panel", "#3f6fd8", 0.2, 0.5)
    disco("base", 0.62, 0.2, 0.15, base)
    toro("anillo", 0.78, 0.07, 0.3, claro)
    for k in range(4):
        a = k * math.pi / 2
        brazo = losa("brazo", [(-0.06, 0.62), (0.06, 0.62), (0.06, 0.98), (-0.06, 0.98)], 0.06, claro, 0.26, bisel=0.02)
        brazo.rotation_euler[2] = a
        p = losa("panel", [(-0.17, 0.74), (0.17, 0.74), (0.17, 0.96), (-0.17, 0.96)], 0.04, panel, 0.31, bisel=0.015)
        p.rotation_euler[2] = a
    ovalo("cupula", (0, 0, 0.35), (0.38, 0.38, 0.22), E.material("cupula", "#22355e", 0.15))
    ovalo("corazon", (0, 0, 0.5), (0.2, 0.2, 0.12), brillo("corazon", "#5ee08f", 4.0))
    cenital(420, ocupa=0.84)


@recurso("objetos/energia", "objects/energia.png", (160, 160), "procedural", categoria="objetos", notas="energía: un rayo verde que brilla")
def energia():
    rayo = [(0.12, 0.95), (-0.5, 0.1), (-0.04, 0.1), (-0.18, -0.95), (0.5, -0.14), (0.04, -0.14)]
    losa("rayo", rayo, 0.22, E.material("rayo", "#2fcf6e", 0.35, emision=("#2fcf6e", 0.6)), 0.3, bisel=0.06)
    losa("filo", [(x * 0.5, y * 0.5) for x, y in rayo], 0.05, brillo("rayo_claro", "#b8ffd6", 1.2), 0.52, bisel=0.02)
    cenital(160, ocupa=0.7)


@recurso("objetos/recarga", "objects/recarga.png", (384, 384), "procedural", categoria="objetos", notas="plataforma de la estación de recarga (el anillo y la cruz, el juego)")
def recarga():
    disco("plataforma", 0.95, 0.08, 0.0, E.material("plataforma", "#1d2b48", 0.5, 0.3))
    disco("centro", 0.62, 0.05, 0.08, E.material("plataforma2", "#24405a", 0.4, 0.3))
    luz = brillo("luz_recarga", "#5ee08f", 3.0)
    for k in range(10):
        a = k * 2 * math.pi / 10
        ovalo("luz", (math.cos(a) * 0.8, math.sin(a) * 0.8, 0.1), (0.06, 0.06, 0.04), luz)
    cenital(384, ocupa=0.9)


@recurso("objetos/agujero", "objects/agujero.png", (448, 448), "procedural", categoria="objetos", notas="agujero negro: núcleo oscuro y disco de acreción violeta (el juego lo gira)")
def agujero():
    for k, (r, g, c, f) in enumerate([(0.78, 0.16, "#5a24b0", 0.7), (0.6, 0.1, "#a86ef0", 1.0), (0.92, 0.05, "#3e1a80", 0.6)]):
        t = toro("disco%d" % k, r, g, 0.0, brillo("acrecion%d" % k, c, f), escala_z=0.25)
        t.rotation_euler[2] = k * 0.7
    for k in range(5):
        a = k * 1.3
        b = ovalo("grumo", (math.cos(a) * 0.72, math.sin(a) * 0.72, 0.03), (0.16, 0.06, 0.03), brillo("grumo", "#ff7ac8", 1.2))
        b.rotation_euler[2] = a + 1.57
    ovalo("horizonte", (0, 0, 0.0), (0.44, 0.44, 0.44), E.material("negro", "#020205", 1.0))
    cenital(448, ocupa=0.9, sombra=False)


@recurso("objetos/base", "objects/base.png", (400, 400), "procedural", categoria="objetos", notas="la base (hangar) de cada jugador: plataforma de aterrizaje con flechas hacia la arena")
def base():
    disco("pista", 0.95, 0.1, 0.0, E.material("pista", "#2e3a5c", 0.55, 0.2))
    disco("pista2", 0.78, 0.04, 0.1, E.material("pista2", "#3b4a73", 0.5, 0.2))
    flecha = E.material("flecha", "#c9d4f2", 0.5)
    for k, y in enumerate((0.12, 0.36)):
        losa("flecha%d" % k, [(0, y + 0.24), (0.3, y), (0.2, y - 0.05), (0, y + 0.1), (-0.2, y - 0.05), (-0.3, y)], 0.03, flecha, 0.14, bisel=0.01)
    luz = brillo("luz_base", "#ffffff", 2.0)
    for p in poligono_redondo(12, 0.86):
        ovalo("luz", (p[0], p[1], 0.12), (0.035, 0.035, 0.03), luz)
    cenital(400, ocupa=0.9)
