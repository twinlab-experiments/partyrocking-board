# Tiny Chefs, fábrica de sprites: ingredientes (crudos y preparados), 180 × 180 px.
#
# Todos con el mismo encuadre: cámara a 42° (se reconocen por su silueta), el ingrediente crudo
# ocupa 1 unidad de planta y el encuadre mide ESCALA unidades. Las variantes de un ingrediente
# (crudo, cortado, cocinado…) usan el mismo tamaño de referencia, así no cambian de tamaño al
# transformarse en el juego. Rutas y estados: los de js/recetas.js.
#
# La pizza va por capas (masa, salsa, queso y cada topping, crudos y horneados) con el mismo
# encuadre: el juego las apila según lo que se haya montado de verdad.
import math
import random

import estilo as E
from registro import recurso

TAM = (180, 180)
ESCALA = 1.42
ELEV = E.CAMARA["ingredientes"]


def ruta(ing, estado="crudo"):
    return f"ingredients/raw/{ing}.png" if estado == "crudo" else f"ingredients/prepared/{ing}-{estado}.png"


def encuadrar(objs, alto=None):
    E.encuadre_objeto(TAM, ESCALA, ELEV, objs, alto)


def aplicar_giro(o, rx=0.0, ry=0.0, rz=0.0):
    o.rotation_euler = (math.radians(rx), math.radians(ry), math.radians(rz))
    E.bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    E.bpy.context.view_layer.objects.active = o
    E.bpy.ops.object.transform_apply(location=False, rotation=True, scale=False)
    return o


def kenney_a(nombre, tam=1.0, rot_z=0.0, rot_x=0.0, suave=2, color=None, rot_y=0.0):
    o = E.kenney(nombre, suave=suave)
    if color:
        E.recolorear(o, color)
    if rot_x or rot_y:
        aplicar_giro(o, rot_x, rot_y, 0)
    if rot_z:
        aplicar_giro(o, 0, 0, rot_z)
    E.escalar_a(o, tam)
    E.al_suelo(o)
    return o


def rodajas(nombre, posiciones, tam=0.46, suave=2, color=None, oscurecer=None, rot_y=0.0):
    """Varias copias de un modelo (rodajas, trozos) repartidas, algo giradas y apoyadas unas en otras."""
    base = kenney_a(nombre, tam, suave=suave, color=color, rot_y=rot_y)
    if oscurecer:
        E.colorear(base, tono=oscurecer)
    objs = [base]
    for k, (x, y, giro) in enumerate(posiciones):
        o = base if k == 0 else E.duplicar(base)
        o.location = (x, y, k * 0.012)
        o.rotation_euler = (math.radians(4 * (k % 2 * 2 - 1)), 0, math.radians(giro))
        if k:
            objs.append(o)
    return objs


def hoja(radio, color, pos, giro, nombre="hoja", picos=11, rizo=0.03):
    """Una hoja (lechuga): un disco de borde ondulado, algo curvado."""
    E.bpy.ops.mesh.primitive_circle_add(vertices=picos * 4, radius=radio, fill_type="TRIFAN", location=(0, 0, 0))
    o = E.bpy.context.active_object
    o.name = nombre
    for k, v in enumerate(o.data.vertices):
        d = math.hypot(v.co.x, v.co.y)
        if d > 1e-6:
            f = 1.0 + 0.09 * math.sin(k * math.pi / 2)
            v.co.x *= f * 1.15
            v.co.y *= f * 0.8
            v.co.z = rizo * math.sin(k * 1.3) + 0.12 * (d / radio) ** 2 * radio
    sol = o.modifiers.new("grosor", "SOLIDIFY")
    sol.thickness = 0.018
    E.redondear(o, 1)
    E.asignar(o, E.material_nodos("hoja_" + color, color, vetas=("#e9f7c9", 0.66, 0.74), escala_vetas=6.0, rugosidad=0.55))
    o.location = pos
    o.rotation_euler = (math.radians(random.uniform(-12, 12)), math.radians(random.uniform(-12, 12)), math.radians(giro))
    return o


def cuenco(radio=0.42, alto=0.24, color="#f7f4ee"):
    """Un cuenquito (salsas, huevo batido): un cilindro abierto por arriba, con grosor."""
    E.bpy.ops.mesh.primitive_cylinder_add(vertices=40, radius=radio, depth=alto, location=(0, 0, alto / 2))
    o = E.bpy.context.active_object
    o.name = "cuenco"
    E.bpy.ops.object.mode_set(mode="EDIT")
    E.bpy.ops.mesh.select_all(action="DESELECT")
    E.bpy.ops.object.mode_set(mode="OBJECT")
    for pol in o.data.polygons:
        pol.select = pol.center.z > alto / 2 - 0.001      # (coordenadas del objeto: la tapa de arriba)
    E.bpy.ops.object.mode_set(mode="EDIT")
    E.bpy.ops.mesh.delete(type="FACE")
    E.bpy.ops.object.mode_set(mode="OBJECT")
    sol = o.modifiers.new("grosor", "SOLIDIFY")
    sol.thickness = 0.04
    E.bisel(o, 0.015, 2)
    E.bpy.ops.object.shade_smooth()
    E.asignar(o, E.material("cuenco", color, 0.35))
    return o


