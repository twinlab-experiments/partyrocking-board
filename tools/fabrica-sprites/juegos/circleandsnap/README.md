# Fábrica de sprites: Circle & Snap (motor 2d + arte ilustrado importado)

Los sprites de `games/circleandsnap/assets/` (141) salen de dos sitios, **sin Blender**:
- **el dibujo por código** (60): arte 2D plano descrito como formas en `games/circleandsnap/js/arte*.js`, que pinta Pillow (`nucleo/dibujo2d.py`). Es el perfil **clásico** y el respaldo de `?sprites=0`;
- **el arte ilustrado de producción** (81): los másteres de `ejemplos/circleandsnap/produccion/originales/`, recortados, limpiados y encajados por la receta (`receta.json`, `importar.py`). Es el perfil **ilustrado**.

El inventario está en [`games/circleandsnap/ASSETS.md`](../../../../games/circleandsnap/ASSETS.md) y el uso general de la fábrica en el [README de la fábrica](../../README.md).

```bash
tools/fabrica-sprites/fabricar.sh circleandsnap                                # todo (~3 min desde cero)
tools/fabrica-sprites/fabricar.sh circleandsnap --categoria objetos             # (solo dibujo por código)
tools/fabrica-sprites/fabricar.sh circleandsnap --solo objetos/apple,ilustrado/objetos/apple
python tools/fabrica-sprites/juegos/circleandsnap/importar.py --previa          # solo el ilustrado, con hojas de revisión
python tools/fabrica-sprites/juegos/circleandsnap/importar.py --forzar          # rehacerlo todo
```

`fabricar.sh` pinta primero el dibujo por código y después ejecuta `importar.py`. Una fabricación desde cero restaura el arte ilustrado idéntico (mismo sha256), y una segunda pasada no reescribe nada.

## Dibujo por código

**El dibujo no está aquí:** está en el juego, en `games/circleandsnap/js/arte*.js`, como formas planas (elipses, manchas suaves por puntos, polígonos, rectángulos redondeados, trazos y arcos), con su contorno y su opacidad. Así:
- la fábrica y el dibujo por código de respaldo (`?sprites=0`) pintan **el mismo dibujo**;
- cambiar un color o una forma es cambiar `arte*.js` y volver a lanzar la fábrica.

El estilo (contornos del tono de cada color, volumen en media luna, degradados lineales y radiales, sombras difuminadas) lo decide el juego al aplanar (`CSArte.ESTILO`); la fábrica y el respaldo por código lo pintan igual. El grano de pintura de los fondos es solo de la fábrica.

El motor está en `nucleo/dibujo2d.py`:
- pinta cada figura con Pillow, con supermuestreo ×4 (×3 los fondos de 1920 × 1080) y reducción LANCZOS con alfa premultiplicado;
- pinta en su propia capa, recortada a su recuadro, las formas semitransparentes, con degradado (numpy), con volumen (máscaras desplazadas) o difuminadas (desenfoque gaussiano);
- añade a los fondos opacos un grano suave de pintura;
- **no pinta las figuras que la receta reemplaza** (`"reemplaza": true`: los tres `fondos/<destino>`, que ahora son los ilustrados). Su dibujo por código sigue en `arte-fondos.js`: el perfil clásico lo pinta en el navegador;
- `fabricar.sh` las pasa luego a WebP, escribe el manifest y las revisa como las de los demás juegos.

## Arte ilustrado: la receta

`receta.json` dice, para cada salida:
- su **origen**: el máster, con su sha256 (el del inventario de producción);
- la **celda** (`rejilla` [columnas, filas] y `celda` [col, fila], por filas) o el **rectángulo** del máster;
- su **id lógico**: la ruta del sprite sin extensión; el juego lo pide como `.png` y es un `.webp`;
- la **limpieza**, el **giro**, la **medida** en px del mundo (`alto`, `ancho`, `caber`, o `como` otra salida: las poses), el **ancla** (`base`, `centro` o `arriba`), la **escala** (px del sprite por px del mundo) y las **notas**.

