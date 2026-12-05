# Fábrica de sprites, Circle & Snap: importa el arte ilustrado de producción (los másteres de
# ejemplos/circleandsnap/produccion/originales/) según la receta (receta.json, en esta carpeta).
#
#   python tools/fabrica-sprites/juegos/circleandsnap/importar.py [--solo id1,id2] [--forzar] [--previa]
#
# Por cada salida de la receta: lee su máster (comprueba su sha256: si el máster ha cambiado, se
# para), recorta la celda o el rectángulo, limpia el alfa (normaliza el opaco a 255, quita islas y
# el halo de brillo de fondo sin tocar el suavizado del borde), gira si la receta lo dice, escala
# con alfa premultiplicado y encaja el dibujo con margen transparente en su caja lógica alrededor
# de su apoyo. Lo guarda en WebP en games/circleandsnap/assets/ y escribe:
#   - games/circleandsnap/js/ilustrado.js: la caja, la escala, el tamaño visible y el origen de cada
#     sprite (el juego los dibuja con esos datos; también en Node para las pruebas);
#   - importados.json (esta carpeta): la firma de cada salida y el sha256 del fichero que produjo;
#   - catalogo.json: la procedencia de cada sprite (sin inventar licencias).
# Una salida ya hecha (misma receta, mismo máster y el fichero intacto) no se vuelve a escribir: así
# fabricar dos veces no cambia nada. --forzar lo rehace todo. --previa escribe hojas de revisión
# (sobre crema, turquesa y oscuro) en revision/importacion/. Nunca modifica los másteres.
import hashlib
import io
import json
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")
AQUI = os.path.dirname(os.path.abspath(__file__))
FABRICA = os.path.abspath(os.path.join(AQUI, "..", ".."))
RAIZ = os.path.abspath(os.path.join(FABRICA, "..", ".."))
sys.path.insert(0, os.path.join(FABRICA, "nucleo"))
from procesar import a_webp  # noqa: E402

VERSION = 3                     # (súbela si cambia el resultado de la importación)
MUNDO = (1920, 1080)


def sha256(ruta):
    h = hashlib.sha256()
    with open(ruta, "rb") as f:
        for b in iter(lambda: f.read(1 << 20), b""):
            h.update(b)
    return h.hexdigest()


def leer_receta():
    with open(os.path.join(AQUI, "receta.json"), encoding="utf-8") as f:
        return json.load(f)


# ------------------------------------------------------------------ alfa

def limpiar(rgba, op):
    """Alfa limpio: el opaco (≈253 en los másteres) a 255; fuera las islas y el brillo de fondo.
    op: umbral (alfa de lo sólido), banda (px de borde suave que se conserva alrededor de lo
    sólido), multi (conservar varias piezas), min_area (px: piezas menores son islas), halo (alfa
    por debajo del cual un píxel suelto se borra), suave (sin quitar piezas: vapor, brillos)."""
    a = rgba[..., 3].astype(np.float32)
    a = np.clip(np.round(a * 255.0 / float(op.get("opaco", 253))), 0, 255)
    informe = {}
    if not op.get("suave"):
        solido = a >= op.get("umbral", 128)
        lab, n = ndimage.label(solido, structure=np.ones((3, 3)))
        if n:
            areas = ndimage.sum(solido, lab, range(1, n + 1))
            mayor = areas.max()
            minimo = op.get("min_area", 0) if op.get("multi") else max(op.get("min_area", 0), mayor * op.get("min_frac", 0.02))
            guardar = [i + 1 for i, s in enumerate(areas) if s >= minimo]
            quitadas = [int(s) for s in areas if s < minimo]
            informe["piezas"] = len(guardar)
            if quitadas:
                informe["islas"] = len(quitadas)
                informe["isla_mayor"] = max(quitadas)
            zona = np.isin(lab, guardar)
            if op.get("rellenar"):
                zona = ndimage.binary_fill_holes(zona)
            banda = int(op.get("banda", 3))
            if banda:
                yy, xx = np.mgrid[-banda:banda + 1, -banda:banda + 1]
                zona = ndimage.binary_dilation(zona, structure=(xx * xx + yy * yy) <= banda * banda)
            fuera = (~zona) & (a > 0)
            informe["halo_px"] = int(fuera.sum())
            a[~zona] = 0
    a[a < op.get("halo", 6)] = 0
    out = rgba.copy()
    if op.get("luz"):
        # brillos y destellos: en el máster, su halo es oscuro (pintado sobre negro). Se pasa a luz:
        # el color a su brillo máximo y lo oscuro a transparencia (sin bordes sucios sobre claro).
        rgb = rgba[..., :3].astype(np.float32)
        brillo = np.maximum(rgb.max(axis=2), 1.0)
        out[..., :3] = np.clip(rgb * (255.0 / brillo)[..., None], 0, 255).astype(np.uint8)
        a = a * (brillo / 255.0) ** op.get("luz_gamma", 1.0)
        a[a < op.get("halo", 6)] = 0
    out[..., 3] = a.astype(np.uint8)
    out[a == 0, :3] = 0
    return out, informe