def liquido(radio, z, color, nombre="liquido", brillo=0.2):
    o = E.cilindro(nombre, radio, 0.02, pos=(0, 0, z), mat=E.material(nombre, color, brillo), lados=40, biselado=0.008)
    return o


def fideos(n, radio, alto, color, semilla=3, grosor=0.022, rizo=1.0, nombre="fideos"):
    """Espaguetis: curvas con grosor, enredadas dentro de un radio."""
    random.seed(semilla)
    datos = E.bpy.data.curves.new(nombre, "CURVE")
    datos.dimensions = "3D"
    datos.bevel_depth = grosor
    datos.bevel_resolution = 3
    for _ in range(n):
        sp = datos.splines.new("NURBS")
        pts = 9
        sp.points.add(pts - 1)
        a0 = random.uniform(0, math.tau)
        for k in range(pts):
            a = a0 + k * random.uniform(0.6, 1.1) * rizo
            r = radio * random.uniform(0.25, 1.0)
            sp.points[k].co = (r * math.cos(a), r * math.sin(a) * 0.9, random.uniform(0.02, alto), 1)
        sp.order_u = 4
        sp.use_endpoint_u = True
    o = E.bpy.data.objects.new(nombre, datos)
    E.bpy.context.scene.collection.objects.link(o)
    datos.materials.append(E.material(nombre, color, 0.45))
    return o


def nido(n, radio, color, semilla=5):
    """Pasta seca: anillos irregulares de fideo, como un nido."""
    random.seed(semilla)
    datos = E.bpy.data.curves.new("nido", "CURVE")
    datos.dimensions = "3D"
    datos.bevel_depth = 0.024
    datos.bevel_resolution = 2
    for i in range(n):
        sp = datos.splines.new("NURBS")
        pts = 12
        sp.points.add(pts - 1)
        r = radio * (0.55 + 0.45 * i / n)
        inc = random.uniform(-0.25, 0.25)
        for k in range(pts):
            a = k / pts * math.tau
            rr = r * random.uniform(0.92, 1.06)
            sp.points[k].co = (rr * math.cos(a), rr * math.sin(a), 0.06 + i * 0.022 + inc * math.sin(a) * 0.3, 1)
        sp.use_cyclic_u = True
        sp.order_u = 4
    o = E.bpy.data.objects.new("nido", datos)
    E.bpy.context.scene.collection.objects.link(o)
    datos.materials.append(E.material("pasta_seca", color, 0.5))
    return o


def aros(color_fuera, color_dentro, n=4, radio=0.2, semilla=2):
    """Aros de cebolla repartidos."""
    random.seed(semilla)
    objs = []
    for k in range(n):
        r = radio * random.uniform(0.75, 1.05)
        pos = (random.uniform(-0.25, 0.25), random.uniform(-0.25, 0.25), 0.04 + k * 0.02)
        rot = (math.radians(random.uniform(-8, 8)), math.radians(random.uniform(-8, 8)), 0)
        E.bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=0.035, location=pos)
        o = E.bpy.context.active_object
        o.rotation_euler = rot
        E.bpy.ops.object.shade_smooth()
        E.asignar(o, E.material("aro_" + color_fuera, color_fuera, 0.5))
        E.bpy.ops.mesh.primitive_torus_add(major_radius=r - 0.07, minor_radius=0.022, location=pos)
        i = E.bpy.context.active_object
        i.rotation_euler = rot
        E.bpy.ops.object.shade_smooth()
        E.asignar(i, E.material("aro_" + color_dentro, color_dentro, 0.5))
        objs += [o, i]
    return objs


# ---------------------------------------------------------------- colores (recolorear Kenney)

def rojo_a_amarillo(h, s, v):          # pimiento rojo de Kenney → amarillo (el del juego)
    if (h < 25 or h > 330) and s > 0.35:
        return (46, min(1, s * 1.05), min(1, v * 1.08))


def a_morado(h, s, v):                 # cebolla (naranja) → morada
    if s > 0.2 and (h < 60 or h > 330):
        return (305, s * 0.75, v * 0.72)


def a_crema(h, s, v):                  # huevo moreno → blanco crema
    return (35, s * 0.35, min(1, v * 1.08))


def a_saco(h, s, v):                   # bolsa de papel → saco de harina
    return (38, s * 0.3, min(1, v * 1.12))


# ---------------------------------------------------------------- tomate

@recurso("ingredientes/tomate", ruta("tomate"), TAM, "kenney:tomato")
def tomate():
    encuadrar([kenney_a("tomato")])


@recurso("ingredientes/tomate-cortado", ruta("tomate", "cortado"), TAM, "kenney:tomato-slice")
def tomate_cortado():
    encuadrar(rodajas("tomato-slice", [(-0.2, 0.12, 10), (0.2, 0.16, -25), (-0.06, -0.16, 40), (0.24, -0.14, 5)]), alto=0.05)


