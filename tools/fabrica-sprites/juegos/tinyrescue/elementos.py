# Tiny Rescue, fábrica de sprites: los elementos que traen los niveles (botón, puerta, erizo) y las
# bayas. Lo que cambia (la tapa del botón que se hunde, la puerta que baja, los «z» del erizo, el
# brillo de la baya) lo sigue haciendo el juego con estas piezas.
import math
import random

import estilo as E
from registro import recurso
from vista import K, lienzo, tam

ELEV = E.CAMARA["piezas"]
BOTON = (-36, -26, 36, 6)
PUERTA = (-20, -244, 20, 6)
ERIZO = (-62, -72, 54, 8)
BAYA = (-20, -26, 20, 20)


@recurso("elementos/boton", "elements/boton.png", tam(*BOTON), "procedural", categoria="elementos", notas="la base del botón")
def boton():
    E.caja("base", (64 * K, 28 * K, 7 * K), (0, 0, 3.5 * K), E.material("boton_base", "#8b99ad", 0.4, 0.4), biselado=3 * K)
    lienzo(*BOTON, elevacion=ELEV)


@recurso("elementos/boton-tapa", "elements/boton-tapa.png", tam(*BOTON), "procedural", categoria="elementos", notas="la tapa (se tiñe: roja o verde; el juego la hunde al pisarla)")
def boton_tapa():
    E.caja("tapa", (48 * K, 22 * K, 12 * K), (0, 0, 13 * K), E.material("boton_tapa", "#f4f4f4", 0.35), biselado=5.5 * K)
    lienzo(*BOTON, elevacion=ELEV, sombra=False)


@recurso("elementos/puerta", "elements/puerta.png", tam(*PUERTA), "procedural", categoria="elementos", notas="puerta de madera con rayas (240 de alto; el juego la recorta al bajar)")
def puerta():
    madera = E.material_nodos("puerta", "#c98a4b", vetas=("#b5773d", 0.5, 0.72), escala_vetas=4.0, rugosidad=0.6)
    E.caja("hoja", (30 * K, 16 * K, 240 * K), (0, 0, 120 * K), madera, biselado=5 * K)
    amarillo = E.material("raya_p", "#ffd65a", 0.5)
    corte = E.caja("corte", (28 * K, 30 * K, 236 * K), (0, 0, 120 * K), None, biselado=0)
    corte.hide_render = True
    for z in range(10, 260, 28):
        r = E.caja("raya", (50 * K, 1.5 * K, 6 * K), (0, -8.5 * K, z * K), amarillo, biselado=0)
        r.rotation_euler[1] = math.radians(-37)
        m = r.modifiers.new("dentro", "BOOLEAN")
        m.object = corte
        m.operation = "INTERSECT"
    lienzo(*PUERTA, elevacion=ELEV)


@recurso("elementos/erizo", "elements/erizo.png", tam(*ERIZO), "procedural", categoria="elementos", notas="erizo dormido (la cara, la respiración y los «z», el juego)")
def erizo():
    pua = E.material("pua", "#7a5238", 0.7)
    E.esfera("cuerpo", 1.0, (4 * K, 0, 0), E.material("erizo", "#8a6046", 0.7), escala=(34 * K, 26 * K, 32 * K), sub=4)
    random.seed(4)
    for i in range(46):
        a = random.uniform(0.15, math.pi - 0.1)          # (solo por arriba)
        b = random.uniform(-1.1, 1.1)
        d = (math.cos(a) * math.cos(b), math.sin(b) * 0.8, math.sin(a) * math.cos(b))
        E.bpy.ops.mesh.primitive_cone_add(vertices=6, radius1=4 * K, radius2=0.5 * K, depth=14 * K,
                                          location=(4 * K + d[0] * 34 * K, d[1] * 26 * K, d[2] * 32 * K))
        c = E.bpy.context.active_object
        c.rotation_mode = "QUATERNION"
        import mathutils
        c.rotation_quaternion = mathutils.Vector((0, 0, 1)).rotation_difference(mathutils.Vector(d))
        E.asignar(c, pua)
    E.esfera("hocico", 1.0, (-22 * K, -10 * K, 14 * K), E.material("hocico", "#f1d3b5", 0.6), escala=(18 * K, 14 * K, 14 * K), sub=3)
    E.esfera("nariz", 4 * K, (-39 * K, -14 * K, 14 * K), E.material("nariz", "#3b2a2a", 0.4), sub=2)
    # (la mitad de abajo, bajo el suelo; el plano de la sombra la tapa)
    lienzo(*ERIZO, elevacion=ELEV)


@recurso("elementos/baya", "elements/baya.png", tam(*BAYA), "procedural", categoria="elementos", notas="racimo de bayas con dos hojas")
def baya():
    E.suelo_visible(False)
    morada = E.material("baya", "#8a3fd1", 0.35)
    for dx, dz in [(-6, 3), (6, 3), (0, -6), (-7, -8), (7, -8), (0, 9)]:
        E.esfera("grano", 7 * K, (dx * K, random.uniform(-2, 2) * K, (dz - 2) * K), morada, sub=3)
    hoja = E.material("hoja_baya", "#6cc04a", 0.5)
    for s in (-1, 1):
        h = E.esfera("hoja", 1.0, (s * 5.5 * K, 0, 15 * K), hoja, escala=(8 * K, 3 * K, 3.5 * K), sub=3)
        h.rotation_euler[1] = math.radians(s * 28)
    lienzo(*BAYA, elevacion=ELEV, sombra=False)
