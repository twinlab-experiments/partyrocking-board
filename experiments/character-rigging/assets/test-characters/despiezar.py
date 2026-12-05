# Las piezas sueltas de los cachorros cuyos sprites llegan como los del juego (cuerpo.webp con las
# piernas pintadas, cabeza, oreja, brazo y cola en games/circleandsnap/assets/personajes/<id>/), y su
# paquete articulado del motor (nivel 3), con el mismo rig «bípedo» que los cachorros A y B.
# Escribe en la carpeta de sus sprites, SOLO si no están (son tuyas: edítalas y vuelve a pasarlo):
#   - torso.webp: el cuerpo sin las piernas (su borde de abajo se mide columna a columna);
#   - pierna.webp: la pierna izquierda con su pie; lo que tapa el torso (el muslo hasta la cadera) se
#     completa con los colores de la propia pierna, para que no se vea un hueco al girarla;
#   - pierna-d.webp: la derecha (de entrada, la izquierda en espejo);
#   - brazo-senalar.webp: el brazo con la pata abierta, con las almohadillas a la vista, que el
#     motor pone en el brazo que señala (variante «señalar» de la parte brazo).
# Y games/circleandsnap/personajes/<id>/manifest.json, con las cajas medidas de las imágenes que haya.
#   python experiments/character-rigging/assets/test-characters/despiezar.py [--rehacer] [--comprobar]
# --rehacer vuelve a sacar las piezas (sobrescribe las editadas); --comprobar despieza también
# cachorro-a y lo compara con su torso pintado por pintar.py.
import json
import os
import sys

from PIL import Image, ImageDraw

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.abspath(os.path.join(AQUI, "..", "..", "..", ".."))
JUEGO = os.path.join(RAIZ, "games", "circleandsnap")
SPRITES = os.path.join(JUEGO, "assets", "personajes")

ESC = 2                              # px por unidad (los sprites del juego se pintan a escala 2)
CUERPO = (-67, -172, 67, 14)         # caja del cuerpo en el espacio del juego (los pies en y = 0)
CADERA = -52                         # y de la cadera (el pivote del torso)
PIERNA = (-44, -12)                  # x de la pierna izquierda (rectángulo redondeado de y -58 a 0)
PIE = (-54, -16, -6, 8)              # caja del pie izquierdo (elipse): x0, y0, x1, y1
CAJA_PIERNA = (-32, -12, 28, 66)     # la pieza, alrededor de su pivote (la cadera izquierda, -28 / -52)
PIV_PIERNA = (-28, CADERA)

# Los cachorros nuevos: el hueco que ocupan está en js/guias.js (PAQUETES); el carácter, aquí.
NUEVOS = {
    "cachorro-c": {"nombre": "Cachorro azul", "alto": 330, "plantilla": "cachorro-a",
                   "caracter": {"energia": 1.25, "tempo": 1.1, "rebote": 1.3, "ternura": 0, "notas": "enérgico y curioso: propone los retos"}},
    "cachorro-d": {"nombre": "Cachorro naranja", "alto": 270, "plantilla": "cachorro-b",
                   "caracter": {"energia": 0.9, "tempo": 1, "rebote": 1.1, "ternura": 1, "notas": "tierno y espontáneo: ayuda y celebra"}},
}


def px(x, y):
    return round((x - CUERPO[0]) * ESC), round((y - CUERPO[1]) * ESC)


def en_pierna(x, margen=2.5):
    """¿La columna x (en unidades) pasa por alguna pierna (con su contorno)?"""
    ax = abs(x)
    return -PIERNA[1] - margen <= ax <= -PIERNA[0] + margen


def dentro_pierna(x, margen=3.5):
    """¿La columna x pasa por el relleno de una pierna (lejos de su contorno)?"""
    ax = abs(x)
    return -PIERNA[1] + margen <= ax <= -PIERNA[0] - margen


