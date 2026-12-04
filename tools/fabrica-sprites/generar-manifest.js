// Fábrica de sprites: escribe el manifest.json de un juego con los sprites (WebP o PNG) de su
// carpeta (la de «assets» en juegos/<juego>/juego.json). El juego (public/lib/sprites.js) solo
// pide los que están en la lista. Formato: un array de rutas relativas, ordenado.
//
//   node tools/fabrica-sprites/generar-manifest.js <juego>
const fs = require("fs");
const path = require("path");

const RAIZ = path.join(__dirname, "..", "..");

function juego(id) {
  const ruta = path.join(__dirname, "juegos", id || "", "juego.json");
  if (!id || !fs.existsSync(ruta)) throw new Error(`no hay juego «${id}» en la fábrica (juegos/<juego>/juego.json)`);
  const J = JSON.parse(fs.readFileSync(ruta, "utf8"));
  return { ...J, id, dir: path.dirname(ruta), assetsAbs: path.join(RAIZ, J.assets) };
}

function sprites(dir, base = "") {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = base ? base + "/" + e.name : e.name;
    // (assets/privados/: recursos autorizados locales, fuera de Git y del manifest público)
    if (e.isDirectory()) { if (e.name !== "privados") out.push(...sprites(path.join(dir, e.name), rel)); }
    else if (/\.(png|webp)$/.test(e.name)) out.push(rel);
  }
  return out;
}

function generar(id) {
  const J = juego(id);
  const lista = sprites(J.assetsAbs).sort();
  fs.mkdirSync(J.assetsAbs, { recursive: true });
  fs.writeFileSync(path.join(J.assetsAbs, "manifest.json"), JSON.stringify(lista, null, 1) + "\n");
  return lista;
}

module.exports = { juego, sprites, generar };
if (require.main === module) {
  const id = process.argv[2];
  console.log(`manifest.json de ${id}: ${generar(id).length} imágenes`);
}