@recurso("ingredientes/tomate-batido", ruta("tomate", "batido"), TAM, "procedural", notas="salsa de tomate en un cuenquito")
def salsa():
    c = cuenco()
    liquido(0.37, 0.17, "#d2311f", "salsa")
    encuadrar([c], alto=0.1)


# ---------------------------------------------------------------- lechuga

@recurso("ingredientes/lechuga", ruta("lechuga"), TAM, "kenney:cabbage")
def lechuga():
    encuadrar([kenney_a("cabbage", color=lambda h, s, v: (h - 12, s * 0.9, min(1, v * 1.15)))])


@recurso("ingredientes/lechuga-cortado", ruta("lechuga", "cortado"), TAM, "procedural", notas="hojas troceadas")
def lechuga_cortada():
    random.seed(4)
    hs = []
    for k, (x, y) in enumerate([(-0.2, 0.1), (0.18, 0.14), (0.0, -0.12), (0.24, -0.16), (-0.24, -0.14), (0.02, 0.18), (0.0, 0.0)]):
        hs.append(hoja(0.2, ["#7cc84a", "#93d65e", "#6bbb3c"][k % 3], (x, y, 0.02 + k * 0.015), random.uniform(0, 360)))
    encuadrar(hs, alto=0.05)


# ---------------------------------------------------------------- queso

@recurso("ingredientes/queso", ruta("queso"), TAM, "procedural", notas="cuña de queso con agujeros")
def queso():
    v = [(-0.5, -0.32, 0), (0.5, -0.32, 0), (0.42, 0.4, 0), (-0.5, -0.32, 0.36), (0.5, -0.32, 0.36), (0.42, 0.4, 0.36)]
    caras = [(0, 2, 1), (3, 4, 5), (0, 1, 4, 3), (1, 2, 5, 4), (2, 0, 3, 5)]
    malla = E.bpy.data.meshes.new("queso")
    malla.from_pydata(v, [], caras)
    o = E.bpy.data.objects.new("queso", malla)
    E.bpy.context.scene.collection.objects.link(o)
    E.bisel(o, 0.04, 3)
    E.asignar(o, E.material("queso", "#ffc93a", 0.5))
    for k, (x, y, z, r) in enumerate([(-0.2, -0.32, 0.18, 0.08), (0.18, -0.32, 0.1, 0.06), (0.3, -0.32, 0.26, 0.05), (0.1, 0.0, 0.36, 0.07), (0.3, 0.2, 0.36, 0.05), (-0.25, -0.15, 0.36, 0.05), (0.46, 0.05, 0.2, 0.06)]):
        b = E.esfera("agujero", r, (x, y, z), sub=2)
        mod = o.modifiers.new(f"a{k}", "BOOLEAN")
        mod.object = b
        mod.operation = "DIFFERENCE"
        b.hide_render = True
    o.rotation_euler[2] = math.radians(-20)
    E.al_suelo(o)
    encuadrar([o])


# ---------------------------------------------------------------- carne (hamburguesa)

def filete(nombre, mat):
    """Una hamburguesa cruda: un disco algo irregular, con los bordes redondeados."""
    o = E.cilindro(nombre, 0.5, 0.17, mat=mat, lados=40, biselado=0.06)
    mod = o.modifiers.new("irregular", "DISPLACE")
    tex = E.bpy.data.textures.new("irregular", "CLOUDS")
    tex.noise_scale = 0.35
    mod.texture = tex
    mod.strength = 0.05
    E.redondear(o, 1)
    return o


@recurso("ingredientes/carne", ruta("carne"), TAM, "procedural", notas="hamburguesa cruda con vetas")
def carne():
    mat = E.material_nodos("carne_cruda", "#d44a56", vetas=("#e6838b", 0.64, 0.72), escala_vetas=16.0, rugosidad=0.55, relieve=0.3)
    o = filete("carne", mat)
    E.al_suelo(o)
    encuadrar([o], alto=0.06)


@recurso("ingredientes/carne-asado", ruta("carne", "asado"), TAM, "kenney:meat-patty")
def carne_asada():
    encuadrar([kenney_a("meat-patty", rot_z=15)], alto=0.06)


@recurso("ingredientes/carne-quemado", ruta("carne", "quemado"), TAM, "kenney:meat-patty", notas="la asada, oscurecida")
def carne_quemada():
    o = kenney_a("meat-patty", rot_z=15)
    E.colorear(o, tono="#3a2a24")
    encuadrar([o], alto=0.06)


# ---------------------------------------------------------------- champiñón

@recurso("ingredientes/champi", ruta("champi"), TAM, "kenney:mushroom")
def champi():
    encuadrar([kenney_a("mushroom", tam=0.9, color=lambda h, s, v: (h, s * 0.85, min(1, v * 1.1)))])


