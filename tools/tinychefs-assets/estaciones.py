# Tiny Chefs, fábrica de sprites: estaciones (la parte fija, sin alimentos), a 2× de su rectángulo.
#
# Cada estación se monta con el Encuadre de su rectángulo de config.js, así el sprite encaja
# exactamente con las zonas del juego (y con sus huecos). El sprite incluye un margen de
# E.MARGEN px alrededor (y más arriba si algo sobresale, como la campana de la parrilla); el
# juego lo sabe por el tamaño de la imagen. Lo que se mueve o cambia (fuego, brasas, agua que
# hierve, alimentos) NO va aquí: lo dibuja el juego encima. Las piezas que se mueven enteras (la
# sartén, la olla, la tapa de la papelera) van en capas aparte con el mismo encuadre que su
# estación: el juego las dibuja en el mismo sitio y les aplica el movimiento.
import json
import math
import os
import subprocess

import estilo as E
from registro import recurso

# Rectángulos y huecos de cada estación, sacados de games/tinychefs/js/config.js (así no se
# repiten aquí): las de las casillas, en la primera casilla de su clase (el sprite solo depende del
# tamaño, que es el mismo en todas las casillas de la clase); las fijas, en su sitio.
def _geometria():
    cfg = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "games", "tinychefs", "js", "config.js")
    js = ("const C=require(process.argv[1]);const o={};"
          "for(const[id,f]of Object.entries(C.formas)){const c=Object.values(C.casillas).find(k=>k.clase===f.clase);"
          "o[id]=[[c.x,c.y,c.w,c.h],f.huecos.map(([dx,dy])=>[c.x+dx,c.y+dy])]}"
          "for(const id of['fregadero','encimera','emplatado','papelera']){const z=C.zonas.estaciones[id];o[id]=[[z.x,z.y,z.w,z.h],z.huecos]}"
          "const L=require(process.argv[1].replace('config.js','locales.js'));"
          "for(const l of Object.keys(L.LOCALES))for(const z of Object.values(L.zonas(C,l).estaciones))if(z.propia)o[l+'/'+z.id]=[[z.x,z.y,z.w,z.h],z.huecos];"
          "console.log(JSON.stringify(o))")
    r = subprocess.run(["node", "-e", js, os.path.abspath(cfg)], capture_output=True, text=True, check=True)
    return {k: (tuple(v[0]), [tuple(h) for h in v[1]]) for k, v in json.loads(r.stdout).items()}


ZONAS = _geometria()
FRENTE = 22


def tam(id_, arriba=E.MARGEN):
    _, _, w, h = ZONAS[id_][0]
    return ((w + 2 * E.MARGEN) * 2, (h + arriba + E.MARGEN) * 2)


def materiales():
    return {
        "madera": E.material_nodos("madera", "#e7a862", vetas=("#d48e4c", 0.45, 0.75), escala_vetas=3.0, rugosidad=0.6, relieve=0.08),
        "madera_frente": E.material_nodos("madera_frente", "#c98446", vetas=("#b5743c", 0.45, 0.75), escala_vetas=3.0, rugosidad=0.6),
        "tabla": E.material_nodos("tabla", "#e9bb7e", vetas=("#d9a466", 0.5, 0.8), escala_vetas=4.0, rugosidad=0.55, relieve=0.05),
        "acero": E.material("acero", "#cfd5da", rugosidad=0.35, metal=0.55),
        "acero_oscuro": E.material("acero_oscuro", "#8f99a2", rugosidad=0.4, metal=0.5),
        "negro": E.material("negro", "#2a2d33", rugosidad=0.6),
        "fogon": E.material("fogon", "#3a3f48", rugosidad=0.45, metal=0.2),
        "marmol": E.material_nodos("marmol", "#f1ece4", vetas=("#d9d0c4", 0.62, 0.66), escala_vetas=2.5, rugosidad=0.3),
        "marmol_frente": E.material("marmol_frente", "#d8cebf", rugosidad=0.35),
        "ladrillo": ladrillo(),
        "piedra": E.material_nodos("piedra", "#ddd6cb", vetas=("#cfc6b8", 0.5, 0.7), escala_vetas=4.0, rugosidad=0.8, relieve=0.1),
    }


