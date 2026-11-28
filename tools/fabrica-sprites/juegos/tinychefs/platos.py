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


# ---------------------------------------------------------------- merendero

@recurso("platos/bocadillo", "dishes/bocadillo.png", TAM, "procedural", notas="barra de pan con queso y tomate")
def bocadillo():
    p = plato()
    zp = 0.05
    pan = E.material_nodos("barra", "#d98f3c", vetas=("#c97a2a", 0.5, 0.72), escala_vetas=4.0, rugosidad=0.55, relieve=0.08)
    objs = [E.esfera("pan_abajo", 1.0, (0, 0, zp + 0.04), pan, escala=(0.4, 0.15, 0.06), sub=4)]
    # el relleno asoma por delante: lechuga, queso y rodajas de tomate
    objs.append(I.lechuga_rizada(0.1, zp + 0.08) if hasattr(I, "lechuga_rizada") else lechuga_rizada(0.1, zp + 0.08))
    objs[-1].scale = (3.6, 1.6, 1)
    q = E.caja("queso", (0.66, 0.28, 0.03), (0, -0.02, zp + 0.11), E.material("queso_b", "#ffc93a", 0.4), biselado=0.008)
    objs.append(q)
    for x in (-0.2, 0.0, 0.2):
        objs.append(E.cilindro("tomate", 0.085, 0.03, pos=(x, -0.1, zp + 0.12), mat=E.material("tomate_b", "#e5402e", 0.35), lados=24, biselado=0.01))
    objs.append(E.esfera("pan_arriba", 1.0, (0, 0.05, zp + 0.2), pan, escala=(0.4, 0.14, 0.09), sub=4))
    for o in objs:
        x, y = o.location.x, o.location.y
        a = math.radians(-18)
        o.location.x, o.location.y = x * math.cos(a) - y * math.sin(a), x * math.sin(a) + y * math.cos(a)
        o.rotation_euler[2] += a
    encuadrar(p)


@recurso("platos/crep", "dishes/crep.png", TAM, "procedural", notas="crep doblado en abanico")
def crep():
    p = plato()
    import bmesh
    me = E.bpy.data.meshes.new("crep")
    o = E.bpy.data.objects.new("crep", me)
    E.bpy.context.scene.collection.objects.link(o)
    bm = bmesh.new()
    c = bm.verts.new((-0.2, -0.16, 0))
    borde = [bm.verts.new((-0.2 + math.cos(a) * 0.5, -0.16 + math.sin(a) * 0.5, 0)) for a in [math.radians(5 + i * 80 / 16) for i in range(17)]]
    for i in range(16):
        bm.faces.new((c, borde[i], borde[i + 1]))
    bm.to_mesh(me)
    bm.free()
    for v in me.vertices:          # se curva hacia arriba hacia el borde (doblado)
        d = math.hypot(v.co.x + 0.2, v.co.y + 0.16)
        v.co.z = 0.08 * (d / 0.5) ** 2
    o.location.z = 0.06
    sol = o.modifiers.new("grosor", "SOLIDIFY")
    sol.thickness = 0.07
    E.bisel(o, 0.03, 3)
    E.redondear(o, 1)
    E.asignar(o, E.material_nodos("crep_p", "#e9ae5c", vetas=("#a8631f", 0.6, 0.7), escala_vetas=9.0, rugosidad=0.6, relieve=0.1))
    E.bpy.context.view_layer.objects.active = o
    E.bpy.ops.object.shade_smooth()
    encuadrar(p)


@recurso("platos/crema", "dishes/crema.png", TAM, "procedural", notas="crema de zanahoria en plato hondo con nata")
def crema():
    p = plato(hondo=True)
    E.cilindro("crema", 0.33, 0.06, pos=(0, 0, 0.05), mat=E.material("crema_p", "#ec7d22", 0.3), lados=64, biselado=0.02)
    nata = E.material("nata", "#fff4e4", 0.35)
    for i in range(22):           # una espiral de nata
        a, r = i * 0.5, 0.02 + i * 0.011
        E.esfera("nata", 0.022, (math.cos(a) * r, math.sin(a) * r, 0.115), nata, escala=(1.2, 1.2, 0.45), sub=2)
    E.esfera("perejil", 0.035, (0.13, 0.12, 0.125), E.material("perejil", "#4f9e3a", 0.5), escala=(1.6, 0.8, 0.3))
    encuadrar(p)


# ---------------------------------------------------------------- locales

def tostar(h, s, v):
    return (28, min(1, s * 1.15), v * 0.88)


