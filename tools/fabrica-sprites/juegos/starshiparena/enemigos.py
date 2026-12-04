# Starship Arena, fábrica de sprites: los peligros que se mueven. Tres meteoritos facetados (el juego
# los escala a su tamaño y los gira) y el dron, con silueta amistosa (los ojos los pone el juego,
# para que miren a su objetivo).
import math
import random

import estilo as E
from registro import recurso
from vista import brillo, cenital, losa, ovalo, poligono_redondo


def meteorito(semilla):
    random.seed(semilla)
    E.bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=0.92, location=(0, 0, 0.5))
    o = E.bpy.context.active_object
    o.name = "roca"
    for v in o.data.vertices:
        f = random.uniform(0.78, 1.06)
        v.co.x *= f; v.co.y *= f * random.uniform(0.9, 1.05); v.co.z *= f * 0.8
    for p in o.data.polygons:
        p.use_smooth = False
    roca = E.material_nodos("roca_%d" % semilla, ["#8a8299", "#9a8f86", "#7f8aa0"][semilla % 3], vetas=("#5f5870", 0.45, 0.7), escala_vetas=3.0, rugosidad=0.85)
    E.asignar(o, roca)
    crater = E.material("crater", "#716a82", 0.95)
    for _ in range(3):
        a, d = random.uniform(0, 2 * math.pi), random.uniform(0.15, 0.5)
        c = ovalo("crater", (math.cos(a) * d, math.sin(a) * d, 1.06), (0.12, 0.12, 0.035), crater)
        c.rotation_euler = (random.uniform(-0.3, 0.3), random.uniform(-0.3, 0.3), 0)
    o.rotation_euler = (random.uniform(-0.4, 0.4), random.uniform(-0.4, 0.4), random.uniform(0, 6.28))
    cenital(256, ocupa=0.8)


for _i in range(3):
    recurso(f"enemigos/meteorito-{_i + 1}", f"enemies/meteorito-{_i + 1}.png", (256, 256), "procedural", categoria="enemigos",
            notas="meteorito facetado (el juego lo escala: grande, mediano o pequeño)")(lambda s=_i: meteorito(s + 3))


@recurso("enemigos/dron", "enemies/dron.png", (256, 256), "procedural", categoria="enemigos", notas="dron enemigo morado, hexagonal y redondeado (los ojos, el juego)")
def dron():
    morado = E.material("dron", "#b48af0", 0.45)
    claro = E.material("dron_claro", "#dcc8ff", 0.45)
    losa("cuerpo", poligono_redondo(6, 0.92, 0, (1.0, 0.82)), 0.34, morado, 0.25, bisel=0.12)
    losa("tapa", poligono_redondo(6, 0.62, 0, (1.0, 0.8)), 0.1, claro, 0.59, bisel=0.05)
    # el visor (la franja oscura donde el juego pone los ojos)
    losa("visor", [(-0.5, -0.17), (0.5, -0.17), (0.56, 0.0), (0.5, 0.17), (-0.5, 0.17), (-0.56, 0.0)], 0.06, E.material("visor", "#2a1f44", 0.2), 0.69, bisel=0.03)
    for s in (-1, 1):
        ovalo("antena", (s * 0.35, 0.62, 0.7), (0.06, 0.06, 0.06), brillo("antena", "#ff9ed8", 2.0))
    cenital(256, ocupa=0.8)
