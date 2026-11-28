# Fábrica de sprites: procesado con Pillow.
#
#   python nucleo/procesar.py <juego> sombras <ficheros…>          limpia la sombra de los recién generados
#   python nucleo/procesar.py <juego> webp <ficheros…>             PNG → WebP (y borra el PNG)
#   python nucleo/procesar.py <juego> revisar                       revisa los sprites del juego
#   python nucleo/procesar.py <juego> hoja <carpeta> <salida.png> [columnas]   hoja de contacto
#
# La revisión comprueba, para cada sprite del juego: que tiene transparencia y algo visible, que
# lo visible no toca el borde (no está recortado), que no está casi vacío, y que las variantes de
# una misma cosa miden lo mismo (con las excepciones de «revision» en su juego.json). Devuelve un
# código de error si algo falla.
import json
import io as _io
import os
import sys

from PIL import Image, ImageDraw, ImageFont

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import juego as JG  # noqa: E402

RAIZ = JG.RAIZ
J = None              # el juego (lo pone el principio de __main__)
ASSETS = None
REV = {}


def fuente(tam=14):
    for f in ("arial.ttf", "DejaVuSans.ttf", "segoeui.ttf"):
        try:
            return ImageFont.truetype(f, tam)
        except OSError:
            continue
    return ImageFont.load_default()