def ladrillo():
    """Ladrillo del horno: textura de ladrillos (procedural de Blender) en tonos de barro."""
    m = E.material("ladrillo", "#d4664a", 0.85)
    nt = m.node_tree
    b = nt.nodes.new("ShaderNodeTexBrick")
    b.inputs["Color1"].default_value = E.srgb("#e07856")
    b.inputs["Color2"].default_value = E.srgb("#c9573f")
    b.inputs["Mortar"].default_value = E.srgb("#f0d2b8")
    b.inputs["Scale"].default_value = 6.0
    b.inputs["Mortar Size"].default_value = 0.025
    nt.links.new(b.outputs["Color"], nt.nodes["Principled BSDF"].inputs["Base Color"])
    return m


def abrir_por_arriba(o, z_local):
    """Quita las caras de arriba de una malla (para cuencos, ollas…)."""
    E.bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    E.bpy.context.view_layer.objects.active = o
    E.bpy.ops.object.mode_set(mode="EDIT")
    E.bpy.ops.mesh.select_all(action="DESELECT")
    E.bpy.ops.object.mode_set(mode="OBJECT")
    for pol in o.data.polygons:
        pol.select = pol.center.z > z_local
    E.bpy.ops.object.mode_set(mode="EDIT")
    E.bpy.ops.mesh.delete(type="FACE")
    E.bpy.ops.object.mode_set(mode="OBJECT")


def mueble_madera(enc, M):
    """El mueble de madera de las estaciones de la fila de en medio y la de abajo, con patitas."""
    x, y, w, h = enc.x, enc.y, enc.w, enc.h
    cuerpo, tapa = enc.bloque("mueble", x, y, x + w, y + h - 8, FRENTE, M["madera"], 0.05, base=enc.altura(8))
    for xp in (x + 22, x + w - 22):
        E.cilindro("pata", 0.07, enc.altura(8) + 0.05, pos=(enc.X(xp), enc.Y(y + h - 4), 0), mat=M["madera_frente"], lados=12, biselado=0)
    return tapa


def acero(enc, M, frente=22):
    x, y, w, h = enc.x, enc.y, enc.w, enc.h
    _, tapa = enc.bloque("mueble", x, y, x + w, y + h, frente, M["acero"], 0.05)
    return tapa


def fogon(enc, cx, cy, tapa, M):
    """La placa del fogón (con su quemador) sobre la tapa del mueble, centrada en (cx, cy)."""
    x0, y0, z = enc.en_tapa(cx, cy, tapa)
    fondo = (152 * E.K) / math.sin(enc.e)
    E.caja("placa", (200 * E.K, fondo, 0.05), (x0 + 0.04, y0, z + 0.025), M["fogon"], biselado=0.05)
    E.cilindro("quemador", 0.62, 0.03, pos=(x0 + 0.04, y0, z + 0.05), mat=M["negro"], lados=48, biselado=0.01)
    for r in (0.44, 0.6):
        E.bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=0.025, location=(x0 + 0.04, y0, z + 0.085))
        E.asignar(E.bpy.context.active_object, E.material("aro_fogon", "#5a616b", 0.4, 0.5))
    for dx in (-0.8, 0.8):
        E.cilindro("mando", 0.08, 0.06, pos=(x0 + 0.04 + dx, y0 - fondo / 2 + 0.12, z + 0.05), mat=E.material("mando", "#e9edf1", 0.4), lados=20, biselado=0.02)
    return z + 0.05


# ---------------------------------------------------------------- fila de en medio