def lamina(color, borde, pos, giro):
    """Una lámina de champiñón: la silueta del corte (sombrero y pie), plana y con algo de grosor."""
    v = []
    for k in range(13):                       # el sombrero: medio óvalo
        a_ = math.pi * k / 12
        v.append((0.16 * math.cos(a_), 0.02 + 0.13 * math.sin(a_), 0))
    v += [(-0.05, 0.02, 0), (-0.045, -0.12, 0), (0.045, -0.12, 0), (0.05, 0.02, 0)]
    malla = E.bpy.data.meshes.new("lamina")
    malla.from_pydata(v, [], [list(range(len(v)))])
    o = E.bpy.data.objects.new("lamina", malla)
    E.bpy.context.scene.collection.objects.link(o)
    sol = o.modifiers.new("grosor", "SOLIDIFY")
    sol.thickness = 0.035
    E.bisel(o, 0.012, 2)
    o.data.materials.append(E.material("lamina_" + color, color, 0.55))
    o.data.materials.append(E.material("lamina_b" + borde, borde, 0.55))
    sol.material_offset_rim = 1                 # el canto, del color de la piel
    o.location = (pos[0], pos[1], 0.035 + pos[2])
    o.rotation_euler[2] = math.radians(giro)
    return o


def laminas(cocinado=False):
    cuerpo, piel = ("#d9a874", "#8a5a34") if cocinado else ("#f3e3cc", "#b28a66")
    return [lamina(cuerpo, piel, (x, y, k * 0.01), g) for k, (x, y, g) in enumerate([(-0.18, 0.1, 20), (0.17, 0.14, -25), (-0.02, -0.12, 8), (0.24, -0.12, 40)])]


@recurso("ingredientes/champi-cortado", ruta("champi", "cortado"), TAM, "procedural", notas="láminas")
def champi_cortado():
    encuadrar(laminas(), alto=0.03)


@recurso("ingredientes/champi-cocinado", ruta("champi", "cocinado"), TAM, "procedural", notas="láminas salteadas")
def champi_cocinado():
    encuadrar(laminas(cocinado=True), alto=0.03)


# ---------------------------------------------------------------- cebolla

@recurso("ingredientes/cebolla", ruta("cebolla"), TAM, "kenney:onion", notas="en morado")
def cebolla():
    encuadrar([kenney_a("onion", tam=0.92, color=a_morado)])


@recurso("ingredientes/cebolla-cortado", ruta("cebolla", "cortado"), TAM, "procedural", notas="aros")
def cebolla_cortada():
    encuadrar(aros("#a04a98", "#ecd2e8"), alto=0.05)


@recurso("ingredientes/cebolla-cocinado", ruta("cebolla", "cocinado"), TAM, "procedural", notas="aros pochados")
def cebolla_cocinada():
    encuadrar(aros("#c4843c", "#e8b866", semilla=5), alto=0.05)


# ---------------------------------------------------------------- zanahoria y pimiento

@recurso("ingredientes/zanahoria", ruta("zanahoria"), TAM, "kenney:carrot")
def zanahoria():
    encuadrar([kenney_a("carrot", rot_x=90, rot_z=-58)])


@recurso("ingredientes/zanahoria-cortado", ruta("zanahoria", "cortado"), TAM, "procedural", notas="rodajas")
def zanahoria_cortada():
    random.seed(6)
    objs = []
    for k, (x, y) in enumerate([(-0.2, 0.1), (0.16, 0.16), (0.0, -0.1), (0.24, -0.14), (-0.22, -0.16)]):
        rot = (math.radians(random.uniform(-10, 10)), math.radians(random.uniform(-10, 10)), 0)
        o = E.cilindro("rodaja", 0.14, 0.07, pos=(x, y, k * 0.01), mat=E.material("zanahoria", "#f0801f", 0.5), lados=24, biselado=0.02)
        o.rotation_euler = rot
        c = E.cilindro("centro", 0.07, 0.072, pos=(x, y, k * 0.01 + 0.001), mat=E.material("zanahoria_c", "#ffab52", 0.5), lados=20, biselado=0.01)
        c.rotation_euler = rot
        objs.append(o)
    encuadrar(objs, alto=0.05)


@recurso("ingredientes/pimiento", ruta("pimiento"), TAM, "kenney:paprika", notas="recoloreado a amarillo")
def pimiento():
    encuadrar([kenney_a("paprika", tam=0.8, color=rojo_a_amarillo)])


@recurso("ingredientes/pimiento-cortado", ruta("pimiento", "cortado"), TAM, "kenney:paprika-slice", notas="aros, en amarillo")
def pimiento_cortado():
    encuadrar(rodajas("paprika-slice", [(-0.18, 0.1, 0), (0.16, 0.14, 30), (0.02, -0.14, 60)], tam=0.5, color=rojo_a_amarillo), alto=0.05)


# ---------------------------------------------------------------- huevo

@recurso("ingredientes/huevo", ruta("huevo"), TAM, "kenney:egg", notas="en blanco crema")
def huevo():
    encuadrar([kenney_a("egg", tam=0.72, color=a_crema)])


@recurso("ingredientes/huevo-batido", ruta("huevo", "batido"), TAM, "procedural", notas="batido en un cuenquito")
def huevo_batido():
    c = cuenco()
    liquido(0.37, 0.17, "#f6c22e", "batido", 0.25)
    encuadrar([c], alto=0.1)


