# Tiny Chefs, fábrica de sprites: efectos (piezas sueltas que el juego anima).
#
# No son hojas de fotogramas: el juego ya anima cada partícula (posición, tamaño, giro, opacidad),
# así que basta con una pieza 3D bien iluminada por tipo:
#   nube-1…3   vapor y humo (blancas: el juego las tiñe de gris para el humo)
#   llama      las llamas azules del fogón (alrededor de la sartén y la olla)
#   fuego      las llamas del horno (naranja y amarillo)
#   corazon    los corazones de los comensales contentos
#   destello   las chispas (blanco: el juego lo tiñe con el color de la chispa)
import math
import random

import estilo as E
from registro import recurso

NUBE = (128, 128)
LLAMA = (64, 112)
PIEZA = (96, 96)


def camara(tam, escala, alto, elevacion):
    E.suelo_visible(False)
    c = E.camara(tam[0], tam[1], escala, centro=(0, 0, alto), elevacion=elevacion)
    c.data.sensor_fit = "HORIZONTAL"


def nube(semilla):
    random.seed(semilla)
    mat = E.material("nube", "#ffffff", 0.9)
    E.esfera("bola", 0.36, (0, 0, 0.36), mat, sub=4)
    for k in range(6):
        a = k / 6 * math.tau + random.uniform(-0.3, 0.3)
        r = random.uniform(0.2, 0.28)
        E.esfera("bola", r, (math.cos(a) * 0.34, math.sin(a) * 0.2, 0.3 + math.sin(a) * 0.12 + random.uniform(-0.04, 0.04)), mat, sub=4)
    camara(NUBE, 1.5, 0.35, 35)


@recurso("efectos/nube-1", "effects/nube-1.png", NUBE, "procedural", notas="vapor y humo")
def nube1():
    nube(1)


@recurso("efectos/nube-2", "effects/nube-2.png", NUBE, "procedural", notas="vapor y humo")
def nube2():
    nube(2)


@recurso("efectos/nube-3", "effects/nube-3.png", NUBE, "procedural", notas="vapor y humo")
def nube3():
    nube(3)


def lagrima(nombre, radio, alto, mat, pos=(0, 0, 0)):
    """Una llama: una esfera estirada hacia arriba que acaba en punta."""
    import bmesh
    E.bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=16, radius=1, location=(0, 0, 0))
    o = E.bpy.context.active_object
    o.name = nombre
    bm = bmesh.new()
    bm.from_mesh(o.data)
    for v in bm.verts:
        z = v.co.z
        if z > 0:              # la mitad de arriba se estrecha hasta la punta (con un poco de curva)
            f = (1 - z) ** 1.3
            v.co.x *= f
            v.co.y *= f
            v.co.z = z * (alto / radio)
            v.co.x += math.sin(z * 2.4) * 0.12
    bm.to_mesh(o.data)
    bm.free()
    o.scale = (radio, radio, radio)
    o.location = (pos[0], pos[1], pos[2] + radio)
    E.bpy.ops.object.shade_smooth()
    E.asignar(o, mat)
    return o


@recurso("efectos/llama", "effects/llama.png", LLAMA, "procedural", notas="llama azul del fogón")
def llama():
    lagrima("fuera", 0.2, 0.55, E.material("llama_azul", "#3d8dff", 0.5, emision=("#4f9dff", 0.7)))
    lagrima("dentro", 0.11, 0.3, E.material("llama_clara", "#c8ecff", 0.5, emision=("#d8f2ff", 0.9)), pos=(0, -0.12, 0.04))
    camara(LLAMA, 0.6, 0.45, 12)


@recurso("efectos/fuego", "effects/fuego.png", LLAMA, "procedural", notas="llama del horno")
def fuego():
    lagrima("fuera", 0.2, 0.55, E.material("fuego_naranja", "#ff7a2a", 0.5, emision=("#ff7a2a", 0.8)))
    lagrima("dentro", 0.12, 0.32, E.material("fuego_amarillo", "#ffd25a", 0.5, emision=("#ffe17a", 1.0)), pos=(0, -0.12, 0.04))
    camara(LLAMA, 0.6, 0.45, 12)


@recurso("efectos/corazon", "effects/corazon.png", PIEZA, "procedural", notas="corazón de los comensales contentos")
def corazon():
    # la silueta clásica del corazón (curva paramétrica), con grosor y bordes muy redondeados
    import bmesh
    me = E.bpy.data.meshes.new("corazon")
    o = E.bpy.data.objects.new("corazon", me)
    E.bpy.context.scene.collection.objects.link(o)
    bm = bmesh.new()
    pts = []
    for i in range(64):
        t = i / 64 * math.tau
        x = 16 * math.sin(t) ** 3
        y = 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)
        pts.append(bm.verts.new((x / 34, 0, y / 34)))
    cara = bm.faces.new(pts)
    r = bmesh.ops.extrude_face_region(bm, geom=[cara])
    for v in [g for g in r["geom"] if isinstance(g, bmesh.types.BMVert)]:
        v.co.y += 0.22
    bm.to_mesh(me)
    bm.free()
    o.location = (0, -0.11, 0.5)
    E.bpy.context.view_layer.objects.active = o
    o.select_set(True)
    E.bisel(o, 0.1, 6)
    E.bpy.ops.object.shade_smooth()
    E.asignar(o, E.material("corazon", "#ff6f91", 0.35))
    camara(PIEZA, 1.25, 0.5, 10)


@recurso("efectos/destello", "effects/destello.png", PIEZA, "procedural", notas="chispa (se tiñe)")
def destello():
    # una estrella de cuatro puntas, blanca y algo brillante
    import bmesh
    me = E.bpy.data.meshes.new("destello")
    o = E.bpy.data.objects.new("destello", me)
    E.bpy.context.scene.collection.objects.link(o)
    bm = bmesh.new()
    centro_f = bm.verts.new((0, 0, 0.08))
    centro_b = bm.verts.new((0, 0, -0.08))
    puntos = []
    for i in range(8):
        a = i * math.pi / 4
        r = 0.48 if i % 2 == 0 else 0.13
        puntos.append(bm.verts.new((math.cos(a) * r, math.sin(a) * r, 0)))
    for i in range(8):
        a, b = puntos[i], puntos[(i + 1) % 8]
        bm.faces.new((centro_f, a, b))
        bm.faces.new((centro_b, b, a))
    bm.to_mesh(me)
    bm.free()
    o.rotation_euler[0] = math.radians(90)
    o.location = (0, 0, 0.5)
    E.asignar(o, E.material("destello", "#ffffff", 0.3, emision=("#ffffff", 0.6)))
    camara(PIEZA, 1.1, 0.5, 0)