def recorte(rgba):
    ys, xs = np.nonzero(rgba[..., 3] > 0)
    if not len(xs):
        raise SystemExit("recorte vacío")
    return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1


def pre(img):
    return img.convert("RGBa")


def post(img):
    return img.convert("RGBA")


def escalar(img, tam):
    tam = (max(1, int(round(tam[0]))), max(1, int(round(tam[1]))))
    return post(pre(img).resize(tam, Image.LANCZOS))


def girar(img, grados):
    if not grados:
        return img
    return post(pre(img).rotate(grados, resample=Image.BICUBIC, expand=True))


def pies_x(rgba, frac=0.07):
    """x media (px) de lo que toca el suelo: las filas de abajo del dibujo."""
    a = rgba[..., 3] > 128
    ys = np.nonzero(a.any(axis=1))[0]
    y1 = ys.max() + 1
    y0 = max(ys.min(), int(y1 - (y1 - ys.min()) * frac))
    xs = np.nonzero(a[y0:y1])[1]
    return float(xs.mean())


# ------------------------------------------------------------------ másteres y celdas

class Masters:
    def __init__(self, R):
        self.R = R
        self.base = os.path.join(RAIZ, R["origen"])
        self.cache = {}
        self.hashes = {}

    def ruta(self, rel):
        return os.path.join(self.base, rel)

    def comprobar(self, rel):
        if rel not in self.hashes:
            esperado = self.R["masters"].get(rel)
            real = sha256(self.ruta(rel))
            if not esperado:
                raise SystemExit(f"la receta no tiene el sha256 de {rel} (es {real})")
            if real != esperado:
                raise SystemExit(f"el máster {rel} ha cambiado (sha256 {real}, la receta dice {esperado}): revisa sus celdas y actualiza la receta")
            self.hashes[rel] = real
        return self.hashes[rel]

    def imagen(self, rel):
        self.comprobar(rel)
        if rel not in self.cache:
            self.cache[rel] = np.asarray(Image.open(self.ruta(rel)).convert("RGBA")).copy()
        return self.cache[rel]

    def celda(self, s):
        im = self.imagen(s["origen"])
        H, W = im.shape[:2]
        if s.get("rect"):
            x0, y0, x1, y1 = s["rect"]
        else:
            cols, filas = s["rejilla"]
            c, f = s["celda"]
            x0, x1, y0, y1 = W * c // cols, W * (c + 1) // cols, H * f // filas, H * (f + 1) // filas
        return im[y0:y1, x0:x1].copy(), (x0, y0, x1, y1)


def ajuste_fondo(W, H):
    """Cubrir 1920 × 1080 con el máster sin deformarlo: escala única y recorte centrado."""
    k = max(MUNDO[0] / W, MUNDO[1] / H)
    return k, (W * k - MUNDO[0]) / 2, (H * k - MUNDO[1]) / 2


# ------------------------------------------------------------------ tipos de salida

def hacer_fondo(M, s):
    im = M.imagen(s["origen"])[..., :3].astype(np.float32)
    for p in s.get("parches", []):
        placa = M.imagen(p["origen"])[..., :3].astype(np.float32)
        mascara = Image.new("L", (im.shape[1], im.shape[0]), 0)
        ImageDraw.Draw(mascara).rectangle(p["rect"], fill=255)
        if p.get("pluma"):
            mascara = mascara.filter(ImageFilter.GaussianBlur(p["pluma"]))
        m = np.asarray(mascara).astype(np.float32)[..., None] / 255.0
        im = im * (1 - m) + placa * m
    img = Image.fromarray(np.clip(np.round(im), 0, 255).astype(np.uint8), "RGB")
    k, ox, oy = ajuste_fondo(img.width, img.height)
    g = img.resize((int(round(img.width * k)), int(round(img.height * k))), Image.LANCZOS)
    x0, y0 = int(round(ox)), int(round(oy))
    g = g.crop((x0, y0, x0 + MUNDO[0], y0 + MUNDO[1]))
    meta = {"tipo": "fondo", "tam": list(MUNDO), "escala_master": round(k, 6), "desplazamiento": [x0, y0]}
    return g, meta, {}


