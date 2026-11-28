# Tiny Rescue, fábrica de sprites: la decoración de los niveles (árboles, flores…). Apoyo: su pie,
# en el suelo; mismo encuadre que el dibujo por código (render.js, _decor) para escala 1.
import math
import random

import estilo as E
from registro import recurso
from vista import K, lienzo, tam

ARBOL = (-76, -160, 76, 8)
FLOR = (-28, -30, 28, 6)


@recurso("decoracion/arbol", "decor/arbol.png", tam(*ARBOL), "procedural", categoria="decoracion", notas="árbol de copa redonda")
def arbol():
    E.cilindro("tronco", 7 * K, 74 * K, pos=(0, 0, 0), mat=E.material_nodos("tronco", "#9b6b4a", vetas=("#85583a", 0.5, 0.72), escala_vetas=6.0, rugosidad=0.8), lados=12, biselado=2 * K)
    random.seed(3)
    verdes = ["#7cc057", "#93d36a", "#a8e07c", "#6db24c"]
    for i, (dx, dz, r) in enumerate([(-26, 80, 34), (24, 86, 32), (0, 112, 40), (-6, 96, 26), (14, 104, 28)]):
        E.bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=r * K, location=(dx * K, random.uniform(-6, 6) * K, dz * K))
        o = E.bpy.context.active_object
        E.asignar(o, E.material("copa_" + verdes[i % 4], verdes[i % 4], 0.7))
    lienzo(*ARBOL)


@recurso("decoracion/flor", "decor/flor.png", tam(*FLOR), "procedural", categoria="decoracion", notas="tres florecitas")
def flor():
    tallo = E.material("tallo", "#5f9e3c", 0.6)
    centro = E.material("centro_flor", "#f6c445", 0.5)
    for i, c in enumerate(["#ffffff", "#ffd1e3", "#fff2a8"]):
        x, alto = (i - 1) * 14 * K, (10 + (i % 2) * 6) * K
        E.cilindro("tallo", 1 * K, alto, pos=(x, 0, 0), mat=tallo, lados=6, biselado=0)
        petalo = E.material("petalo_" + c, c, 0.6)
        for k in range(5):
            a = k / 5 * math.tau
            E.esfera("petalo", 3.6 * K, (x + math.cos(a) * 4 * K, -1 * K, alto + math.sin(a) * 4 * K), petalo, escala=(1, 0.5, 1), sub=2)
        E.esfera("centro", 2.6 * K, (x, -2 * K, alto), centro, sub=2)
    lienzo(*FLOR)


# ---------------------------------------------------------------- el resto de la decoración y el fondo

ARBUSTO = (-58, -66, 58, 8)
SETA = (-22, -38, 22, 4)
ROCA = (-66, -72, 66, 8)
NUBE = (-104, -60, 104, 62)
ISLA = (-104, -118, 104, 96)


@recurso("decoracion/arbusto", "decor/arbusto.png", tam(*ARBUSTO), "procedural", categoria="decoracion", notas="mata redonda en gris claro (se tiñe: verde o rosa)")
def arbusto():
    gris = E.material("mata", "#f2f2f2", 0.7)
    r = 34
    for dx, dz, k in [(-0.8, 0.3, 0.7), (0.8, 0.3, 0.7), (0, 0.7, 0.85), (-0.3, 0.2, 0.8), (0.4, 0.1, 0.75)]:
        E.bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=k * r * K, location=(dx * r * K, random.uniform(-4, 4) * K, dz * r * K))
        E.asignar(E.bpy.context.active_object, gris)
    lienzo(*ARBUSTO)