@recurso("platos/tostadas", "dishes/tostadas.png", TAM, "procedural+kenney:bread", notas="dos tostadas con tomate")
def tostadas():
    p = plato()
    for x, y, g in [(-0.12, 0.06, -12), (0.14, -0.08, 18)]:
        t = I.kenney_a("bread", 0.4, rot_z=g, color=tostar)
        t.location.x, t.location.y = x, y
        t.location.z += 0.05
        E.cilindro("tomate", 0.13, 0.015, pos=(x, y, 0.05 + E.medidas(t)[2]), mat=E.material("tomate_t", "#d2311f", 0.35), lados=24, biselado=0.006).scale = (1.25, 0.95, 1)
    encuadrar(p)


@recurso("platos/patatas", "dishes/patatas.png", TAM, "kenney:fries", notas="cucurucho de patatas fritas")
def patatas():
    f = I.kenney_a("fries", 0.62)
    encuadrar(f)


@recurso("platos/batido", "dishes/batido.png", TAM, "procedural+kenney:soda-glass", notas="batido de fresa en un platito")
def batido():
    p = plato(tam=0.62)
    v = I.kenney_a("soda-glass", 0.5, color=I.rosa)
    v.location.z += 0.04
    E.esfera("fresa", 0.05, (0.08, 0.04, E.medidas(v)[2] + 0.04), E.material("fresa_b", "#e8213b", 0.4), sub=2)
    E.encuadre_objeto(TAM, ESCALA, ELEV, [p, v], alto=0.22)


@recurso("platos/perrito", "dishes/perrito.png", TAM, "procedural+kenney:hot-dog", notas="perrito caliente")
def perrito():
    p = plato()
    h = I.kenney_a("hot-dog", 0.7, rot_z=-18)
    h.location.z += 0.05
    encuadrar(p)


@recurso("platos/tallarines", "dishes/tallarines.png", TAM, "procedural", notas="tallarines frescos con tomate")
def tallarines():
    p = plato(hondo=True)
    f = I.fideos(18, 0.3, 0.12, "#f3d685", semilla=17, grosor=0.04, nombre="tallarin_p")
    f.location.z = 0.06
    E.esfera("salsa", 0.16, (0, 0, 0.18), E.material("salsa_t", "#d23a22", 0.3), escala=(1.1, 1.0, 0.35))
    E.esfera("albahaca", 0.04, (0.06, -0.04, 0.25), E.material("albahaca", "#3f9a3a", 0.5), escala=(1.6, 0.8, 0.3))
    encuadrar(p)


@recurso("platos/chuleton", "dishes/chuleton.png", TAM, "procedural+kenney:meat-cooked", notas="chuletón con patatas asadas")
def chuleton():
    p = plato()
    c = I.kenney_a("meat-cooked", 0.62, rot_z=-20)
    c.location.x, c.location.y, c.location.z = -0.06, 0.04, c.location.z + 0.05
    patata = E.material_nodos("patata_c", "#f2d088", vetas=("#c98a3e", 0.6, 0.72), escala_vetas=7.0, rugosidad=0.5)
    for x, y in [(0.24, -0.16), (0.08, -0.24)]:
        E.esfera("patata", 0.08, (x, y, 0.08), patata, escala=(1.2, 1, 0.6), sub=3)
    encuadrar(p)


@recurso("platos/pescado", "dishes/pescado.png", TAM, "procedural+kenney:fish", notas="pescado a la brasa con limón")
def pescado():
    p = plato()
    f = I.kenney_a("fish", 0.62, rot_y=90, rot_z=-80)
    E.colorear(f, tono="#ffe2b8")
    f.location.z += 0.05
    E.cilindro("limon", 0.07, 0.03, pos=(0.22, -0.16, 0.05), mat=E.material("limon", "#ffe25a", 0.4), lados=24, biselado=0.01)
    encuadrar(p)


@recurso("platos/escalivada", "dishes/escalivada.png", TAM, "procedural", notas="pimiento y cebolla asados en tiras")
def escalivada():
    p = plato()
    random.seed(21)
    for k in range(9):
        c = ["#e07a2a", "#d9a12a", "#9a3a5a"][k % 3]
        t = E.caja("tira", (0.05, 0.34, 0.025), (random.uniform(-0.2, 0.2), random.uniform(-0.14, 0.14), 0.06 + k * 0.008), E.material("tira_" + c, c, 0.4), biselado=0.012)
        t.rotation_euler[2] = math.radians(random.uniform(-60, 60))
    E.esfera("perejil", 0.03, (0.1, 0.1, 0.16), E.material("perejil", "#4f9e3a", 0.5), escala=(1.6, 0.8, 0.3))
    encuadrar(p)
