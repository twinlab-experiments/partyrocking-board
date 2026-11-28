# Tiny Rescue, fábrica de sprites: las piezas que coloca el jugador, de madera de juguete.
#
# Cada una con su apoyo (el centro de su base, como en piezas.js) en el origen y su encuadre en el
# mundo (lienzo). Lo que se mueve va en una capa aparte del mismo tamaño (la lona del trampolín);
# el juego la mueve o la gira encima. Las medidas salen del dibujo por código (render-piezas.js).
# (Los mismos modelos podrán exportarse a STL para imprimir las piezas físicas de la fase 2.)
import math

import estilo as E
from registro import recurso
from vista import K, lienzo, tam

ELEV = E.CAMARA["piezas"]
PUENTE = (-132, -24, 132, 58)
TRAMPOLIN = (-56, -40, 56, 8)


def madera(nombre="madera", base="#d99a5b", vetas="#c3844a"):
    return E.material_nodos(nombre, base, vetas=(vetas, 0.45, 0.75), escala_vetas=3.0, rugosidad=0.6, relieve=0.05)


@recurso("piezas/puente", "pieces/puente.png", tam(*PUENTE), "procedural", categoria="piezas", notas="puente de tablones con su arco")
def puente():
    clara, oscura = madera("puente", "#e2a865", "#cf9152"), madera("puente_arco", "#a8693a", "#94592e")
    # doce tablones (19 × 13 en el dibujo), algo desiguales
    for i in range(12):
        x = (-120 + i * 20 + 10) * K
        E.caja("tablon", (19 * K, 34 * K, 13 * K), (x, 0, (-0.5 + (i % 2) * -1) * K), clara, biselado=2.5 * K)
    # el arco de apoyo y los postes
    puntos = []
    for i in range(25):
        u = -1 + i / 12
        puntos.append((u * 104 * K, (-6 - 40 * (1 - u * u)) * K))
    for (x1, z1), (x2, z2) in zip(puntos, puntos[1:]):
        L = math.hypot(x2 - x1, z2 - z1)
        seg = E.caja("arco", (L + 1 * K, 10 * K, 9 * K), ((x1 + x2) / 2, 6 * K, (z1 + z2) / 2), oscura, biselado=2 * K)
        seg.rotation_euler[1] = -math.atan2(z2 - z1, x2 - x1)
    for i in range(-3, 4):
        x = i * 28
        fondo = -6 - 40 * (1 - (x / 104) ** 2)
        alto = -6 - fondo
        E.caja("poste", (5 * K, 8 * K, alto * K), (x * K, 6 * K, (fondo + alto / 2) * K), oscura, biselado=1.5 * K)
    lienzo(*PUENTE, elevacion=ELEV, sombra=False)      # (el arco cuelga por debajo del apoyo)


def lona():
    """La lona del trampolín (sin las patas): disco azul con su borde y una estrella."""
    azul = E.material("lona", "#4f86e6", 0.45)
    E.cilindro("lona", 46 * K, 6 * K, pos=(0, 0, 15 * K), mat=azul, lados=48, biselado=2.5 * K)
    E.bpy.ops.mesh.primitive_torus_add(major_radius=44 * K, minor_radius=3.4 * K, location=(0, 0, 21 * K))
    E.asignar(E.bpy.context.active_object, E.material("lona_borde", "#2f5cb8", 0.45))
    E.bpy.ops.object.shade_smooth()
    # estrella amarilla encima
    import bmesh
    me = E.bpy.data.meshes.new("estrella")
    o = E.bpy.data.objects.new("estrella", me)
    E.bpy.context.scene.collection.objects.link(o)
    bm = bmesh.new()
    c = bm.verts.new((0, 0, 21.5 * K))
    pts = [bm.verts.new(((16 if i % 2 == 0 else 6.5) * K * math.cos(math.pi / 2 + i * math.pi / 5),
                         (16 if i % 2 == 0 else 6.5) * K * math.sin(math.pi / 2 + i * math.pi / 5), 21.5 * K)) for i in range(10)]
    for i in range(10):
        bm.faces.new((c, pts[i], pts[(i + 1) % 10]))
    bm.to_mesh(me)
    bm.free()
    o.modifiers.new("grosor", "SOLIDIFY").thickness = 1 * K
    E.asignar(o, E.material("estrella_lona", "#ffd34d", 0.4))


@recurso("piezas/trampolin", "pieces/trampolin.png", tam(*TRAMPOLIN), "procedural", categoria="piezas", notas="patas, muelles y aro (la lona va aparte)")
def trampolin():
    metal = E.material("muelle", "#8b99ad", 0.35, 0.6)
    E.caja("base", (80 * K, 26 * K, 5 * K), (0, 0, 2.5 * K), E.material("base_t", "#6e7c92", 0.4, 0.5), biselado=2 * K)
    for dx in (-26, 0, 26):          # muelles: anillos apilados
        for k in range(5):
            E.bpy.ops.mesh.primitive_torus_add(major_radius=4.5 * K, minor_radius=1.3 * K, location=(dx * K, 0, (6 + k * 2.4) * K))
            E.asignar(E.bpy.context.active_object, metal)
    lienzo(*TRAMPOLIN, elevacion=ELEV)