def hoja(rutas, salida, columnas=8, celda=200, titulo=None):
    """Hoja de contacto: cada sprite sobre fondo claro (arriba) y oscuro (abajo), con su nombre."""
    filas = (len(rutas) + columnas - 1) // columnas
    alto_titulo = 40 if titulo else 0
    ancho = columnas * celda
    img = Image.new("RGB", (ancho, alto_titulo + filas * celda * 2 + filas * 4), "#ffffff")
    d = ImageDraw.Draw(img)
    f = fuente(13)
    if titulo:
        d.text((12, 10), titulo, fill="#3b2f2a", font=fuente(20))
    for k, ruta in enumerate(rutas):
        c, r = k % columnas, k // columnas
        x0, y0 = c * celda, alto_titulo + r * (celda * 2 + 4)
        for j, fondo in enumerate(("#f3ede4", "#2e2a28")):
            y = y0 + j * celda
            d.rectangle([x0, y, x0 + celda - 1, y + celda - 1], fill=fondo, outline="#d0c4b4")
            try:
                s = Image.open(ruta).convert("RGBA")
            except Exception:
                d.text((x0 + 8, y + 8), "ERROR", fill="red", font=f)
                continue
            s.thumbnail((celda - 30, celda - 30))
            img.paste(s, (x0 + (celda - s.width) // 2, y + (celda - 22 - s.height) // 2 + 4), s)
            if j == 0:
                nombre = os.path.relpath(ruta, ASSETS) if ruta.startswith(ASSETS) else os.path.basename(ruta)
                d.text((x0 + 6, y + celda - 18), nombre.replace("\\", "/")[-30:], fill="#3b2f2a", font=f)
    os.makedirs(os.path.dirname(os.path.abspath(salida)), exist_ok=True)
    img.save(salida)
    return salida


def limpiar_sombra(ruta, umbral=32, ganancia=1.25):
    """La sombra que recoge el suelo invisible (píxeles negros semitransparentes) trae también un
    velo muy tenue en toda la imagen (lo que el objeto tapa del cielo). Se quita lo más tenue y se
    deja la sombra de contacto. No toca el objeto (sus píxeles no son negros)."""
    im = Image.open(ruta).convert("RGBA")
    r, g, b, a = im.split()
    oscuro = Image.eval(Image.merge("RGB", (r, g, b)).convert("L"), lambda v: 255 if v < 24 else 0)
    nueva = a.point(lambda v: v if v >= 250 else max(0, min(255, int((v - umbral) * ganancia))))
    a = Image.composite(nueva, a, oscuro)
    Image.merge("RGBA", (r, g, b, a)).save(ruta, optimize=True)


def limpiar_todo(carpeta):
    n = 0
    for base, _, fs in os.walk(carpeta):
        for f in fs:
            if f.endswith(".png"):
                limpiar_sombra(os.path.join(base, f)); n += 1     # (solo PNG recién generados)
    print(f"sombras limpias en {n} sprites")


def revisar_png(ruta):
    """Problemas de un sprite (lista vacía si está bien)."""
    p = []
    try:
        im = Image.open(ruta)
        im.load()
    except Exception as e:
        return [f"no se puede abrir: {e}"]
    opaca = any(f"/{c}/" in ruta.replace("\\", "/") for c in REV.get("opacos", []))
    if im.mode != "RGBA" and not opaca:
        p.append(f"modo {im.mode} (debe ser RGBA)")
    im = im.convert("RGBA")
    a = im.getchannel("A")
    lo, hi = a.getextrema()
    if lo == 255 and not opaca:
        p.append("sin transparencia")
    if hi < 40:
        p.append("vacío")
    caja = a.point(lambda v: 255 if v > 24 else 0).getbbox()
    if caja:
        w, h = im.size
        x0, y0, x1, y1 = caja
        rel = ruta.replace("\\", "/")
        libre = any(f"/{c}/" in rel or rel.startswith(c + "/") for c in REV.get("borde_libre", []))
        if not libre and (x0 <= 0 or y0 <= 0 or x1 >= w or y1 >= h):
            # ¿lo que toca el borde es el objeto o solo una sombra tenue? (negro y poco opaco)
            borde = [(x, 0) for x in range(w)] + [(x, h - 1) for x in range(w)] + [(0, y) for y in range(h)] + [(w - 1, y) for y in range(h)]
            objeto = [q for q in borde if im.getpixel(q)[3] > 24 and (max(im.getpixel(q)[:3]) > 40 or im.getpixel(q)[3] > 110)]
            if objeto:
                p.append(f"lo visible toca el borde {caja} en {im.size} (¿recortado?)")
        visible = sum(1 for v in a.getdata() if v > 24) / (w * h)
        # (p. ej. las capas que comparten lienzo ocupan poco: «poco_visible» en juego.json)
        minimo = next((v for c, v in REV.get("poco_visible", {}).items() if f"/{c}/" in rel or rel.startswith(c + "/")), 0.02)
        if visible < minimo:
            p.append(f"casi vacío ({visible:.1%})")
    return p


def es_sprite(f):
    return f.endswith(".png") or f.endswith(".webp")


def a_webp(ruta, calidad=90):
    """El PNG recién generado → WebP (con pérdida, calidad 90: no se distingue y ocupa ~7 veces
    menos; la transparencia se guarda sin pérdida). Borra el PNG."""
    im = Image.open(ruta).convert("RGBA")
    destino = ruta[:-4] + ".webp"
    im.save(destino, "WEBP", quality=calidad, method=6, alpha_quality=100)
    os.remove(ruta)
    return destino


def revisar():
    malos = 0
    tamanos = {}
    total = 0
    for base, _, ficheros in os.walk(ASSETS):
        for f in sorted(ficheros):
            if not es_sprite(f):
                continue
            if f.endswith(".png") and os.path.exists(os.path.join(base, f[:-4] + ".webp")):
                print(f"  ✗ {f} está dos veces (PNG y WebP)")
                malos += 1
            total += 1
            ruta = os.path.join(base, f)
            rel = os.path.relpath(ruta, ASSETS).replace("\\", "/")
            for prob in revisar_png(ruta):
                print(f"  ✗ {rel}: {prob}")
                malos += 1
            if REV.get("variantes_iguales") and rel.startswith(REV["variantes_iguales"] + "/"):
                ing = f.rsplit(".", 1)[0].split("-")[0]
                tamanos.setdefault(ing, set()).add(Image.open(ruta).size)
    for ing, ts in tamanos.items():
        if len(ts) > 1:
            print(f"  ✗ las variantes de {ing} tienen tamaños distintos: {sorted(ts)}")
            malos += 1
    print(f"revisados {total} sprites: {'todo bien' if not malos else str(malos) + ' problemas'}")
    return malos


if __name__ == "__main__":
    if len(sys.argv) < 3:
        raise SystemExit("uso: procesar.py <juego> sombras|webp|revisar|hoja …")
    J = JG.cargar(sys.argv[1])
    ASSETS, REV = J["assets_abs"], J["revision"]
    sys.argv = sys.argv[1:]          # (lo demás, como antes: orden y argumentos)
    orden = sys.argv[1]
    if orden == "hoja":
        carpeta, salida = sys.argv[2], sys.argv[3]
        columnas = int(sys.argv[4]) if len(sys.argv) > 4 else 8
        rutas = []
        for base, _, fs in os.walk(carpeta):
            rutas += [os.path.join(base, f) for f in sorted(fs) if es_sprite(f)]
        print(hoja(sorted(rutas), salida, columnas, titulo=os.path.relpath(carpeta, RAIZ) if carpeta.startswith(RAIZ) else carpeta))
    elif orden == "webp":
        n = 0
        for r_ in [x.strip() for x in sys.argv[2:] if x.strip()]:
            if r_.endswith(".png") and os.path.exists(r_):
                a_webp(r_); n += 1
        print(f"{n} sprites a WebP")
    elif orden == "sombras":
        # (una sola vez por imagen recién generada: limpiar otra vez debilitaría la sombra)
        for r_ in [x.strip() for x in sys.argv[2:] if x.strip()]:
            if os.path.isdir(r_):
                limpiar_todo(r_)
            else:
                limpiar_sombra(r_)
    else:
        sys.exit(1 if revisar() else 0)
