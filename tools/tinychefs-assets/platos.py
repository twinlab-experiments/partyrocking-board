# Tiny Chefs, fábrica de sprites: platos terminados, 360 × 360 px (los pedidos y el emplatado).
#
# Cámara a 55°: el plato se ve redondo y lo de encima se reconoce de lado. El plato ocupa casi todo
# el encuadre (el juego lo dibuja a 100 px por cada unidad de escala, como los dibujos por código).
# Los extras que lleve cada plato (zanahoria en la ensalada, queso en la pasta…) los añade el
# juego encima con los sprites de los ingredientes; la pizza la monta con sus capas.
import math
import random

import estilo as E
import ingredientes as I
from registro import recurso

TAM = (360, 360)
ESCALA = 1.18
ELEV = E.CAMARA["platos"]


def plato(tam=1.0, hondo=False):
    """Un plato de cerámica: base, fondo algo más gris y un borde redondeado que coge la luz."""
    blanco = E.material("ceramica", "#f8f6f1", 0.28)
    fondo = E.material("ceramica_fondo", "#ecebe6", 0.3)
    r = 0.5 * tam
    base = E.cilindro("plato", r * 0.86, 0.04 * tam, mat=blanco, lados=64, biselado=0.015)
    E.cilindro("fondo", r * 0.7, 0.012, pos=(0, 0, 0.035 * tam), mat=fondo, lados=64, biselado=0.004)
    alto_borde = (0.11 if hondo else 0.06) * tam
    E.bpy.ops.mesh.primitive_torus_add(major_radius=r * 0.86, minor_radius=alto_borde * 0.6, location=(0, 0, alto_borde * 0.65))
    borde = E.bpy.context.active_object
    borde.scale = (1, 1, 0.9 if hondo else 0.55)
    E.bpy.ops.object.shade_smooth()
    E.asignar(borde, blanco)
    if hondo:
        E.bpy.ops.mesh.primitive_cone_add(vertices=64, radius1=r * 0.72, radius2=r * 0.86, depth=alto_borde, location=(0, 0, alto_borde / 2 + 0.02))
        pared = E.bpy.context.active_object
        E.bpy.ops.object.mode_set(mode="EDIT")
        E.bpy.ops.mesh.select_all(action="DESELECT")
        E.bpy.ops.object.mode_set(mode="OBJECT")
        for pol in pared.data.polygons:
            pol.select = abs(pol.normal.z) > 0.9
        E.bpy.ops.object.mode_set(mode="EDIT")
        E.bpy.ops.mesh.delete(type="FACE")
        E.bpy.ops.object.mode_set(mode="OBJECT")
        pared.modifiers.new("grosor", "SOLIDIFY").thickness = 0.02
        E.bpy.ops.object.shade_smooth()
        E.asignar(pared, blanco)
    return base


def encuadrar(p):
    E.encuadre_objeto(TAM, ESCALA, ELEV, [p], alto=0.12)


def encima(objs, z, escala=1.0):
    """Coloca lo que va encima del plato (ya montado en el origen) a la altura z."""
    for o in objs:
        o.location = (o.location.x * escala, o.location.y * escala, o.location.z * escala + z)
        o.scale = (o.scale.x * escala, o.scale.y * escala, o.scale.z * escala)
    return objs


def lechuga_rizada(radio, z, nombre="lechuga_hoja"):
    """Una hoja de lechuga rizada que asoma alrededor (para la hamburguesa)."""
    E.bpy.ops.mesh.primitive_circle_add(vertices=48, radius=radio, fill_type="NGON", location=(0, 0, z))
    o = E.bpy.context.active_object
    o.name = nombre
    for k, v in enumerate(o.data.vertices):
        if (v.co.x ** 2 + v.co.y ** 2) > 1e-6:
            f = 1.0 + (0.1 if k % 2 else -0.02)
            v.co.x *= f
            v.co.y *= f
            v.co.z += 0.025 * math.sin(k * 1.7)
    sol = o.modifiers.new("grosor", "SOLIDIFY")
    sol.thickness = 0.02
    E.redondear(o, 1)
    E.asignar(o, E.material("lechuga_hoja", "#6cbf45", rugosidad=0.6))
    return o


@recurso("platos/plato-vacio", "dishes/plato-vacio.png", TAM, "procedural")
def plato_vacio():
    encuadrar(plato())


