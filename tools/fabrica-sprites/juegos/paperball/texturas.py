# Paper Ball, fábrica de sprites: la textura de cartulina del escenario (en gris claro; el juego la
# tiñe con el color de cada sólido).
#
# Los sólidos de cada nivel son polígonos de cualquier forma (y los del editor también): por eso no
# son imágenes fijas sino una textura que se repite.
#   textures/cartulina.png   cartulina con su fibra, se repite en las dos direcciones
# Para que se repita sin costura, cada fibra se pone nueve veces (la de cada copia vecina) y se
# encuadra justo la copia del medio.
import math
import random

import bmesh

import estilo as E
from registro import recurso
from vista import K, papel

PERIODO = 256          # unidades del mundo que mide cada repetición (a 2 px por unidad: 512 px)


@recurso("texturas/cartulina", "textures/cartulina.png", (512, 512), "procedural", categoria="texturas", notas="cartulina con fibra (se repite, se tiñe)")
def cartulina():
    E.suelo_visible(False)
    E.apuntar(E.bpy.data.objects["sol"], (-1.0, -1.3, 1.1), (0, 0, 0))
    # (sin el relleno: es una luz cercana y aclararía más arriba que abajo; al repetirse, franjas)
    E.bpy.data.objects["relleno"].hide_render = True
    P = PERIODO * K
    E.caja("hoja", (5 * P, 0.02, 5 * P), (P / 2, 0.01, -P / 2), papel("fondo", "#ffffff", fibras=0.05), biselado=0)
    tonos = ["#ffffff", "#e6e6e6", "#f6f6f6"]
    random.seed(5)
    fibras = [[] for _ in tonos]
    for _ in range(420):
        x, y = random.uniform(0, PERIODO), random.uniform(0, PERIODO)
        largo, ancho = random.uniform(5, 16), random.uniform(0.6, 1.2)
        a = random.uniform(0, math.pi)
        fibras[random.choice((0, 0, 1, 2))].append((x, y, largo, ancho, a, random.uniform(0.15, 0.45)))
    for t, lista in enumerate(fibras):
        me = E.bpy.data.meshes.new(f"fibras{t}")
        bm = bmesh.new()
        for x, y, largo, ancho, a, alto in lista:
            ca, sa = math.cos(a), math.sin(a)
            for px in (-1, 0, 1):
                for py in (-1, 0, 1):
                    cx, cy = x + px * PERIODO, y + py * PERIODO
                    # una fibra: una tira fina, un poco levantada en el medio
                    vs = []
                    for u, v in ((-0.5, -0.5), (0.5, -0.5), (0.5, 0.5), (-0.5, 0.5)):
                        wx = cx + ca * u * largo - sa * v * ancho
                        wy = cy + sa * u * largo + ca * v * ancho
                        vs.append(bm.verts.new((wx * K, -0.001 * K, -wy * K)))
                    m = bm.verts.new((cx * K, -alto * K, -cy * K))
                    for i in range(4):
                        bm.faces.new((vs[i], vs[(i + 1) % 4], m))
        bm.to_mesh(me)
        bm.free()
        o = E.bpy.data.objects.new(f"fibras{t}", me)
        E.bpy.context.scene.collection.objects.link(o)
        o.data.materials.append(papel(f"fibra{t}", tonos[t], fibras=0))
    cam = E.camara(512, 512, P, centro=(P / 2, 0, -P / 2), elevacion=0.0)
    cam.data.sensor_fit = "HORIZONTAL"
