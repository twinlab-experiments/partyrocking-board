# Paper Ball, fábrica de sprites: la bola de papel, la papelera y las chinchetas.
#
#   objects/bola.png              la bola de papel arrugado (sin sombra: el juego la gira y le pone
#                                 la suya, como a los dibujos); apoyo: su centro
#   objects/papelera-fondo.png    el fondo de la papelera por dentro, con la sombra de toda ella en
#                                 la hoja: va DETRÁS de la bola
#   objects/papelera.png          la papelera por delante (tiras de papel con rendijas, el borde
#                                 enrollado y la franja de abajo): va DELANTE de la bola
#   objects/chincheta.png         una chincheta roja clavada en la hoja; apoyo: su centro
#   objects/eje.png               el encuadernador sobre el que gira un objeto del nivel; apoyo: su centro
# La papelera tiene el apoyo en el centro de su base y mide lo que la del juego (config.js:
# 170 de ancho abajo, 190 de alto, 36 más ancha por cada lado arriba).
import math
import random

import bmesh

import estilo as E
from registro import recurso
from vista import K, circulo, lienzo, papel, recorte, rect_redondo, solo_sombra, tam

BOLA = (-32, -32, 32, 32)
PAPELERA = (-140, -212, 152, 26)
CHINCHETA = (-16, -16, 24, 26)
EJE = (-14, -14, 20, 22)

# la papelera (config.js): media base, media boca, alto; y lo aplastada que está (de frente se ve
# redonda, pero apenas sale de la hoja: la sombra cae cerca, como la de lo demás)
R0, R1, ALTO = 85, 121, 190
APLASTADA = 0.12


@recurso("objetos/bola", "objects/bola.png", tam(*BOLA), "procedural", categoria="objetos", notas="bola de papel arrugado")
def bola():
    random.seed(11)
    E.bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=27.5 * K, location=(0, 0, 0))
    o = E.bpy.context.active_object
    # arrugada: cada vértice entra o sale un poco, y las caras quedan planas (los pliegues)
    bm = bmesh.new()
    bm.from_mesh(o.data)
    for v in bm.verts:
        n = v.co.normalized()
        f = 1 + 0.07 * math.sin(7.1 * n.x + 3.3 * n.y) * math.cos(6.3 * n.z + 1.7 * n.x) + random.uniform(-0.06, 0.05)
        v.co = n * 27.5 * K * f
    bm.to_mesh(o.data)
    bm.free()
    for p in o.data.polygons:
        p.use_smooth = False
    E.asignar(o, papel("bola", "#f4f1e8", fibras=0.08))
    lienzo(*BOLA, sombra=False)


def _cesta(desde, hasta, radio_extra=0.0, n=24):
    """La superficie de la papelera entre dos ángulos (0 = derecha; de π a 2π, la mitad de delante),
    como una tira con grosor: una malla de n columnas × 2 filas (abajo, arriba)."""
    me = E.bpy.data.meshes.new("cesta")
    bm = bmesh.new()
    filas = []
    for z, r in ((0, R0 + radio_extra), (ALTO, R1 + radio_extra)):
        fila = []
        for i in range(n + 1):
            a = desde + (hasta - desde) * i / n
            fila.append(bm.verts.new((r * math.cos(a) * K, r * math.sin(a) * K, z * K)))
        filas.append(fila)
    for i in range(n):
        bm.faces.new((filas[0][i], filas[0][i + 1], filas[1][i + 1], filas[1][i]))
    bm.to_mesh(me)
    bm.free()
    o = E.bpy.data.objects.new("cesta", me)
    E.bpy.context.scene.collection.objects.link(o)
    s = o.modifiers.new("grosor", "SOLIDIFY")
    s.thickness = 2.5 * K
    return o