def tortilla(color, manchas):
    o = E.cilindro("tortilla", 0.48, 0.12, mat=E.material_nodos("tortilla_" + color, color, vetas=(manchas, 0.6, 0.7), escala_vetas=7.0, rugosidad=0.55, relieve=0.2), lados=48, biselado=0.06)
    o.scale = (1.0, 0.9, 1.0)
    E.redondear(o, 1)
    E.al_suelo(o)
    return o


@recurso("ingredientes/huevo-cocinado", ruta("huevo", "cocinado"), TAM, "procedural", notas="tortilla dorada")
def huevo_cocinado():
    encuadrar([tortilla("#f5c33b", "#d48a1e")], alto=0.05)


@recurso("ingredientes/huevo-quemado", ruta("huevo", "quemado"), TAM, "procedural")
def huevo_quemado():
    encuadrar([tortilla("#4a3424", "#231811")], alto=0.05)


# ---------------------------------------------------------------- harina y masa

@recurso("ingredientes/harina", ruta("harina"), TAM, "procedural", notas="saco de harina atado, con una banda")
def harina():
    tela = E.material_nodos("saco", "#f1e6d2", vetas=("#e2d3b8", 0.5, 0.75), escala_vetas=12.0, rugosidad=0.85, relieve=0.2)
    saco = E.caja("saco", (0.78, 0.5, 0.5), (0, 0, 0.25), tela, biselado=0.18)
    E.redondear(saco, 2)
    E.cilindro("cuello", 0.11, 0.1, pos=(0, 0, 0.46), mat=tela, lados=16, biselado=0.03)
    E.bpy.ops.mesh.primitive_torus_add(major_radius=0.12, minor_radius=0.028, location=(0, 0, 0.52))
    E.asignar(E.bpy.context.active_object, E.material("cuerda", "#b8874f", 0.7))
    E.bpy.ops.mesh.primitive_cone_add(vertices=10, radius1=0.08, radius2=0.2, depth=0.14, location=(0, 0, 0.6))
    E.asignar(E.bpy.context.active_object, tela)
    # una espiga dibujada en el frente
    for k in range(4):
        for lado in (-1, 1):
            g = E.esfera("grano", 0.035, (lado * 0.05, -0.255, 0.16 + k * 0.06), E.material("espiga", "#d39a3c", 0.6), escala=(1, 0.4, 1.6))
            g.rotation_euler[1] = E.math.radians(lado * 35)
    E.caja("tallo", (0.016, 0.01, 0.26), (0, -0.258, 0.2), E.material("espiga", "#d39a3c", 0.6), biselado=0)
    for o in E.bpy.data.objects:
        if o.name not in ("sol", "relleno", "suelo", "camara"):
            o.rotation_euler[2] = E.math.radians(-18)
    encuadrar([saco])


@recurso("ingredientes/harina-batido", ruta("harina", "batido"), TAM, "procedural", notas="bola de masa")
def masa():
    o = E.esfera("masa", 0.42, (0, 0, 0), E.material_nodos("masa", "#f6e7cb", vetas=("#ecd6b0", 0.55, 0.7), escala_vetas=5.0, rugosidad=0.6, relieve=0.15), escala=(1.0, 0.92, 0.62), sub=4)
    E.al_suelo(o)
    encuadrar([o], alto=0.1)


# ---------------------------------------------------------------- pasta

@recurso("ingredientes/pasta", ruta("pasta"), TAM, "procedural", notas="nido de pasta seca")
def pasta():
    encuadrar([nido(9, 0.4, "#f1c453")], alto=0.08)


@recurso("ingredientes/pasta-hervido", ruta("pasta", "hervido"), TAM, "procedural", notas="espaguetis cocidos")
def pasta_hervida():
    encuadrar([fideos(22, 0.4, 0.16, "#f6dd86")], alto=0.06)


@recurso("ingredientes/pasta-quemado", ruta("pasta", "quemado"), TAM, "procedural")
def pasta_quemada():
    encuadrar([fideos(22, 0.4, 0.16, "#4b3b28")], alto=0.06)


# ---------------------------------------------------------------- pizza, por capas
#
# Cada capa se renderiza sola, en su sitio y con el mismo encuadre, para apilarlas en el juego:
#   pizza-masa-<e>, pizza-salsa-<e>, pizza-queso-<e>, pizza-<topping>-<e>   (e: crudo u horneado)
# La de la masa lleva la sombra; las demás no (van encima).

ALTURA = {"masa": 0.0, "salsa": 0.07, "queso": 0.085, "champi": 0.1, "pimiento": 0.1, "cebolla": 0.1}