`importar.py` hace con cada salida lo siguiente:
1. **Comprueba el máster.** Si su sha256 cambia, se para: hay que revisar sus celdas y actualizar la receta. Los másteres no se modifican nunca.
2. **Limpia el alfa.** El opaco de los másteres es ≈ 253 y pasa a 255. Quita las islas sueltas (piezas menores que el 2 % de la mayor, o que `min_area`) y el halo de brillo de fondo; conserva una banda de 3 px de borde suave alrededor de lo sólido. Con `luz` (destellos, brillos, vapor, ondas), el halo oscuro de los destellos pasa a transparencia.
3. **Recorta, gira (si hace falta) y escala** con alfa premultiplicado (LANCZOS). Las proporciones no cambian.
4. **Encaja el dibujo con margen transparente** en su **caja** alrededor de su **apoyo**:
   - los objetos y animales, de pie en la base, centrados;
   - las poses pisan donde pisa su dibujo principal (`alinear: "pies"`);
   - los iconos, las pegatinas y los efectos, centrados.
5. **Guarda** el sprite en WebP (calidad 90; los fondos, 88) y escribe:
   - `games/circleandsnap/js/ilustrado.js`, los datos que usa el juego: caja, escala, tamaño visible, origen, celda, y en los marcos los bordes para estirarlos por nueve trozos;
   - `importados.json`: la firma de cada salida y el sha256 de lo que produjo;
   - `catalogo.json`: la procedencia (sin licencia pública inventada).

Los fondos (1672 × 941) cubren 1920 × 1080 con una **escala única** (× 1,1483) y un recorte centrado de 0,3 px. Los parches de placa (el molino sin aspas) se funden en local antes de escalar. Las **capas** (la nevera abierta) salen de una placa registrada con su fondo y guardan su posición en el mundo.

`receta.json` también lista lo que **no** se usa y por qué (`sin_usar`, `descartes`):
- las puertas de la nevera, la placa sin cortinas y la tela;
- la rama y la hierba del safari, que llevan pintado su marcador de pivote;
- los iconos de inicio, volver y siguiente.

## Ficheros

| Fichero | Qué es |
|---|---|
| `juego.json` | `"motor": "2d"`, la carpeta de sprites, el supermuestreo, la receta y la revisión: los fondos y las pantallas son opacos y llegan al borde. |
| `exportar.js` | Escribe todas las figuras ya aplanadas (`CSArte.plana`: cada curva convertida en puntos) en `salida/circleandsnap/figuras.json`. |
| `receta.json`, `importar.py`, `importados.json` | El arte ilustrado: la receta, el importador y lo que produjo. |
| `validar.js` | Reglas propias (las pasa `validar-assets.js` y `npm test`): cada sprite de la receta existe y es exactamente el importado (si otra cosa lo sobrescribe, falla); `ilustrado.js` cuadra con la receta y con los ficheros; los sha256 de los másteres son los del inventario; lo que se reemplaza conserva su dibujo por código. |
| `catalogo.json` | Fuente, licencia y procedencia de cada sprite: «procedural» (dibujo2d.py) o «ilustrado» (importar.py, con el máster y su sha256). |
| `superponer.js`, `superponer.py` | Hojas de calibración del perfil ilustrado (`revision/superposicion-<destino>.jpg`): fondo, sitios, siluetas, zonas de toque de los props, zona de los guías y de los botones, y el reparto con seis semillas. |
| `capturas.js` | Capturas comparables del juego a 1920 × 1080 con semilla fija: portada, mapa, las tres escenas, enfoque, foto y álbum (`revision/antes/`, `revision/despues/`). |
| `revision/` | `importacion/`: cada hoja recortada sobre crema, turquesa y oscuro. `antes/` y `despues/`: las capturas. `superposicion-*.jpg`. Y la hoja de contacto del dibujo por código. |

```bash
node tools/fabrica-sprites/juegos/circleandsnap/superponer.js > tools/fabrica-sprites/salida/circleandsnap/superponer.json
python tools/fabrica-sprites/juegos/circleandsnap/superponer.py tools/fabrica-sprites/salida/circleandsnap/superponer.json
PLAYWRIGHT=/ruta/a/node_modules/playwright node tools/fabrica-sprites/juegos/circleandsnap/capturas.js tools/fabrica-sprites/juegos/circleandsnap/revision/despues
```