@recurso("estaciones/tabla", "stations/tabla.png", tam("tabla"), "procedural")
def tabla():
    rect, huecos = ZONAS["tabla"]
    enc = E.Encuadre(rect)
    M = materiales()
    tapa = mueble_madera(enc, M)
    cx, cy = huecos[0]
    # la tabla de cortar: 236 × 146 px de tapa, gruesa y con un agujero para colgarla
    ancho, fondo = 236 * E.K, (146 * E.K) / math.sin(enc.e)
    grosor = enc.altura(9)
    x0, y0, z = enc.en_tapa(cx, cy, tapa)
    t = E.caja("tabla", (ancho, fondo, grosor), (x0, y0, z + grosor / 2), M["tabla"], biselado=0.06)
    agujero = E.cilindro("agujero", 0.07, grosor * 3, pos=(x0 + ancho / 2 - 0.2, y0 + fondo / 2 - 0.2, z - grosor), lados=16, biselado=0)
    bool_ = t.modifiers.new("agujero", "BOOLEAN")
    bool_.object = agujero
    bool_.operation = "DIFFERENCE"
    agujero.hide_render = True
    enc.camara()


@recurso("estaciones/bol", "stations/bol.png", tam("bol"), "procedural")
def bol():
    rect, huecos = ZONAS["bol"]
    enc = E.Encuadre(rect)
    M = materiales()
    tapa = mueble_madera(enc, M)
    x0, y0, z = enc.en_tapa(huecos[0][0], huecos[0][1] + 14, tapa)
    # un bol grande: media esfera hueca, azul por fuera y blanca por dentro
    E.bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=1.0, location=(0, 0, 0))
    b = E.bpy.context.active_object
    abrir_por_arriba(b, -0.001)
    b.scale = (1.0, 0.95, 0.55)
    b.location = (x0, y0, z + 0.55)
    sol = b.modifiers.new("grosor", "SOLIDIFY")
    sol.thickness = 0.06
    sol.material_offset = 1
    E.bpy.ops.object.shade_smooth()
    b.data.materials.append(E.material("bol_dentro", "#f8fbfd", 0.25))
    b.data.materials.append(E.material("bol_fuera", "#9fc8e8", 0.3))
    enc.camara()


@recurso("estaciones/encimera", "stations/encimera.png", tam("encimera"), "procedural")
def encimera():
    enc = E.Encuadre(ZONAS["encimera"][0])
    M = materiales()
    x, y, w, h = enc.x, enc.y, enc.w, enc.h
    enc.bloque("encimera", x, y, x + w, y + h, 22, M["marmol"], 0.05)
    enc.camara()


# ---------------------------------------------------------------- fila de abajo

@recurso("estaciones/sarten", "stations/sarten.png", tam("sarten"), "procedural", notas="mueble con fogón; la sartén va aparte")
def sarten():
    rect, huecos = ZONAS["sarten"]
    enc = E.Encuadre(rect)
    M = materiales()
    tapa = mueble_madera(enc, M)
    fogon(enc, huecos[0][0], huecos[0][1], tapa, M)
    enc.camara()


def capa_sobre_fogon(id_, montar):
    """Una capa (la sartén, la olla) encuadrada como su estación, con la sombra sobre el fogón."""
    rect, huecos = ZONAS[id_]
    enc = E.Encuadre(rect)
    M = materiales()
    z = enc.altura(8) + enc.altura(FRENTE) + 0.05
    suelo = E.bpy.data.objects["suelo"]
    suelo.location.z = z                       # la sombra cae sobre la placa del fogón
    x0, y0, _ = enc.en_tapa(huecos[0][0], huecos[0][1], z)
    montar(x0, y0, z, M)
    enc.camara()


