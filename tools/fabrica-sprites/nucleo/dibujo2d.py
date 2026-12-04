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
# Figura plana: {id, ruta, caja [x0, y0, x1, y1], escala, opaca, notas, formas}; cada forma es
# {pts, fill, borde, bw, alfa} (polígono con contorno) o {pts, linea, color, ancho, cerrado, alfa}.
import json
import os
import sys

from PIL import Image, ImageDraw

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import juego as JG  # noqa: E402
from registro import LICENCIAS  # noqa: E402


def color(hexa, alfa=1.0):
    h = hexa.lstrip("#")
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), int(round(255 * alfa)))


def pintar_forma(dib, s, tr, k):
    """Pinta una forma opaca en `dib` (ImageDraw); tr: (x, y) del mundo → px del lienzo grande."""
    pts = [tr(s["pts"][i], s["pts"][i + 1]) for i in range(0, len(s["pts"]), 2)]
    if s.get("linea"):
        w = max(1, int(round(s["ancho"] * k)))
        col = color(s["color"])
        if s.get("cerrado"):
            pts = pts + [pts[0]]
        dib.line(pts, fill=col, width=w, joint="curve")
        if not s.get("cerrado"):                       # extremos redondos
            for (x, y) in (pts[0], pts[-1]):
                dib.ellipse([x - w / 2, y - w / 2, x + w / 2, y + w / 2], fill=col)
        return
    if s.get("fill"):
        dib.polygon(pts, fill=color(s["fill"]))
    if s.get("borde") and s.get("bw"):
        w = max(1, int(round(s["bw"] * k)))
        col = color(s["borde"])
        dib.line(pts + [pts[0], pts[1]], fill=col, width=w, joint="curve")


def pintar(fig, S):
    x0, y0, x1, y1 = fig["caja"]
    k = fig["escala"] * S
    W, H = int(round((x1 - x0) * fig["escala"])), int(round((y1 - y0) * fig["escala"]))
    grande = Image.new("RGBA", (W * S, H * S), (0, 0, 0, 0))
    dib = ImageDraw.Draw(grande)
    tr = lambda x, y: ((x - x0) * k, (y - y0) * k)  # noqa: E731
    for s in fig["formas"]:
        if s.get("alfa", 1) >= 0.999:
            pintar_forma(dib, s, tr, k)
            continue
        # semitransparente: en su propia capa (solo su recuadro), y se compone encima
        xs, ys = s["pts"][0::2], s["pts"][1::2]
        m = (s.get("ancho") or s.get("bw") or 0) / 2 + 2
        bx0, by0 = int(max(0, (min(xs) - m - x0) * k)), int(max(0, (min(ys) - m - y0) * k))
        bx1, by1 = int(min(W * S, (max(xs) + m - x0) * k + 1)), int(min(H * S, (max(ys) + m - y0) * k + 1))
        if bx1 <= bx0 or by1 <= by0:
            continue
        capa = Image.new("RGBA", (bx1 - bx0, by1 - by0), (0, 0, 0, 0))
        pintar_forma(ImageDraw.Draw(capa), s, lambda x, y: (tr(x, y)[0] - bx0, tr(x, y)[1] - by0), k)
        a = capa.getchannel("A").point(lambda v: int(v * s["alfa"]))
        capa.putalpha(a)
        grande.alpha_composite(capa, (bx0, by0))
    im = grande.resize((W, H), Image.LANCZOS)
    if fig.get("opaca"):
        fondo = Image.new("RGBA", im.size, color(fig["formas"][0].get("fill") or "#ffffff"))
        fondo.alpha_composite(im)
        im = fondo.convert("RGB")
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
    generados, catalogo = [], []
    for fig in figuras:
        catalogo.append({"id": fig["id"], "ruta": fig["ruta"], "tam": [int(round((fig["caja"][2] - fig["caja"][0]) * fig["escala"])), int(round((fig["caja"][3] - fig["caja"][1]) * fig["escala"]))],
                         "categoria": fig["id"].split("/")[0], "fuente": "procedural", "licencia": LICENCIAS["procedural"], "notas": fig.get("notas", "")})
        if solo and fig["id"] not in solo:
            continue
        if cat and fig["id"].split("/")[0] != cat:
            continue
        destino = os.path.join(J["assets_abs"], fig["ruta"])
        os.makedirs(os.path.dirname(destino), exist_ok=True)
        # (los fondos, mayores, con menos supermuestreo: el resultado es igual de suave a 1920 × 1080)
        im = pintar(fig, 2 if fig.get("opaca") else S)
        viejo = destino[:-4] + ".webp"
        if os.path.exists(viejo):
            os.remove(viejo)
        im.save(destino)
        generados.append(destino)
        print(f"  ✓ {fig['ruta']} {im.size[0]}×{im.size[1]}")
    with open(os.path.join(J["salida"], "generados.txt"), "w", encoding="utf-8") as f:
        f.write("\n".join(generados))
    with open(os.path.join(J["dir"], "catalogo.json"), "w", encoding="utf-8") as f:
        json.dump(catalogo, f, ensure_ascii=False, indent=1)
    print(f"{len(generados)} sprites generados")


if __name__ == "__main__":
    main()