def borde_torso(cuerpo):
    """y (px) del borde de abajo del torso en cada columna. Fuera de las piernas, el último píxel
    opaco por encima de los pies; sobre el relleno de una pierna, donde acaba su color subiendo
    (ahí empieza el contorno del torso, que va por encima); en los contornos de la pierna, interpolado."""
    src = cuerpo.load()
    w, _ = cuerpo.size
    tope = px(0, PIE[1])[1]                         # por encima de los pies
    ref = px(0, -24)[1]                             # una fila con pierna y sin torso ni pie
    dist = lambda p, q: sum(abs(p[i] - q[i]) for i in range(3))
    medido = {}
    for c in range(w):
        x = c / ESC + CUERPO[0]
        if dentro_pierna(x):
            relleno = src[c, ref]
            y = ref
            while y > 0 and src[c, y - 1][3] > 200 and dist(src[c, y - 1], relleno) < 40:
                y -= 1
            medido[c] = y - 1
            continue
        if en_pierna(x):
            continue
        ys = [y for y in range(tope) if src[c, y][3] > 8]
        if ys:
            medido[c] = max(ys)
    cols = sorted(medido)
    borde = []
    for c in range(w):
        if c in medido:
            borde.append(medido[c])
            continue
        izq = max((k for k in cols if k < c), default=None)
        der = min((k for k in cols if k > c), default=None)
        if izq is None or der is None:
            borde.append(-1)
            continue
        t = (c - izq) / (der - izq)
        borde.append(round(medido[izq] + (medido[der] - medido[izq]) * t))
    return borde


def torso_de(cuerpo):
    borde = borde_torso(cuerpo)
    w, h = cuerpo.size
    t = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    src, dst = cuerpo.load(), t.load()
    for c in range(w):
        for y in range(0, max(-1, borde[c]) + 1):
            dst[c, y] = src[c, y]
    alto = max(borde) + 3
    t = t.crop((0, 0, w, alto))
    y1 = (alto / ESC + CUERPO[1]) - CADERA
    caja = [CUERPO[0], CUERPO[1] - CADERA, CUERPO[2], round(y1)]
    # (el lienzo se ajusta a la caja redondeada para que la escala sea exacta)
    t = t.crop((0, 0, w, round((caja[3] - caja[1]) * ESC)))
    return t, caja, borde


def pierna_de(cuerpo, borde):
    """La pierna izquierda entera: lo visible del sprite y, debajo del torso, completada."""
    src = cuerpo.load()
    x0, x1 = PIERNA
    c0, c1 = px(x0 - 2.5, 0)[0], px(x1 + 2.5, 0)[0]
    # una fila limpia: por debajo del punto más bajo del torso sobre la pierna, encima del pie
    corte = max(borde[c] for c in range(c0, c1 + 1)) + 6
    tope_pie = px(0, PIE[1])[1] - 4
    assert corte < tope_pie, "no queda pierna a la vista para tomar sus colores"
    oscuro = [src[c, corte] for c in range(c0, c1 + 1) if src[c, corte][3] > 200]
    linea = min(oscuro, key=lambda p: sum(p[:3]))
    w, h = cuerpo.size
    # (el ancho de verdad de la pierna, con su contorno, medido en esa fila)
    llenas = [c for c in range(c0, c1 + 1) if src[c, corte][3] > 128]
    i0, i1 = min(llenas), max(llenas)
    bw = round(3.6 * ESC)
    r = (i1 - i0 + 1) / 2
    caja_px = [(i0, px(0, -58)[1] - round(r - 16 * ESC)), (i1, px(0, 0)[1])]
    # lo tapado (de la cadera a la fila limpia): cada columna con el color que tiene en esa fila
    # (así conserva sus sombras), dentro del rectángulo redondeado de la pierna y con su contorno
    forma = Image.new("L", (w, h), 0)
    ImageDraw.Draw(forma).rounded_rectangle(caja_px, radius=r, fill=255)
    p = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    pl, fl = p.load(), forma.load()
    for c in range(c0, c1 + 1):
        for y in range(0, corte):
            if fl[c, y]:
                pl[c, y] = src[c, corte]
    aro = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    ImageDraw.Draw(aro).rounded_rectangle(caja_px, radius=r, outline=linea, width=bw)
    arriba = Image.new("L", (w, h), 0)
    ImageDraw.Draw(arriba).rectangle([0, 0, w, corte - 1], fill=255)
    aro.putalpha(Image.composite(aro.getchannel("A"), Image.new("L", (w, h), 0), arriba))
    p.alpha_composite(aro)
    # de la fila limpia hacia abajo, la pierna y el pie tal como están en el sprite
    pl = p.load()
    for c in range(px(PIE[0] - 1, 0)[0], px(PIE[2] + 1, 0)[0] + 1):
        for y in range(corte, h):
            if src[c, y][3] > 0:
                pl[c, y] = src[c, y]
    # recorte alrededor del pivote
    caja = CAJA_PIERNA
    a = px(PIV_PIERNA[0] + caja[0], PIV_PIERNA[1] + caja[1])
    b = px(PIV_PIERNA[0] + caja[2], PIV_PIERNA[1] + caja[3])
    lienzo = Image.new("RGBA", (b[0] - a[0], b[1] - a[1]), (0, 0, 0, 0))
    lienzo.alpha_composite(p.crop((a[0], a[1], min(b[0], w), min(b[1], h))), (0, 0))
    return lienzo, list(caja)


