# Tiny Rescue, fábrica de sprites: los tinis (bolitas con orejas de hoja), por capas.
#
#   characters/tini-cuerpo.png   la bola, color crema (no se tiñe)
#   characters/tini-oreja.png    una oreja de hoja en gris claro: el juego la tiñe con el color de
#                                cada tini y la gira (aletea, se levanta al caer); su punto de giro
#                                es el apoyo (la base de la hoja)
# La cara (ojos, boca, coloretes), los pies y los gestos los sigue dibujando el juego encima.
# Medidas: las del dibujo por código (render.js, _tini) ya multiplicadas por su escala (1,3).
import estilo as E
from registro import recurso
from vista import K, lienzo, tam

CUERPO = (-30, -54, 30, 6)       # x0, y0, x1, y1 en el mundo, desde los pies del tini
OREJA = (-12, -40, 12, 4)        # desde la base de la hoja
ELEV = E.CAMARA["personajes"]


@recurso("personajes/tini-cuerpo", "characters/tini-cuerpo.png", tam(*CUERPO), "procedural", categoria="personajes", notas="la bola del tini")
def tini_cuerpo():
    piel = E.material("tini_piel", "#fbe6d6", 0.55)
    # (en el dibujo: elipse de 16 × 17 centrada 18 por encima de los pies, ×1,3)
    E.esfera("cuerpo", 1.0, (0, 0, 23.4 * K), piel, escala=(20.8 * K, 19 * K, 22.1 * K), sub=4)
    lienzo(*CUERPO, elevacion=ELEV, sombra=False)


@recurso("personajes/tini-oreja", "characters/tini-oreja.png", tam(*OREJA), "procedural", categoria="personajes", notas="oreja de hoja (se tiñe)")
def tini_oreja():
    import bmesh
    gris = E.material("tini_hoja", "#f2f2f2", 0.6)
    # una hoja: una esfera estirada hacia arriba que se estrecha en punta, aplanada, con su nervio
    E.bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=16, radius=1, location=(0, 0, 0))
    o = E.bpy.context.active_object
    bm = bmesh.new()
    bm.from_mesh(o.data)
    for v in bm.verts:
        z = (v.co.z + 1) / 2                     # 0 abajo, 1 arriba
        ancho = 1.15 * (z ** 0.7) * (1 - z) ** 0.9 + 0.05
        v.co.x *= ancho * 6.5 * K / 0.55
        v.co.y *= ancho * 2.2 * K / 0.55
        v.co.z = z * 34 * K
    bm.to_mesh(o.data)
    bm.free()
    E.bpy.ops.object.shade_smooth()
    E.asignar(o, gris)
    E.cilindro("nervio", 0.6 * K, 28 * K, pos=(0, -1.6 * K, 2 * K), mat=E.material("tini_nervio", "#d9d9d9", 0.6), lados=8, biselado=0)
    lienzo(*OREJA, elevacion=ELEV, sombra=False)