@recurso("estaciones/sarten-sarten", "stations/sarten-sarten.png", tam("sarten"), "procedural", notas="capa: la sartén (salta al saltear)")
def sarten_sarten():
    def montar(x0, y0, z, M):
        negro = E.material("sarten", "#2f2f35", 0.4, 0.3)
        p = E.cilindro("sarten", 0.82, 0.14, pos=(x0, y0, z), mat=negro, lados=64, biselado=0.06)
        E.cilindro("fondo_sarten", 0.68, 0.02, pos=(x0, y0, z + 0.13), mat=E.material("fondo_sarten", "#1b1b20", 0.5), lados=64, biselado=0.01)
        mango = E.caja("mango", (1.0, 0.16, 0.1), (x0 + 1.15, y0 - 0.55, z + 0.1), E.material("mango", "#3d3d44", 0.5), biselado=0.05)
        mango.rotation_euler[2] = math.radians(-30)
    capa_sobre_fogon("sarten", montar)


@recurso("estaciones/olla", "stations/olla.png", tam("olla"), "procedural", notas="mueble con fogón; la olla va aparte")
def olla():
    rect, huecos = ZONAS["olla"]
    enc = E.Encuadre(rect)
    M = materiales()
    tapa = mueble_madera(enc, M)
    fogon(enc, huecos[0][0], huecos[0][1], tapa, M)
    enc.camara()


@recurso("estaciones/olla-olla", "stations/olla-olla.png", tam("olla"), "procedural", notas="capa: la olla con agua")
def olla_olla():
    def montar(x0, y0, z, M):
        E.bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=0.84, depth=0.5, location=(x0, y0, z + 0.25))
        o = E.bpy.context.active_object
        abrir_por_arriba(o, 0.249)
        sol = o.modifiers.new("grosor", "SOLIDIFY")
        sol.thickness = 0.07
        sol.material_offset = 1
        E.bisel(o, 0.02, 2)
        E.bpy.ops.object.shade_smooth()
        o.data.materials.append(E.material("olla", "#e0574a", 0.4))
        o.data.materials.append(E.material("olla_dentro", "#e7ecef", 0.35))
        E.cilindro("agua", 0.76, 0.02, pos=(x0, y0, z + 0.36), mat=E.material("agua", "#9fd2ef", 0.45), lados=64, biselado=0.005)
        for s_ in (-1, 1):
            E.caja("asa", (0.3, 0.16, 0.08), (x0 + s_ * 0.98, y0, z + 0.4), E.material("asa", "#c2342e", 0.4), biselado=0.04)
    capa_sobre_fogon("olla", montar)


@recurso("estaciones/emplatado", "stations/emplatado.png", tam("emplatado"), "procedural")
def emplatado():
    rect, huecos = ZONAS["emplatado"]
    enc = E.Encuadre(rect)
    M = materiales()
    tapa = acero(enc, M)
    # un salvamanteles de madera en cada sitio de plato, para que los platos blancos destaquen
    for hx, hy in huecos:
        x0, y0, z = enc.en_tapa(hx, hy + 12, tapa)     # (el plato se ve algo más abajo que su hueco)
        E.cilindro("salvamanteles", 0.6, 0.03, pos=(x0, y0, z + 0.015), mat=M["tabla"], lados=48, biselado=0.012)
    enc.camara()


# ---------------------------------------------------------------- fila de arriba

@recurso("estaciones/parrilla", "stations/parrilla.png", tam("parrilla", arriba=150), "procedural")
def parrilla():
    rect, huecos = ZONAS["parrilla"]
    enc = E.Encuadre(rect, arriba=150)
    M = materiales()
    x, y, w, h = rect
    # el cuerpo de acero, con la zona de las brasas oscura (las brasas y la rejilla las pinta el juego)
    cuerpo, tapa = enc.bloque("cuerpo", x + 4, y + 56, x + w - 4, y + h, 26, M["acero"], 0.05)
    enc.bloque("hueco", x + 24, y + 76, x + w - 24, y + h - 44, 2, M["negro"], 0.03, base=tapa - 0.01)
    for k in range(3):
        xp = x + w / 2 + (k - 1) * 70
        E.cilindro("mando", 0.09, 0.08, pos=(enc.X(xp), enc.Y(y + h - 10, 0.0) - 0.02, enc.altura(13)), mat=M["negro"], lados=16, biselado=0.02).rotation_euler[0] = math.radians(90)
    # campana: un tronco de pirámide sobre la parte de atrás, con su chimenea
    yb = enc.Y(y + 56, 0)
    z_abajo = (enc.v(y + 46) - yb * math.sin(enc.e)) / math.cos(enc.e)
    z_arriba = (enc.v(y - 14) - yb * math.sin(enc.e)) / math.cos(enc.e)
    yc = yb + 0.3
    abajo, arriba = (w - 40) * E.K / 2, (w - 120) * E.K / 2
    E.tronco("campana", (0, yc, z_abajo), abajo, 0.55, arriba, 0.3, z_arriba - z_abajo, M["acero"])
    zc = (enc.v(y - 112) - yc * math.sin(enc.e)) / math.cos(enc.e)
    E.caja("chimenea", (96 * E.K, 0.4, zc - z_arriba + 0.1), (enc.X(x + w / 2), yc, (zc + z_arriba) / 2), M["acero_oscuro"], 0.03)
    enc.camara()


