# Fábrica de sprites: el motor 2d (sin Blender). Pinta con Pillow las figuras planas que describe
# un juego (Circle & Snap: games/circleandsnap/js/arte.js), las mismas que pinta el juego en Canvas
# cuando falta el sprite. Solo arte 2D plano de dibujos animados: no fuerza Blender ni sombras.
#
#   python nucleo/dibujo2d.py <juego> [--solo id1,id2 | --categoria cat]
#
# Lee salida/<juego>/figuras.json (lo escribe juegos/<juego>/exportar.js), pinta cada figura con
# supermuestreo («supermuestreo» en juego.json: 4 = cada px se pinta en 4 × 4 y se reduce, para
# bordes suaves) y deja los PNG en la carpeta de sprites del juego. Escribe salida/<juego>/
# generados.txt (para pasarlos a WebP) y juegos/<juego>/catalogo.json (fuente y licencia).
#
# Si el juego tiene una receta de arte importado («receta» en juego.json; Circle & Snap: el arte
# ilustrado de producción), las salidas que la receta marca con «reemplaza» (p. ej. fondos/kitchen)
# son suyas: aquí no se pintan ni se sobrescriben, y el catálogo conserva lo que no es procedural.
#
# Figura plana: {id, ruta, caja [x0, y0, x1, y1], escala, opaca, notas, formas}; cada forma es
# {pts, fill, borde, bw, alfa, vol, difuso} (polígono con contorno; fill: color o degradado lineal o
# radial; vol: media luna de sombra y brillo; difuso: px de desenfoque) o {pts, linea, color, ancho,
# cerrado, alfa}. Los fondos opacos llevan un grano suave de pintura. Necesita numpy.
import json
import os
import sys

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import juego as JG  # noqa: E402
from registro import LICENCIAS  # noqa: E402


def color(hexa, alfa=1.0):
    h = hexa.lstrip("#")
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), int(round(255 * alfa)))


def es_simple(s):
    """Una forma que se pinta directamente (sin capa propia)."""
    return s.get("linea") or (s.get("alfa", 1) >= 0.999 and isinstance(s.get("fill"), (str, type(None))) and not s.get("vol") and not s.get("difuso"))


def puntos(s, tr):
    return [tr(s["pts"][i], s["pts"][i + 1]) for i in range(0, len(s["pts"]), 2)]


def linea(dib, s, pts, k):
    w = max(1, int(round(s["ancho"] * k)))
    col = color(s["color"])
    if s.get("cerrado"):
        pts = pts + [pts[0]]
    dib.line(pts, fill=col, width=w, joint="curve")
    if not s.get("cerrado"):                       # extremos redondos
        for (x, y) in (pts[0], pts[-1]):
            dib.ellipse([x - w / 2, y - w / 2, x + w / 2, y + w / 2], fill=col)


def contorno(dib, s, pts, k):
    if s.get("borde") and s.get("bw"):
        w = max(1, int(round(s["bw"] * k)))
        dib.line(pts + [pts[0], pts[1]], fill=color(s["borde"]), width=w, joint="curve")


def degradado(f, tam, origen, k, x0, y0):
    """Imagen RGBA del degradado (lineal o radial) en el recuadro de la capa."""
    W, H = tam
    xs = (np.arange(W) + origen[0]) / k + x0
    ys = (np.arange(H) + origen[1]) / k + y0
    X, Y = np.meshgrid(xs, ys)
    if f["t"] == "radial":
        t = np.hypot(X - f["x"], Y - f["y"]) / max(1e-6, f["r"])
    else:
        dx, dy = f["x1"] - f["x0"], f["y1"] - f["y0"]
        t = ((X - f["x0"]) * dx + (Y - f["y0"]) * dy) / max(1e-6, dx * dx + dy * dy)
    t = np.clip(t, 0, 1)
    pos = [p[0] for p in f["paradas"]]
    cols = np.array([color(p[1]) for p in f["paradas"]], dtype=np.float32)
    out = np.stack([np.interp(t, pos, cols[:, c]) for c in range(4)], axis=-1)
    return Image.fromarray(out.astype(np.uint8), "RGBA")


