# Tiny Chefs, fábrica de sprites: utensilios, 220 × 220 px.
#
# Tumbados en diagonal (de abajo a la izquierda a arriba a la derecha), como los dibuja el juego,
# que los gira desde esa postura cuando se mueven. Cámara a 50°.
import math

import estilo as E
from registro import recurso

TAM = (220, 220)
ESCALA = 1.35
ELEV = E.CAMARA["utensilios"]


def preparar(o, tam=1.0, diagonal=35.0, rot_x=0.0):
    o.rotation_mode = "XYZ"
    o.rotation_euler = (math.radians(rot_x), 0, 0)
    E.bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    E.bpy.context.view_layer.objects.active = o
    E.bpy.ops.object.transform_apply(location=False, rotation=True, scale=False)
    E.escalar_a(o, tam)
    o.rotation_euler = (0, 0, math.radians(diagonal))
    E.bpy.ops.object.transform_apply(location=False, rotation=True, scale=False)
    E.al_suelo(o)
    return o


def encuadrar(objs):
    E.encuadre_objeto(TAM, ESCALA, ELEV, objs, alto=0.05)


def kenney_utensilio(nombre, tam=1.0, diagonal=35.0, color=None, rot_x=0.0):
    o = E.kenney(nombre, suave=1)
    if color:
        E.recolorear(o, color)
    return preparar(o, tam, diagonal, rot_x)


@recurso("utensilios/cuchillo", "tools/cuchillo.png", TAM, "kenney:cooking-knife")
def cuchillo():
    encuadrar([kenney_utensilio("cooking-knife", color=lambda h, s, v: (h, s, v * 0.45) if s > 0.25 else None)])


@recurso("utensilios/batidor", "tools/batidor.png", TAM, "kenney:whisk")
def batidor():
    encuadrar([kenney_utensilio("whisk", color=lambda h, s, v: (140, 0.45, 0.55) if s > 0.2 and v < 0.85 else None)])


@recurso("utensilios/espatula", "tools/espatula.png", TAM, "kenney:cooking-spatula")
def espatula():
    encuadrar([kenney_utensilio("cooking-spatula")])


@recurso("utensilios/cuchara", "tools/cuchara.png", TAM, "kenney:cooking-spoon", notas="cuchara de madera")
def cuchara():
    encuadrar([kenney_utensilio("cooking-spoon", color=lambda h, s, v: (28, 0.55, 0.78))])


@recurso("utensilios/molinillo", "tools/molinillo.png", TAM, "kenney:pepper-mill", notas="tumbado")
def molinillo():
    encuadrar([kenney_utensilio("pepper-mill", tam=0.95, rot_x=90, color=lambda h, s, v: (26, 0.6, v * 0.75) if v > 0.4 else None)])


@recurso("utensilios/esponja", "tools/esponja.png", TAM, "procedural", notas="esponja con estropajo y burbujas")
def esponja():
    amarilla = E.material_nodos("esponja", "#ffd447", vetas=("#e9b82c", 0.55, 0.7), escala_vetas=18.0, rugosidad=0.9, relieve=0.5)
    e = E.caja("esponja", (0.72, 0.46, 0.2), (0, 0, 0.18), amarilla, biselado=0.08)
    E.redondear(e, 1)
    E.caja("estropajo", (0.72, 0.46, 0.08), (0, 0, 0.04), E.material_nodos("estropajo", "#3f9a5c", vetas=("#2f7a46", 0.5, 0.7), escala_vetas=25, rugosidad=0.9, relieve=0.6), biselado=0.03)
    burbuja = E.material("burbuja", "#ffffff", 0.05)
    for x, y, z, r in [(0.3, 0.15, 0.32, 0.07), (0.38, 0.0, 0.3, 0.05), (0.22, 0.24, 0.34, 0.04)]:
        E.esfera("burbuja", r, (x, y, z), burbuja)
    for o in E.bpy.data.objects:
        if o.name not in ("sol", "relleno", "suelo", "camara"):
            o.rotation_euler[2] = math.radians(25)
    encuadrar([e])