@recurso("decoracion/seta", "decor/seta.png", tam(*SETA), "procedural", categoria="decoracion", notas="seta roja con lunares")
def seta():
    E.cilindro("pie", 6 * K, 20 * K, pos=(0, 0, 0), mat=E.material("pie_seta", "#fff3e6", 0.6), lados=16, biselado=2 * K)
    E.bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=1, location=(0, 0, 20 * K))
    s = E.bpy.context.active_object
    s.scale = (18 * K, 16 * K, 12 * K)
    E.bpy.ops.object.shade_smooth()
    E.asignar(s, E.material("sombrero", "#ef6f6c", 0.5))
    for dx, dz in [(-8, 25), (5, 28), (10, 23), (-2, 30)]:
        E.esfera("lunar", 2.6 * K, (dx * K, -9 * K, dz * K), E.material("lunar", "#ffffff", 0.5), escala=(1, 0.5, 1), sub=2)
    lienzo(*SETA)


@recurso("decoracion/roca", "decor/roca.png", tam(*ROCA), "procedural", categoria="decoracion", notas="roca facetada")
def roca():
    E.bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=1, location=(0, 0, 14 * K))
    o = E.bpy.context.active_object
    o.scale = (50 * K, 30 * K, 40 * K)
    o.rotation_euler = (0.2, 0.3, 0.5)
    E.asignar(o, E.material("roca_deco", "#c4b2d6", 0.85))
    lienzo(*ROCA)


@recurso("decoracion/nube", "backdrop/nube.png", tam(*NUBE), "procedural", categoria="decoracion", notas="nube mullida (el juego le pone su transparencia)")
def nube():
    E.suelo_visible(False)
    blanco = E.material("nube", "#ffffff", 0.9)
    for dx, dz, r in [(-50, -10, 30), (-15, 8, 38), (25, 4, 34), (55, -10, 28), (0, -14, 34)]:
        E.esfera("bola", r * K, (dx * K, random.uniform(-6, 6) * K, dz * K), blanco, escala=(1, 0.6, 1), sub=4)
    cam = E.camara(*tam(*NUBE), (NUBE[2] - NUBE[0]) * K, centro=(0, 0, -(NUBE[1] + NUBE[3]) / 2 * K), elevacion=0.0)
    cam.data.sensor_fit = "HORIZONTAL"


@recurso("decoracion/isla", "backdrop/isla.png", tam(*ISLA), "procedural", categoria="decoracion", notas="isla flotante con su castillito (fondo)")
def isla():
    E.suelo_visible(False)
    E.bpy.ops.mesh.primitive_cone_add(vertices=7, radius1=92 * K, radius2=0, depth=86 * K, location=(0, 0, -43 * K))
    c = E.bpy.context.active_object
    c.rotation_euler[0] = math.pi
    c.scale = (1, 0.45, 1)
    E.asignar(c, E.material("isla", "#b39ac8", 0.85))
    E.cilindro("cesped", 92 * K, 8 * K, pos=(0, 0, -4 * K), mat=E.material("isla_cesped", "#a7d873", 0.7), lados=32, biselado=3 * K).scale = (1, 0.45, 1)
    muro, tejado = E.material("castillo", "#f4e6f6", 0.6), E.material("tejado_castillo", "#e58fb6", 0.5)
    E.caja("cuerpo", (56 * K, 24 * K, 40 * K), (0, 0, 24 * K), muro, biselado=2 * K)
    for dx, alto in [(-32, 54), (32, 54), (0, 74)]:
        E.caja("torre", ((16 if dx else 16) * K, 16 * K, alto * K), (dx * K, -2 * K, (4 + alto / 2) * K), muro, biselado=2 * K)
        E.bpy.ops.mesh.primitive_cone_add(vertices=12, radius1=11 * K, radius2=0, depth=22 * K, location=(dx * K, -2 * K, (4 + alto + 11) * K))
        E.asignar(E.bpy.context.active_object, tejado)
    cam = E.camara(*tam(*ISLA), (ISLA[2] - ISLA[0]) * K, centro=(0, 0, -(ISLA[1] + ISLA[3]) / 2 * K / math.cos(math.radians(8))), elevacion=8.0)
    cam.data.sensor_fit = "HORIZONTAL"
