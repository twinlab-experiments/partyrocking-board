# Herramientas de rigging evaluadas (pruebas reales, 5 de diciembre de 2026)

Las tres existen, están mantenidas y tienen licencia libre. Las pruebas se hicieron fuera del repositorio, en una carpeta temporal: no se instaló nada en `partyrocking-board` ni se tocó la configuración de Claude Code del usuario.

| | OpenBone | Rigby2D | Bone-2D |
|---|---|---|---|
| Repositorio | `UXCentury/open-bone`, MIT, último push el 3 de diciembre de 2026 | `jaisurya-dev-art/rigby2d`, Apache-2.0/MIT, 4 de diciembre de 2026 | `iamgatz/Bone-2D`, MIT, 27 de noviembre de 2026 |
| Qué es | Editor y runtimes de animación esquelética 2D (estilo Spine), con máquinas de estados (estilo Rive) | Editor de escritorio (Tauri) con AutoRig de PSD/SVG, mallas, IK, física y lip-sync | Editor en el navegador; exporta Spine 4.3 e importa DragonBones |
| MCP | **Sí**, en npm (`@openbone/mcp` 0.4.18) | **Sí**, en el repositorio (`src/mcp/server.js`) o como extensión de Claude Desktop (`.mcpb`) | **No**; tiene CLI (`npm run cli`) |
| Runtime web | `@openbone/runtime` y `render-canvas`/`render-webgl`, PixiJS, Phaser, Three.js | JavaScript, PixiJS y Phaser (JSON tipo Spine) | Reproductor propio de un fichero, MIT |

## OpenBone: probado de punta a punta

**Instalación:** `npm install @openbone/mcp@0.4.18 @openbone/runtime @openbone/render-canvas`. Son 117 paquetes, 6 s, y trae `@napi-rs/canvas` nativo. Se conectó con un cliente MCP por stdio (`@modelcontextprotocol/sdk`) lanzando `node node_modules/@openbone/mcp/dist/bin.js`; también vale `npx -y @openbone/mcp`.

**Conexión:** 1,1 s, servidor `openbone` 0.4.18, **153 herramientas**: proyecto, rig, adjuntos, restricciones, animación, interactividad, audio, render, exportación, `pose_bones` (IK), `trace_mesh`, `lip_sync` y `animate_from_video`.

**Rig de prueba con arte propio**, las piezas del cachorro provisional de Circle & Snap, en **43 llamadas reales, todas sin error**:
- `new_project`, 5 `import_image` (WebP), 7 `add_bone`, 7 `add_slot` y 7 `add_region` (orejas y brazo izquierdo con espejo);
- `create_animation` «celebrar» con 5 `set_keys` (brazos, salto y estiramiento del torso, cola);
- 2 `add_physics_constraint` (orejas) y `validate` («No issues found»);
- `render_frame` y 2 `render_gif`, 195–222 ms cada uno: el resultado está en `rigs/openbone/celebrar-openbone.gif`;
- `export_file` en JSON (3 ms) y en spritesheet (525 ms);
- `save_project` y `get_summary`.

Cada llamada de edición tarda 1–6 ms.

**Detalles observados:**
- El export «spritesheet» con extensión `.png` produjo un **ZIP** (`cachorro/cachorro-0.png`…), no un PNG.
- `render_frame` devuelve la imagen en la respuesta, no en el fichero `out`.
- Las coordenadas van con y hacia arriba y ángulos antihorarios.

**Integración con este repositorio:**
- `importers/importar.js openbone` lee el JSON exportado (huesos, regiones, animaciones de huesos con curvas lineales, escalonadas y Bézier, y física como muelles) y crea un paquete de nivel 4 (`character-packages/examples/cachorro-openbone`).
- **Conformidad:** `inspect_pose` del MCP dio las posiciones y ángulos de mundo de 5 huesos en 5 instantes (`tests/fixtures/openbone-celebrar-pose.json`). El motor propio reproduce el rig importado con **menos de 0,6° y 0,6 px** de diferencia (`tests/motor.test.js`).
- **No se importan:** las restricciones IK, de camino y de transformación de OpenBone, ni sus mallas. El importador avisa.

## Rigby2D: conectado

Clon superficial del repositorio (9 s, 151 MB). Sin `npm install`, `node src/mcp/server.js --root <carpeta>` arranca. Conexión en 117 ms, servidor `rigby2d` 0.6.2, **61 herramientas**:
- `inspect_project`, `add_bone`, `set_bone_key` y `add_face_control`;
- `lip_sync`, `autorig` (desde capas), `detect_parts`, `export_sprite_sheet`, `retarget_animation` y `run_script` (Python con Pyodide, requiere `npm install`).

No se construyó un rig con él: OpenBone ya cubría la prueba de autoría. Su **AutoRig de PSD/SVG por capas** y sus **controles de cara** serían la opción si llegan personajes autorizados en capas.

## Bone-2D: sin MCP

No hay servidor MCP. Sus caminos son:
- el editor en el navegador;
- la CLI `npm run cli -- export|import|info|check`, que requiere clonar e instalar el proyecto (React, Vite);
- su reproductor web.

No se instaló: no aporta nada sobre OpenBone para automatizar desde Claude Code. Sí es útil si un rig llega en formato Spine o DragonBones, porque convierte entre ellos.

## Decisión

- **Motor en el juego: propio, en Canvas 2D y sin dependencias** (`public/lib/personaje.js`, unos 30 KB sin minificar). Sigue las reglas del repositorio: JavaScript sin compilar, sin CDN ni npm en el navegador y todo local. Hace lo que necesitan los juegos: catálogo de animaciones con personalidad, IK de señalar con límites, muelles, expresiones por capas o procedurales, poses, hojas y rigs, varios personajes a la vez y caché compartida.
  - El runtime de OpenBone es más completo (mallas, máquinas de estados, scripts en QuickJS), pero es TypeScript con dependencias y un formato propio.
- **Autoría: OpenBone por MCP**, opcional. Un agente puede montar y animar un rig con llamadas reales, y el importador lo trae al motor, con conformidad comprobada.
- **Plan B para rigs que lleguen hechos** (Spine o DragonBones): convertirlos con Bone-2D o Rigby2D a JSON tipo Spine. Importar ese formato es el siguiente importador natural; no está hecho.

**Para usar el MCP de OpenBone en Claude Code** (no se ha añadido a la configuración del usuario):

```bash
claude mcp add openbone -- npx -y @openbone/mcp
```