def hacer_capa(M, s):
    """Un trozo de una placa registrada con el fondo (p. ej. la nevera abierta), en su sitio del
    mundo, con el borde fundido para que no se note el corte."""
    im = M.imagen(s["origen"])
    H, W = im.shape[:2]
    k, ox, oy = ajuste_fondo(W, H)
    x0, y0, x1, y1 = s["rect"]
    trozo = Image.fromarray(im[y0:y1, x0:x1].copy(), "RGBA")
    pl = s.get("pluma", 0)
    if pl:
        m = Image.new("L", trozo.size, 0)
        ImageDraw.Draw(m).rectangle([pl, pl, trozo.width - 1 - pl, trozo.height - 1 - pl], fill=255)
        m = m.filter(ImageFilter.GaussianBlur(pl / 2))
        trozo.putalpha(m)
    wx0, wy0 = x0 * k - ox, y0 * k - oy
    out = escalar(trozo, ((x1 - x0) * k, (y1 - y0) * k))
    meta = {"tipo": "capa", "x": round(wx0, 2), "y": round(wy0, 2), "ancho": out.width, "alto": out.height, "tam": [out.width, out.height]}
    return out, meta, {}


def preparar(M, s):
    rgba, rect = M.celda(s)
    limpio, inf = limpiar(rgba, s.get("limpieza", {}))
    x0, y0, x1, y1 = recorte(limpio)
    img = Image.fromarray(limpio[y0:y1, x0:x1], "RGBA")
    if s.get("espejo"):
        img = img.transpose(Image.FLIP_LEFT_RIGHT)
    if s.get("giro"):
        img = girar(img, s["giro"])
        bx = recorte(np.asarray(img))
        img = img.crop(bx)
    inf["recorte_master"] = [int(rect[0] + x0), int(rect[1] + y0), int(rect[0] + x1), int(rect[1] + y1)]
    return img, inf


def hacer_sprite(M, s, hechas):
    """Un dibujo con su apoyo: abajo (base) o en el centro. Medida en px del mundo: alto, ancho o
    «caber» [ancho, alto]; o la misma escala que otra salida («como»: sus poses). escala: px del
    sprite por px del mundo. La caja lleva margen transparente."""
    img, inf = preparar(M, s)
    w, h = img.size
    if s.get("como"):
        base = hechas[s["como"]]
        f = base["mundo_por_px"]
    elif "alto" in s:
        f = s["alto"] / h
    elif "ancho" in s:
        f = s["ancho"] / w
    elif "caber" in s:
        f = min(s["caber"][0] / w, s["caber"][1] / h)
    else:
        raise SystemExit(f"{s['id']}: falta la medida (alto, ancho, caber o como)")
    e = s.get("escala", 2)
    wv, hv = w * f, h * f
    ancla = s.get("ancla", "base")
    if ancla == "centro":
        ax, ay = -wv / 2, -hv / 2
    elif ancla == "arriba":                         # (cuelga de su apoyo)
        ax, ay = -wv / 2, 0
    else:
        ax, ay = -wv / 2, -hv
        if s.get("como") and s.get("alinear") == "pies":
            # la pose pisa donde pisa el dibujo principal
            ax = hechas[s["como"]]["pies"] - pies_x(np.asarray(img)) * f
    m = s.get("margen", 6)
    cx0, cy0 = int(np.floor(ax - m)), int(np.floor(ay - m))
    cx1, cy1 = int(np.ceil(ax + wv + m)), int(np.ceil(ay + hv + m))
    lienzo = Image.new("RGBA", ((cx1 - cx0) * e, (cy1 - cy0) * e), (0, 0, 0, 0))
    arte = escalar(img, (wv * e, hv * e))
    lienzo.alpha_composite(arte, (int(round((ax - cx0) * e)), int(round((ay - cy0) * e))))
    meta = {"tipo": "sprite", "caja": [cx0, cy0, cx1, cy1], "escala": e, "tam": list(lienzo.size),
            "visible": [round(wv, 1), round(hv, 1)], "ancla": ancla}
    extra = {"mundo_por_px": f}
    if ancla == "base" and not s.get("como"):
        extra["pies"] = -wv / 2 + pies_x(np.asarray(img)) * f
    if s.get("nueve"):
        meta["nueve"] = nueve(np.asarray(lienzo))
    return lienzo, meta, {**extra, "informe": inf}


