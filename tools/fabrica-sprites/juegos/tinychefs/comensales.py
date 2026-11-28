# Tiny Chefs, fábrica de sprites: comensales por capas que el juego tiñe.
#
# Cada comensal combina ropa (7 colores), piel (4), pelo (7) y peinado (6): en vez de renderizar
# todas las combinaciones, cada capa se renderiza una vez en gris claro y el juego la tiñe con su
# color (multiplicar, en js/sprites.js: TCSprites.tenida). Las capas comparten cámara y encuadre,
# así que se superponen sin ajustar nada:
#   cuerpo (ropa) · brazo (ropa) · mano (piel) · cabeza (piel) · pelo-<peinado> (pelo) · gorra (ropa)
# La cara (ojos, boca, coloretes, gafas, pecas, lazo) la sigue dibujando el juego por código, para
# que conserve sus gestos. Miran a la derecha; los de la derecha de la mesa se reflejan.
#
# Coordenadas: las del dibujo del juego (_cliente en escena-comedor.js), con el origen en el asiento.
# 1 unidad del dibujo = 0,01 de Blender (K) y cámara ortográfica a 45° (más de lado que la cocina,
# para que se lean como personajes). El lienzo va de x −60…60 y de y −80…50, a 2 px por unidad.
import math

import estilo as E
from registro import recurso

K = E.K
ELEV = 45
CAJA = (-60, -80, 60, 50)                 # x0, y0, x1, y1 en unidades del dibujo
PX = 2
TAM = ((CAJA[2] - CAJA[0]) * PX, (CAJA[3] - CAJA[1]) * PX)
SUELO_Y = 40                              # dónde cae z = 0 (la sombra del dibujo está en y = 36)

# Alturas (Blender) elegidas para que caigan donde el dibujo por código pone cada parte:
# torso centrado en y ≈ 17, cabeza en y ≈ −26 con radio 25, brazo en y ≈ 9.
TORSO_Z = 0.3
CABEZA_Z = 0.93
CABEZA_R = 0.25
BRAZO_Z = 0.44
GRIS = "#f2f2f2"


def y_de(z):
    """La y del dibujo en la que cae un punto a altura z (en el plano y = 0)."""
    return SUELO_Y - z * math.cos(math.radians(ELEV)) / K


def camara():
    """La misma cámara para todas las capas: el centro del lienzo en su sitio."""
    E.suelo_visible(False)
    ym = (CAJA[1] + CAJA[3]) / 2                       # y del dibujo en el centro del lienzo
    zc = (SUELO_Y - ym) * K / math.cos(math.radians(ELEV))
    cam = E.camara(TAM[0], TAM[1], (CAJA[2] - CAJA[0]) * K, centro=(0, 0, zc), elevacion=ELEV)
    cam.data.sensor_fit = "HORIZONTAL"


def gris(nombre="gris", rug=0.65):
    return E.material(nombre, GRIS, rug)


def cortar(obj, cortador):
    """Quita a obj lo que ocupa cortador (que no se renderiza)."""
    cortador.hide_render = True
    m = obj.modifiers.new("corte", "BOOLEAN")
    m.object = cortador
    m.operation = "DIFFERENCE"


def caja_corte(x0, x1, y0, y1, z0, z1):
    E.bpy.ops.mesh.primitive_cube_add(size=1, location=((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2))
    c = E.bpy.context.active_object
    c.scale = (x1 - x0, y1 - y0, z1 - z0)
    return c


def casquete(nombre, frente_z, radio=CABEZA_R + 0.022, frente_x=-0.02):
    """El pelo: una cáscara un poco mayor que la cabeza, sin la cara (lo de delante por debajo de
    `frente_z`, que es la altura del nacimiento del pelo sobre el centro de la cabeza)."""
    pelo = E.esfera(nombre, radio, (0, 0, CABEZA_Z), gris("pelo", 0.75), sub=4)
    cortar(pelo, caja_corte(frente_x, 0.6, -0.6, 0.6, CABEZA_Z - 0.6, CABEZA_Z + frente_z))
    # y por debajo de la nuca (que no tape el cuello)
    cortar(pelo, caja_corte(-0.6, 0.6, -0.6, 0.6, CABEZA_Z - 0.8, CABEZA_Z - 0.16))
    return pelo


# ---------------------------------------------------------------- capas del cuerpo

@recurso("comensales/cuerpo", "customers/cuerpo.png", TAM, "procedural", notas="torso sentado, se tiñe con la ropa")
def cuerpo():
    E.esfera("torso", 1.0, (0, 0, TORSO_Z), gris("ropa"), escala=(0.25, 0.21, 0.27), sub=4)
    # el cuello del jersey
    E.cilindro("cuello", 0.1, 0.06, pos=(0, 0, TORSO_Z + 0.24), mat=gris("ropa"), lados=24, biselado=0.02)
    camara()


@recurso("comensales/brazo", "customers/brazo.png", TAM, "procedural", notas="brazo hacia la mesa, se tiñe con la ropa (el juego lo mueve al comer)")
def brazo():
    E.bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.075, depth=0.36, location=(0.24, -0.05, BRAZO_Z))
    b = E.bpy.context.active_object
    b.rotation_euler[1] = math.radians(90)
    E.asignar(b, gris("ropa"))
    E.bisel(b, 0.05, 3)
    E.bpy.ops.object.shade_smooth()
    E.esfera("hombro", 0.085, (0.07, -0.05, BRAZO_Z), gris("ropa"), sub=3)
    camara()


@recurso("comensales/mano", "customers/mano.png", TAM, "procedural", notas="la mano, se tiñe con la piel")
def mano():
    E.esfera("mano", 0.075, (0.45, -0.05, BRAZO_Z), gris("piel", 0.5), escala=(1.0, 0.9, 0.85), sub=3)
    camara()


