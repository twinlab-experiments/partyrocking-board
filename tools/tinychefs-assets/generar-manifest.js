// Tiny Chefs: escribe games/tinychefs/assets/manifest.json con los PNG que hay en assets/.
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
    else if (e.name.endsWith(".png")) out.push(rel);
  }
  return out;
}

const lista = pngs(ASSETS).sort();
fs.writeFileSync(path.join(ASSETS, "manifest.json"), JSON.stringify(lista, null, 1) + "\n");
console.log(`manifest.json: ${lista.length} imágenes`);
