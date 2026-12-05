# Circle & Snap: hojas de calibración del perfil ilustrado (revision/superposicion-<destino>.jpg).
# Sobre cada fondo ilustrado pinta los objetos repartidos con una semilla (sus sprites, a su escala,
# con su silueta para el círculo), los sitios (cruces), las zonas de toque de los props (cian), la
# zona de los guías y la de los botones (rojo), y en pequeño el reparto con otras cinco semillas.
#
#   node tools/fabrica-sprites/juegos/circleandsnap/superponer.js > salida/circleandsnap/superponer.json
#   python tools/fabrica-sprites/juegos/circleandsnap/superponer.py salida/circleandsnap/superponer.json
import json
import os
import sys

from PIL import Image, ImageDraw

AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.abspath(os.path.join(AQUI, "..", "..", "..", ".."))
ASSETS = os.path.join(RAIZ, "games", "circleandsnap", "assets")
CACHE = {}


def sprite(fig):
    if fig not in CACHE:
        ruta = os.path.join(ASSETS, fig + ".webp")
        CACHE[fig] = Image.open(ruta).convert("RGBA") if os.path.exists(ruta) else None
    return CACHE[fig]


def escena(D, dest, reparto, marcas=True):
    d = D["destinos"][dest]
    im = Image.open(os.path.join(ASSETS, d["fondo"] + ".webp")).convert("RGBA")
    capa = Image.new("RGBA", im.size, (0, 0, 0, 0))
    g = ImageDraw.Draw(capa)
    for o in sorted(reparto, key=lambda o: o["y"]):
        m = D["sprites"].get(o["fig"])
        img = sprite(o["fig"])
        if m and img:
            x0, y0, x1, y1 = m["caja"]
            k = o["escala"]
            w, h = int(round((x1 - x0) * k)), int(round((y1 - y0) * k))
            peq = img.resize((max(1, w), max(1, h)), Image.LANCZOS)
            im.alpha_composite(peq, (int(round(o["x"] + x0 * k)), int(round(o["y"] + y0 * k))))
        if marcas:
            f = o["forma"]
            g.ellipse([f["x"] - f["rx"], f["y"] - f["ry"], f["x"] + f["rx"], f["y"] + f["ry"]], outline=(255, 40, 160, 230) if o["objetivo"] else (160, 160, 160, 230), width=3)
            g.text((f["x"] - 20, f["y"] - f["ry"] - 14), o["palabra"], fill=(255, 255, 255, 255))
    if marcas:
        for s in d["sitios"]:
            g.line([s["x"] - 12, s["y"], s["x"] + 12, s["y"]], fill=(255, 255, 0, 255), width=3)
            g.line([s["x"], s["y"] - 12, s["x"], s["y"] + 12], fill=(255, 255, 0, 255), width=3)
            g.text((s["x"] + 8, s["y"] + 4), s["tipo"], fill=(255, 255, 0, 255))
        for p in d["props"]:
            if "r" in p:
                g.ellipse([p["x"] - p["r"], p["y"] - p["r"], p["x"] + p["r"], p["y"] + p["r"]], outline=(0, 230, 255, 255), width=3)
            elif "ancho" in p:
                g.rectangle([p["x"], p["y"], p["x"] + p["ancho"], p["y"] + p["alto"]], outline=(0, 230, 255, 255), width=3)
            if "x" in p:
                g.text((p["x"] + 4, p["y"] + 4), p["id"], fill=(0, 230, 255, 255))
        for z, col in (("guias", (255, 60, 60, 255)), ("botones", (255, 60, 60, 255))):
            Z = D["zonas"][z]
            g.rectangle([Z["x0"], Z["y0"], Z["x1"], Z["y1"]], outline=col, width=4)
    im.alpha_composite(capa)
    return im.convert("RGB")


def main():
    D = json.load(open(sys.argv[1], encoding="utf-8"))
    carpeta = os.path.join(AQUI, "revision")
    for dest, d in D["destinos"].items():
        grande = escena(D, dest, d["repartos"][0])
        # las otras semillas, en pequeño debajo
        peq = [escena(D, dest, r, marcas=True).resize((384, 216), Image.LANCZOS) for r in d["repartos"][1:]]
        hoja = Image.new("RGB", (1920, 1080 + 216), (30, 24, 20))
        hoja.paste(grande, (0, 0))
        for i, p in enumerate(peq):
            hoja.paste(p, (i * 384, 1080))
        hoja.save(os.path.join(carpeta, f"superposicion-{dest}.jpg"), quality=80)
        print("revision/superposicion-" + dest + ".jpg")


if __name__ == "__main__":
    main()