def a_webp(im, ruta):
    os.makedirs(os.path.dirname(ruta), exist_ok=True)
    im.save(ruta, "WEBP", lossless=True, quality=100, method=6)


def iou(a, b):
    aa, bb = a.getchannel("A"), b.getchannel("A")
    w, h = min(aa.width, bb.width), min(aa.height, bb.height)
    pa, pb = aa.load(), bb.load()
    i = u = 0
    for y in range(h):
        for x in range(w):
            sa, sb = pa[x, y] > 128, pb[x, y] > 128
            i += sa and sb
            u += sa or sb
    return i / max(1, u), aa.size, bb.size


def comprobar():
    cuerpo = Image.open(os.path.join(SPRITES, "cachorro-a", "cuerpo.webp")).convert("RGBA")
    t, caja, borde = torso_de(cuerpo)
    p, _ = pierna_de(cuerpo, borde)
    ref = os.path.join(JUEGO, "personajes", "cachorro-a", "partes")
    rt = Image.open(os.path.join(ref, "torso.webp")).convert("RGBA")
    rp = Image.open(os.path.join(ref, "pierna.webp")).convert("RGBA")
    m = json.load(open(os.path.join(JUEGO, "personajes", "cachorro-a", "manifest.json"), encoding="utf-8"))
    print("  cachorro-a torso: IoU %.3f %s %s caja %s (pintada %s)" % (*iou(t, rt), caja, m["partes"]["torso"]["caja"]))
    print("  cachorro-a pierna: IoU %.3f %s %s" % iou(p, rp))