def capa_pizza(parte, estado):
    hecha = estado == "horneado"
    if parte == "masa":
        return [E.cilindro("masa", 0.5, 0.08, mat=E.material_nodos("masa_p" + estado, "#e1a24f" if hecha else "#f2dcb4", vetas=("#c98436" if hecha else "#e6cb9b", 0.55, 0.72), escala_vetas=6.0, rugosidad=0.6, relieve=0.15), lados=48, biselado=0.035)]
    E.suelo_visible(False)
    z = ALTURA[parte]
    if parte == "salsa":
        return [E.cilindro("salsa", 0.42, 0.012, pos=(0, 0, z), mat=E.material("salsa_p" + estado, "#c8331e" if hecha else "#e04b33", 0.35), lados=40, biselado=0.005)]
    random.seed({"queso": 1, "champi": 2, "pimiento": 3, "cebolla": 4}[parte])
    objs = []
    if parte == "queso":
        for k in range(12 if hecha else 22):
            a, r = random.uniform(0, math.tau), random.uniform(0, 0.32)
            if hecha:
                o = E.esfera("queso", random.uniform(0.07, 0.1), (r * math.cos(a), r * math.sin(a), z + 0.005), E.material("queso_f", "#ffd65c", 0.4), escala=(1, 1, 0.18))
            else:
                o = E.caja("queso", (0.08, 0.025, 0.02), (r * math.cos(a), r * math.sin(a), z + 0.01), E.material("queso_r", "#fff3c2", 0.5), biselado=0.008)
                o.rotation_euler[2] = random.uniform(0, math.pi)
            objs.append(o)
        return objs
    color = {"champi": "#c79a72", "pimiento": "#f2c021", "cebolla": "#b0559f"}[parte]
    if hecha:
        color = {"champi": "#9e6d45", "pimiento": "#e0a31a", "cebolla": "#a35a7c"}[parte]
    for k in range(6):
        a, r = k / 6 * math.tau + random.uniform(-0.3, 0.3), random.uniform(0.14, 0.32)
        pos = (r * math.cos(a), r * math.sin(a), z + 0.012)
        if parte == "champi":
            o = E.esfera("champi", 0.06, pos, E.material("top_c" + estado, color, 0.5), escala=(1, 0.8, 0.3))
        else:
            E.bpy.ops.mesh.primitive_torus_add(major_radius=0.06 if parte == "pimiento" else 0.055, minor_radius=0.014 if parte == "pimiento" else 0.011, location=pos)
            o = E.bpy.context.active_object
            E.asignar(o, E.material(f"top_{parte}{estado}", color, 0.5))
        objs.append(o)
    return objs


def registrar_capas():
    for estado in ("crudo", "horneado"):
        for parte in ("masa", "salsa", "queso", "champi", "pimiento", "cebolla"):
            def montar(parte=parte, estado=estado):
                capa_pizza(parte, estado)
                # el encuadre de toda la pizza (aunque la capa sea pequeña): así encajan unas con otras
                ref = E.cilindro("ref", 0.5, 0.12, lados=8, biselado=0)
                ref.hide_render = True
                encuadrar([ref], alto=0.06)
            recurso(f"ingredientes/pizza-{parte}-{estado}", f"ingredients/prepared/pizza-{parte}-{estado}.png", TAM, "procedural",
                    notas="capa de la pizza")(montar)


registrar_capas()


# ---------------------------------------------------------------- pan

@recurso("ingredientes/pan", ruta("pan"), TAM, "procedural", notas="pan de hamburguesa con sésamo")
def pan():
    import math
    import random
    random.seed(11)
    base = E.esfera("pan", 0.44, (0, 0, 0), E.material_nodos("pan", "#d98f3c", vetas=("#c97a2a", 0.5, 0.72), escala_vetas=4.0, rugosidad=0.55, relieve=0.08), escala=(1.0, 1.0, 0.62), sub=4)
    # una cúpula: la mitad de abajo queda bajo el suelo, sobre una base más clara
    base.location.z = 0.06
    alto = 0.44 * 0.62
    E.cilindro("miga", 0.43, 0.07, pos=(0, 0, 0.035), mat=E.material("miga", "#f0c98a", 0.7), lados=48, biselado=0.03)
    sesamo = E.material("sesamo", "#fbf1d8", 0.5)
    for k in range(16):
        a, r = random.uniform(0, math.tau), 0.3 * math.sqrt(random.random())
        z = 0.06 + alto * math.sqrt(max(0.0, 1 - (r / 0.44) ** 2))
        s = E.esfera("sesamo", 0.028, (math.cos(a) * r, math.sin(a) * r, z - 0.005), sesamo, escala=(1.0, 0.55, 0.45))
        s.rotation_euler[2] = random.uniform(0, math.pi)
    encuadrar([base], alto=0.1)


# ---------------------------------------------------------------- merendero: crema y crep

@recurso("ingredientes/zanahoria-hervido", ruta("zanahoria", "hervido"), TAM, "procedural", notas="rodajas hervidas, más claras y brillantes")
def zanahoria_hervida():
    objs = []
    for k, (x, y) in enumerate([(-0.2, 0.1), (0.16, 0.16), (0.0, -0.1), (0.24, -0.14), (-0.22, -0.16)]):
        o = E.cilindro("rodaja", 0.14, 0.07, pos=(x, y, k * 0.01), mat=E.material("zanahoria_h", "#f7a052", 0.25), lados=24, biselado=0.025)
        E.cilindro("centro", 0.07, 0.072, pos=(x, y, k * 0.01 + 0.001), mat=E.material("zanahoria_hc", "#ffc88a", 0.25), lados=20, biselado=0.012)
        objs.append(o)
    encuadrar(objs, alto=0.05)