@recurso("platos/plato-sucio", "dishes/plato-sucio.png", TAM, "procedural", notas="con restos")
def plato_sucio():
    p = plato()
    random.seed(3)
    resto = E.material("restos", "#b9824d", 0.8)
    for k in range(7):
        a, r = random.uniform(0, math.tau), random.uniform(0.05, 0.3)
        E.esfera("resto", random.uniform(0.03, 0.07), (r * math.cos(a), r * math.sin(a), 0.05), resto, escala=(1.4, 1, 0.25))
    encuadrar(p)


@recurso("platos/hamburguesa", "dishes/hamburguesa.png", TAM, "procedural+kenney:burger-cheese")
def hamburguesa():
    p = plato()
    b = E.kenney("burger-cheese", suave=2)
    E.escalar_a(b, 0.66)
    E.al_suelo(b)
    zp = E.medidas(p)[2]
    b.location.z += zp * 0.6
    alto = E.medidas(b)[2]
    lechuga_rizada(0.34, zp * 0.6 + alto * 0.42)
    encuadrar(p)


@recurso("platos/ensalada", "dishes/ensalada.png", TAM, "procedural")
def ensalada():
    p = plato(hondo=True)
    random.seed(11)
    hojas = []
    for k in range(11):
        a, r = random.uniform(0, math.tau), random.uniform(0, 0.24)
        hojas.append(I.hoja(0.17, ["#7cc84a", "#93d65e", "#6bbb3c"][k % 3], (r * math.cos(a), r * math.sin(a), 0.06 + k * 0.012), random.uniform(0, 360)))
    rod = I.rodajas("tomato-slice", [(-0.12, 0.08, 10), (0.14, 0.1, -25), (0.0, -0.12, 40)], tam=0.24)
    encima(rod, 0.2)
    encuadrar(p)


@recurso("platos/pasta", "dishes/pasta.png", TAM, "procedural")
def pasta():
    p = plato(hondo=True)
    f = I.fideos(26, 0.3, 0.12, "#f6dd86", semilla=7)
    f.location.z = 0.06
    salsa = E.esfera("salsa", 0.16, (0, 0, 0.17), E.material("salsa_plato", "#d23a22", 0.3), escala=(1.1, 1.0, 0.35))
    E.esfera("albahaca", 0.04, (0.06, -0.04, 0.24), E.material("albahaca", "#3f9a3a", 0.5), escala=(1.6, 0.8, 0.3))
    encuadrar(p)


@recurso("platos/tortilla", "dishes/tortilla.png", TAM, "procedural")
def tortilla():
    p = plato()
    t = I.tortilla("#f5c33b", "#d48a1e")
    t.scale = (0.7, 0.7 * 0.9, 0.7)
    t.location.z = 0.05
    for x, y in [(-0.08, 0.02), (0.1, -0.06)]:
        E.esfera("perejil", 0.03, (x, y, 0.15), E.material("perejil", "#4f9e3a", 0.5), escala=(1.6, 0.8, 0.3))
    encuadrar(p)


@recurso("platos/pizza", "dishes/pizza.png", TAM, "procedural", notas="para los pedidos; en el plato la monta el juego por capas")
def pizza():
    p = plato()
    masa = E.cilindro("masa", 0.4, 0.06, pos=(0, 0, 0.05), mat=E.material_nodos("masa_ph", "#e1a24f", vetas=("#c98436", 0.55, 0.72), escala_vetas=6.0, rugosidad=0.6, relieve=0.15), lados=48, biselado=0.03)
    E.cilindro("salsa", 0.34, 0.012, pos=(0, 0, 0.11), mat=E.material("salsa_pz", "#c8331e", 0.35), lados=40, biselado=0.005)
    random.seed(1)
    for k in range(12):
        a, r = random.uniform(0, math.tau), random.uniform(0, 0.26)
        E.esfera("queso", random.uniform(0.06, 0.08), (r * math.cos(a), r * math.sin(a), 0.125), E.material("queso_pz", "#ffd65c", 0.4), escala=(1, 1, 0.18))
    for k in range(4):
        a = k * math.pi / 2 + 0.5
        E.esfera("albahaca", 0.04, (0.2 * math.cos(a), 0.2 * math.sin(a), 0.14), E.material("albahaca", "#3f9a3a", 0.5), escala=(1.6, 0.8, 0.3))
    encuadrar(p)
