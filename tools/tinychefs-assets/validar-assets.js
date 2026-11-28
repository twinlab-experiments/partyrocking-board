// Tiny Chefs: comprueba los sprites de games/tinychefs/assets/ sin navegador (lo usa npm test).
//   - manifest.json es un array de rutas, ordenado, sin repetidos, y coincide con los PNG que hay;
//   - cada PNG es RGBA de 8 bits y mide lo que toca según su categoría (ASSETS.md):
//       ingredients 180 × 180 · dishes 360 × 360 · tools 220 × 220 · customers 240 × 260 (capas)
//       stations: 2 × (ancho + 2·MARGEN) de ancho, y de alto 2 × (alto + MARGEN + lo de arriba);
//       las capas (<estación>-<capa>.png) miden lo mismo que su estación;
//   - catalogo.json (de la fábrica) dice de dónde sale cada uno y con qué licencia.
// Exporta validar() → lista de problemas ([] si todo está bien).
const fs = require("fs");
const path = require("path");

const RAIZ = path.join(__dirname, "..", "..");
const ASSETS = path.join(RAIZ, "games", "tinychefs", "assets");
const MARGEN = 36;
const TAM = { ingredients: [180, 180], dishes: [360, 360], tools: [220, 220], customers: [240, 260] };

function cabeceraPNG(ruta) {
  const b = fs.readFileSync(ruta);
  if (b.length < 33 || b.readUInt32BE(0) !== 0x89504e47) return null;
  return { ancho: b.readUInt32BE(16), alto: b.readUInt32BE(20), bits: b[24], tipo: b[25] };   // tipo 6 = RGBA
}

function pngs(dir, base = "") {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = base ? base + "/" + e.name : e.name;
    if (e.isDirectory()) out.push(...pngs(path.join(dir, e.name), rel));
    else if (e.name.endsWith(".png")) out.push(rel);
  }
  return out;
}

function validar() {
  const mal = [];
  const C = require(path.join(RAIZ, "games", "tinychefs", "js", "config.js"));
  let manifest;
  try { manifest = JSON.parse(fs.readFileSync(path.join(ASSETS, "manifest.json"), "utf8")); } catch (e) { return ["manifest.json no se puede leer: " + e.message]; }
  if (!Array.isArray(manifest)) return ["manifest.json no es un array"];
  const hay = pngs(ASSETS).sort();
  if (JSON.stringify(manifest) !== JSON.stringify([...new Set(manifest)].sort())) mal.push("manifest.json desordenado o con repetidos");
  for (const r of manifest) if (!hay.includes(r)) mal.push(`manifest.json: ${r} no existe`);
  for (const r of hay) if (!manifest.includes(r)) mal.push(`${r} no está en manifest.json`);
  for (const r of hay) {
    const c = cabeceraPNG(path.join(ASSETS, r));
    if (!c) { mal.push(`${r}: no es un PNG`); continue; }
    if (c.tipo !== 6 || c.bits !== 8) mal.push(`${r}: debe ser RGBA de 8 bits`);
    const cat = r.split("/")[0];
    if (TAM[cat] && (c.ancho !== TAM[cat][0] || c.alto !== TAM[cat][1])) mal.push(`${r}: mide ${c.ancho}×${c.alto} y debe medir ${TAM[cat].join("×")}`);
    if (cat === "stations") {
      const id = path.basename(r, ".png").split("-")[0];
      // (las de las casillas miden lo que su clase de casilla, estén en el local que estén)
      const f = C.formas[id], z = f ? Object.values(C.casillas).find((k) => k.clase === f.clase) : C.zonas.estaciones[id];
      if (!z) { mal.push(`${r}: no hay estación «${id}»`); continue; }
      if (c.ancho !== (z.w + 2 * MARGEN) * 2) mal.push(`${r}: ancho ${c.ancho}, debe ser ${(z.w + 2 * MARGEN) * 2}`);
      if (c.alto < (z.h + 2 * MARGEN) * 2 || c.alto % 2) mal.push(`${r}: alto ${c.alto}, debe ser par y al menos ${(z.h + 2 * MARGEN) * 2}`);
      const base = path.join(ASSETS, "stations", id + ".png");
      if (r !== `stations/${id}.png` && fs.existsSync(base)) {
        const b = cabeceraPNG(base);
        if (b.ancho !== c.ancho || b.alto !== c.alto) mal.push(`${r}: la capa no mide lo mismo que stations/${id}.png`);
      }
    }
  }
  // catálogo de la fábrica: fuente y licencia de cada sprite
  const cat = path.join(__dirname, "catalogo.json");
  if (fs.existsSync(cat)) {
    const lista = JSON.parse(fs.readFileSync(cat, "utf8"));
    for (const e of lista) {
      if (!e.licencia || e.licencia === "?") mal.push(`catalogo.json: ${e.ruta} sin licencia`);
      if (!hay.includes(e.ruta)) mal.push(`catalogo.json: ${e.ruta} no está generado`);
    }
  }
  return mal;
}

module.exports = { validar };
if (require.main === module) {
  const mal = validar();
  console.log(mal.length ? mal.map((m) => "  ✗ " + m).join("\n") : `sprites correctos (${pngs(ASSETS).length})`);
  process.exit(mal.length ? 1 : 0);
}
