# Tiny Chefs, fábrica de sprites: mobiliario (despensa, mesas con sillas, macetas).
#
# Como las estaciones: cada mueble se monta con el Encuadre de su rectángulo en el escenario, así
# encaja con lo que el juego dibuja encima (los ingredientes en las casillas de la despensa, los
# comensales en las sillas, los platos en la mesa). Las mesas son todas iguales: se monta la
# primera y el juego dibuja la misma imagen en cada una.
import math
import random

import estilo as E
from registro import recurso

DESPENSA = (16, 150, 300, 800)            # config.js: zonas.despensa (2 columnas × 6 filas)
MESA = (1640, 272)                         # config.js: zonas.mesas[0]
ZONA_MESA = (MESA[0] - 180, MESA[1] - 90, 360, 186)
MACETA = (1892 - 40, 330 - 50, 80, 82)     # una de las macetas de la derecha (sin margen)


def tam(rect, arriba=E.MARGEN):
    _, _, w, h = rect
    return ((w + 2 * E.MARGEN) * 2, (h + arriba + E.MARGEN) * 2)


def madera(nombre="mueble", base="#d39252", vetas="#bf7d40"):
    return E.material_nodos(nombre, base, vetas=(vetas, 0.45, 0.75), escala_vetas=3.0, rugosidad=0.6, relieve=0.06)


def planta(x, y, z, escala=1.0, semilla=1):
    """Una plantita en su maceta de barro (hojas ovaladas en abanico)."""
    random.seed(semilla)
    barro = E.material("barro", "#c8693d", 0.8)
    E.bpy.ops.mesh.primitive_cone_add(vertices=24, radius1=0.2 * escala, radius2=0.26 * escala, depth=0.3 * escala, location=(x, y, z + 0.15 * escala))
    E.asignar(E.bpy.context.active_object, barro)
    E.bpy.ops.object.shade_smooth()
    E.cilindro("borde", 0.28 * escala, 0.07 * escala, pos=(x, y, z + 0.28 * escala), mat=E.material("barro2", "#df8252", 0.8), lados=24, biselado=0.02)
    E.cilindro("tierra", 0.23 * escala, 0.02, pos=(x, y, z + 0.33 * escala), mat=E.material("tierra", "#6b4a33", 0.9), lados=24, biselado=0)
    verdes = ["#4f9e3a", "#6dbb4a", "#3f8a30", "#7ccb57"]
    for k in range(9):
        a = k / 9 * math.tau + random.uniform(-0.2, 0.2)
        h = E.esfera("hoja", 0.12 * escala, (x, y, z + 0.4 * escala), E.material("hoja_" + verdes[k % 4], verdes[k % 4], 0.55), escala=(0.45, 1.6, 0.18))
        h.location = (x + math.cos(a) * 0.16 * escala, y + math.sin(a) * 0.16 * escala, z + 0.42 * escala)
        h.rotation_euler = (math.radians(35) * math.cos(a + math.pi / 2), math.radians(35) * math.sin(a + math.pi / 2), a + math.pi / 2)


@recurso("mobiliario/despensa", "furniture/despensa.png", tam(DESPENSA), "procedural", notas="estantería con 12 casillas (los ingredientes los pone el juego)")
def despensa():
    enc = E.Encuadre(DESPENSA)
    x, y, w, h = DESPENSA
    marco = madera()
    enc.bloque("marco", x - 8, y - 14, x + w + 8, y + h + 16, 22, marco, 0.06)
    _, fondo = enc.bloque("fondo", x, y - 4, x + w, y + h - 2, 4, E.material("fondo_despensa", "#f6e6cf", 0.7), 0.03, base=enc.altura(22) - 0.02)
    # las casillas, como las de escena.celdaDespensa (pad 14, 2 × 6)
    pad = 14
    cw, ch = (w - pad * 3) / 2, (h - pad * 7) / 6
    for i in range(12):
        c, f = i % 2, i // 2
        cx, cy = x + pad + c * (cw + pad), y + pad + f * (ch + pad)
        enc.bloque("casilla", cx, cy, cx + cw, cy + ch, 6, E.material("casilla", "#fffaf2", 0.6), 0.06, base=fondo)
    enc.camara()


@recurso("mobiliario/mesa", "furniture/mesa.png", tam(ZONA_MESA, arriba=60), "procedural", notas="mesa con dos sillas y una plantita")
def mesa():
    enc = E.Encuadre(ZONA_MESA, arriba=60)
    x, y = MESA
    madera_mesa = madera("mesa", "#e9a865", "#d8914e")
    silla = madera("silla", "#d08b4b", "#bb7739")
    # el tablero, sobre cuatro patas
    _, tapa = enc.bloque("tablero", x - 92, y - 58, x + 92, y + 70 - 12, 14, madera_mesa, 0.05, base=enc.altura(12))
    for xp in (x - 80, x + 80):
        for yp in (y - 40, y + 60):
            E.cilindro("pata", 0.06, enc.altura(12) + 0.05, pos=(enc.X(xp), enc.Y(yp), 0), mat=silla, lados=12, biselado=0)
    # las sillas: asiento y respaldo por fuera
    for s in (-1, 1):
        cx, cy = x + s * 132, y + 10
        _, asiento = enc.bloque("asiento", cx - 30, cy - 34, cx + 30, cy + 42 - 8, 10, silla, 0.04, base=enc.altura(8))
        rx = cx + s * 34
        enc.bloque("respaldo", rx - 9, cy - 46, rx + 9, cy + 34, 10, madera("respaldo", "#c47c3d", "#b06d33"), 0.03, base=enc.altura(8))
    # la plantita en el centro
    px, py, pz = enc.en_tapa(x, y - 8, tapa)
    planta(px, py, pz, escala=0.55, semilla=3)
    enc.camara()


@recurso("mobiliario/maceta", "furniture/maceta.png", tam(MACETA, arriba=90), "procedural", notas="maceta con planta (borde derecho del comedor)")
def maceta():
    enc = E.Encuadre(MACETA, arriba=90)
    x, y, w, h = MACETA
    px, py, pz = enc.en_tapa(x + w / 2, y + h - 20, 0)
    planta(px, py, pz, escala=1.15, semilla=7)
    enc.camara()
