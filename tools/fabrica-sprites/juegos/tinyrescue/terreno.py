# Tiny Rescue, fábrica de sprites: texturas del terreno (en gris claro; el juego las tiñe con los
# colores del paisaje del nivel).
#
# El terreno de cada nivel son rectángulos de roca con césped encima, de cualquier tamaño (y los del
# editor también): por eso no son imágenes fijas sino texturas que se repiten.
#   textures/roca.png      la cara de la roca (piedras facetadas), se repite en las dos direcciones
#   textures/cesped.png    la franja de césped del borde de arriba, con sus gotas; se repite a lo ancho
# Para que se repitan sin costura, se monta el mismo dibujo tres veces seguidas (con el mismo azar
# en cada copia) y se encuadra justo la del medio.
import math
import random

import estilo as E
from registro import recurso
from vista import K

PERIODO = 256          # unidades del mundo que mide cada repetición (a 2 px por unidad: 512 px)


@recurso("terreno/roca", "textures/roca.png", (512, 512), "procedural", categoria="terreno", notas="cara de roca facetada (se repite, se tiñe)")
def roca():
    E.suelo_visible(False)
    P = PERIODO * K
    tonos = [E.material("piedra_" + str(i), c, 0.85) for i, c in enumerate(["#f3eef4", "#e6dfea", "#faf7fb", "#ece6ef"])]
    E.caja("fondo", (5 * P, 0.1, 5 * P), (P / 2, 0.25, P / 2), E.material("fondo_roca", "#d6cddc", 0.9), biselado=0)
    n = 5
    celda = P / n
    for cx in range(n):
        for cz in range(n):
            random.seed(cx * 131 + cz * 17 + 3)
            dx, dz = random.uniform(-0.25, 0.25) * celda, random.uniform(-0.25, 0.25) * celda
            sx, sz = random.uniform(0.55, 0.75) * celda, random.uniform(0.42, 0.62) * celda
            giro = random.uniform(-0.5, 0.5)
            tono = random.randrange(4)
            for px in (-1, 0, 1):
                for pz in (-1, 0, 1):
                    x = px * P + (cx + 0.5 + (cz % 2) * 0.5) * celda + dx
                    z = pz * P + (cz + 0.5) * celda + dz
                    E.bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=1, location=(x, 0, z))
                    o = E.bpy.context.active_object
                    o.scale = (sx, 0.18, sz)
                    o.rotation_euler = (0, giro, 0)
                    E.asignar(o, tonos[tono])
    cam = E.camara(512, 512, P, centro=(P / 2, 0, P / 2), elevacion=0.0)
    cam.data.sensor_fit = "HORIZONTAL"


@recurso("terreno/cesped", "textures/cesped.png", (512, 128), "procedural", categoria="terreno", notas="franja de césped con gotas (se repite a lo ancho, se tiñe)")
def cesped():
    E.suelo_visible(False)
    P = PERIODO * K
    mat = E.material("cesped", "#f0f4ec", 0.7)
    claro = E.material("cesped_claro", "#fbfdf9", 0.6)
    # el labio: una barra redondeada que cruza las tres copias (arriba en y = −4 del mundo)
    E.caja("labio", (3.2 * P, 0.6, 22 * K), (P / 2, 0.2, -13 * K), mat, biselado=10 * K)
    E.caja("brillo", (3.2 * P, 0.1, 5 * K), (P / 2, -0.08, -6 * K), claro, biselado=2 * K)
    n = 12
    for i in range(n):
        random.seed(i * 7 + 1)
        largo = random.uniform(10, 24) * K
        ancho = random.uniform(7, 11) * K
        for p in (-1, 0, 1):
            x = p * P + (i + 0.5) * P / n
            E.esfera("gota", 1.0, (x, -0.06, -24 * K - largo * 0.35), mat, escala=(ancho, 0.1, largo), sub=3)
            if random.random() < 0.5:
                h = E.esfera("brizna", 1.0, (x + 5 * K, 0.0, -1 * K), claro, escala=(2 * K, 0.04, 7 * K), sub=2)
                h.rotation_euler[1] = random.uniform(-0.4, 0.4)
    # la franja: de 14 por encima a 50 por debajo del borde del terreno (64 de alto)
    e = math.radians(E.CAMARA["cesped"])
    cam = E.camara(512, 128, P, centro=(P / 2, 0, -18 * K / math.cos(e)), elevacion=math.degrees(e))
    cam.data.sensor_fit = "HORIZONTAL"