@recurso("ingredientes/zanahoria-batido", ruta("zanahoria", "batido"), TAM, "procedural", notas="crema de zanahoria en un cuenquito")
def crema():
    c = cuenco()
    liquido(0.37, 0.17, "#ec7d22", "crema")
    encuadrar([c], alto=0.1)


@recurso("ingredientes/harina-cocinado", ruta("harina", "cocinado"), TAM, "procedural", notas="crep dorado")
def crep():
    o = E.cilindro("crep", 0.5, 0.04, mat=E.material_nodos("crep", "#e9ae5c", vetas=("#a8631f", 0.6, 0.7), escala_vetas=9.0, rugosidad=0.6, relieve=0.1), lados=48, biselado=0.02)
    o.scale = (1.0, 0.92, 1.0)
    E.al_suelo(o)
    encuadrar([o], alto=0.02)


# ---------------------------------------------------------------- locales: ingredientes nuevos

def patata_cruda(nombre="patata"):
    random.seed(4)
    o = E.esfera(nombre, 0.4, (0, 0, 0), E.material_nodos("patata", "#c9a064", vetas=("#a37a42", 0.55, 0.7), escala_vetas=6.0, rugosidad=0.8, relieve=0.25), escala=(1.0, 0.78, 0.68), sub=3)
    for v in o.data.vertices:         # un poco irregular
        f = 1 + random.uniform(-0.05, 0.05)
        v.co *= f
    E.redondear(o, 1)
    E.al_suelo(o)
    return o


@recurso("ingredientes/patata", ruta("patata"), TAM, "procedural", notas="patata con su piel")
def patata():
    encuadrar([patata_cruda()], alto=0.12)


def bastones(color, oscuro, n=10, semilla=8, nombre="baston"):
    random.seed(semilla)
    mat = E.material_nodos(nombre, color, vetas=(oscuro, 0.6, 0.75), escala_vetas=8.0, rugosidad=0.6)
    objs = []
    for k in range(n):
        o = E.caja(nombre, (0.09, 0.42, 0.09), (random.uniform(-0.28, 0.28), random.uniform(-0.18, 0.18), 0.05 + (k % 3) * 0.06), mat, biselado=0.025)
        o.rotation_euler = (math.radians(random.uniform(-12, 12)), 0, math.radians(random.uniform(-70, 70)))
        objs.append(o)
    return objs


@recurso("ingredientes/patata-cortado", ruta("patata", "cortado"), TAM, "procedural", notas="bastones de patata cruda")
def patata_cortada():
    encuadrar(bastones("#f4e6bd", "#e2cf98"), alto=0.06)


@recurso("ingredientes/patata-frito", ruta("patata", "frito"), TAM, "procedural", notas="patatas fritas doradas")
def patata_frita():
    encuadrar(bastones("#f6c24e", "#d99a22", semilla=9), alto=0.06)


@recurso("ingredientes/patata-asado", ruta("patata", "asado"), TAM, "procedural", notas="media patata asada")
def patata_asada():
    o = patata_cruda("patata_asada")
    E.colorear(o, tono="#9a6a38")
    E.bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0.62))
    corte = E.bpy.context.active_object
    corte.scale = (2, 2, 1)
    corte.hide_render = True
    m = o.modifiers.new("mitad", "BOOLEAN")
    m.object = corte
    m.operation = "DIFFERENCE"
    E.cilindro("carne", 0.34, 0.02, pos=(0, 0, 0.115), mat=E.material_nodos("patata_dentro", "#f6dc8e", vetas=("#d9a050", 0.6, 0.72), escala_vetas=7.0, rugosidad=0.5), lados=40, biselado=0.01).scale = (1.0, 0.74, 1)
    for x in (-0.12, 0.04, 0.2):
        E.caja("marca", (0.03, 0.4, 0.01), (x, 0, 0.14), E.material("marca", "#6a3a16", 0.8), biselado=0.004).rotation_euler[2] = math.radians(25)
    encuadrar([o], alto=0.08)


@recurso("ingredientes/fresa", ruta("fresa"), TAM, "kenney:strawberry", notas="tumbada")
def fresa():
    encuadrar([kenney_a("strawberry", 0.62, rot_x=70, rot_z=-30)], alto=0.12)


def rosa(h, s, v):                     # el refresco morado de Kenney → batido de fresa
    if 240 < h < 320 and s > 0.3:
        return (345, s * 0.55, min(1, v * 1.15))


@recurso("ingredientes/fresa-batido", ruta("fresa", "batido"), TAM, "kenney:soda-glass", notas="vaso de batido rosa")
def fresa_batido():
    encuadrar([kenney_a("soda-glass", 0.62, color=rosa)], alto=0.25)


@recurso("ingredientes/platano", ruta("platano"), TAM, "kenney:banana", notas="tumbado")
def platano():
    encuadrar([kenney_a("banana", 0.72, rot_z=-55)], alto=0.08)