@recurso("estaciones/fregadero", "stations/fregadero.png", tam("fregadero", arriba=80), "procedural")
def fregadero():
    rect, huecos = ZONAS["fregadero"]
    enc = E.Encuadre(rect, arriba=80)
    M = materiales()
    x, y, w, h = rect
    tapa = acero(enc, M)
    # la pila: un hueco de acero más oscuro (los platos y el agua los pinta el juego)
    enc.bloque("pila", x + 22, y + 44, x + w - 22, y + h - 46, 4, E.material("pila", "#aab4bd", 0.3, 0.6), 0.05, base=tapa - 0.02)
    E.cilindro("desague", 0.07, 0.01, pos=enc.en_tapa(x + w / 2, y + h - 70, tapa + 0.02), mat=M["negro"], lados=16, biselado=0)
    # el grifo: un caño curvo y dos llaves
    gx, gy, gz = enc.en_tapa(x + w / 2, y + 18, tapa)
    cromo = E.material("cromo", "#eef2f5", 0.15, 0.9)
    E.cilindro("pie", 0.07, 0.55, pos=(gx, gy, gz), mat=cromo, lados=20, biselado=0.02)
    E.bpy.ops.mesh.primitive_torus_add(major_radius=0.22, minor_radius=0.06, location=(gx, gy - 0.22, gz + 0.55))
    t = E.bpy.context.active_object
    t.rotation_euler = (0, math.radians(90), math.radians(90))
    E.bpy.ops.object.shade_smooth()
    E.asignar(t, cromo)
    for dx in (-0.32, 0.32):
        E.cilindro("llave", 0.1, 0.1, pos=(gx + dx, gy, gz), mat=cromo, lados=20, biselado=0.03)
    enc.camara()


