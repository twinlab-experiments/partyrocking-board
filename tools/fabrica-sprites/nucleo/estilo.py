# Fábrica de sprites de PartyRocking Board: el estilo común (cámara, luces, materiales y render).
#
# Todo lo que decide el aspecto está aquí, para que los sprites de todas las categorías y de todos
# los juegos salgan coherentes (cada juego ajusta lo suyo en su juego.json: las cámaras por
# categoría y el pack de Kenney; ver configurar()):
#   - cámara ortográfica casi cenital (70° sobre el suelo), mirando "hacia arriba de la pantalla";
#   - luz suave desde arriba a la izquierda, relleno cálido y una sombra de contacto suave
#     (un plano "shadow catcher" de Cycles: en el PNG solo queda la sombra, con transparencia);
#   - materiales mate (rugosidad alta, sin brillos de plástico) y colores de la paleta.
#
# Se ejecuta dentro de Blender (bpy). No es una dependencia del juego.
import math
import os

import bpy
import mathutils

AQUI = os.path.dirname(os.path.abspath(__file__))
FABRICA = os.path.dirname(AQUI)
RAIZ = os.path.abspath(os.path.join(FABRICA, "..", ".."))
DESCARGAS = os.path.join(FABRICA, "descargas")
# (lo de cada juego: lo pone configurar())
KENNEY = os.path.join(DESCARGAS, "kenney-food-kit", "Models", "GLB format")
SALIDA_JUEGO = None
JUEGO = None

# ---------------------------------------------------------------- parámetros del estilo

# Elevación de la cámara (grados sobre el suelo; 90 = cenital): la de por defecto, casi cenital
# como el tablero; cada juego añade las de sus categorías (juego.json, «camara»).
CAMARA = {"elevacion": 70.0}
LUZ = {
    "sol": {"fuerza": 1.7, "angulo": 35.0, "desde": (-0.7, 0.8, 3.0), "color": (1.0, 0.97, 0.92)},
    "relleno": {"fuerza": 50.0, "desde": (1.6, -2.2, 2.0), "tam": 3.0, "color": (1.0, 0.95, 0.9)},
    "ambiente": {"fuerza": 0.55, "color": (0.98, 0.96, 0.94)},
    "sombra": 0.55,        # lo oscura que queda la sombra de contacto (0..1)
}
RENDER = {"muestras": 64, "exposicion": 0.0, "vista": "Standard", "aspecto": "Medium Contrast"}
SATURACION = 1.15          # los colores de los modelos importados, más vivos (los de Kenney son pastel)

# Paleta (lineal: Blender trabaja en lineal; se pasan en sRGB y se convierten).
PALETA = {
    "madera": "#e9ad69", "madera_oscura": "#bf7a3d", "madera_clara": "#f2c88f",
    "acero": "#c9d0d6", "acero_oscuro": "#8d979f", "negro": "#2b2d33",
    "ceramica": "#f7f4ee", "rojo": "#e0574a", "ladrillo": "#d4664a", "piedra": "#d8d2c8",
    "crema": "#fff6e8", "verde": "#5cbf4f", "azul_bol": "#a9cfe9", "marmol": "#f1ece4",
}


def configurar(J):
    """Lo propio de un juego (nucleo/juego.py: cargar): adónde van sus sprites, sus cámaras por
    categoría y su pack de Kenney."""
    global KENNEY, SALIDA_JUEGO, JUEGO
    JUEGO = J
    SALIDA_JUEGO = J["assets_abs"]
    CAMARA.update(J.get("camara", {}))
    pack = (J.get("kenney") or {}).get("pack")
    if pack:
        KENNEY = os.path.join(DESCARGAS, f"kenney-{pack}", "Models", "GLB format")


def srgb(hexa, alfa=1.0):
    h = hexa.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    lin = [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]
    return (*lin, alfa)


# ---------------------------------------------------------------- escena

