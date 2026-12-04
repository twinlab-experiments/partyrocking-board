// Locuciones: escribe en la salida estándar todas las frases de un juego (id, quién, texto), para
// generar sus audios. De momento, Circle & Snap (games/circleandsnap/js/vocabulario.js).
//   node tools/locuciones/frases.js > frases.json
const path = require("path");
const V = require(path.join(__dirname, "..", "..", "games", "circleandsnap", "js", "vocabulario.js"));
process.stdout.write(JSON.stringify(V.todas(), null, 1));