@recurso("estaciones/horno", "stations/horno.png", tam("horno", arriba=60), "procedural", notas="horno de leña de ladrillo con su bandeja; el fuego lo pinta el juego")
def horno():
    rect, huecos = ZONAS["horno"]
    enc = E.Encuadre(rect, arriba=60)
    M = materiales()
    x, y, w, h = rect
    # la base de piedra con su repisa delante
    _, tapa = enc.bloque("base", x + 6, y + 150, x + w - 6, y + h, 30, M["piedra"], 0.06)
    # la cúpula de ladrillo, detrás de la repisa
    cx = x + w / 2
    yb = enc.Y(y + 158, tapa)
    r = min((w - 40) * E.K / 2, 1.5)
    if w > 400:          # el horno grande (pizzería): leña apilada a los dos lados de la cúpula
        corteza = E.material_nodos("corteza_h", "#7a4a26", vetas=("#5e381c", 0.5, 0.7), escala_vetas=6.0, rugosidad=0.9)
        for lado in (-1, 1):
            for fila in range(3):
                for c in range(3 - fila):
                    px, py, pz = enc.en_tapa(cx + lado * (w / 2 - 70 - c * 34 - fila * 17), y + 200, tapa)
                    t = E.cilindro("tronco", 0.15, 0.7, pos=(0, 0, 0), mat=corteza, lados=12, biselado=0.03)
                    t.rotation_euler[0] = math.radians(90)
                    t.location = (px, py + 0.3, pz + 0.15 + fila * 0.27)
    E.bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=1.0, location=(enc.X(cx), yb + r * 0.35, tapa))
    cupula = E.bpy.context.active_object
    cupula.scale = (r, r * 0.75, r * 0.95)
    E.bpy.ops.object.shade_smooth()
    E.asignar(cupula, M["ladrillo"])
    # la boca: un hueco en arco en el frente de la cúpula, con el interior oscuro (el fuego lo pinta el juego)
    E.bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=0.5, depth=r * 1.2, location=(enc.X(cx), yb - r * 0.4, tapa))
    corte = E.bpy.context.active_object
    corte.rotation_euler[0] = math.radians(90)
    corte.hide_render = True
    mod = cupula.modifiers.new("boca", "BOOLEAN")
    mod.object = corte
    mod.operation = "DIFFERENCE"
    E.bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=1.0, location=(enc.X(cx), yb + r * 0.35, tapa))
    dentro = E.bpy.context.active_object
    dentro.scale = (r * 0.86, r * 0.62, r * 0.8)
    E.asignar(dentro, E.material("boca", "#2a1712", 0.9))
    # la chimenea, arriba a la izquierda
    E.cilindro("chimenea", 0.16, 0.9, pos=(enc.X(cx - 50), yb + r * 0.4, tapa + r * 0.55), mat=E.material("chimenea", "#6a6f78", 0.5, 0.4), lados=24, biselado=0.02)
    E.cilindro("sombrero", 0.21, 0.08, pos=(enc.X(cx - 50), yb + r * 0.4, tapa + r * 0.55 + 0.9), mat=E.material("chimenea2", "#4b4f57", 0.5, 0.4), lados=24, biselado=0.02)
    # la bandeja de piedra donde se pone la pizza
    hx, hy = huecos[0]
    bx, by, bz = enc.en_tapa(hx, hy + 4, tapa)
    E.cilindro("bandeja", 0.68, 0.05, pos=(bx, by, bz), mat=E.material_nodos("bandeja", "#bfa47e", vetas=("#a98d68", 0.5, 0.75), escala_vetas=5.0, rugosidad=0.8), lados=48, biselado=0.02)
    enc.camara()


# ---------------------------------------------------------------- papelera (en la barra de utensilios)

def cubo(enc, con_tapa=True, con_cubo=True):
    cx, cy = ZONAS["papelera"][1][0]
    x0, y0, _ = enc.en_tapa(cx, cy + 50, 0)
    alto = 1.05
    if con_cubo:
        E.tronco("cubo", (x0, y0, 0), 0.28, 0.24, 0.34, 0.29, alto, E.material("cubo", "#5aa86b", 0.5), 0.03)
        for dx in (-0.12, 0, 0.12):
            E.caja("raya", (0.025, 0.02, alto * 0.7), (x0 + dx, y0 - 0.265, alto * 0.5), E.material("raya", "#7cc88b", 0.5), biselado=0)
    if con_tapa:
        E.caja("tapa", (0.76, 0.66, 0.08), (x0, y0, alto + 0.04), E.material("tapa", "#3f8a50", 0.5), biselado=0.03)
        E.caja("asa", (0.22, 0.1, 0.06), (x0, y0, alto + 0.1), E.material("tapa", "#3f8a50", 0.5), biselado=0.02)


@recurso("estaciones/papelera", "stations/papelera.png", tam("papelera"), "procedural", notas="el cubo, sin tapa")
def papelera():
    enc = E.Encuadre(ZONAS["papelera"][0])
    cubo(enc, con_tapa=False)
    enc.camara()