def _papelera():
    """Monta la papelera entera y devuelve (lo de delante, el fondo de dentro)."""
    tiras_mat = papel("tiras", "#dce6ef")
    dentro_mat = papel("dentro", "#93a8bc")
    borde_mat = papel("borde", "#7d93a8")
    delante = []
    # 9 tiras delante, separadas por rendijas
    n, hueco = 9, 0.28
    for i in range(n):
        a0 = math.pi + math.pi * i / n
        a1 = math.pi + math.pi * (i + 1) / n
        m = (a1 - a0) * hueco / 2
        t = _cesta(a0 + m, a1 - m, n=6)
        t.data.materials.append(tiras_mat)
        delante.append(t)
    # el fondo por dentro (la mitad de atrás, entera)
    fondo = _cesta(0, math.pi, radio_extra=-1.5, n=32)
    fondo.data.materials.append(dentro_mat)
    # la franja de abajo y el borde enrollado de arriba (de papel más oscuro)
    for z0, z1, extra in ((0, 18, 1.5),):
        me = E.bpy.data.meshes.new("franja")
        bm = bmesh.new()
        fil = []
        for z in (z0, z1):
            r = R0 + (R1 - R0) * z / ALTO + extra
            fil.append([bm.verts.new((r * math.cos(math.pi + math.pi * i / 32) * K, r * math.sin(math.pi + math.pi * i / 32) * K, z * K)) for i in range(33)])
        for i in range(32):
            bm.faces.new((fil[0][i], fil[0][i + 1], fil[1][i + 1], fil[1][i]))
        bm.to_mesh(me)
        bm.free()
        f = E.bpy.data.objects.new("franja", me)
        E.bpy.context.scene.collection.objects.link(f)
        f.modifiers.new("grosor", "SOLIDIFY").thickness = 2.5 * K
        f.data.materials.append(borde_mat)
        delante.append(f)
    E.bpy.ops.mesh.primitive_torus_add(major_radius=(R1 + 4) * K, minor_radius=7 * K, major_segments=64, minor_segments=12, location=(0, 0, ALTO * K))
    borde = E.bpy.context.active_object
    E.asignar(borde, borde_mat)
    E.bpy.ops.object.shade_smooth()
    delante.append(borde)
    # aplastada contra la hoja: de frente se ve redonda, pero apenas sale de ella
    for o in delante + [fondo]:
        o.scale.y = APLASTADA
        o.location.y = -(R1 + 11) * APLASTADA * K
    return delante, fondo


@recurso("objetos/papelera-fondo", "objects/papelera-fondo.png", tam(*PAPELERA), "procedural", categoria="objetos", notas="la papelera por dentro y su sombra (detrás de la bola)")
def papelera_fondo():
    delante, _ = _papelera()
    solo_sombra(delante)
    lienzo(*PAPELERA)


@recurso("objetos/papelera", "objects/papelera.png", tam(*PAPELERA), "procedural", categoria="objetos", notas="la papelera por delante: tiras, franja y borde (delante de la bola)")
def papelera():
    _, fondo = _papelera()
    solo_sombra([fondo])
    lienzo(*PAPELERA, sombra=False)


@recurso("objetos/chincheta", "objects/chincheta.png", tam(*CHINCHETA), "procedural", categoria="objetos", notas="chincheta roja clavada en la hoja")
def chincheta():
    rojo = E.material("chincheta", "#e4572e", 0.38)
    # de atrás hacia delante: el plato, el cuello y la cabeza con su cúpula (el eje sale de la hoja)
    for nombre, r, y0, y1 in (("plato", 11, 0, 2.5), ("cuello", 6, 2.5, 7), ("cabeza", 8.5, 7, 10)):
        c = E.cilindro(nombre, r * K, (y1 - y0) * K, (0, 0, 0), rojo, lados=40, biselado=0.8 * K)
        c.rotation_euler = (math.radians(90), 0, 0)
        c.location = (0, -(y0 + y1) / 2 * K, 0)
    E.esfera("cupula", 1.0, (0, -10 * K, 0), rojo, escala=(7.5 * K, 3 * K, 7.5 * K), sub=3)
    lienzo(*CHINCHETA)


@recurso("objetos/eje", "objects/eje.png", tam(*EJE), "procedural", categoria="objetos", notas="encuadernador: el eje de un objeto que gira")
def eje():
    recorte("cabeza", circulo(0, 0, 10, 40), E.material("eje", "#9aa4ad", 0.4, metal=0.5), desde=2, grosor=2.5, bisel=1.2)
    recorte("ranura", rect_redondo(-5.5, -1.1, 5.5, 1.1, 1), papel("ranura", "#4a4038", fibras=0), desde=4.5, grosor=0.6, bisel=0.2)
    lienzo(*EJE)
