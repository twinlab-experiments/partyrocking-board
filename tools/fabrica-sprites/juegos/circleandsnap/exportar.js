// Fábrica de sprites, Circle & Snap: escribe en la salida estándar todas las figuras del juego ya
// aplanadas (games/circleandsnap/js/arte.js: el mismo dibujo que pinta el juego cuando falta el
// sprite), para que nucleo/dibujo2d.py las pinte con Pillow.
//   node tools/fabrica-sprites/juegos/circleandsnap/exportar.js > figuras.json
const path = require("path");
const ARTE = require(path.join(__dirname, "..", "..", "..", "..", "games", "circleandsnap", "js", "arte.js"));
const figuras = ARTE.ids().map((id) => ({ ...ARTE.plana(id), ruta: id + ".png" }));
process.stdout.write(JSON.stringify(figuras));