@recurso("piezas/trampolin-lona", "pieces/trampolin-lona.png", tam(*TRAMPOLIN), "procedural", categoria="piezas", notas="la lona (el juego la baja al botar y la inclina)")
def trampolin_lona():
    lona()
    lienzo(*TRAMPOLIN, elevacion=ELEV, sombra=False)


# ---------------------------------------------------------------- el resto de las piezas

from vista import reflejado  # noqa: E402

RAMPA = (-86, -92, 86, 8)
ESCALERA = (-26, -178, 26, 8)
BARRERA = (-38, -94, 38, 8)
VENTILADOR = (-42, -70, 42, 8)
VENTILADOR_ARRIBA = (-66, -36, 66, 14)
ASPAS = (-24, -24, 24, 24)
FLECHA = (-36, -76, 36, 8)
COLCHON = (-70, -40, 70, 10)
GLOBOS = (-22, -66, 22, 8)
GLOBO = (-16, -18, 16, 22)


def prisma(nombre, perfil, fondo, mat, y0=0.0):
    """Un prisma: el polígono `perfil` [(x, z)…] (en el plano de la pantalla) con `fondo` de grosor."""
    import bmesh
    me = E.bpy.data.meshes.new(nombre)
    o = E.bpy.data.objects.new(nombre, me)
    E.bpy.context.scene.collection.objects.link(o)
    bm = bmesh.new()
    delante = [bm.verts.new((x, y0 - fondo / 2, z)) for x, z in perfil]
    detras = [bm.verts.new((x, y0 + fondo / 2, z)) for x, z in perfil]
    bm.faces.new(list(reversed(delante)))
    bm.faces.new(detras)
    n = len(perfil)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((delante[i], delante[j], detras[j], detras[i]))
    bm.normal_update()
    bm.to_mesh(me)
    bm.free()
    E.asignar(o, mat)
    return o


def estrella_plana(nombre, r1, r2, pos, mat):
    import bmesh
    me = E.bpy.data.meshes.new(nombre)
    o = E.bpy.data.objects.new(nombre, me)
    E.bpy.context.scene.collection.objects.link(o)
    bm = bmesh.new()
    cen = bm.verts.new((0, 0, 0))
    pts = [bm.verts.new(((r1 if i % 2 == 0 else r2) * math.cos(math.pi / 2 + i * math.pi / 5), (r1 if i % 2 == 0 else r2) * math.sin(math.pi / 2 + i * math.pi / 5), 0)) for i in range(10)]
    for i in range(10):
        bm.faces.new((cen, pts[i], pts[(i + 1) % 10]))
    bm.to_mesh(me)
    bm.free()
    o.location = pos
    o.modifiers.new("grosor", "SOLIDIFY").thickness = 1 * K
    E.asignar(o, mat)
    return o


def montar_rampa():
    """Sube hacia la derecha: una cuña de césped con un tablón encima."""
    cesped = E.material("rampa_cesped", "#8fca5c", 0.7)
    o = prisma("cuna", [(-80 * K, 0), (80 * K, 0), (80 * K, 80 * K)], 40 * K, cesped)
    E.bisel(o, 3 * K, 2)
    L = math.hypot(160, 80)
    ang = math.atan2(80, 160)
    t = E.caja("tablon", (L * K, 34 * K, 10 * K), (0, -2 * K, 42 * K), madera("rampa"), biselado=2.5 * K)
    t.rotation_euler[1] = -ang
    for i in range(1, 6):
        u = -0.5 + i / 6
        x, z = u * 160 * K, (40 + u * 80 + 6) * K
        j = E.caja("junta", (1.2 * K, 35 * K, 1.5 * K), (x, -2 * K, z), madera("rampa_junta", "#a8693a", "#94592e"), biselado=0)
        j.rotation_euler[1] = -ang
    lienzo(*RAMPA, elevacion=ELEV)


recurso("piezas/rampa", "pieces/rampa.png", tam(*RAMPA), "procedural", categoria="piezas", notas="cuña de césped con su tablón (sube a la derecha)")(montar_rampa)
recurso("piezas/rampa-izq", "pieces/rampa-izq.png", tam(*RAMPA), "procedural", categoria="piezas", notas="la misma, subiendo a la izquierda")(reflejado(montar_rampa))


