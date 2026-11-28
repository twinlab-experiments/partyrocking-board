// Tiny Chefs: escribe games/tinychefs/assets/manifest.json con los sprites (WebP o PNG) de assets/.
// El juego (js/sprites.js) solo pide los que están en la lista. Formato: un array de rutas
// relativas, ordenado.  node tools/tinychefs-assets/generar-manifest.js
const fs = require("fs");
const path = require("path");

const ASSETS = path.join(__dirname, "..", "..", "games", "tinychefs", "assets");

function pngs(dir, base = "") {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = base ? base + "/" + e.name : e.name;
    if (e.isDirectory()) out.push(...pngs(path.join(dir, e.name), rel));
    else if (/\.(png|webp)$/.test(e.name)) out.push(rel);
  }
  return out;
}

const lista = pngs(ASSETS).sort();
fs.writeFileSync(path.join(ASSETS, "manifest.json"), JSON.stringify(lista, null, 1) + "\n");
console.log(`manifest.json: ${lista.length} imágenes`);
