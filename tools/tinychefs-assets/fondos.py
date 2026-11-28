# Tiny Chefs, fábrica de sprites: fondos y detalles (pared con toldo, plantas, pizarra).
#
# El suelo de la cocina y la tarima del comedor siguen siendo dibujos por código (son mosaicos
# planos: una imagen no aporta nada). Lo demás se monta con el Encuadre de su rectángulo, como
# las estaciones, y el juego lo dibuja en su sitio con TCSprites.enRect().
import math
import random

import estilo as E
from registro import recurso

PARED = (320, 0, 1040, 114)              # escena-fondo.js: pared del fondo (con el listón de abajo)
PLANTA = (-90, -90, 180, 180)            # planta centrada en (0, 0): el juego la coloca y la escala
PIZARRA = (-6, -6, 92, 132)              # en coordenadas de la pizarra (el juego la gira 0,12)


def tam(rect, arriba=E.MARGEN):
    _, _, w, h = rect
    return ((w + 2 * E.MARGEN) * 2, (h + arriba + E.MARGEN) * 2)


def media_luna(nombre, enc, xc, yc, z, r, grueso, mat):
    """Un semicírculo de tela de cara a la cámara, colgando por debajo de (xc, yc) a la altura z."""
    import bmesh
    me = E.bpy.data.meshes.new(nombre)
    o = E.bpy.data.objects.new(nombre, me)
    E.bpy.context.scene.collection.objects.link(o)
    e = enc.e
    abajo = (0.0, -math.sin(e), -math.cos(e))        # hacia abajo en la pantalla
    hacia = (0.0, -math.cos(e), math.sin(e))         # hacia la cámara
    c = (enc.X(xc), enc.Y(yc, z), z)
    bm = bmesh.new()
    delante, detras = [], []
    for i in range(25):
        f = math.pi * i / 24
        p = (c[0] + math.cos(f) * r, c[1] + math.sin(f) * r * abajo[1], c[2] + math.sin(f) * r * abajo[2])
        detras.append(bm.verts.new(p))
        delante.append(bm.verts.new((p[0], p[1] + hacia[1] * grueso, p[2] + hacia[2] * grueso)))
    bm.faces.new(delante)
    bm.faces.new(list(reversed(detras)))
    for i in range(24):
        bm.faces.new((detras[i], detras[i + 1], delante[i + 1], delante[i]))
    bm.faces.new((delante[0], delante[-1], detras[-1], detras[0]))
    bm.normal_update()
    bm.to_mesh(me)
    bm.free()
    E.asignar(o, mat)
    E.bisel(o, 0.012, 2)
    return o


@recurso("fondos/pared", "backgrounds/pared.png", tam(PARED), "procedural", notas="pared de tablas con su listón y el toldo de rayas")
def pared():
    enc = E.Encuadre(PARED)
    x, y, w, h = PARED
    E.suelo_visible(True)
    tablas = E.material_nodos("pared", "#f1dfc3", vetas=("#e6cfac", 0.5, 0.7), escala_vetas=3.0, rugosidad=0.8)
    # la pared, en tablas verticales de 70 px
    for x0 in range(x, x + w, 70):
        enc.bloque("tabla", x0 + 1, y, min(x0 + 69, x + w), y + h - 10, 6, tablas, 0.015)
    enc.bloque("liston", x, y + h - 12, x + w, y + h, 10, E.material_nodos("liston", "#c98c52", vetas=("#b97a40", 0.5, 0.72), escala_vetas=4.0, rugosidad=0.6), 0.03)
    # el toldo: franjas alternas rojas y blancas, cada una con su festón redondo
    rojo = E.material("toldo_rojo", "#e0574a", 0.85)
    blanco = E.material("toldo_blanco", "#fff3ea", 0.85)
    n = round((w - 20) / 56)
    a = (w - 20) / n
    base = enc.altura(46)
    for i in range(n):
        mat = blanco if i % 2 else rojo
        x0 = x + 10 + i * a
        enc.bloque("franja", x0, y - 30, x0 + a, y + 40, 8, mat, 0.01, base=base)
        media_luna("feston", enc, x0 + a / 2, y + 40, base, a / 2 * E.K * 0.98, 0.03, mat)
    enc.camara()


def hojas(cx, cy, z, n, radio, semilla, largo=1.0, colgante=False):
    """Un manojo de hojas ovaladas en abanico (vista de arriba)."""
    random.seed(semilla)
    verdes = ["#4f9e3a", "#6dbb4a", "#3f8a30", "#7ccb57"]
    for k in range(n):
        a = random.uniform(0, math.tau)
        r = radio * math.sqrt(random.uniform(0.15, 1.0))
        x, y = cx + math.cos(a) * r, cy + math.sin(a) * r * (1.3 if colgante else 1.0)
        h = E.esfera("hoja", 0.1, (0, 0, 0), E.material("hoja_" + verdes[k % 4], verdes[k % 4], 0.55), escala=(0.5 * largo, 1.7 * largo, 0.16), sub=3)
        h.location = (x, y, z + random.uniform(0, 0.12) + (radio - r) * 0.4)
        h.rotation_euler = (math.radians(random.uniform(-25, 25)), math.radians(random.uniform(-25, 25)), a + math.pi / 2 + random.uniform(-0.4, 0.4))


@recurso("fondos/planta", "backgrounds/planta.png", tam(PLANTA), "procedural", notas="mata de hojas para las esquinas (colgando o en el suelo)")
def planta():
    enc = E.Encuadre(PLANTA)
    E.suelo_visible(True)
    cx, cy, z = enc.en_tapa(0, 0, 0.05)
    hojas(cx, cy, z, 34, 0.62, 5, largo=1.25)
    hojas(cx, cy, z + 0.12, 14, 0.35, 9, largo=1.1)
    enc.camara()


@recurso("fondos/pizarra", "backgrounds/pizarra.png", tam(PIZARRA), "procedural", notas="pizarra con marco de madera (la tiza la pinta el juego)")
def pizarra():
    enc = E.Encuadre(PIZARRA)
    E.suelo_visible(True)
    x, y, w, h = PIZARRA
    _, z = enc.bloque("marco", x, y, x + w, y + h, 8, E.material_nodos("marco", "#a8692f", vetas=("#94592a", 0.5, 0.72), escala_vetas=5.0, rugosidad=0.6), 0.04)
    enc.bloque("pizarra", 2, 2, 78, 118, 2, E.material_nodos("pizarra", "#2f3a36", vetas=("#36433e", 0.45, 0.7), escala_vetas=6.0, rugosidad=0.9), 0.01, base=z - 0.01)
    enc.camara()
