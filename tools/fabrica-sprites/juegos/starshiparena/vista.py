# Starship Arena, fábrica de sprites: la vista cenital (desde arriba) y las primitivas de juguete.
#
# Cada cosa se modela centrada en el origen, con el frente hacia +y (arriba en la imagen) y un
# DIÁMETRO de referencia (2 unidades de Blender). La cámara ortográfica mira desde arriba y encuadra
# diametro / ocupa unidades: el objeto ocupa esa fracción del ancho de la imagen y el resto es margen
# para la sombra. El juego (games/starshiparena/js/sprites.js, OCUPA) lo dibuja a su tamaño.
#
# Las naves y los meteoritos «flotan» un poco sobre el suelo invisible que recoge la sombra: así
# queda una sombra suave desplazada, como un juguete sobre la mesa.
import math

import bmesh

import estilo as E

ELEV = 89.9
D = 2.0                   # diámetro de referencia (unidades de Blender)


def cenital(lado_px, ocupa=0.8, sombra=True):
    """Cámara desde arriba que encuadra el objeto (D unidades) en `ocupa` del ancho de la imagen."""
    E.suelo_visible(sombra)
    cam = E.camara(lado_px, lado_px, D / ocupa, centro=(0, 0, 0), elevacion=ELEV)
    cam.data.sensor_fit = "HORIZONTAL"
    return cam


def losa(nombre, puntos, alto, mat, z0=0.0, bisel=0.05, segmentos=3):
    """Una pieza plana con la forma del polígono `puntos` (x, y), de `alto` de grosor desde z0, con
    los cantos biselados: alas, cascos, placas."""
    me = E.bpy.data.meshes.new(nombre)
    bm = bmesh.new()
    vs = [bm.verts.new((x, y, z0)) for x, y in puntos]
    cara = bm.faces.new(vs)
    bmesh.ops.recalc_face_normals(bm, faces=[cara])
    r = bmesh.ops.extrude_face_region(bm, geom=[cara])
    nuevos = [g for g in r["geom"] if isinstance(g, bmesh.types.BMVert)]
    bmesh.ops.translate(bm, verts=nuevos, vec=(0, 0, alto))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.to_mesh(me)
    bm.free()
    o = E.bpy.data.objects.new(nombre, me)
    E.bpy.context.scene.collection.objects.link(o)
    if bisel:
        b = o.modifiers.new("bisel", "BEVEL")
        b.width = min(bisel, alto * 0.45)
        b.segments = segmentos
        b.limit_method = "ANGLE"
    o.data.materials.append(mat)
    return o


def ovalo(nombre, centro, radios, mat, sub=3, plano=False):
    o = E.esfera(nombre, 1.0, centro, mat, escala=radios, sub=sub)
    if plano:
        for p in o.data.polygons:
            p.use_smooth = False
    return o


def tubo(nombre, radio, largo, centro, mat, lados=20):
    """Un cilindro tumbado a lo largo de y (motores, cápsulas)."""
    E.bpy.ops.mesh.primitive_cylinder_add(vertices=lados, radius=radio, depth=largo, location=centro, rotation=(math.radians(90), 0, 0))
    o = E.bpy.context.active_object
    o.name = nombre
    E.bisel(o, radio * 0.25, 3)
    E.asignar(o, mat)
    E.bpy.ops.object.shade_smooth()
    return o


def disco(nombre, radio, alto, z0, mat, lados=48):
    o = E.cilindro(nombre, radio, alto, (0, 0, z0), mat, lados=lados, biselado=min(0.04, alto * 0.4))
    return o


def toro(nombre, mayor, menor, z, mat, escala_z=1.0):
    E.bpy.ops.mesh.primitive_torus_add(major_radius=mayor, minor_radius=menor, major_segments=64, minor_segments=16, location=(0, 0, z))
    o = E.bpy.context.active_object
    o.name = nombre
    o.scale = (1, 1, escala_z)
    E.asignar(o, mat)
    E.bpy.ops.object.shade_smooth()
    return o


def brillo(nombre, color, fuerza=2.0):
    """Material que da luz (los motores, las luces, el núcleo de energía)."""
    return E.material(nombre, color, 0.4, emision=(color, fuerza))


def poligono_redondo(n, radio, giro=0.0, estira=(1.0, 1.0)):
    return [(math.cos(giro + i * 2 * math.pi / n) * radio * estira[0], math.sin(giro + i * 2 * math.pi / n) * radio * estira[1]) for i in range(n)]
