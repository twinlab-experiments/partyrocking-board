# Tiny Rescue, fábrica de sprites: la vista lateral y el encuadre en el mundo del juego.
#
# El mundo del juego es 2D, visto de lado (x a la derecha, y hacia abajo, en unidades del mundo:
# 1600 × 1000). Cada cosa se modela en Blender con su PUNTO DE APOYO en el origen (el centro de la
# base de una pieza, los pies de un tini, la puerta de una casa) y el suelo en z = 0:
#   x del mundo → x de Blender (× K),  arriba (−y del mundo) → z de Blender (× K)
# La cámara es ortográfica, casi de frente (unos grados desde arriba: se ve un poco la parte de
# arriba, como en la imagen de referencia), mirando hacia +y.
#
# lienzo(x0, y0, x1, y1): el trozo del mundo (relativo al apoyo, en unidades del mundo) que entra
# en la imagen, a 2 px por unidad. El juego la dibuja en (apoyo.x + x0, apoyo.y + y0) con tamaño
# (x1 − x0) × (y1 − y0): así cae exactamente donde el dibujo por código.
import math

import estilo as E

K = 0.01                 # unidades de Blender por unidad del mundo
PX = 2                   # px del fichero por unidad del mundo


def tam(x0, y0, x1, y1):
    return (round((x1 - x0) * PX), round((y1 - y0) * PX))


def lienzo(x0, y0, x1, y1, elevacion=None, sombra=True):
    """Cámara ortográfica que encuadra exactamente ese trozo del mundo (relativo al apoyo)."""
    E.suelo_visible(sombra)
    e = math.radians(elevacion if elevacion is not None else E.CAMARA["elevacion"])
    w, h = tam(x0, y0, x1, y1)
    cx = (x0 + x1) / 2 * K
    cy = -(y0 + y1) / 2 * K          # (en la pantalla, hacia arriba)
    # el centro del lienzo cae en el punto (cx, 0, z) que se ve a la altura cy: v = z·cos(e)
    cam = E.camara(w, h, (x1 - x0) * K, centro=(cx, 0, cy / math.cos(e)), elevacion=math.degrees(e))
    cam.data.sensor_fit = "HORIZONTAL"
    return cam


def reflejado(montar):
    """La misma escena con el modelo reflejado (mirando a la izquierda): la cámara y la luz no
    cambian, así que la luz sigue viniendo de arriba a la izquierda (reflejar la imagen en el juego
    la cambiaría de lado)."""
    def montar_reflejado():
        montar()
        objs = [o for o in E.bpy.data.objects if o.type == "MESH" and o.name != "suelo"]
        # (primero se aplica el giro y la escala de cada pieza: reflejar antes de girar la deformaría)
        E.bpy.ops.object.select_all(action="DESELECT")
        for o in objs:
            o.rotation_mode = "XYZ"
            o.select_set(True)
        E.bpy.context.view_layer.objects.active = objs[0]
        E.bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
        for o in objs:
            o.location.x *= -1
            o.scale.x = -1
    return montar_reflejado