@recurso("ingredientes/platano-cortado", ruta("platano", "cortado"), TAM, "procedural", notas="rodajas")
def platano_cortado():
    objs = []
    for k, (x, y) in enumerate([(-0.18, 0.1), (0.14, 0.14), (0.0, -0.1), (0.22, -0.12)]):
        objs.append(E.cilindro("rodaja", 0.13, 0.06, pos=(x, y, k * 0.01), mat=E.material("platano_r", "#fbf1c8", 0.5), lados=24, biselado=0.02))
        E.cilindro("piel", 0.135, 0.058, pos=(x, y, k * 0.01 - 0.001), mat=E.material("platano_p", "#f2cf3a", 0.5), lados=24, biselado=0.0)
    encuadrar(objs, alto=0.04)


@recurso("ingredientes/salchicha", ruta("salchicha"), TAM, "kenney:hot-dog-raw")
def salchicha():
    encuadrar([kenney_a("hot-dog-raw", 0.8, rot_z=-25)], alto=0.05)


@recurso("ingredientes/salchicha-asado", ruta("salchicha", "asado"), TAM, "kenney:hot-dog-raw", notas="tostada, con marcas")
def salchicha_asada():
    o = kenney_a("hot-dog-raw", 0.8, rot_z=-25)
    E.colorear(o, tono="#b0603a")
    encuadrar([o], alto=0.05)


@recurso("ingredientes/chuleta", ruta("chuleta"), TAM, "kenney:meat-raw")
def chuleta():
    encuadrar([kenney_a("meat-raw", 0.86, rot_z=-20)], alto=0.04)


@recurso("ingredientes/chuleta-asado", ruta("chuleta", "asado"), TAM, "kenney:meat-cooked")
def chuleta_asada():
    encuadrar([kenney_a("meat-cooked", 0.86, rot_z=-20)], alto=0.04)


def pez(color=None, tono=None):
    o = kenney_a("fish", 0.86, rot_y=90, rot_z=-80, color=color)
    if tono:
        E.colorear(o, tono=tono)
    return o


@recurso("ingredientes/pescado", ruta("pescado"), TAM, "kenney:fish", notas="tumbado de lado")
def pescado():
    encuadrar([pez()], alto=0.06)


@recurso("ingredientes/pescado-asado", ruta("pescado", "asado"), TAM, "kenney:fish", notas="dorado a la brasa, con marcas")
def pescado_asado():
    encuadrar([pez(tono="#f0b878")], alto=0.06)


@recurso("ingredientes/pan-tostado", ruta("pan", "tostado"), TAM, "kenney:bread", notas="dos rebanadas tostadas")
def pan_tostado():
    def tostar(h, s, v):
        return (28, min(1, s * 1.15), v * 0.88)
    a = kenney_a("bread", 0.56, rot_z=-12, color=tostar)
    a.location.x, a.location.y = -0.12, 0.06
    b = E.duplicar(a)
    b.location = (0.14, -0.08, 0.05)
    b.rotation_euler[2] = math.radians(18)
    encuadrar([a, b], alto=0.04)


@recurso("ingredientes/pimiento-asado", ruta("pimiento", "asado"), TAM, "kenney:paprika", notas="asado, algo tostado")
def pimiento_asado():
    o = kenney_a("paprika", 0.78, rot_x=90, rot_z=-30, color=rojo_a_amarillo)
    E.colorear(o, tono="#c98a4a")
    encuadrar([o], alto=0.08)


@recurso("ingredientes/cebolla-asado", ruta("cebolla", "asado"), TAM, "kenney:onion-half", notas="media cebolla asada")
def cebolla_asada():
    o = kenney_a("onion-half", 0.74, rot_y=-90, rot_z=-20, color=a_morado)
    E.colorear(o, tono="#d0a080")
    encuadrar([o], alto=0.08)


@recurso("ingredientes/harina-estirado", ruta("harina", "estirado"), TAM, "procedural", notas="masa estirada")
def masa_estirada():
    o = E.cilindro("masa_e", 0.5, 0.035, mat=E.material_nodos("masa_e", "#f7ecd6", vetas=("#eadbbd", 0.55, 0.72), escala_vetas=5.0, rugosidad=0.7, relieve=0.1), lados=48, biselado=0.015)
    o.scale = (1.0, 0.86, 1.0)
    random.seed(2)
    for k in range(14):
        a, r = random.uniform(0, math.tau), random.uniform(0, 0.4)
        E.esfera("harina", 0.025, (r * math.cos(a), r * math.sin(a) * 0.86, 0.04), E.material("harina_p", "#ffffff", 0.9), escala=(1, 1, 0.3), sub=1)
    encuadrar([o], alto=0.02)


@recurso("ingredientes/harina-hervido", ruta("harina", "hervido"), TAM, "procedural", notas="tallarines frescos")
def tallarines():
    encuadrar([fideos(16, 0.34, 0.1, "#f3d685", semilla=13, grosor=0.04, nombre="tallarin")], alto=0.06)
