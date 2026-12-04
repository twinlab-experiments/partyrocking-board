# Starship Arena, fábrica de sprites: las naves de juguete (vista desde arriba, el frente hacia
# arriba). Dos familias (interceptor y tanque), cada una del color de su jugador: cian (1) y
# naranja (2). Siluetas distintas, cabinas grandes, alas robustas y propulsores visibles.
import estilo as E
from registro import recurso
from vista import D, brillo, cenital, losa, ovalo, tubo

COLORES = {"cian": ("#2fc8f5", "#1c7fb8"), "naranja": ("#ffa64a", "#d46a1e")}
LADO = 512
Z = 0.32                  # lo que flota sobre la mesa (la sombra queda desplazada)


def _comunes():
    return {
        "blanco": E.material("blanco_nave", "#f3f6ff", 0.45),
        "cabina": E.material("cabina", "#1f2e5c", 0.12, emision=("#2a4a9a", 0.4)),
        "metal": E.material("metal_nave", "#8d97ad", 0.35, 0.6),
    }


def interceptor(color):
    """Flecha compacta: alas en delta, cabina de burbuja, dos motores."""
    principal, oscuro = COLORES[color]
    M = _comunes()
    c1, c2 = E.material("casco_" + color, principal, 0.42), E.material("casco2_" + color, oscuro, 0.5)
    ala = [(0, 0.98), (0.2, 0.42), (0.9, -0.38), (0.9, -0.6), (0.3, -0.5), (0.22, -0.74), (-0.22, -0.74), (-0.3, -0.5), (-0.9, -0.6), (-0.9, -0.38), (-0.2, 0.42)]
    losa("alas", ala, 0.12, c1, Z, bisel=0.05)
    losa("filo", [(x * 0.98, y * 0.98 - 0.02) for x, y in [(0.9, -0.38), (0.9, -0.6), (0.62, -0.56), (0.66, -0.36)]], 0.05, M["blanco"], Z + 0.12, bisel=0.02)
    losa("filo2", [(-x * 0.98, y * 0.98 - 0.02) for x, y in [(0.9, -0.38), (0.9, -0.6), (0.62, -0.56), (0.66, -0.36)]], 0.05, M["blanco"], Z + 0.12, bisel=0.02)
    ovalo("fuselaje", (0, 0.0, Z + 0.12), (0.27, 0.88, 0.18), M["blanco"])
    ovalo("lomo", (0, -0.25, Z + 0.2), (0.16, 0.45, 0.14), c2)
    ovalo("cabina", (0, 0.3, Z + 0.24), (0.16, 0.3, 0.13), M["cabina"])
    for s in (-1, 1):
        tubo("motor", 0.11, 0.42, (s * 0.34, -0.58, Z + 0.16), M["metal"])
        tubo("tobera", 0.08, 0.06, (s * 0.34, -0.8, Z + 0.16), brillo("tobera_" + color, "#dff8ff" if color == "cian" else "#fff0d8", 3.0))
        losa("punta_ala", [(s * 0.78, -0.4), (s * 0.92, -0.42), (s * 0.92, -0.62), (s * 0.78, -0.6)], 0.06, c2, Z + 0.12, bisel=0.02)
    cenital(LADO, ocupa=0.78)


def tanque(color):
    """Nave robusta y ancha: casco hexagonal, cápsulas laterales y una gran cabina; tres motores."""
    principal, oscuro = COLORES[color]
    M = _comunes()
    c1, c2 = E.material("casco_" + color, principal, 0.42), E.material("casco2_" + color, oscuro, 0.5)
    casco = [(0, 0.8), (0.55, 0.55), (0.62, -0.45), (0.3, -0.72), (-0.3, -0.72), (-0.62, -0.45), (-0.55, 0.55)]
    losa("casco", casco, 0.2, c1, Z, bisel=0.08)
    losa("placa", [(x * 0.62, y * 0.62 + 0.02) for x, y in casco], 0.06, M["blanco"], Z + 0.2, bisel=0.03)
    for s in (-1, 1):
        ovalo("capsula", (s * 0.78, -0.08, Z + 0.12), (0.18, 0.62, 0.16), c2)
        ovalo("luz", (s * 0.78, 0.5, Z + 0.18), (0.07, 0.07, 0.05), brillo("luz_" + color, "#ffffff", 2.0))
    ovalo("cabina", (0, 0.18, Z + 0.3), (0.24, 0.3, 0.16), M["cabina"])
    for x in (-0.28, 0, 0.28):
        tubo("motor", 0.1, 0.24, (x, -0.78, Z + 0.12), M["metal"])
        tubo("tobera", 0.075, 0.05, (x, -0.92, Z + 0.12), brillo("tobera_" + color, "#dff8ff" if color == "cian" else "#fff0d8", 3.0))
    cenital(LADO, ocupa=0.78)


for _c in COLORES:
    recurso(f"naves/interceptor-{_c}", f"ships/interceptor-{_c}.png", (LADO, LADO), "procedural", categoria="naves",
            notas=f"interceptor {_c}: flecha compacta, cabina de burbuja, dos motores")(lambda c=_c: interceptor(c))
    recurso(f"naves/tanque-{_c}", f"ships/tanque-{_c}.png", (LADO, LADO), "procedural", categoria="naves",
            notas=f"tanque espacial {_c}: casco hexagonal, cápsulas laterales, tres motores")(lambda c=_c: tanque(c))
_ = D
