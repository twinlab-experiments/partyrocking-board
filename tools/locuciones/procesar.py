# Locuciones: da a cada frase el tono de su guía, quita los silencios de los extremos, iguala el
# volumen y la deja en el juego (games/circleandsnap/assets/voces/<id>.wav) con su manifest.json.
#   python tools/locuciones/procesar.py <frases.json> <carpeta con los WAV de generar.ps1>
#
# El tono sube remuestreando (más agudo y más rápido; generar.ps1 ya habla más despacio para
# compensar): bluey ×1,22 y bingo ×1,40, dos voces distintas a partir de la misma. Son voces del
# sistema, no imitan a nadie: las definitivas pueden ser grabaciones autorizadas con el mismo id.
import json
import os
import sys
import wave

import numpy as np

TONO = {"bluey": 1.22, "bingo": 1.40}
RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
DESTINO = os.path.join(RAIZ, "games", "circleandsnap", "assets", "voces")


def leer(ruta):
    with wave.open(ruta, "rb") as w:
        n, fr = w.getnframes(), w.getframerate()
        datos = np.frombuffer(w.readframes(n), dtype=np.int16).astype(np.float32) / 32768
    return datos, fr


def escribir(ruta, datos, fr):
    with wave.open(ruta, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(fr)
        w.writeframes((np.clip(datos, -1, 1) * 32767).astype(np.int16).tobytes())


def procesar(datos, fr, tono):
    # tono: remuestreo lineal (sube el tono y acelera)
    n = int(len(datos) / tono)
    x = np.linspace(0, len(datos) - 1, n)
    datos = np.interp(x, np.arange(len(datos)), datos)
    # sin silencios largos en los extremos (deja 60 ms)
    fuerte = np.where(np.abs(datos) > 0.02)[0]
    if len(fuerte):
        m = int(0.06 * fr)
        datos = datos[max(0, fuerte[0] - m): min(len(datos), fuerte[-1] + m)]
    # volumen igualado (pico a 0,85) y entradas y salidas suaves (10 ms)
    pico = np.max(np.abs(datos)) or 1
    datos = datos * (0.85 / pico)
    r = int(0.01 * fr)
    datos[:r] *= np.linspace(0, 1, r); datos[-r:] *= np.linspace(1, 0, r)
    return datos


def main():
    frases, carpeta = sys.argv[1], sys.argv[2]
    with open(frases, encoding="utf-8") as f:
        lista = json.load(f)
    os.makedirs(DESTINO, exist_ok=True)
    hechas = []
    for fr_ in lista:
        origen = os.path.join(carpeta, fr_["id"] + ".wav")
        if not os.path.exists(origen):
            print("  ✗ falta", fr_["id"]); continue
        datos, fr = leer(origen)
        escribir(os.path.join(DESTINO, fr_["id"] + ".wav"), procesar(datos, fr, TONO.get(fr_["quien"], 1.2)), fr)
        hechas.append(fr_["id"])
    with open(os.path.join(DESTINO, "manifest.json"), "w", encoding="utf-8") as f:
        json.dump(sorted(hechas), f, indent=1)
    print(f"{len(hechas)} locuciones en {os.path.relpath(DESTINO, RAIZ)}")


if __name__ == "__main__":
    main()