def capa(grande, s, tr, k, x0, y0):
    """Una forma con capa propia: degradado, volumen, difuminado o semitransparencia."""
    W, H = grande.size
    xs, ys = s["pts"][0::2], s["pts"][1::2]
    m = (s.get("ancho") or s.get("bw") or 0) / 2 + 2 + (s.get("difuso") or 0) * 3
    bx0, by0 = int(max(0, (min(xs) - m - x0) * k)), int(max(0, (min(ys) - m - y0) * k))
    bx1, by1 = int(min(W, (max(xs) + m - x0) * k + 1)), int(min(H, (max(ys) + m - y0) * k + 1))
    if bx1 <= bx0 or by1 <= by0:
        return
    tam = (bx1 - bx0, by1 - by0)
    local = lambda x, y: (tr(x, y)[0] - bx0, tr(x, y)[1] - by0)  # noqa: E731
    pts = puntos(s, local)
    c = Image.new("RGBA", tam, (0, 0, 0, 0))
    dib = ImageDraw.Draw(c)
    if s.get("linea"):
        linea(dib, s, pts, k)
    else:
        mascara = Image.new("L", tam, 0)
        ImageDraw.Draw(mascara).polygon(pts, fill=255)
        f = s.get("fill")
        if f:
            relleno = Image.new("RGBA", tam, color(f)) if isinstance(f, str) else degradado(f, tam, (bx0, by0), k, x0, y0)
            c.paste(relleno, (0, 0), mascara)
        v = s.get("vol")
        if v:
            d = v["d"] * k
            for (dx, dy, col, a) in ((-0.8 * d, -d, v["sombra"], 0.6), (0.45 * d, 0.5 * d, v["luz"], 0.45)):
                movida = Image.new("L", tam, 0)
                ImageDraw.Draw(movida).polygon([(x + dx, y + dy) for (x, y) in pts], fill=255)
                luna = ImageChops.subtract(mascara, movida).point(lambda q, a=a: int(q * a))
                c.paste(Image.new("RGBA", tam, color(col)), (0, 0), luna)
        contorno(dib, s, pts, k)
    if s.get("difuso"):
        c = c.filter(ImageFilter.GaussianBlur(s["difuso"] * k))
    if s.get("alfa", 1) < 0.999:
        c.putalpha(c.getchannel("A").point(lambda q: int(q * s["alfa"])))
    grande.alpha_composite(c, (bx0, by0))


def pintar(fig, S):
    x0, y0, x1, y1 = fig["caja"]
    k = fig["escala"] * S
    W, H = int(round((x1 - x0) * fig["escala"])), int(round((y1 - y0) * fig["escala"]))
    grande = Image.new("RGBA", (W * S, H * S), (0, 0, 0, 0))
    dib = ImageDraw.Draw(grande)
    tr = lambda x, y: ((x - x0) * k, (y - y0) * k)  # noqa: E731
    for s in fig["formas"]:
        if es_simple(s):
            pts = puntos(s, tr)
            if s.get("linea"):
                linea(dib, s, pts, k)
            else:
                if s.get("fill"):
                    dib.polygon(pts, fill=color(s["fill"]))
                contorno(dib, s, pts, k)
        else:
            capa(grande, s, tr, k, x0, y0)
    im = grande.resize((W, H), Image.LANCZOS)
    if fig.get("opaca"):
        # grano suave de pintura en los fondos
        a = np.asarray(im).astype(np.int16)
        ruido = np.random.default_rng(7).normal(0, 3.2, a.shape[:2])[..., None]
        a[..., :3] = np.clip(a[..., :3] + ruido, 0, 255)
        im = Image.fromarray(a.astype(np.uint8), "RGBA").convert("RGB")
    return im


def main():
    if len(sys.argv) < 2:
        raise SystemExit("uso: dibujo2d.py <juego> [--solo id1,id2 | --categoria cat]")
    J = JG.cargar(sys.argv[1])
    args = sys.argv[2:]
    solo = set(args[args.index("--solo") + 1].split(",")) if "--solo" in args else None
    cat = args[args.index("--categoria") + 1] if "--categoria" in args else None
    with open(os.path.join(J["salida"], "figuras.json"), encoding="utf-8") as f:
        figuras = json.load(f)
    S = int(J.get("supermuestreo", 4))
    reservados = set()
    if J.get("receta"):
        with open(os.path.join(J["dir"], J["receta"]), encoding="utf-8") as f:
            reservados = {s["id"] for s in json.load(f)["salidas"] if s.get("reemplaza")}
    generados, catalogo = [], []
    for fig in figuras:
        if fig["id"] in reservados:
            continue                       # (lo pone la receta: ver juegos/<juego>/importar.py)
        catalogo.append({"id": fig["id"], "ruta": fig["ruta"], "tam": [int(round((fig["caja"][2] - fig["caja"][0]) * fig["escala"])), int(round((fig["caja"][3] - fig["caja"][1]) * fig["escala"]))],
                         "categoria": fig["id"].split("/")[0], "fuente": "procedural", "licencia": LICENCIAS["procedural"], "notas": fig.get("notas", "")})
        if solo and fig["id"] not in solo:
            continue
        if cat and fig["id"].split("/")[0] != cat:
            continue
        destino = os.path.join(J["assets_abs"], fig["ruta"])
        os.makedirs(os.path.dirname(destino), exist_ok=True)
        # (los fondos, mayores, con supermuestreo ×3: el resultado es igual de suave a 1920 × 1080)
        im = pintar(fig, 3 if fig.get("opaca") else S)
        viejo = destino[:-4] + ".webp"
        if os.path.exists(viejo):
            os.remove(viejo)
        im.save(destino)
        generados.append(destino)
        print(f"  ✓ {fig['ruta']} {im.size[0]}×{im.size[1]}")
    with open(os.path.join(J["salida"], "generados.txt"), "w", encoding="utf-8") as f:
        f.write("\n".join(generados))
    ruta_cat = os.path.join(J["dir"], "catalogo.json")
    if os.path.exists(ruta_cat):
        with open(ruta_cat, encoding="utf-8") as f:
            propios = {c["id"] for c in catalogo}
            catalogo += [c for c in json.load(f) if c.get("fuente") != "procedural" and c["id"] not in propios]
    with open(ruta_cat, "w", encoding="utf-8") as f:
        json.dump(catalogo, f, ensure_ascii=False, indent=1)
    print(f"{len(generados)} sprites generados")


if __name__ == "__main__":
    main()
