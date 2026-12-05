# Paquetes de personaje

Un paquete es una carpeta con un `manifest.json` y sus imágenes (PNG o WebP con transparencia, o SVG). Las rutas son relativas al manifest. El motor detecta qué niveles tiene y se adapta; ninguno es obligatorio salvo tener algo que dibujar.

| Campo | Qué es |
|---|---|
| `formato`, `id`, `nombre` | Versión del formato (1), identificador y nombre. |
| `alto` | Altura del personaje en px del mundo del juego (a escala 1). |
| `apoyo` | El punto de la imagen que pisa el suelo, normalizado `[x, y]` (0–1). |
| `derechos` | `{tipo: "propio" \| "autorizado" \| …, titular, fuente, alcance}`. Obligatorio en la práctica para recursos de terceros: el validador avisa si falta. |
| `caracter` | Personalidad: `energia` (amplitud), `tempo` (velocidad), `rebote` y `ternura` (más ladeo de cabeza, movimientos más suaves). |
| **Nivel 1** `poses` | `{reposo, hablar, señalar, saludar, sorpresa, alegria, celebrar, pensar, animar, andar, parpadeo}`, una imagen por pose. Solo `reposo` es obligatoria. `altos` y `apoyos` permiten el alto y el apoyo de cada pose, si los lienzos no son iguales. `expresiones` asigna una pose a una expresión (`{alegre: "alegria"}`). `voltear` refleja el personaje. |
| **Nivel 2** `hojas` | `{animación: {imagen, fps, bucle, fotogramas: [[x, y, w, h], …], ancla: [px, py], alto}}`. Todos los fotogramas del mismo tamaño y con el ancla en los pies. |
| **Nivel 3** `partes` + `rig` | `partes: {nombre: {imagen, caja: [x0, y0, x1, y1]}}`: la caja es lo que ocupa la imagen alrededor de su pivote, en unidades del rig. Una parte puede traer `variantes: {animación: {imagen, caja}}`: otra imagen mientras suena esa animación (la de `señalar`, solo en el brazo que señala; si no carga, la de siempre). `rig: {alto, huesos: [{id, padre, x, y, rot, limites: [min, max], parte, espejo, z, largo, muelle, adjunto}]}`, con las posiciones relativas al padre y y hacia abajo. |
| **Nivel 4** `animaciones` | Fotogramas clave propios: `{nombre: {duracion, bucle, pistas: {"hueso.rot\|x\|y\|sx\|sy": [[t, valor, curva], …]}, eventos: [[t, "nombre"]], cara}}`. Las curvas son `lineal`, `escalon`, `entrada`, `salida`, `suave`, `rebote` o Bézier `[x1, y1, x2, y2]`. |
| `cara` | `{tipo: "procedural", hueso, ojos, boca, cejas, mejillas, colores}`, o `{tipo: "capas", hueso, capas: {ojos: {abiertos, felices, cerrados}, pupilas: {neutra}, cejas: {neutra, <expresión>…}, boca: {neutra, sonrisa, abierta, o}}}`, cada capa con `{imagen, caja}` en el espacio del hueso. |

**Plantillas** de cada nivel en `character-packages/templates/`. **Ejemplos** que funcionan: los de los guías en `games/circleandsnap/personajes/` (los usa el juego) y los demás en `character-packages/examples/`:

| Paquete | Nivel | Arte | Qué tiene |
|---|---|---|---|
| `cachorro-a`, `cachorro-b` | 3 | Los cachorros provisionales originales de Circle & Snap | Seis piezas (torso, pierna, cabeza, oreja, brazo y cola), rig «bípedo», cara procedural y dos personalidades: enérgico y tierno |
| `zorro`, `liebre` | 1 | Las guías ilustradas originales | Reposo y celebrar, con apoyo y alto por pose |
| `cachorro-a-hoja` | 2 | Hojas horneadas desde el rig de `cachorro-a` | Reposo, señalar, celebrar y andar |
| `cachorro-openbone` | 4 | Rig y animación hechos con el MCP de OpenBone | Animación «celebrar» propia y física de orejas como muelles |

## El contrato de Circle & Snap (compatible hacia atrás)

`games/circleandsnap/assets/privados/personajes.json` (`{bluey: {alto, apoyo, voltear, poses: {reposo, …}}, bingo: {…}}`) es exactamente un paquete de nivel 1 por hueco, y se carga de dos maneras:
- en el navegador: `MesaPersonaje.desdeContratoPrivado(def, base)`;
- en la línea de órdenes: `node importers/importar.js privados <personajes.json> <salida>`.

