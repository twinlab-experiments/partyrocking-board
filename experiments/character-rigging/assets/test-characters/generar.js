// Personajes de PRUEBA del motor (arte propio): los dos cachorros provisionales originales de
// Circle & Snap (games/circleandsnap/js/arte-personajes.js), separados en las piezas de un rig
// «bípedo» de cinco articulaciones como un muñeco articulado (brazos, piernas y cola) más cabeza
// y orejas. Sus formas son las del juego; aquí solo se separan las piernas del cuerpo.
//
//   node experiments/character-rigging/assets/test-characters/generar.js     (escribe figuras.json)
//   python experiments/character-rigging/assets/test-characters/pintar.py     (pinta los WebP y los manifest)
const fs = require("fs");
const path = require("path");
const RAIZ = path.join(__dirname, "..", "..", "..", "..");
const A = require(path.join(RAIZ, "games", "circleandsnap", "js", "arte.js"));

const mover = (f, dx, dy) => ({ ...f, pts: f.pts.map((v, i) => (i % 2 ? v + dy : v + dx)) });
// caja «auto» como CSArte.plana: lo que ocupan las formas, con medio contorno y margen
function caja(formas) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const s of formas) {
    const m = (s.linea ? s.ancho : s.bw || 0) / 2 + 4 + (s.difuso || 0) * 2;
    for (let i = 0; i < s.pts.length; i += 2) { x0 = Math.min(x0, s.pts[i] - m); x1 = Math.max(x1, s.pts[i] + m); y0 = Math.min(y0, s.pts[i + 1] - m); y1 = Math.max(y1, s.pts[i + 1] + m); }
  }
  return [Math.floor(x0), Math.floor(y0), Math.ceil(x1), Math.ceil(y1)];
}

const CADERA = -52;                                  // (la cadera, en el espacio del cuerpo del juego)
const PERSONAJES = {
  "cachorro-a": { nombre: "Cachorro A (prueba)", alto: 330, caracter: { energia: 1.25, tempo: 1.1, rebote: 1.3, ternura: 0 }, notas: "enérgico y curioso" },
  "cachorro-b": { nombre: "Cachorro B (prueba)", alto: 270, caracter: { energia: 0.9, tempo: 1, rebote: 1.1, ternura: 1 }, notas: "tierno y espontáneo" },
};

const figuras = [], manifests = {};
for (const [id, d] of Object.entries(PERSONAJES)) {
  const pl = (p) => A.plana(`personajes/${id}/${p}`);
  const R = A.RIGS[id];
  const cuerpo = pl("cuerpo").formas;
  // el cuerpo del juego: dos piernas (rectángulos), dos pies y el resto (torso, barriga, prenda)
  const pierna = [cuerpo[0], cuerpo[2]].map((f) => mover(f, 28, -CADERA));           // pivote: la cadera izquierda (-28, -52)
  const torso = cuerpo.slice(4).map((f) => mover(f, 0, -CADERA));                     // pivote: el centro de la cadera
  const partes = { torso, pierna };
  for (const p of ["cabeza", "oreja", "brazo", "cola"]) partes[p] = pl(p).formas;
  // (los paquetes viven en el juego, que los usa: games/circleandsnap/personajes/<id>/)
  const salida = `../../games/circleandsnap/personajes/${id}`;
  const P = { partes: {} };
  for (const [p, formas] of Object.entries(partes)) {
    const c = caja(formas);
    figuras.push({ id: `${id}/${p}`, ruta: `${salida}/partes/${p}.png`, caja: c, escala: 2, opaca: false, formas });
    P.partes[p] = { imagen: `partes/${p}.webp`, caja: c };
  }
  const L = (x, y) => [x, y];
  // el rig: posiciones de cada articulación en el espacio de su padre (y hacia abajo)
  const huesos = [
    { id: "raiz" },
    { id: "torso", padre: "raiz", x: 0, y: CADERA, parte: "torso", z: 3, limites: [-15, 15], largo: -100 },
    { id: "cola", padre: "torso", x: R.cola[0], y: R.cola[1] - CADERA, parte: "cola", z: 0, limites: [-45, 45], muelle: { rigidez: 70, amortiguacion: 7, giro: 0.6, max: 30, signo: -1 } },
    { id: "piernaI", padre: "torso", x: -28, y: 0, parte: "pierna", z: 1, limites: [-40, 40], largo: 52 },
    { id: "piernaD", padre: "torso", x: 28, y: 0, parte: "pierna", espejo: true, z: 1, limites: [-40, 40], largo: 52 },
    { id: "brazoI", padre: "torso", x: R.brazos[1][0], y: R.brazos[1][1] - CADERA, parte: "brazo", espejo: true, z: 2, limites: [-30, 178], largo: 88 },
    { id: "cabeza", padre: "torso", x: R.cabeza[0], y: R.cabeza[1] - CADERA, parte: "cabeza", z: 7, limites: [-20, 20], largo: -150 },
    { id: "orejaD", padre: "cabeza", x: R.orejas[0][0], y: R.orejas[0][1], rot: -8.6, parte: "oreja", z: 8, limites: [-40, 40], largo: 95, muelle: { rigidez: 140, amortiguacion: 11, giro: 0.5, salto: 0.012, max: 18 } },
    { id: "orejaI", padre: "cabeza", x: R.orejas[1][0], y: R.orejas[1][1], rot: 8.6, parte: "oreja", espejo: true, z: 8, limites: [-40, 40], largo: 95, muelle: { rigidez: 140, amortiguacion: 11, giro: 0.5, salto: 0.012, max: 18, signo: -1 } },
    { id: "brazoD", padre: "torso", x: R.brazos[0][0], y: R.brazos[0][1] - CADERA, parte: "brazo", z: 6, limites: [-178, 30], largo: 88 },
  ];
  manifests[id] = {
    formato: 1, id, nombre: d.nombre, alto: d.alto, apoyo: [0.5, 1],
    derechos: { tipo: "propio", titular: "PartyRocking Board", alcance: "arte original del proyecto (cachorros provisionales de Circle & Snap)" },
    caracter: { ...d.caracter, notas: d.notas },
    partes: P.partes,
    rig: { plantilla: "bipedo", alto: 330, huesos },
    cara: { tipo: "procedural", hueso: "cabeza", ojos: R.ojos, radioOjo: R.radioOjo, boca: R.boca, cejas: R.cejas, mejillas: R.mejillas, colorOjo: R.colorOjo, mejilla: R.mejilla },
  };
}
const SAL = path.join(RAIZ, "tools", "fabrica-sprites", "salida", "personajes-prueba");
fs.mkdirSync(SAL, { recursive: true });
fs.writeFileSync(path.join(SAL, "figuras.json"), JSON.stringify(figuras));
fs.writeFileSync(path.join(SAL, "manifests.json"), JSON.stringify(manifests, null, 1));
console.log(`${figuras.length} piezas de ${Object.keys(manifests).length} personajes → ${path.relative(RAIZ, SAL)}`);
