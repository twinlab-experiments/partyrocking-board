# Fábrica de sprites: Circle & Snap (motor 2d)

Los sprites de `games/circleandsnap/assets/` (63) son arte 2D plano de dibujos animados, **sin Blender**. El inventario está en [`games/circleandsnap/ASSETS.md`](../../../../games/circleandsnap/ASSETS.md) y el uso general de la fábrica en el [README de la fábrica](../../README.md).

```bash
tools/fabrica-sprites/fabricar.sh circleandsnap                                # los 63 (~1 min)
tools/fabrica-sprites/fabricar.sh circleandsnap --categoria objetos
tools/fabrica-sprites/fabricar.sh circleandsnap --solo objetos/apple,fondos/kitchen
```

**El dibujo no está aquí:** está en el juego, en `games/circleandsnap/js/arte*.js`, como formas planas (elipses, manchas suaves por puntos, polígonos, rectángulos redondeados, trazos y arcos), con su contorno y su opacidad. Así:
- la fábrica y el dibujo por código de respaldo (`?sprites=0`) pintan **el mismo dibujo**;
- cambiar un color o una forma es cambiar `arte*.js` y volver a lanzar la fábrica.

## Ficheros

| Fichero | Qué es |
|---|---|
| `juego.json` | `"motor": "2d"`, la carpeta de sprites, el supermuestreo (4) y la revisión: los fondos son opacos y llegan al borde. |
| `exportar.js` | Escribe todas las figuras ya aplanadas (`CSArte.plana`: cada curva convertida en puntos) en `salida/circleandsnap/figuras.json`. |
| `catalogo.json` | Fuente y licencia de cada sprite: propios, «procedural». Lo escribe `nucleo/dibujo2d.py`. |
| `revision/` | Hoja de contacto de objetos y guías, y capturas del juego a 1920 × 1080: cocina, foto, granja, safari, mapa y álbum. |

El estilo (contornos del tono de cada color, volumen en media luna, degradados lineales y radiales, sombras difuminadas) lo decide el juego al aplanar (`CSArte.ESTILO`); la fábrica y el respaldo por código lo pintan igual. El grano de pintura de los fondos es solo de la fábrica.

El motor está en `nucleo/dibujo2d.py`:
- pinta cada figura con Pillow, con supermuestreo ×4 (×2 los fondos de 1920 × 1080) y reducción LANCZOS con alfa premultiplicado;
- pinta en su propia capa, recortada a su recuadro, las formas semitransparentes, con degradado (numpy), con volumen (máscaras desplazadas) o difuminadas (desenfoque gaussiano);
- añade a los fondos opacos un grano suave de pintura;
- `fabricar.sh` las pasa luego a WebP, escribe el manifest y las revisa como las de los demás juegos.