@recurso("estaciones/papelera-tapa", "stations/papelera-tapa.png", tam("papelera"), "procedural", notas="capa: la tapa (se abre al arrastrar algo encima)")
def papelera_tapa():
    enc = E.Encuadre(ZONAS["papelera"][0])
    E.suelo_visible(False)
    cubo(enc, con_cubo=False)
    enc.camara()


# ---------------------------------------------------------------- las de los locales (casillas grandes y normales)

def cromo():
    return E.material("cromo", "#e3e8ec", rugosidad=0.18, metal=0.85)


@recurso("estaciones/tostadora", "stations/tostadora.png", tam("tostadora"), "procedural", notas="tostadora cromada sobre un mueble (el pan lo pone el juego)")
def tostadora():
    rect, huecos = ZONAS["tostadora"]
    enc = E.Encuadre(rect)
    M = materiales()
    x, y, w, h = rect
    _, tapa = enc.bloque("mueble", x + 4, y + 86, x + w - 4, y + h, FRENTE, M["madera"], 0.05)
    (ax, ay), (bx, _) = huecos
    alto = 0.42
    cx = (ax + bx) / 2
    x0, y0, z = enc.en_tapa(cx, ay + 2, tapa + alto)
    E.caja("tostadora", (236 * E.K, 0.62, alto), (x0, y0, tapa + alto / 2), cromo(), biselado=0.13)
    for hx in (ax, bx):
        rx, ry, rz = enc.en_tapa(hx, ay, tapa + alto)
        E.caja("ranura", (80 * E.K, 0.13, 0.04), (rx, ry, rz - 0.005), M["negro"], biselado=0.03)
    E.caja("palanca", (0.08, 0.14, 0.2), (x0 + 1.24, y0 - 0.1, tapa + alto * 0.6), E.material("palanca", "#4b5058", 0.5), biselado=0.03)
    enc.camara()


@recurso("estaciones/freidora", "stations/freidora.png", tam("freidora"), "procedural", notas="freidora de acero con la cuba de aceite (las cestas las pone el juego)")
def freidora():
    rect, huecos = ZONAS["freidora"]
    enc = E.Encuadre(rect)
    M = materiales()
    x, y, w, h = rect
    _, tapa = enc.bloque("cuerpo", x + 4, y + 70, x + w - 4, y + h, 26, M["acero"], 0.05)
    enc.bloque("cuba", x + 18, y + 96, x + w - 18, y + h - 52, 2, M["negro"], 0.03, base=tapa - 0.01)
    enc.bloque("aceite", x + 26, y + 104, x + w - 26, y + h - 60, 2, E.material("aceite", "#b9822a", 0.12), 0.02, base=tapa - 0.004)
    for k in range(2):
        E.cilindro("mando", 0.08, 0.06, pos=(enc.X(x + 50 + k * 30), enc.Y(y + h - 10, 0) - 0.02, enc.altura(12)), mat=E.material("mando_r", "#e04848", 0.4), lados=16, biselado=0.02).rotation_euler[0] = math.radians(90)
    enc.camara()


@recurso("estaciones/amasar", "stations/amasar.png", tam("amasar"), "procedural", notas="mesa de mármol con harina y el rodillo")
def amasar():
    import random
    rect, huecos = ZONAS["amasar"]
    enc = E.Encuadre(rect)
    M = materiales()
    x, y, w, h = rect
    arriba_mesa = 70 if h > 230 else 0
    _, tapa = enc.bloque("mesa", x + 4, y + arriba_mesa, x + w - 4, y + h, 24, M["marmol"], 0.05)
    random.seed(4)
    harina = E.material("harina_m", "#ffffff", 0.9)
    for _ in range(26):
        px, py, pz = enc.en_tapa(x + 40 + random.random() * (w - 80), y + arriba_mesa + 30 + random.random() * (h - arriba_mesa - 80), tapa)
        E.esfera("harina", random.uniform(0.02, 0.05), (px, py, pz), harina, escala=(1, 1, 0.25), sub=1)
    # el rodillo, apoyado al fondo
    rx, ry, rz = enc.en_tapa(x + w / 2, y + arriba_mesa + 28, tapa)
    madera = E.material_nodos("rodillo", "#f0c890", vetas=("#d9a466", 0.5, 0.75), escala_vetas=5.0, rugosidad=0.5)
    r = E.cilindro("rodillo", 0.12, 1.32, pos=(0, 0, 0), mat=madera, lados=24, biselado=0.03)
    r.rotation_euler[1] = math.radians(90)
    r.location = (rx, ry, rz + 0.12)
    for s in (-1, 1):
        m = E.cilindro("mango", 0.05, 0.26, pos=(0, 0, 0), mat=madera, lados=16, biselado=0.02)
        m.rotation_euler[1] = math.radians(90)
        m.location = (rx + s * 0.79, ry, rz + 0.12)
    enc.camara()