Mismos nombres de pose, mismo `alto` y `apoyo` (y por defecto `[0.5, 0.97]`), mismo `voltear`. El fichero no se cambia, y `?privados=0` sigue funcionando igual en el juego.

## Validador

```bash
node experiments/character-rigging/validators/cli.js <carpeta o manifest.json> […]
```

También funciona en la demo, con las imágenes del navegador. Comprueba:
- **ficheros:** que existen, su formato y la transparencia;
- **imágenes:** las proporciones de cada parte frente a su caja, las poses de lienzo distinto con un solo apoyo y que los fotogramas midan igual;
- **rig:** huesos únicos, padres que existen, sin ciclos, límites y pivotes cerca de su imagen;
- **animaciones y cara:** que las animaciones usen huesos que existen, la cara y los derechos.

Dice además qué hará el motor con el paquete: cada animación por **rig**, **hoja**, **pose** propia o **procedural** (la imagen de reposo con movimiento), y qué expresiones tiene.

## Importadores

```bash
node importers/importar.js privados <personajes.json> <salida>    # contrato de Circle & Snap → nivel 1
node importers/importar.js poses <carpeta> [--alto N] [--apoyo x,y]   # reposo.png, celebrar.png… (o idle.png…) → nivel 1
node importers/importar.js partes <carpeta> <rig.json>            # piezas con pivote en px → nivel 3
node importers/importar.js hoja <manifest> <animación> <datos.json>   # hoja del motor o TexturePacker/Aseprite → nivel 2
node importers/importar.js openbone <proyecto.json> <salida> [--alto N]   # OpenBone → nivel 4
```

Los importadores no copian ni modifican imágenes: el manifest apunta a ellas. Cada uno valida lo que escribe.

## Qué haría falta para cargar los personajes autorizados de la familia

El motor no dibuja ni recrea personajes de terceros: solo muestra los ficheros que se le den. Para que los dos guías autorizados usen el motor, la familia tendría que aportar, **con derechos documentados para ese uso** (titular, fuente y alcance en `derechos`), uno de estos paquetes por personaje, en `games/circleandsnap/assets/privados/` (fuera de Git, del manifest y de cualquier despliegue). De menos a más vida:

1. **Nivel 1 (ya funciona con el contrato actual):**
   - **Imágenes:** PNG con transparencia del personaje entero en reposo, y si es posible hablar, señalar (hacia la derecha), celebrar, alegría, sorpresa, pensar, animar y parpadeo.
   - **Lienzos:** iguales en todas las poses y con los pies en el mismo sitio; si no, `apoyos` y `altos` por pose.
   - **Resultado:** cambia de pose con fundido y se mueve entero (bota, se aplasta, se inclina). Las animaciones sin pose propia se hacen con la imagen de reposo.
2. **Nivel 2:**
   - **Hojas:** spritesheets de animaciones concretas (andar, celebrar), con fotogramas del mismo tamaño y los pies en el mismo punto.
   - **Formato:** sirven las de TexturePacker o Aseprite (`importar.js hoja`).
3. **Nivel 3, para mover las extremidades por separado:**
   - **Piezas:** PNG sueltos de torso con cabeza o cabeza aparte, brazo derecho e izquierdo, pierna derecha e izquierda, cola y orejas.
   - **Zonas ocultas:** cada pieza **completa también por la parte que tapa otra pieza**, por ejemplo el hombro bajo el brazo o la cadera bajo la pierna, para que no se vean huecos al girar.
   - **Pivotes:** el de cada pieza, en px de su imagen, y la posición de cada articulación (el `rig.json` de `importar.js partes`).
   - **Cara:** si se quieren expresiones, la cabeza sin ojos ni boca y las capas de ojos (abiertos, felices, cerrados), pupilas, cejas y bocas (neutra, sonrisa, abierta, «o»).
4. **Nivel 4:**
   - **Rig:** un rig ya hecho y animado por quien tenga los derechos, exportado en el JSON de OpenBone (`importar.js openbone`).
   - **Otros formatos:** si llega en Spine o DragonBones, haría falta el importador de JSON tipo Spine, que no está hecho.

Sin esos recursos, el juego sigue con sus guías originales, como hasta ahora. **Este experimento no ha recortado, vectorizado, completado ni redibujado** imágenes de esos personajes, ni lo hará: esas piezas las tiene que aportar quien tenga los derechos.