def escena_nueva():
    """Escena vacía con el render, el mundo, las luces y el suelo que recibe la sombra."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    esc = bpy.context.scene
    esc.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    for tipo in ("OPTIX", "CUDA", "NONE"):
        try:
            prefs.compute_device_type = tipo
            prefs.get_devices()
            for d in prefs.devices:
                d.use = d.type != "CPU" or tipo == "NONE"
            break
        except Exception:
            continue
    esc.cycles.device = "GPU" if prefs.compute_device_type != "NONE" else "CPU"
    esc.cycles.samples = RENDER["muestras"]
    esc.cycles.use_denoising = True
    esc.cycles.max_bounces = 6
    esc.render.film_transparent = True
    esc.render.image_settings.file_format = "PNG"
    esc.render.image_settings.color_mode = "RGBA"
    esc.render.image_settings.color_depth = "8"
    esc.render.image_settings.compression = 90
    esc.view_settings.view_transform = RENDER["vista"]
    try:
        esc.view_settings.look = RENDER["aspecto"]
    except TypeError:
        pass
    esc.view_settings.exposure = RENDER["exposicion"]

    # mundo: luz ambiente suave (no se ve: el fondo es transparente)
    mundo = bpy.data.worlds.new("mundo")
    esc.world = mundo
    mundo.use_nodes = True
    fondo = mundo.node_tree.nodes["Background"]
    fondo.inputs[0].default_value = (*LUZ["ambiente"]["color"], 1)
    fondo.inputs[1].default_value = LUZ["ambiente"]["fuerza"]

    # sol desde arriba a la izquierda (de la pantalla) con sombra suave
    sol = bpy.data.lights.new("sol", "SUN")
    sol.energy = LUZ["sol"]["fuerza"]
    sol.angle = math.radians(LUZ["sol"]["angulo"])
    sol.color = LUZ["sol"]["color"]
    o = bpy.data.objects.new("sol", sol)
    esc.collection.objects.link(o)
    apuntar(o, LUZ["sol"]["desde"], (0, 0, 0))

    rel = bpy.data.lights.new("relleno", "AREA")
    rel.energy = LUZ["relleno"]["fuerza"]
    rel.size = LUZ["relleno"]["tam"]
    rel.color = LUZ["relleno"]["color"]
    rel.use_shadow = False          # el relleno aclara, pero no deja otra sombra
    o = bpy.data.objects.new("relleno", rel)
    esc.collection.objects.link(o)
    o.location = LUZ["relleno"]["desde"]
    apuntar(o, LUZ["relleno"]["desde"], (0, 0, 0), distancia=None)

    # suelo invisible que solo recoge la sombra
    bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, 0))
    suelo = bpy.context.active_object
    suelo.name = "suelo"
    suelo.is_shadow_catcher = True
    return esc


def apuntar(obj, desde, hacia, distancia=20.0):
    d = mathutils.Vector(desde)
    if distancia:
        d = d.normalized() * distancia
    obj.location = d
    direc = mathutils.Vector(hacia) - d
    obj.rotation_euler = direc.to_track_quat("-Z", "Y").to_euler()


def camara(ancho_px, alto_px, escala, centro=(0.0, 0.0, 0.0), elevacion=None):
    """Cámara ortográfica a 70° que encuadra `escala` unidades de ancho alrededor de `centro`."""
    esc = bpy.context.scene
    cam = bpy.data.cameras.get("camara") or bpy.data.cameras.new("camara")
    cam.type = "ORTHO"
    cam.ortho_scale = escala
    cam.clip_start, cam.clip_end = 0.1, 200
    o = bpy.data.objects.get("camara") or bpy.data.objects.new("camara", cam)
    if o.name not in esc.collection.objects:
        esc.collection.objects.link(o)
    elev = math.radians(elevacion if elevacion is not None else CAMARA["elevacion"])
    c = mathutils.Vector(centro)
    o.location = c + mathutils.Vector((0, -math.cos(elev), math.sin(elev))) * 30
    o.rotation_euler = (c - o.location).to_track_quat("-Z", "Y").to_euler()
    esc.camera = o
    esc.render.resolution_x, esc.render.resolution_y = ancho_px, alto_px
    esc.render.resolution_percentage = 100
    return o


def render(ruta):
    os.makedirs(os.path.dirname(ruta), exist_ok=True)
    esc = bpy.context.scene
    esc.render.filepath = ruta
    bpy.ops.render.render(write_still=True)


# ---------------------------------------------------------------- objetos

def limpiar_objetos(salvo=("sol", "relleno", "suelo", "camara")):
    for o in list(bpy.data.objects):
        if o.name not in salvo:
            bpy.data.objects.remove(o, do_unlink=True)
    for m in list(bpy.data.meshes):
        if m.users == 0:
            bpy.data.meshes.remove(m)


def unir(objs, nombre):
    mallas = [o for o in objs if o.type == "MESH"]
    bpy.ops.object.select_all(action="DESELECT")
    for o in mallas:
        o.select_set(True)
    bpy.context.view_layer.objects.active = mallas[0]
    if len(mallas) > 1:
        bpy.ops.object.join()
    obj = bpy.context.active_object
    obj.name = nombre
    for o in list(bpy.data.objects):
        if o.type == "EMPTY":
            bpy.data.objects.remove(o, do_unlink=True)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    return obj


def kenney(nombre, suave=2):
    """Importa un modelo del pack de Kenney del juego (CC0) como un solo objeto, con materiales mate y
    colores más vivos. `suave`: niveles de subdivisión (los modelos son muy facetados; redondeados
    parecen de juguete)."""
    ruta = os.path.join(KENNEY, nombre + ".glb")
    antes = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=ruta)
    nuevos = [o for o in bpy.data.objects if o not in antes]
    for o in nuevos:
        o.select_set(True)
    # aplicar la jerarquía (los GLB vienen con nodos padre)
    bpy.ops.object.select_all(action="DESELECT")
    for o in nuevos:
        o.select_set(True)
    bpy.context.view_layer.objects.active = [o for o in nuevos if o.type == "MESH"][0]
    bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM")
    obj = unir(nuevos, nombre)
    obj.rotation_mode = "XYZ"      # (los GLB llegan con cuaterniones: así se pueden girar con ángulos)
    paleta_a_colores(obj)
    mate(obj)
    saturar(obj, SATURACION)
    if suave:
        redondear(obj, suave)
    return obj


def lineal(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def paleta_a_colores(obj):
    """Los modelos de Kenney toman el color de una textura-paleta (cada cara, una casilla). Al
    suavizarlos, las caras muestrean casillas vecinas y salen rayas. Aquí el color de cada cara pasa
    a un atributo de color (por esquina) y el material lo usa en vez de la textura."""
    malla = obj.data
    if not malla.uv_layers:
        return
    img = None
    for slot in obj.material_slots:
        for n in (slot.material.node_tree.nodes if slot.material and slot.material.use_nodes else []):
            if n.type == "TEX_IMAGE" and n.image:
                img = n.image
    if not img:
        return
    w, h = img.size
    px = img.pixels[:]             # RGBA, de abajo arriba
    col = malla.color_attributes.new("paleta", "FLOAT_COLOR", "CORNER")
    uv = malla.uv_layers.active.data          # (después de crear el atributo: crearlo mueve los datos)
    for li in range(len(malla.loops)):          # el color de la textura en cada esquina
        u, v = uv[li].uv.x % 1.0, uv[li].uv.y % 1.0
        i = (min(h - 1, int(v * h)) * w + min(w - 1, int(u * w))) * 4
        col.data[li].color = [lineal(c) for c in px[i:i + 3]] + [1.0]
    for slot in obj.material_slots:
        m = slot.material
        if not m or not m.use_nodes:
            continue
        nt = m.node_tree
        bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
        if not bsdf:
            continue
        atr = nt.nodes.new("ShaderNodeAttribute")
        atr.attribute_type = "GEOMETRY"
        atr.attribute_name = "paleta"
        nt.links.new(atr.outputs["Color"], bsdf.inputs["Base Color"])


def redondear(obj, niveles=2):
    """Subdivisión con los bordes algo marcados (no se deshace en una gota) y sombreado suave."""
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.remove_doubles(threshold=0.0005)
    bpy.ops.object.mode_set(mode="OBJECT")
    mod = obj.modifiers.new("suave", "SUBSURF")
    mod.levels = mod.render_levels = niveles
    mod.uv_smooth = "NONE"          # (si no, los colores de la paleta-textura se mezclan)
    bpy.ops.object.shade_smooth()
    return obj


def saturar(obj, factor):
    for slot in obj.material_slots:
        m = slot.material
        if not m or not m.use_nodes:
            continue
        nt = m.node_tree
        bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
        if not bsdf:
            continue
        entrada = bsdf.inputs["Base Color"]
        hsv = nt.nodes.new("ShaderNodeHueSaturation")
        hsv.inputs["Saturation"].default_value = factor
        if entrada.is_linked:
            nt.links.new(entrada.links[0].from_socket, hsv.inputs["Color"])
        else:
            hsv.inputs["Color"].default_value = entrada.default_value
        nt.links.new(hsv.outputs["Color"], entrada)


def mate(obj, rugosidad=0.72):
    for slot in obj.material_slots:
        m = slot.material
        if not m or not m.use_nodes:
            continue
        for n in m.node_tree.nodes:
            if n.type == "TEX_IMAGE":
                n.interpolation = "Closest"   # la paleta-textura: colores planos, sin mezclar
            if n.type == "BSDF_PRINCIPLED":
                n.inputs["Roughness"].default_value = rugosidad
                if "Specular IOR Level" in n.inputs:
                    n.inputs["Specular IOR Level"].default_value = 0.25
                n.inputs["Metallic"].default_value = 0.0


def material(nombre, color, rugosidad=0.7, metal=0.0, emision=None):
    m = bpy.data.materials.get(nombre) or bpy.data.materials.new(nombre)
    m.use_nodes = True
    bsdf = m.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = srgb(color) if isinstance(color, str) else color
    bsdf.inputs["Roughness"].default_value = rugosidad
    bsdf.inputs["Metallic"].default_value = metal
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.3
    if emision:
        bsdf.inputs["Emission Color"].default_value = srgb(emision[0])
        bsdf.inputs["Emission Strength"].default_value = emision[1]
    return m


def asignar(obj, mat):
    obj.data.materials.clear()
    obj.data.materials.append(mat)
    return obj


def colorear(obj, factor=None, tono=None):
    """Multiplica el color de todos los materiales del objeto (p. ej. para lo quemado o asado)."""
    for slot in obj.material_slots:
        m = slot.material.copy()
        slot.material = m
        nt = m.node_tree
        bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
        entrada = bsdf.inputs["Base Color"]
        mix = nt.nodes.new("ShaderNodeMix")
        mix.data_type = "RGBA"
        mix.blend_type = "MULTIPLY"
        mix.inputs["Factor"].default_value = 1.0
        mix.inputs[7].default_value = srgb(tono) if tono else (factor, factor, factor, 1)
        if entrada.is_linked:
            nt.links.new(entrada.links[0].from_socket, mix.inputs[6])
        else:
            mix.inputs[6].default_value = entrada.default_value
        nt.links.new(mix.outputs[2], entrada)


def al_suelo(obj, x=0.0, y=0.0):
    """Centra el objeto en (x, y) y lo apoya en z = 0."""
    bb = [obj.matrix_world @ mathutils.Vector(c) for c in obj.bound_box]
    minx, maxx = min(v.x for v in bb), max(v.x for v in bb)
    miny, maxy = min(v.y for v in bb), max(v.y for v in bb)
    minz = min(v.z for v in bb)
    obj.location += mathutils.Vector((x - (minx + maxx) / 2, y - (miny + maxy) / 2, -minz))
    bpy.context.view_layer.update()
    return obj


def medidas(obj):
    bb = [obj.matrix_world @ mathutils.Vector(c) for c in obj.bound_box]
    return (max(v.x for v in bb) - min(v.x for v in bb), max(v.y for v in bb) - min(v.y for v in bb), max(v.z for v in bb) - min(v.z for v in bb))


def escalar_a(obj, tam):
    """Escala el objeto para que lo más grande de su planta mida `tam`."""
    w, d, _ = medidas(obj)
    f = tam / max(w, d, 1e-6)
    obj.scale = (f, f, f)
    bpy.context.view_layer.update()
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return f


def bisel(obj, ancho=0.02, segmentos=2):
    mod = obj.modifiers.new("bisel", "BEVEL")
    mod.width = ancho
    mod.segments = segmentos
    mod.limit_method = "ANGLE"
    return obj


def caja(nombre, tam, pos=(0, 0, 0), mat=None, biselado=0.03):
    """Un bloque (encimeras, mesas, cajones) con los bordes redondeados."""
    bpy.ops.mesh.primitive_cube_add(size=1, location=pos)
    o = bpy.context.active_object
    o.name = nombre
    o.scale = tam
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if biselado:
        bisel(o, biselado, 3)
    if mat:
        asignar(o, mat)
    return o


def cilindro(nombre, radio, alto, pos=(0, 0, 0), mat=None, lados=32, biselado=0.02):
    bpy.ops.mesh.primitive_cylinder_add(vertices=lados, radius=radio, depth=alto, location=(pos[0], pos[1], pos[2] + alto / 2))
    o = bpy.context.active_object
    o.name = nombre
    if biselado:
        bisel(o, biselado, 3)
    if mat:
        asignar(o, mat)
    bpy.ops.object.shade_smooth()
    return o


def esfera(nombre, radio, pos=(0, 0, 0), mat=None, escala=(1, 1, 1), sub=3):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=radio, location=pos)
    o = bpy.context.active_object
    o.name = nombre
    o.scale = escala
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    bpy.ops.object.shade_smooth()
    if mat:
        asignar(o, mat)
    return o


def duplicar(obj, pos=None, rot=None, escala=None):
    n = obj.copy()
    n.data = obj.data.copy()
    bpy.context.scene.collection.objects.link(n)
    if pos is not None:
        n.location = pos
    if rot is not None:
        n.rotation_euler = rot
    if escala is not None:
        n.scale = escala
    return n


# ---------------------------------------------------------------- encuadre de las estaciones
#
# Las estaciones se dibujan en el juego sobre su rectángulo de config.js (px lógicos del escenario
# de 1920 × 1080), con la cara de arriba y un frente de `alto` px. Para que el sprite encaje
# exactamente, se construye en Blender con esta correspondencia: K unidades por px, y la cámara a
# 70° hace que un punto (x, y, z) se vea en la pantalla en  x/K  y  -(y·sen e + z·cos e)/K.
K = 0.01
MARGEN = 36          # px lógicos de más alrededor del rectángulo (para la sombra); lo sabe sprites.js


class Encuadre:
    """El rectángulo de una estación (px lógicos) y cómo pasar de la pantalla al mundo 3D."""

    def __init__(self, rect, arriba=MARGEN, elevacion=None):
        self.x, self.y, self.w, self.h = rect
        self.e = math.radians(elevacion or CAMARA["estaciones"])
        self.izq, self.arr = self.x - MARGEN, self.y - arriba
        self.ancho, self.alto = self.w + 2 * MARGEN, self.h + arriba + MARGEN
        self.cx, self.cy = self.izq + self.ancho / 2, self.arr + self.alto / 2

    def v(self, yp):
        return -(yp - self.cy) * K

    def X(self, xp):
        return (xp - self.cx) * K

    def Y(self, yp, z=0.0):
        """La y del mundo de un punto que se ve en la fila yp de la pantalla, a la altura z."""
        return (self.v(yp) - z * math.cos(self.e)) / math.sin(self.e)

    def altura(self, px):
        """La altura en el mundo que se ve como `px` de frente."""
        return px * K / math.cos(self.e)

    def bloque(self, nombre, x0, y0, x1, y1, frente, mat, biselado=0.04, base=0.0):
        """Un mueble cuyo rectángulo en pantalla va de (x0, y0) a (x1, y1), con `frente` px de cara
        delantera (como los bloques 2.5D del juego). Devuelve el objeto y la altura de su tapa."""
        H = self.altura(frente)
        yf = self.Y(y1, base)                      # borde de delante, abajo
        yb = self.Y(y0, base + H)                  # borde de atrás, arriba
        o = caja(nombre, ((x1 - x0) * K, abs(yb - yf), H), ((self.X(x0) + self.X(x1)) / 2, (yf + yb) / 2, base + H / 2), mat, biselado)
        return o, base + H

    def en_tapa(self, xp, yp, z):
        """Un punto de la tapa (altura z) que se ve en (xp, yp)."""
        return (self.X(xp), self.Y(yp, z), z)

    def camara(self, escala=2):
        cam = camara(int(self.ancho * escala), int(self.alto * escala), self.ancho * K, (0, 0, 0), elevacion=math.degrees(self.e))
        cam.data.sensor_fit = "HORIZONTAL"
        return cam


def suelo_visible(si=True):
    """El suelo que recoge la sombra (sin él, el sprite sale sin sombra: capas que van encima de otras)."""
    s = bpy.data.objects.get("suelo")
    if s:
        s.hide_render = not si


def encuadre_objeto(tam_px, escala, elevacion, objs, alto=None):
    """Cámara centrada en lo que hay (su caja), con `escala` unidades de ancho."""
    xs, ys, zs = [], [], []
    for o in objs:
        for c in o.bound_box:
            v = o.matrix_world @ mathutils.Vector(c)
            xs.append(v.x); ys.append(v.y); zs.append(v.z)
    centro = ((min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2, (alto if alto is not None else (max(zs) * 0.45)))
    return camara(tam_px[0], tam_px[1], escala, centro, elevacion=elevacion)


def material_nodos(nombre, base, vetas=None, escala_vetas=8.0, rugosidad=0.65, relieve=0.0):
    """Un material con color base y, opcionalmente, vetas/manchas de otro color (ruido)."""
    m = material(nombre, base, rugosidad)
    if not vetas and not relieve:
        return m
    nt = m.node_tree
    bsdf = nt.nodes["Principled BSDF"]
    ruido = nt.nodes.new("ShaderNodeTexNoise")
    ruido.inputs["Scale"].default_value = escala_vetas
    ruido.inputs["Detail"].default_value = 3.0
    if vetas:
        rampa = nt.nodes.new("ShaderNodeValToRGB")
        rampa.color_ramp.elements[0].position = vetas[1]
        rampa.color_ramp.elements[0].color = srgb(base)
        rampa.color_ramp.elements[1].position = vetas[2]
        rampa.color_ramp.elements[1].color = srgb(vetas[0])
        nt.links.new(ruido.outputs["Fac"], rampa.inputs["Fac"])
        nt.links.new(rampa.outputs["Color"], bsdf.inputs["Base Color"])
    if relieve:
        bump = nt.nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = relieve
        nt.links.new(ruido.outputs["Fac"], bump.inputs["Height"])
        nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return m


def tronco(nombre, base, ancho_abajo, fondo_abajo, ancho_arriba, fondo_arriba, alto, mat=None, biselado=0.03):
    """Un tronco de pirámide (campanas, cubos): mitades de ancho y fondo abajo y arriba."""
    x, y, z = base
    v = [(x - ancho_abajo, y - fondo_abajo, z), (x + ancho_abajo, y - fondo_abajo, z), (x + ancho_abajo, y + fondo_abajo, z), (x - ancho_abajo, y + fondo_abajo, z),
         (x - ancho_arriba, y - fondo_arriba, z + alto), (x + ancho_arriba, y - fondo_arriba, z + alto), (x + ancho_arriba, y + fondo_arriba, z + alto), (x - ancho_arriba, y + fondo_arriba, z + alto)]
    caras = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    malla = bpy.data.meshes.new(nombre)
    malla.from_pydata(v, [], caras)
    malla.update()
    o = bpy.data.objects.new(nombre, malla)
    bpy.context.scene.collection.objects.link(o)
    if biselado:
        bisel(o, biselado, 3)
    if mat:
        asignar(o, mat)
    return o


def recolorear(obj, cambio):
    """Cambia colores concretos de un modelo de Kenney (su atributo de color por esquina).
    cambio(h, s, v) -> (h, s, v) o None (sin cambio), con h en grados y s, v de 0 a 1 (sRGB)."""
    import colorsys
    a = obj.data.color_attributes.get("paleta")
    if not a:
        return obj
    def a_srgb(c):
        return c * 12.92 if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055
    for d in a.data:
        r, g, b, al = d.color
        h, s_, v = colorsys.rgb_to_hsv(a_srgb(r), a_srgb(g), a_srgb(b))
        nuevo = cambio(h * 360, s_, v)
        if nuevo:
            nr, ng, nb = colorsys.hsv_to_rgb((nuevo[0] % 360) / 360, max(0, min(1, nuevo[1])), max(0, min(1, nuevo[2])))
            d.color = (lineal(nr), lineal(ng), lineal(nb), al)
    return obj


def ocultar(objs, si=True):
    for o in objs:
        o.hide_render = si
