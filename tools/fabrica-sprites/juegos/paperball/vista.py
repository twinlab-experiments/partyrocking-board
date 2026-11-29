# Paper Ball, fábrica de sprites: la vista de frente, el papel recortado y el encuadre en el mundo.
#
# El mundo del juego es 2D (x a la derecha, y hacia abajo, en unidades del mundo: 1920 × 1080) y
# es una hoja de cuaderno. Cada cosa es PAPEL RECORTADO pegado a la hoja: capas planas con su
# grosor, apoyadas en la hoja (y = 0 de Blender) y que salen hacia la cámara (−y).
#   x del mundo → x de Blender (× K),  arriba (−y del mundo) → z de Blender (× K)
# La cámara es ortográfica y de frente (mira hacia +y). La hoja es un plano vertical que solo
# recoge la sombra, y la luz viene de delante, de arriba a la izquierda: cada capa deja su sombra
# abajo a la derecha, como la que el juego pone a lo que dibuja (7, 9).
#
# lienzo(x0, y0, x1, y1): el trozo del mundo (relativo al punto de apoyo, en unidades del mundo)
# que entra en la imagen, a 2 px por unidad. El juego la dibuja en (apoyo.x + x0, apoyo.y + y0),
# con tamaño (x1 − x0) × (y1 − y0): así cae exactamente donde el dibujo por código.
import math

import bmesh

import estilo as E

K = 0.01                 # unidades de Blender por unidad del mundo
PX = 2                   # px del fichero por unidad del mundo
SOL = (-1.0, -1.35, 1.3)  # de dónde viene la luz: de delante, arriba a la izquierda


def tam(x0, y0, x1, y1):
    return (round((x1 - x0) * PX), round((y1 - y0) * PX))


def lienzo(x0, y0, x1, y1, sombra=True):
    """Cámara de frente que encuadra exactamente ese trozo del mundo (relativo al apoyo), con la
    hoja detrás recogiendo la sombra (sombra=False: sin ella, para lo que el juego gira o mueve)."""
    hoja = E.bpy.data.objects["suelo"]
    hoja.rotation_euler = (math.radians(90), 0, 0)
    hoja.location = (0, 0.0005, 0)
    E.suelo_visible(sombra)
    E.apuntar(E.bpy.data.objects["sol"], SOL, (0, 0, 0))
    E.bpy.data.objects["relleno"].hide_render = False
    w, h = tam(x0, y0, x1, y1)
    cx = (x0 + x1) / 2 * K
    cz = -(y0 + y1) / 2 * K
    cam = E.camara(w, h, (x1 - x0) * K, centro=(cx, 0, cz), elevacion=0.0)
    cam.data.sensor_fit = "HORIZONTAL"
    return cam


def papel(nombre, color, fibras=0.12, rugosidad=0.92):
    """Material de papel o cartulina: mate, con un grano de fibras finas (relieve) a escala del
    mundo (no del objeto: el mismo grano en lo grande y en lo pequeño)."""
    m = E.material(nombre, color, rugosidad)
    if not fibras:
        return m
    nt = m.node_tree
    bsdf = nt.nodes["Principled BSDF"]
    coord = nt.nodes.new("ShaderNodeTexCoord")
    ruido = nt.nodes.new("ShaderNodeTexNoise")
    ruido.inputs["Scale"].default_value = 90.0
    ruido.inputs["Detail"].default_value = 8.0
    ruido.inputs["Roughness"].default_value = 0.65
    nt.links.new(coord.outputs["Object"], ruido.inputs["Vector"])
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = fibras
    bump.inputs["Distance"].default_value = 0.002
    nt.links.new(ruido.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return m


def circulo(cx, cy, r, n=48, a0=0.0):
    return [(cx + r * math.cos(a0 + i / n * 2 * math.pi), cy + r * math.sin(a0 + i / n * 2 * math.pi)) for i in range(n)]


def recorte(nombre, puntos, mat, desde=0.0, grosor=3.0, bisel=0.8):
    """Un recorte de papel: el polígono `puntos` (unidades del mundo, relativo al apoyo, y hacia
    abajo) con su grosor, de `desde` a `desde + grosor` unidades por delante de la hoja."""
    me = E.bpy.data.meshes.new(nombre)
    bm = bmesh.new()
    vs = [bm.verts.new((x * K, -desde * K, -y * K)) for x, y in puntos]
    cara = bm.faces.new(vs)
    bmesh.ops.recalc_face_normals(bm, faces=[cara])
    r = bmesh.ops.extrude_face_region(bm, geom=[cara])
    nuevos = [g for g in r["geom"] if isinstance(g, bmesh.types.BMVert)]
    bmesh.ops.translate(bm, verts=nuevos, vec=(0, -grosor * K, 0))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.to_mesh(me)
    bm.free()
    o = E.bpy.data.objects.new(nombre, me)
    E.bpy.context.scene.collection.objects.link(o)
    if bisel:
        b = o.modifiers.new("bisel", "BEVEL")
        b.width = min(bisel, grosor * 0.45) * K
        b.segments = 2
        b.limit_method = "ANGLE"
    o.data.materials.append(mat)
    return o


def solo_sombra(objs):
    """Que no se vean pero sigan dejando su sombra (capas que el juego dibuja en otra imagen)."""
    for o in objs:
        o.visible_camera = False


def rect_redondo(x0, y0, x1, y1, r, n=8):
    """Los puntos de un rectángulo con las esquinas redondeadas (r: radio; n: puntos por esquina)."""
    pts = []
    for cx, cy, a0 in ((x1 - r, y0 + r, -90), (x1 - r, y1 - r, 0), (x0 + r, y1 - r, 90), (x0 + r, y0 + r, 180)):
        for i in range(n + 1):
            a = math.radians(a0 + 90 * i / n)
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


def elipse(cx, cy, rx, ry, giro=0.0, n=32):
    c, s = math.cos(giro), math.sin(giro)
    pts = []
    for i in range(n):
        a = i / n * 2 * math.pi
        x, y = rx * math.cos(a), ry * math.sin(a)
        pts.append((cx + x * c - y * s, cy + x * s + y * c))
    return pts


def alambre(nombre, puntos, grosor, mat):
    """Un alambre (muelles): una curva que pasa por `puntos` (x, y del mundo; prof: hacia la cámara)."""
    cu = E.bpy.data.curves.new(nombre, "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = grosor / 2 * K
    cu.bevel_resolution = 3
    sp = cu.splines.new("POLY")
    sp.points.add(len(puntos) - 1)
    for p, (x, y, prof) in zip(sp.points, puntos):
        p.co = (x * K, -prof * K, -y * K, 1)
    o = E.bpy.data.objects.new(nombre, cu)
    E.bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(mat)
    return o
