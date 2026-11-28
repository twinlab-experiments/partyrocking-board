# Tiny Rescue, fábrica de sprites: la casa de los tinis (salida) y la casita de la estrella (meta).
#
# Cada una en dos capas del mismo tamaño: la casa y su tejado en gris claro, que el juego tiñe con
# el color de su grupo (o el de siempre: morado la salida, rosa la meta). La banderita de la salida
# y el brillo de la puerta los sigue pintando el juego. Apoyo: el centro de la puerta, en el suelo.
import math

import estilo as E
from registro import recurso
from vista import K, lienzo, tam

ELEV = E.CAMARA["elevacion"]
CASA = (-72, -152, 72, 8)
META = (-76, -168, 76, 8)


def gris(nombre):
    return E.material(nombre, "#f0f0f0", 0.75)


def arco(nombre, ancho, alto, pos, mat, fondo):
    """Una puerta en arco: caja con la parte de arriba redonda."""
    r = ancho / 2
    E.caja(nombre, (ancho, fondo, alto - r), (pos[0], pos[1], pos[2] + (alto - r) / 2), mat, biselado=1 * K)
    c = E.cilindro(nombre + "_arco", r, fondo, pos=(0, 0, 0), mat=mat, lados=32, biselado=1 * K)
    c.rotation_euler[0] = math.radians(90)
    c.location = (pos[0], pos[1] + fondo / 2, pos[2] + alto - r)


def casa_base():
    E.caja("paredes", (92 * K, 70 * K, 74 * K), (0, 22 * K, 37 * K), E.material_nodos("pared_casa", "#fbe7d0", vetas=("#f2d8bd", 0.5, 0.7), escala_vetas=4.0, rugosidad=0.8), biselado=8 * K)
    arco("puerta", 40 * K, 52 * K, (0, -13 * K, 0), E.material("puerta_casa", "#ffd77a", 0.5, emision=("#ffd77a", 0.4)), 4 * K)
    arco("puerta_luz", 26 * K, 44 * K, (0, -14.5 * K, 0), E.material("puerta_luz", "#fff4c4", 0.5, emision=("#fff1b0", 1.2)), 2 * K)


def casa_tejado():
    # tejado de tienda: un cono algo aplastado, con su borde ondulado y una bolita
    E.bpy.ops.mesh.primitive_cone_add(vertices=32, radius1=66 * K, radius2=4 * K, depth=74 * K, location=(0, 22 * K, (66 + 37) * K))
    t = E.bpy.context.active_object
    t.scale = (1, 0.62, 1)
    E.bpy.ops.object.shade_smooth()
    E.asignar(t, gris("tejado_casa"))
    for i in range(12):
        a = i / 12 * math.tau
        E.esfera("onda", 9 * K, (math.cos(a) * 62 * K, 22 * K + math.sin(a) * 38 * K, 64 * K), gris("tejado_onda"), escala=(1, 1, 0.7), sub=2)
    E.esfera("bolita", 6 * K, (0, 22 * K, 142 * K), E.material("bolita", "#f6c445", 0.4), sub=2)


@recurso("edificios/casa", "buildings/casa.png", tam(*CASA), "procedural", categoria="edificios", notas="la casa de los tinis (paredes y puerta)")
def casa():
    casa_base()
    lienzo(*CASA, elevacion=ELEV)


@recurso("edificios/casa-tejado", "buildings/casa-tejado.png", tam(*CASA), "procedural", categoria="edificios", notas="su tejado de tienda (se tiñe)")
def tejado_casa():
    casa_tejado()
    lienzo(*CASA, elevacion=ELEV, sombra=False)


def meta_base():
    E.caja("paredes", (100 * K, 70 * K, 80 * K), (0, 22 * K, 44 * K), E.material_nodos("pared_meta", "#fde2cf", vetas=("#f3d1ba", 0.5, 0.7), escala_vetas=4.0, rugosidad=0.8), biselado=6 * K)
    E.caja("zocalo", (108 * K, 74 * K, 8 * K), (0, 22 * K, 4 * K), E.material_nodos("zocalo", "#c98a4b", vetas=("#b5773d", 0.5, 0.72), escala_vetas=4.0, rugosidad=0.6), biselado=2 * K)
    arco("puerta", 52 * K, 62 * K, (0, -13 * K, 4 * K), E.material("puerta_meta", "#ffe48a", 0.5, emision=("#ffe07a", 0.8)), 4 * K)


def meta_tejado():
    # tejado a dos aguas: un prisma triangular con alero
    import bmesh
    me = E.bpy.data.meshes.new("tejado")
    o = E.bpy.data.objects.new("tejado", me)
    E.bpy.context.scene.collection.objects.link(o)
    bm = bmesh.new()
    fondo = 84 * K
    perfil = [(-66 * K, 80 * K), (0, 138 * K), (66 * K, 80 * K)]
    delante = [bm.verts.new((x, -20 * K, z)) for x, z in perfil]
    detras = [bm.verts.new((x, -20 * K + fondo, z)) for x, z in perfil]
    bm.faces.new(delante)
    bm.faces.new(list(reversed(detras)))
    for i in range(3):
        j = (i + 1) % 3
        bm.faces.new((delante[i], delante[j], detras[j], detras[i]))
    bm.normal_update()
    bm.to_mesh(me)
    bm.free()
    o.modifiers.new("grosor", "SOLIDIFY").thickness = 6 * K
    E.bisel(o, 2 * K, 2)
    E.asignar(o, gris("tejado_meta"))


@recurso("edificios/meta", "buildings/meta.png", tam(*META), "procedural", categoria="edificios", notas="la casita de la estrella (paredes y puerta)")
def meta():
    meta_base()
    lienzo(*META, elevacion=ELEV)


@recurso("edificios/meta-tejado", "buildings/meta-tejado.png", tam(*META), "procedural", categoria="edificios", notas="su tejado a dos aguas (se tiñe)")
def tejado_meta():
    meta_tejado()
    lienzo(*META, elevacion=ELEV, sombra=False)
