// Fábrica de sprites: comprueba los sprites de un juego sin navegador (lo usa npm test).
//   - manifest.json es un array de rutas, ordenado, sin repetidos, y coincide con lo que hay;
//   - cada sprite es un WebP con alfa (o un PNG RGBA de 8 bits; las carpetas «opacos» de su
//     revisión, como las texturas, pueden no tener transparencia), sin estar dos veces;
//   - mide lo que toca según su categoría (la primera carpeta: «tamanos» en su juego.json);
//   - el catálogo de la fábrica (juegos/<juego>/catalogo.json) dice de dónde sale cada uno y con
//     qué licencia, y todo lo del catálogo está generado;
//   - y las reglas propias del juego, si las tiene (juegos/<juego>/validar.js).
//
//   const { validar } = require("tools/fabrica-sprites/validar-assets.js");  validar("tinychefs") → [problemas]
//   node tools/fabrica-sprites/validar-assets.js <juego>
const fs = require("fs");
const path = require("path");
const { juego, sprites } = require("./generar-manifest.js");

const RAIZ = path.join(__dirname, "..", "..");

// Tamaño y si tiene transparencia: PNG RGBA de 8 bits, o WebP extendido (VP8X) con canal alfa.
function cabecera(ruta) {
  const b = fs.readFileSync(ruta);
  if (b.length >= 33 && b.readUInt32BE(0) === 0x89504e47) return { ancho: b.readUInt32BE(16), alto: b.readUInt32BE(20), rgba: b[24] === 8 && b[25] === 6 };
  if (b.length >= 30 && b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP") {
    const tipo = b.toString("ascii", 12, 16);
    // (sin alfa: VP8, con pérdida, o VP8L, sin pérdida; las texturas opacas)
    if (tipo === "VP8 ") return { ancho: b.readUInt16LE(26) & 0x3fff, alto: b.readUInt16LE(28) & 0x3fff, rgba: false };
    if (tipo === "VP8L") { const v = b.readUInt32LE(21); return { ancho: (v & 0x3fff) + 1, alto: ((v >> 14) & 0x3fff) + 1, rgba: !!((v >> 28) & 1) }; }
    if (tipo !== "VP8X") return { ancho: 0, alto: 0, rgba: false };
    return { ancho: 1 + b.readUIntLE(24, 3), alto: 1 + b.readUIntLE(27, 3), rgba: !!(b[20] & 0x10) };
  }
  return null;
}
// En los juegos, los sprites se piden por su nombre .png (el fichero puede ser .webp).
const logico = (r) => r.replace(/\.webp$/, ".png");

function validar(id) {
  const J = juego(id), ASSETS = J.assetsAbs, mal = [];
  let manifest;
  try { manifest = JSON.parse(fs.readFileSync(path.join(ASSETS, "manifest.json"), "utf8")); } catch (e) { return ["manifest.json no se puede leer: " + e.message]; }
  if (!Array.isArray(manifest)) return ["manifest.json no es un array"];
  const hay = sprites(ASSETS).sort();
  if (JSON.stringify(manifest) !== JSON.stringify([...new Set(manifest)].sort())) mal.push("manifest.json desordenado o con repetidos");
  for (const r of manifest) if (!hay.includes(r)) mal.push(`manifest.json: ${r} no existe`);
  for (const r of hay) if (!manifest.includes(r)) mal.push(`${r} no está en manifest.json`);
  const TAM = J.tamanos || {};
  const cabeceras = {};
  for (const r of hay) {
    const c = (cabeceras[r] = cabecera(path.join(ASSETS, r)));
    if (!c) { mal.push(`${r}: no es un PNG ni un WebP`); continue; }
    const opaca = ((J.revision || {}).opacos || []).some((d) => r.startsWith(d + "/"));     // (texturas que lo cubren todo)
    if (!c.rgba && !opaca) mal.push(`${r}: debe tener transparencia (PNG RGBA de 8 bits o WebP con alfa)`);
    if (r.endsWith(".png") && hay.includes(r.replace(/\.png$/, ".webp"))) mal.push(`${r}: está dos veces (PNG y WebP)`);
    const cat = r.split("/")[0];
    if (TAM[cat] && (c.ancho !== TAM[cat][0] || c.alto !== TAM[cat][1])) mal.push(`${r}: mide ${c.ancho}×${c.alto} y debe medir ${TAM[cat].join("×")}`);
  }
  // las reglas propias del juego
  const propias = path.join(J.dir, "validar.js");
  if (fs.existsSync(propias)) mal.push(...require(propias)({ J, RAIZ, ASSETS, hay, cabeceras, cabecera, logico }));
  // catálogo de la fábrica: fuente y licencia de cada sprite
  const cat = path.join(J.dir, "catalogo.json");
  if (fs.existsSync(cat)) {
    for (const e of JSON.parse(fs.readFileSync(cat, "utf8"))) {
      if (!e.licencia || e.licencia === "?") mal.push(`catalogo.json: ${e.ruta} sin licencia`);
      if (!hay.map(logico).includes(e.ruta)) mal.push(`catalogo.json: ${e.ruta} no está generado`);
    }
  }
  return mal;
}

module.exports = { validar, cabecera, logico };
if (require.main === module) {
  const id = process.argv[2];
  const mal = validar(id);
  console.log(mal.length ? mal.map((m) => "  ✗ " + m).join("\n") : `sprites de ${id} correctos (${sprites(juego(id).assetsAbs).length})`);
  process.exit(mal.length ? 1 : 0);
}