@recurso("comensales/cabeza", "customers/cabeza.png", TAM, "procedural", notas="cabeza y orejita, se tiñe con la piel")
def cabeza():
    E.esfera("cabeza", CABEZA_R, (0, 0, CABEZA_Z), gris("piel", 0.5), sub=4)
    E.esfera("oreja", 0.055, (-0.02, -CABEZA_R + 0.01, CABEZA_Z - 0.01), gris("piel", 0.5), escala=(0.8, 0.5, 1.0), sub=3)
    E.esfera("nariz", 0.035, (CABEZA_R - 0.005, -0.06, CABEZA_Z - 0.02), gris("piel", 0.5), sub=3)
    camara()


# ---------------------------------------------------------------- peinados (se tiñen con el pelo)

@recurso("comensales/pelo-corto", "customers/pelo-corto.png", TAM, "procedural", notas="pelo corto")
def pelo_corto():
    casquete("pelo", 0.09)
    camara()


@recurso("comensales/pelo-flequillo", "customers/pelo-flequillo.png", TAM, "procedural", notas="con flequillo hasta las cejas")
def pelo_flequillo():
    casquete("pelo", 0.05, frente_x=0.06)
    # el flequillo: una visera de pelo sobre la frente
    E.esfera("flequillo", 0.2, (0.1, 0, CABEZA_Z + 0.1), gris("pelo", 0.75), escala=(0.85, 1.12, 0.55), sub=4)
    camara()


@recurso("comensales/pelo-rizos", "customers/pelo-rizos.png", TAM, "procedural", notas="rizos alrededor de la cabeza")
def pelo_rizos():
    casquete("pelo", 0.1, radio=CABEZA_R + 0.03)
    mat = gris("pelo", 0.75)
    # bolitas repartidas por la cáscara (puntos de Fibonacci), salvo en la cara
    n, r = 70, CABEZA_R + 0.035
    oro = math.pi * (3 - math.sqrt(5))
    for k in range(n):
        z = 1 - 2 * (k + 0.5) / n
        rr = math.sqrt(1 - z * z)
        x, y = math.cos(oro * k) * rr, math.sin(oro * k) * rr
        if z < -0.55 or (x > 0.05 and z < 0.4):
            continue
        E.esfera("rizo", 0.07, (x * r, y * r, CABEZA_Z + z * r), mat, sub=2)
    camara()


@recurso("comensales/pelo-moño", "customers/pelo-mono.png", TAM, "procedural", notas="pelo recogido en un moño")
def pelo_mono():
    casquete("pelo", 0.09)
    E.esfera("moño", 0.11, (-0.05, 0, CABEZA_Z + 0.29), gris("pelo", 0.75), sub=4)
    E.bpy.ops.mesh.primitive_torus_add(major_radius=0.07, minor_radius=0.025, location=(-0.04, 0, CABEZA_Z + 0.22))
    E.asignar(E.bpy.context.active_object, gris("pelo", 0.75))
    camara()


@recurso("comensales/pelo-coleta", "customers/pelo-coleta.png", TAM, "procedural", notas="coleta por detrás")
def pelo_coleta():
    casquete("pelo", 0.09)
    c = E.esfera("coleta", 1.0, (-0.29, 0, CABEZA_Z - 0.06), gris("pelo", 0.75), escala=(0.09, 0.1, 0.17), sub=4)
    c.rotation_euler[1] = math.radians(-25)
    camara()


@recurso("comensales/gorra", "customers/gorra.png", TAM, "procedural", notas="gorra (encima del pelo corto), se tiñe con la ropa oscurecida")
def gorra():
    g = E.esfera("gorra", CABEZA_R + 0.03, (0, 0, CABEZA_Z), gris("gorra", 0.6), sub=4)
    cortar(g, caja_corte(-0.6, 0.6, -0.6, 0.6, CABEZA_Z - 0.8, CABEZA_Z + 0.05))
    v = E.esfera("visera", 1.0, (CABEZA_R - 0.02, 0, CABEZA_Z + 0.05), gris("gorra", 0.6), escala=(0.17, 0.2, 0.022), sub=4)
    cortar(v, caja_corte(-0.6, CABEZA_R - 0.04, -0.6, 0.6, CABEZA_Z - 0.6, CABEZA_Z + 0.6))
    v.rotation_euler[1] = math.radians(12)
    E.esfera("boton", 0.025, (0, 0, CABEZA_Z + CABEZA_R + 0.03), gris("gorra", 0.6), sub=2)
    camara()


# ---------------------------------------------------------------- mirando a la izquierda
#
# Los del lado derecho de la mesa miran a la izquierda. Reflejar la imagen en el juego también
# reflejaría la luz (vendría de la derecha): por eso se renderizan aparte, con el modelo reflejado
# (la cámara y la luz no cambian). El juego usa <capa>-izq.png si está; si no, refleja la normal.

def _izquierda(montar):
    def reflejado():
        montar()
        for o in E.bpy.data.objects:
            if o.type in ("MESH", "CURVE") and o.name != "suelo":
                o.location.x *= -1
                o.scale.x *= -1
    return reflejado


for _nombre, _fn in [("cuerpo", cuerpo), ("brazo", brazo), ("mano", mano), ("cabeza", cabeza), ("pelo-corto", pelo_corto),
                     ("pelo-flequillo", pelo_flequillo), ("pelo-rizos", pelo_rizos), ("pelo-mono", pelo_mono),
                     ("pelo-coleta", pelo_coleta), ("gorra", gorra)]:
    recurso(f"comensales/{_nombre}-izq", f"customers/{_nombre}-izq.png", TAM, "procedural", notas="mirando a la izquierda (con la luz de siempre)")(_izquierda(_fn))