@recurso("estaciones/brasa", "stations/brasa.png", tam("brasa", arriba=80), "procedural", notas="brasa de piedra con chimenea de ladrillo (las brasas y la rejilla las pinta el juego)")
def brasa():
    rect, huecos = ZONAS["brasa"]
    enc = E.Encuadre(rect, arriba=80)
    M = materiales()
    x, y, w, h = rect
    ch = min(w - 140, 150)
    enc.bloque("chimenea", x + w / 2 - ch / 2, y - 40, x + w / 2 + ch / 2, y + 50, 70, M["ladrillo"], 0.03)
    _, tapa = enc.bloque("base", x + 4, y + 60, x + w - 4, y + h, 28, M["piedra"], 0.05)
    enc.bloque("hoyo", x + 20, y + 86, x + w - 20, y + h - 54, 2, M["negro"], 0.03, base=tapa - 0.01)
    enc.camara()


@recurso("estaciones/batidora", "stations/batidora.png", tam("batidora"), "procedural", notas="mueble con la base de la batidora (el vaso lo pinta el juego)")
def batidora():
    rect, huecos = ZONAS["batidora"]
    enc = E.Encuadre(rect)
    M = materiales()
    tapa = mueble_madera(enc, M)
    hx, hy = huecos[0]
    bx, by, bz = enc.en_tapa(hx, hy + 46, tapa)
    E.caja("base", (92 * E.K, 0.5, 0.32), (bx, by, tapa + 0.16), E.material("base_b", "#3c4148", 0.45), biselado=0.08)
    E.cilindro("boton", 0.07, 0.03, pos=(bx, by - 0.26, tapa + 0.14), mat=E.material("boton_b", "#e04848", 0.4), lados=16, biselado=0.01).rotation_euler[0] = math.radians(90)
    enc.camara()


# ---------------------------------------------------------------- a medida de cada local (V2.3)
#
# Las estaciones que un local pone en una casilla propia (locales.js: la parrilla larga de la
# hamburguesería, el horno grande de la pizzería, la brasa del centro del braserí…) tienen su
# sprite a su medida: stations/<local>/<estación>.png. Se montan con la misma función que la de
# siempre, con su rectángulo y sus huecos (y el mismo margen de arriba).

def _a_medida():
    import registro as REG
    for clave, (rect, huecos) in list(ZONAS.items()):
        if "/" not in clave:
            continue
        local, id_ = clave.split("/")
        base = next(r for r in REG.RECURSOS if r["id"] == f"estaciones/{id_}")
        arriba = base["tam"][1] // 2 - ZONAS[id_][0][3] - E.MARGEN
        _, _, w, h = rect

        def montar(id_=id_, clave=clave, fn=base["montar"]):
            viejo = ZONAS[id_]
            ZONAS[id_] = ZONAS[clave]
            try:
                fn()
            finally:
                ZONAS[id_] = viejo
        recurso(f"estaciones/{clave}", f"stations/{clave}.png", ((w + 2 * E.MARGEN) * 2, (h + arriba + E.MARGEN) * 2), "procedural",
                notas=f"{id_} a la medida de su casilla en el local {local}")(montar)


_a_medida()