@recurso("piezas/escalera", "pieces/escalera.png", tam(*ESCALERA), "procedural", categoria="piezas", notas="escalera de mano")
def escalera():
    m = madera("escalera")
    for dx in (-15.5, 16.5):
        E.caja("larguero", (7 * K, 7 * K, 168 * K), (dx * K, 0, 84 * K), m, biselado=2 * K)
    for k in range(1, 8):
        E.caja("peldano", (34 * K, 8 * K, 6 * K), (0, -1 * K, (k * 20 - 1) * K), madera("peldano", "#e2a865", "#cf9152"), biselado=2 * K)
    lienzo(*ESCALERA, elevacion=ELEV)


@recurso("piezas/barrera", "pieces/barrera.png", tam(*BARRERA), "procedural", categoria="piezas", notas="barrera de rayas con postes amarillos")
def barrera():
    amarillo = E.material("poste_b", "#f6c445", 0.45)
    for dx in (-25.5, 26.5):
        E.caja("poste", (9 * K, 9 * K, 80 * K), (dx * K, 0, 40 * K), amarillo, biselado=4 * K)
        E.esfera("bola", 6.5 * K, (dx * K, 0, 82 * K), E.material("bola_b", "#f4a531", 0.45), sub=3)
    E.caja("tablero", (52 * K, 5 * K, 30 * K), (0, -2 * K, 49 * K), E.material("tablero_b", "#ffffff", 0.5), biselado=3 * K)
    rojo = E.material("raya_b", "#e5534b", 0.5)
    corte = E.caja("corte", (50 * K, 20 * K, 28 * K), (0, -2 * K, 49 * K), None, biselado=0)
    corte.hide_render = True
    for i in range(-2, 3):
        r = E.caja("raya", (8 * K, 1.5 * K, 44 * K), (i * 16 * K, -5 * K, 49 * K), rojo, biselado=0)
        r.rotation_euler[1] = math.radians(45)
        m = r.modifiers.new("dentro", "BOOLEAN")
        m.object = corte
        m.operation = "INTERSECT"
    lienzo(*BARRERA, elevacion=ELEV)


def montar_ventilador():
    """De lado, soplando a la derecha: el tambor sobre su pie (las aspas van en otra capa)."""
    azul, oscuro = E.material("vent_azul", "#3a6fc9", 0.4), E.material("vent_oscuro", "#294e91", 0.5)
    pie = E.material("vent_pie", "#6b7a90", 0.4, 0.4)
    E.caja("pie", (52 * K, 30 * K, 8 * K), (0, 0, 4 * K), pie, biselado=3 * K)
    E.caja("cuello", (12 * K, 12 * K, 10 * K), (0, 0, 10 * K), pie, biselado=2 * K)
    # el tambor, de cara a la cámara y algo girado hacia donde sopla (las aspas se ven de frente)
    t = E.cilindro("tambor", 30 * K, 22 * K, pos=(0, 0, -11 * K), mat=azul, lados=48, biselado=4 * K)
    d = E.cilindro("boca", 23 * K, 4 * K, pos=(0, 0, 9.5 * K), mat=oscuro, lados=48, biselado=1 * K)
    for o in (t, d):
        E.bpy.ops.object.select_all(action="DESELECT")
        o.select_set(True)
        E.bpy.context.view_layer.objects.active = o
        E.bpy.ops.object.transform_apply(location=True, rotation=False, scale=False)
        o.rotation_euler = (math.radians(90), 0, math.radians(30))
        o.location = (0, 0, 32 * K)
    lienzo(*VENTILADOR, elevacion=ELEV)


recurso("piezas/ventilador", "pieces/ventilador.png", tam(*VENTILADOR), "procedural", categoria="piezas", notas="ventilador de lado (sopla a la derecha)")(montar_ventilador)
recurso("piezas/ventilador-izq", "pieces/ventilador-izq.png", tam(*VENTILADOR), "procedural", categoria="piezas", notas="el mismo, soplando a la izquierda")(reflejado(montar_ventilador))


@recurso("piezas/ventilador-arriba", "pieces/ventilador-arriba.png", tam(*VENTILADOR_ARRIBA), "procedural", categoria="piezas", notas="ventilador tumbado, soplando hacia arriba")
def ventilador_arriba():
    E.cilindro("caja", 55 * K, 14 * K, pos=(0, 0, 0), mat=E.material("vent_azul", "#3a6fc9", 0.4), lados=48, biselado=4 * K)
    E.cilindro("boca", 44 * K, 2 * K, pos=(0, 0, 13.5 * K), mat=E.material("vent_oscuro", "#294e91", 0.5), lados=48, biselado=0)
    lienzo(*VENTILADOR_ARRIBA, elevacion=ELEV)


