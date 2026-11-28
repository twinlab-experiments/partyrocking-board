# Tiny Chefs, fábrica de sprites: lo propio de cada local (games/tinychefs/js/locales.js).
#
#   backgrounds/<local>/pared.png    la pared del fondo con su toldo (o vigas), como la del restaurante
#   furniture/<local>/mesa.png       las mesas del comedor con sus sillas (o banquetas)
#   furniture/<decoración>.png       lo que hay en las casillas sin estación: alacena, leñera,
#                                    máquina de refrescos y barra con salsas
#
# Mismo encuadre que el original de cada cosa (fondos.py, mobiliario.py) o que su casilla de la
# cocina (config.js), así el juego los dibuja en el mismo sitio.
import math
import random

import estilo as E
import estaciones as ES
from fondos import PARED, media_luna, tam as tam_fondo
from mobiliario import MESA, ZONA_MESA, madera, planta, tam as tam_mueble
from registro import recurso

G = ES.ZONAS["tostadora"][0]          # una casilla grande (todas miden lo mismo)
N = ES.ZONAS["batidora"][0]           # una casilla normal


def cuadros(nombre, c1, c2, escala=10.0, rugosidad=0.8):
    """Un material a cuadros (manteles, suelos)."""
    m = E.material(nombre, c1, rugosidad)
    nt = m.node_tree
    bsdf = nt.nodes["Principled BSDF"]
    tc = nt.nodes.new("ShaderNodeTexCoord")
    ch = nt.nodes.new("ShaderNodeTexChecker")
    ch.inputs["Scale"].default_value = escala
    ch.inputs["Color1"].default_value = E.srgb(c1)
    ch.inputs["Color2"].default_value = E.srgb(c2)
    nt.links.new(tc.outputs["Object"], ch.inputs["Vector"])
    nt.links.new(ch.outputs["Color"], bsdf.inputs["Base Color"])
    return m


# ---------------------------------------------------------------- paredes

def pared_local(muro, liston, franjas, vigas=False):
    """La pared (muro: material de cada tabla, o una función (x0) → material), su listón y el
    toldo de franjas (o, con vigas, unas vigas de madera)."""
    enc = E.Encuadre(PARED)
    x, y, w, h = PARED
    E.suelo_visible(True)
    for x0 in range(x, x + w, 70):
        enc.bloque("tabla", x0 + 1, y, min(x0 + 69, x + w), y + h - 10, 6, muro(x0) if callable(muro) else muro, 0.015)
    enc.bloque("liston", x, y + h - 12, x + w, y + h, 10, liston, 0.03)
    base = enc.altura(46)
    if vigas:
        viga = E.material_nodos("viga", "#6b4426", vetas=("#563620", 0.5, 0.72), escala_vetas=3.0, rugosidad=0.7)
        enc.bloque("viga", x, y - 30, x + w, y + 26, 16, viga, 0.03, base=base)
        for x0 in range(x + 30, x + w, 150):
            enc.bloque("ristra", x0, y + 26, x0 + 16, y + 62, 6, E.material("ajo", "#f2ead8", 0.7), 0.02, base=base - 0.2)
        return enc.camara()
    n = round((w - 20) / 56)
    a = (w - 20) / n
    for i in range(n):
        mat = franjas[i % len(franjas)]
        x0 = x + 10 + i * a
        enc.bloque("franja", x0, y - 30, x0 + a, y + 40, 8, mat, 0.01, base=base)
        media_luna("feston", enc, x0 + a / 2, y + 40, base, a / 2 * E.K * 0.98, 0.03, mat)
    enc.camara()


def tela(nombre, color):
    return E.material(nombre, color, 0.85)


@recurso("temas/casera-pared", "backgrounds/casera/pared.png", tam_fondo(PARED), "procedural", notas="azulejos blancos con cenefa azul y toldo azul")
def casera_pared():
    pared_local(cuadros("azulejo", "#f7f6f2", "#e3ebf1", 14.0, 0.35), E.material("cenefa", "#7fa7c9", 0.4),
                [tela("azul", "#5b8fc4"), tela("blanco", "#ffffff")])