def pata_abierta(brazo):
    """El brazo con la pata abierta (tres dedos y almohadillas): el mismo brazo hasta la muñeca."""
    src = brazo.convert("RGBA")
    W, H = src.width + 16, src.height + 16                 # (los dedos asoman: 8 px a cada lado, 16 abajo)
    out = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    a = src.load()
    cx = W // 2
    # muñeca: la línea oscura que separa el brazo de la pata
    oscura = lambda p: p[3] > 200 and sum(p[:3]) < sum(a[src.width // 2, 60][:3]) * 0.75
    muneca = next(y for y in range(src.height // 2, src.height) if oscura(a[src.width // 2, y]))
    out.alpha_composite(src.crop((0, 0, src.width, muneca + 3)), (8, 0))
    linea = a[src.width // 2, muneca]
    pata = a[src.width // 2, muneca + 12]
    # dibujado a 4× y reducido (bordes suaves)
    K = 4
    big = Image.new("RGBA", (W * K, H * K), (0, 0, 0, 0))
    d = ImageDraw.Draw(big)
    bw = 7 * K
    r0 = (src.width // 2 - 12) * K                         # la palma, algo más ancha que la pata cerrada
    py = (muneca + 34) * K
    dedos = [(cx * K + dx * K, py + dy * K) for dx, dy in ((-21, 26), (0, 33), (21, 26))]
    rd = 12 * K
    formas = [("e", cx * K - r0, py - r0 * 0.95, cx * K + r0, py + r0 * 0.95)] + [("e", x - rd, y - rd, x + rd, y + rd) for x, y in dedos]
    for _, x0, y0, x1, y1 in formas:                       # contorno de todo junto...
        d.ellipse([x0 - bw / 2, y0 - bw / 2, x1 + bw / 2, y1 + bw / 2], fill=linea)
    for _, x0, y0, x1, y1 in formas:                       # ...y el relleno encima (una sola silueta)
        d.ellipse([x0 + bw / 2, y0 + bw / 2, x1 - bw / 2, y1 - bw / 2], fill=pata)
    # almohadillas
    rosa = (244, 160, 178, 255)
    d.ellipse([cx * K - 15 * K, py - 6 * K, cx * K + 15 * K, py + 15 * K], fill=rosa)
    for x, y in dedos:
        d.ellipse([x - 5 * K, y - 4 * K, x + 5 * K, y + 6 * K], fill=rosa)
    capa = big.resize((W, H), Image.LANCZOS)
    # (la pata va debajo del brazo: el puño del brazo tapa su parte de arriba)
    final = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    final.alpha_composite(capa)
    final.alpha_composite(out.crop((0, 0, W, muneca + 3)), (0, 0))
    return final


def caja_de(im, x0, y0):
    """La caja (unidades) de una imagen a escala ESC con su esquina de arriba a la izquierda en x0, y0."""
    return [x0, y0, round(x0 + im.width / ESC), round(y0 + im.height / ESC)]


def main():
    rehacer = "--rehacer" in sys.argv
    if "--comprobar" in sys.argv:
        comprobar()
    for pid, d in NUEVOS.items():
        sp = os.path.join(SPRITES, pid)
        ruta = lambda n: os.path.join(sp, n + ".webp")
        cuerpo = Image.open(ruta("cuerpo")).convert("RGBA")
        assert cuerpo.size == (round((CUERPO[2] - CUERPO[0]) * ESC), round((CUERPO[3] - CUERPO[1]) * ESC)), f"{pid}: el cuerpo no mide lo de los cachorros"
        nuevas = []
        if rehacer or not all(os.path.exists(ruta(n)) for n in ("torso", "pierna", "pierna-d")):
            torso, _, borde = torso_de(cuerpo)
            pierna, _ = pierna_de(cuerpo, borde)
            for n, im in (("torso", torso), ("pierna", pierna), ("pierna-d", pierna.transpose(Image.FLIP_LEFT_RIGHT))):
                if rehacer or not os.path.exists(ruta(n)):
                    a_webp(im, ruta(n)); nuevas.append(n)
        if rehacer or not os.path.exists(ruta("brazo-senalar")):
            a_webp(pata_abierta(Image.open(ruta("brazo"))), ruta("brazo-senalar")); nuevas.append("brazo-senalar")
        im = {n: Image.open(ruta(n)) for n in ("torso", "pierna", "pierna-d", "cabeza", "oreja", "brazo", "brazo-senalar", "cola")}
        # el rig y las cajas, los de su plantilla; las cajas de lo nuevo, medidas de sus imágenes
        m = json.load(open(os.path.join(JUEGO, "personajes", d["plantilla"], "manifest.json"), encoding="utf-8"))
        img = lambda n: f"../../assets/personajes/{pid}/{n}.webp"
        cp = CAJA_PIERNA
        partes = {
            "torso": {"imagen": img("torso"), "caja": caja_de(im["torso"], CUERPO[0], CUERPO[1] - CADERA)},
            "pierna": {"imagen": img("pierna"), "caja": caja_de(im["pierna"], cp[0], cp[1])},
            # (la derecha, en espejo de la caja de la izquierda: su pivote es la cadera derecha)
            "piernaD": {"imagen": img("pierna-d"), "caja": caja_de(im["pierna-d"], -cp[2], cp[1])},
        }
        for p in ("cabeza", "oreja", "brazo", "cola"):
            caja = m["partes"][p]["caja"]
            if im[p].size != (round((caja[2] - caja[0]) * ESC), round((caja[3] - caja[1]) * ESC)):
                caja = [caja[0], round(caja[3] - im[p].height / ESC), caja[2], caja[3]]   # (cabezas con lazo: más altas)
            partes[p] = {"imagen": img(p), "caja": caja}
        cb = partes["brazo"]["caja"]
        partes["brazo"]["variantes"] = {"señalar": {"imagen": img("brazo-senalar"), "caja": caja_de(im["brazo-senalar"], cb[0] - 4, cb[1])}}
        rig = json.loads(json.dumps(m["rig"]))
        for h in rig["huesos"]:
            if h["id"] == "piernaD":
                h["parte"] = "piernaD"
                h.pop("espejo", None)
            if h["id"] == "brazoI":
                h["z"] = 6                                 # (los dos brazos delante del cuerpo, bajo la cabeza)
        nuevo = {
            "formato": 1, "id": pid, "nombre": d["nombre"], "alto": d["alto"], "apoyo": [0.5, 1],
            "derechos": {"tipo": "propio", "titular": "PartyRocking Board",
                         "alcance": "arte original del proyecto, dibujado por su autor (guías de Circle & Snap)"},
            "caracter": d["caracter"],
            "partes": partes,
            "rig": rig,
            "cara": m["cara"],
        }
        dest = os.path.join(JUEGO, "personajes", pid, "manifest.json")
        os.makedirs(os.path.dirname(dest), exist_ok=True)
        with open(dest, "w", encoding="utf-8", newline="\n") as f:
            json.dump(nuevo, f, ensure_ascii=False, indent=1)
            f.write("\n")
        print(f"  ✓ {pid}: {'nuevas: ' + ', '.join(nuevas) if nuevas else 'piezas ya hechas (no se tocan)'}; manifest")


if __name__ == "__main__":
    main()