def nueve(rgba):
    """Bordes de un marco (px del sprite) para estirarlo por nueve trozos: hasta dónde llega el
    marco por cada lado, midiendo en el centro de cada borde."""
    a = rgba[..., 3] > 128
    H, W = a.shape
    fila, col = a[H // 2], a[:, W // 2]

    def grosor(v):
        idx = np.nonzero(v)[0]
        if not len(idx):
            return 0, 0
        ini = idx[0]
        j = ini
        while j < len(v) and v[j]:
            j += 1
        fin = idx[-1]
        k = fin
        while k >= 0 and v[k]:
            k -= 1
        return int(j), int(len(v) - 1 - k)
    izq, der = grosor(fila)
    arr, aba = grosor(col)
    return [izq, arr, der, aba]


TIPOS = {"fondo": hacer_fondo, "capa": hacer_capa}


# ------------------------------------------------------------------ salida

def destino_de(J, s):
    return os.path.join(RAIZ, J["assets"], s["id"] + ".png")


def firma(s, M):
    datos = json.dumps(s, sort_keys=True, ensure_ascii=False) + "|" + "|".join(M.comprobar(o) for o in origenes(s)) + f"|v{VERSION}"
    return hashlib.sha256(datos.encode("utf-8")).hexdigest()[:16]


def origenes(s):
    return [s["origen"]] + [p["origen"] for p in s.get("parches", [])]


def escribir_js(R, meta):
    ruta = os.path.join(RAIZ, R["metadatos"])
    sprites = {k: {kk: vv for kk, vv in v.items() if kk not in ("informe",)} for k, v in sorted(meta.items())}
    cuerpo = json.dumps(sprites, ensure_ascii=False, indent=1, sort_keys=True)
    texto = (
        "// Circle & Snap: los datos del arte ilustrado (GENERADO por tools/fabrica-sprites/juegos/circleandsnap/\n"
        "// importar.py desde su receta.json: no lo edites a mano). Para cada sprite: su caja alrededor del\n"
        "// apoyo (px del mundo), su escala (px del sprite por px del mundo), lo que mide lo visible y de\n"
        "// qué máster sale. Lo usan pintor.js (para dibujarlos), escenarios.js (la silueta de cada objeto\n"
        "// en el perfil ilustrado) y las pruebas.\n"
        "(function (raiz, fabrica) {\n"
        "  if (typeof module === \"object\" && module.exports) module.exports = fabrica();\n"
        "  else raiz.CSIlustrado = fabrica();\n"
        "})(typeof self !== \"undefined\" ? self : this, function () {\n"
        "  \"use strict\";\n"
        f"  const SPRITES = {cuerpo};\n"
        "  return { version: " + str(VERSION) + ", SPRITES, dato: (id) => SPRITES[id] || null };\n"
        "});\n"
    )
    with open(ruta, "w", encoding="utf-8", newline="\n") as f:
        f.write(texto)


def main():
    args = sys.argv[1:]
    solo = set(args[args.index("--solo") + 1].split(",")) if "--solo" in args else None
    forzar = "--forzar" in args
    previa = "--previa" in args
    R = leer_receta()
    with open(os.path.join(FABRICA, "juegos", R["juego"], "juego.json"), encoding="utf-8") as f:
        J = json.load(f)
    M = Masters(R)
    ruta_reg = os.path.join(AQUI, "importados.json")
    reg = json.load(open(ruta_reg, encoding="utf-8")) if os.path.exists(ruta_reg) else {}
    meta, hechas, escritos, catalogo = {}, {}, 0, []
    ids = [s["id"] for s in R["salidas"]]
    if len(ids) != len(set(ids)):
        raise SystemExit("la receta repite ids")
    for s in R["salidas"]:
        fz = firma(s, M)
        destino = destino_de(J, s)
        webp = destino[:-4] + ".webp"
        anterior = reg.get(s["id"])
        intacto = anterior and anterior.get("firma") == fz and os.path.exists(webp) and sha256(webp) == anterior.get("sha256")
        quiere = (solo is None or s["id"] in solo) and (forzar or not intacto)
        # (las poses necesitan los datos de su dibujo principal: se recalculan siempre, sin escribir)
        if intacto and not quiere and not previa and "extra" in anterior:
            meta[s["id"]] = anterior["meta"]
            hechas[s["id"]] = anterior["extra"]
        else:
            fn = TIPOS.get(s["tipo"], None)
            img, m, extra = fn(M, s) if fn else hacer_sprite(M, s, hechas)
            hechas[s["id"]] = {k: v for k, v in extra.items() if k != "informe"}
            m["origen"] = s["origen"].replace("\\", "/")
            if s.get("celda") is not None:
                m["celda"] = s["celda"]
            if s.get("rect"):
                m["rect"] = s["rect"]
            meta[s["id"]] = m
            if previa:
                PREVIAS.setdefault(s["origen"], []).append((s["id"], img))
            if quiere:
                os.makedirs(os.path.dirname(destino), exist_ok=True)
                if os.path.exists(webp):
                    os.remove(webp)
                img.save(destino)
                a_webp(destino, s.get("calidad", 88 if s["tipo"] in ("fondo",) else 90))
                reg[s["id"]] = {"firma": fz, "sha256": sha256(webp), "meta": m, "extra": hechas[s["id"]]}
                escritos += 1
                inf = extra.get("informe", {})
                nota = ", ".join(f"{k} {v}" for k, v in inf.items() if k != "recorte_master")
                print(f"  ✓ {s['id']} {img.size[0]}×{img.size[1]}" + (f" ({nota})" if nota else ""))
            elif anterior:
                reg[s["id"]]["extra"] = hechas[s["id"]]
        catalogo.append({"id": s["id"], "ruta": s["id"] + ".png", "tam": meta[s["id"]]["tam"], "categoria": s["id"].split("/")[0],
                         "fuente": "ilustrado", "licencia": R["licencia"], "procedencia": R["procedencia"],
                         "origen": R["origen"] + "/" + s["origen"], "sha256_master": M.comprobar(s["origen"]), "notas": s.get("notas", "")})
    for viejo in [k for k in reg if k not in ids]:
        del reg[viejo]
    with open(ruta_reg, "w", encoding="utf-8", newline="\n") as f:
        json.dump(reg, f, ensure_ascii=False, indent=1, sort_keys=True)
        f.write("\n")
    escribir_js(R, meta)
    # catálogo: lo procedural (dibujo2d.py) y lo importado
    cat_ruta = os.path.join(AQUI, "catalogo.json")
    viejo = json.load(open(cat_ruta, encoding="utf-8")) if os.path.exists(cat_ruta) else []
    propios = {c["id"] for c in catalogo}
    nuevo = [c for c in viejo if c.get("fuente") != "ilustrado" and c["id"] not in propios] + catalogo
    with open(cat_ruta, "w", encoding="utf-8", newline="\n") as f:
        json.dump(nuevo, f, ensure_ascii=False, indent=1)
    if previa:
        hojas_previas(R)
    print(f"{escritos} sprites ilustrados escritos, {len(R['salidas']) - escritos} sin cambios")


# ------------------------------------------------------------------ hojas de revisión

PREVIAS = {}


def hojas_previas(R):
    carpeta = os.path.join(AQUI, "revision", "importacion")
    os.makedirs(carpeta, exist_ok=True)
    fondos = [(255, 243, 220), (63, 182, 176), (42, 36, 32)]
    for origen, lista in PREVIAS.items():
        lista = [(i, im) for i, im in lista if im.mode == "RGBA"]
        if not lista:
            continue
        celda = 260
        hoja = Image.new("RGB", (celda * 3, celda * len(lista)), (255, 255, 255))
        d = ImageDraw.Draw(hoja)
        for fila, (ident, im) in enumerate(lista):
            k = min((celda - 20) / im.width, (celda - 34) / im.height, 1.0)
            peq = escalar(im, (im.width * k, im.height * k))
            for col, color in enumerate(fondos):
                x, y = col * celda, fila * celda
                hoja.paste(color, (x, y, x + celda, y + celda))
                hoja.paste(peq, (x + (celda - peq.width) // 2, y + 24 + (celda - 24 - peq.height) // 2), peq)
                d.text((x + 6, y + 4), ident.split("/")[-1], fill=(255, 255, 255) if col == 2 else (40, 30, 20))
        nombre = os.path.splitext(os.path.basename(origen))[0]
        hoja.save(os.path.join(carpeta, nombre + ".jpg"), quality=85)


if __name__ == "__main__":
    main()
