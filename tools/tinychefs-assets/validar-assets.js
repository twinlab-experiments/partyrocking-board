// Tiny Chefs: comprueba los sprites de games/tinychefs/assets/ sin navegador (lo usa npm test).
//   - manifest.json es un array de rutas, ordenado, sin repetidos, y coincide con los PNG que hay;
//   - cada sprite (WebP con alfa, o PNG RGBA de 8 bits) mide lo que toca según su categoría (ASSETS.md):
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

// Tamaño y si tiene transparencia: PNG RGBA de 8 bits, o WebP extendido (VP8X) con canal alfa.
function cabeceraPNG(ruta) {
  const b = fs.readFileSync(ruta);
  if (b.length >= 33 && b.readUInt32BE(0) === 0x89504e47) return { ancho: b.readUInt32BE(16), alto: b.readUInt32BE(20), rgba: b[24] === 8 && b[25] === 6 };
  if (b.length >= 30 && b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP") {
    if (b.toString("ascii", 12, 16) !== "VP8X") return { ancho: 0, alto: 0, rgba: false };
    return { ancho: 1 + b.readUIntLE(24, 3), alto: 1 + b.readUIntLE(27, 3), rgba: !!(b[20] & 0x10) };
  }
  return null;
}
// En el juego, los sprites se piden por su nombre .png (el fichero puede ser .webp).
const logico = (r) => r.replace(/\.webp$/, ".png");

function pngs(dir, base = "") {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = base ? base + "/" + e.name : e.name;
    if (e.isDirectory()) out.push(...pngs(path.join(dir, e.name), rel));
    else if (/\.(png|webp)$/.test(e.name)) out.push(rel);
  }
  return out;
}

function validar() {
  const mal = [];
  const C = require(path.join(RAIZ, "games", "tinychefs", "js", "config.js"));
  const Locales = require(path.join(RAIZ, "games", "tinychefs", "js", "locales.js"));
  let manifest;
  try { manifest = JSON.parse(fs.readFileSync(path.join(ASSETS, "manifest.json"), "utf8")); } catch (e) { return ["manifest.json no se puede leer: " + e.message]; }
  if (!Array.isArray(manifest)) return ["manifest.json no es un array"];
  const hay = pngs(ASSETS).sort();
  if (JSON.stringify(manifest) !== JSON.stringify([...new Set(manifest)].sort())) mal.push("manifest.json desordenado o con repetidos");
  for (const r of manifest) if (!hay.includes(r)) mal.push(`manifest.json: ${r} no existe`);
  for (const r of hay) if (!manifest.includes(r)) mal.push(`${r} no está en manifest.json`);
  for (const r of hay) {
    const c = cabeceraPNG(path.join(ASSETS, r));
    if (!c) { mal.push(`${r}: no es un PNG ni un WebP`); continue; }
    if (!c.rgba) mal.push(`${r}: debe tener transparencia (PNG RGBA de 8 bits o WebP con alfa)`);
    if (r.endsWith(".png") && hay.includes(r.replace(/\.png$/, ".webp"))) mal.push(`${r}: está dos veces (PNG y WebP)`);
    const cat = r.split("/")[0];
    if (TAM[cat] && (c.ancho !== TAM[cat][0] || c.alto !== TAM[cat][1])) mal.push(`${r}: mide ${c.ancho}×${c.alto} y debe medir ${TAM[cat].join("×")}`);
    if (cat === "stations") {
      const id = path.basename(logico(r), ".png").split("-")[0];
      // (las de las casillas miden lo que su clase de casilla, estén en el local que estén; las de
      // stations/<local>/ miden lo que su casilla propia en ese local)
      const partes = r.split("/"), local = partes.length === 3 ? partes[1] : null;
      const f = C.formas[id];
      const z = local ? (Locales.zonas(C, local).estaciones[id] || {}) : f ? Object.values(C.casillas).find((k) => k.clase === f.clase) : C.zonas.estaciones[id];
      if (local && !z.propia) { mal.push(`${r}: en el local ${local}, ${id} no tiene casilla propia`); continue; }
      if (!z) { mal.push(`${r}: no hay estación «${id}»`); continue; }
      if (c.ancho !== (z.w + 2 * MARGEN) * 2) mal.push(`${r}: ancho ${c.ancho}, debe ser ${(z.w + 2 * MARGEN) * 2}`);
      if (c.alto < (z.h + 2 * MARGEN) * 2 || c.alto % 2) mal.push(`${r}: alto ${c.alto}, debe ser par y al menos ${(z.h + 2 * MARGEN) * 2}`);
      const base = [".webp", ".png"].map((e) => path.join(ASSETS, "stations", id + e)).find((f) => fs.existsSync(f));
      if (!local && logico(r) !== `stations/${id}.png` && base) {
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
      if (!hay.map(logico).includes(e.ruta)) mal.push(`catalogo.json: ${e.ruta} no está generado`);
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