@recurso("piezas/ventilador-aspas", "pieces/ventilador-aspas.png", tam(*ASPAS), "procedural", categoria="piezas", notas="las aspas, de frente (el juego las gira)")
def ventilador_aspas():
    E.suelo_visible(False)
    amarillo = E.material("aspa", "#ffd34d", 0.4)
    for i in range(4):
        a = i * math.pi / 2
        o = E.esfera("aspa", 1.0, (math.cos(a) * 10 * K, 0, math.sin(a) * 10 * K), amarillo, escala=(10 * K, 2.2 * K, 4.4 * K), sub=3)
        o.rotation_euler[1] = -a
    E.esfera("eje", 3.6 * K, (0, -2 * K, 0), E.material("eje", "#8b99ad", 0.35, 0.5), sub=2)
    cam = E.camara(*tam(*ASPAS), (ASPAS[2] - ASPAS[0]) * K, centro=(0, 0, 0), elevacion=0.0)
    cam.data.sensor_fit = "HORIZONTAL"


def montar_flecha():
    E.caja("palo", (8 * K, 8 * K, 62 * K), (0, 4 * K, 31 * K), madera("flecha"), biselado=2 * K)
    o = prisma("cartel", [(-26 * K, 36 * K), (12 * K, 36 * K), (28 * K, 50 * K), (12 * K, 64 * K), (-26 * K, 64 * K)], 8 * K, madera("cartel", "#e2a865", "#cf9152"))
    E.bisel(o, 2 * K, 2)
    blanco = E.material("flecha_blanca", "#ffffff", 0.5)
    E.caja("trazo", (26 * K, 2 * K, 5 * K), (-2 * K, -4.5 * K, 50 * K), blanco, biselado=1.5 * K)
    for s in (1, -1):
        p = E.caja("punta", (12 * K, 2 * K, 5 * K), (8 * K, -4.5 * K, (50 + s * 3.5) * K), blanco, biselado=1.5 * K)
        p.rotation_euler[1] = math.radians(s * 42)
    lienzo(*FLECHA, elevacion=ELEV)


recurso("piezas/flecha", "pieces/flecha.png", tam(*FLECHA), "procedural", categoria="piezas", notas="cartel de flecha (a la derecha)")(montar_flecha)
recurso("piezas/flecha-izq", "pieces/flecha-izq.png", tam(*FLECHA), "procedural", categoria="piezas", notas="el mismo, a la izquierda")(reflejado(montar_flecha))


@recurso("piezas/colchon", "pieces/colchon.png", tam(*COLCHON), "procedural", categoria="piezas", notas="colchón mullido con borlas")
def colchon():
    E.esfera("colchon", 1.0, (0, 0, 13 * K), E.material("colchon", "#9b59c9", 0.6), escala=(60 * K, 30 * K, 15 * K), sub=4)
    E.esfera("brillo", 1.0, (-6 * K, -4 * K, 22 * K), E.material("colchon_claro", "#b77ee0", 0.6), escala=(40 * K, 18 * K, 6 * K), sub=3)
    for dx in (-54, 54):
        for dy in (-20, 20):
            E.esfera("borla", 4.5 * K, (dx * K, dy * K, 10 * K), E.material("borla", "#f2b134", 0.5), sub=2)
    estrella_plana("estrella_c", 13 * K, 5.3 * K, (0, -4 * K, 27.5 * K), E.material("estrella_colchon", "#ffd34d", 0.4))
    lienzo(*COLCHON, elevacion=ELEV)


@recurso("piezas/globos", "pieces/globos.png", tam(*GLOBOS), "procedural", categoria="piezas", notas="el poste de los globos (los globos van aparte)")
def globos():
    E.caja("base", (32 * K, 20 * K, 8 * K), (0, 0, 4 * K), E.material("base_g", "#8b99ad", 0.4, 0.4), biselado=3 * K)
    E.caja("poste", (6 * K, 6 * K, 54 * K), (0, 0, 33 * K), madera("poste_g"), biselado=2 * K)
    E.esfera("remate", 4 * K, (0, 0, 61 * K), E.material("remate", "#f6c445", 0.45), sub=2)
    lienzo(*GLOBOS, elevacion=ELEV)


@recurso("piezas/globo", "pieces/globo.png", tam(*GLOBO), "procedural", categoria="piezas", notas="un globo en gris claro (se tiñe; el juego lo mece y lo ata)")
def globo():
    E.suelo_visible(False)
    g = E.material("globo", "#f4f4f4", 0.3)
    E.esfera("globo", 1.0, (0, 0, 0), g, escala=(13 * K, 12 * K, 15 * K), sub=4)
    E.bpy.ops.mesh.primitive_cone_add(vertices=12, radius1=3 * K, radius2=0.6 * K, depth=5 * K, location=(0, 0, -16 * K))
    n = E.bpy.context.active_object
    n.rotation_euler[0] = math.pi
    E.asignar(n, g)
    lienzo(*GLOBO, elevacion=ELEV, sombra=False)