@recurso("temas/hamburgueseria-pared", "backgrounds/hamburgueseria/pared.png", tam_fondo(PARED), "procedural", notas="azulejos rojos y blancos, toldo rojo")
def hamburgueseria_pared():
    pared_local(lambda x0: E.material("az_r", "#e9534c", 0.35) if (x0 // 70) % 2 else E.material("az_b", "#fbf4f0", 0.35),
                E.material("cromo_l", "#dfe5ea", 0.2, 0.8), [tela("rojo", "#d93a3a"), tela("blanco", "#ffffff")])


@recurso("temas/pizzeria-pared", "backgrounds/pizzeria/pared.png", tam_fondo(PARED), "procedural", notas="ladrillo y toldo verde, blanco y rojo")
def pizzeria_pared():
    pared_local(ES.ladrillo(), E.material_nodos("liston_p", "#9c5a32", vetas=("#8a4c28", 0.5, 0.72), escala_vetas=4.0, rugosidad=0.6),
                [tela("verde", "#3f9a4a"), tela("blanco", "#ffffff"), tela("rojo", "#d9443a")])


@recurso("temas/braseria-pared", "backgrounds/braseria/pared.png", tam_fondo(PARED), "procedural", notas="piedra con una viga y ristras de ajos")
def braseria_pared():
    pared_local(E.material_nodos("piedra_b", "#b9a58e", vetas=("#9c8a74", 0.45, 0.7), escala_vetas=6.0, rugosidad=0.9, relieve=0.25),
                E.material_nodos("liston_b", "#5a3a24", vetas=("#4a2e1c", 0.5, 0.72), escala_vetas=4.0, rugosidad=0.6), [], vigas=True)


# ---------------------------------------------------------------- mesas

def mesa_local(tablero, sillas, respaldo, planta_si=True, vela=False, banquetas=None):
    enc = E.Encuadre(ZONA_MESA, arriba=60)
    x, y = MESA
    _, tapa = enc.bloque("tablero", x - 92, y - 58, x + 92, y + 70 - 12, 14, tablero, 0.05, base=enc.altura(12))
    for xp in (x - 80, x + 80):
        for yp in (y - 40, y + 60):
            E.cilindro("pata", 0.06, enc.altura(12) + 0.05, pos=(enc.X(xp), enc.Y(yp), 0), mat=sillas, lados=12, biselado=0)
    for s in (-1, 1):
        cx, cy = x + s * 132, y + 10
        if banquetas:            # banquetas acolchadas (hamburguesería)
            enc.bloque("asiento", cx - 34, cy - 44, cx + 34, cy + 44, 14, banquetas, 0.08, base=enc.altura(6))
            rx = cx + s * 36
            enc.bloque("respaldo", rx - 12, cy - 56, rx + 12, cy + 44, 30, banquetas, 0.08, base=enc.altura(6))
        else:
            enc.bloque("asiento", cx - 30, cy - 34, cx + 30, cy + 42 - 8, 10, sillas, 0.04, base=enc.altura(8))
            rx = cx + s * 34
            enc.bloque("respaldo", rx - 9, cy - 46, rx + 9, cy + 34, 10, respaldo, 0.03, base=enc.altura(8))
    px, py, pz = enc.en_tapa(x, y - 8, tapa)
    if vela:
        E.cilindro("vela", 0.07, 0.3, pos=(px, py, pz), mat=E.material("vela", "#fbf3e0", 0.6), lados=16, biselado=0.01)
        E.esfera("llama", 0.035, (px, py, pz + 0.36), E.material("llama_v", "#ffd25a", 0.5, emision=("#ffb43a", 3.0)), escala=(1, 1, 1.8))
    elif planta_si:
        planta(px, py, pz, escala=0.55, semilla=3)
    enc.camara()


@recurso("temas/casera-mesa", "furniture/casera/mesa.png", tam_mueble(ZONA_MESA, arriba=60), "procedural", notas="mesa con mantel de cuadros azules")
def casera_mesa():
    mesa_local(cuadros("mantel_azul", "#f6f4ee", "#a9c3db", 9.0), madera("silla_c", "#e3c29a", "#cfa87a"), madera("respaldo_c", "#d9b68a", "#c49c6c"))


@recurso("temas/hamburgueseria-mesa", "furniture/hamburgueseria/mesa.png", tam_mueble(ZONA_MESA, arriba=60), "procedural", notas="mesa roja con banquetas")
def hamburgueseria_mesa():
    mesa_local(E.material("formica", "#e04848", 0.35), E.material("cromo_m", "#dfe5ea", 0.2, 0.8), None, planta_si=False,
               banquetas=E.material("vinilo", "#c8323a", 0.4))


@recurso("temas/pizzeria-mesa", "furniture/pizzeria/mesa.png", tam_mueble(ZONA_MESA, arriba=60), "procedural", notas="mesa con mantel de cuadros rojos")
def pizzeria_mesa():
    mesa_local(cuadros("mantel_rojo", "#f6f1e6", "#d9443a", 9.0), madera("silla_p", "#c88a55", "#b47744"), madera("respaldo_p", "#b97a46", "#a46a3a"))


@recurso("temas/braseria-mesa", "furniture/braseria/mesa.png", tam_mueble(ZONA_MESA, arriba=60), "procedural", notas="mesa de madera oscura con una vela")
def braseria_mesa():
    mesa_local(madera("mesa_b", "#9a6a40", "#7e5432"), madera("silla_b", "#7a4c2c", "#643e24"), madera("respaldo_b", "#6e4526", "#5a381e"), vela=True)


# ---------------------------------------------------------------- decoraciones (casillas sin estación)

@recurso("temas/alacena", "furniture/alacena.png", ES.tam("tostadora"), "procedural", notas="casera: alacena con tarros")
def alacena():
    enc = E.Encuadre(G)
    x, y, w, h = G
    M = ES.materiales()
    _, tapa = enc.bloque("mueble", x + 10, y + 40, x + w - 10, y + h, 26, M["madera"], 0.05)
    random.seed(5)
    colores = ["#e8412f", "#f2b632", "#76c043", "#5b8fc4", "#a74d97"]
    vidrio = E.material("vidrio", "#eef4f8", 0.15)
    for f in range(2):
        for c in range(4):
            px, py, pz = enc.en_tapa(x + 52 + c * 58, y + 100 + f * 80, tapa)
            E.cilindro("tarro", 0.17, 0.34, pos=(px, py, pz), mat=vidrio, lados=24, biselado=0.03)
            E.cilindro("dentro", 0.14, 0.26, pos=(px, py, pz + 0.02), mat=E.material("dentro_" + str((f + c) % 5), colores[(f + c) % 5], 0.6), lados=24, biselado=0.02)
            E.cilindro("tapa", 0.18, 0.06, pos=(px, py, pz + 0.34), mat=E.material("tapa_t", "#e9d2b4", 0.6), lados=24, biselado=0.02)
    enc.camara()


@recurso("temas/lenera", "furniture/lenera.png", ES.tam("tostadora"), "procedural", notas="braserí: leña apilada")
def lenera():
    enc = E.Encuadre(G)
    x, y, w, h = G
    M = ES.materiales()
    _, tapa = enc.bloque("base", x + 10, y + 80, x + w - 10, y + h, 20, M["piedra"], 0.04)
    corteza = E.material_nodos("corteza", "#7a4a26", vetas=("#5e381c", 0.5, 0.7), escala_vetas=6.0, rugosidad=0.9)
    for fila in range(4):
        for c in range(5 - fila % 2):
            px, py, pz = enc.en_tapa(x + 52 + c * 44 + (fila % 2) * 22, y + h - 60, tapa)
            t = E.cilindro("tronco", 0.17, 0.9, pos=(0, 0, 0), mat=corteza, lados=12, biselado=0.03)
            t.rotation_euler[0] = math.radians(90)
            t.location = (px, py + 0.4, pz + 0.17 + fila * 0.3)
    enc.camara()


@recurso("temas/refrescos", "furniture/refrescos.png", ES.tam("batidora"), "procedural", notas="hamburguesería: máquina de refrescos")
def refrescos():
    enc = E.Encuadre(N)
    x, y, w, h = N
    M = ES.materiales()
    tapa = ES.acero(enc, M)
    bx, by, bz = enc.en_tapa(x + w / 2, y + 60, tapa)
    E.caja("maquina", (2.1, 0.6, 0.9), (bx, by, tapa + 0.45), E.material("maquina", "#d93a3a", 0.4), biselado=0.1)
    for k in range(3):
        c = ["#f2b632", "#8a4a2a", "#76c043"][k]
        E.caja("caño", (0.32, 0.12, 0.3), (bx - 0.56 + k * 0.56, by - 0.36, tapa + 0.5), E.material("cano_" + str(k), c, 0.4), biselado=0.04)
        vx, vy, vz = enc.en_tapa(x + w / 2 - 56 + k * 56, y + 140, tapa)
        E.cilindro("vaso", 0.12, 0.3, pos=(vx, vy, vz), mat=E.material("vaso_r", "#f4f6f8", 0.4), lados=20, biselado=0.02)
    enc.camara()


@recurso("temas/barra", "furniture/barra.png", ES.tam("batidora"), "procedural", notas="hamburguesería: barra con salsas y servilletas")
def barra():
    enc = E.Encuadre(N)
    x, y, w, h = N
    M = ES.materiales()
    tapa = ES.mueble_madera(enc, M)
    for dx, c in [(60, "#e0322a"), (100, "#ffcf2e")]:
        px, py, pz = enc.en_tapa(x + dx, y + 100, tapa)
        E.cilindro("bote", 0.13, 0.5, pos=(px, py, pz), mat=E.material("bote_" + c, c, 0.35), lados=20, biselado=0.05)
        E.cilindro("tapon", 0.05, 0.16, pos=(px, py, pz + 0.5), mat=E.material("tapon", "#ffffff", 0.4), lados=12, biselado=0.01)
    px, py, pz = enc.en_tapa(x + 200, y + 110, tapa)
    E.caja("servilletero", (0.8, 0.4, 0.3), (px, py, pz + 0.15), E.material("servilletero", "#c9d0d6", 0.3, 0.6), biselado=0.04)
    E.caja("servilletas", (0.7, 0.3, 0.12), (px, py, pz + 0.34), E.material("servilleta", "#ffffff", 0.9), biselado=0.02)
    enc.camara()
