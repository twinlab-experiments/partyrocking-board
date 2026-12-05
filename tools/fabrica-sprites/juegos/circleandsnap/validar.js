// Fábrica de sprites, Circle & Snap: reglas propias de sus sprites (las llama validar-assets.js).
//   - el arte ilustrado (receta.json) está entero: cada salida existe y es EXACTAMENTE la que produjo
//     la importación (importados.json guarda su sha256): si otra cosa la sobrescribe (p. ej. el motor
//     2d con un fondo procedural), falla;
//   - ilustrado.js (los datos que usa el juego) tiene una entrada por salida de la receta, y cada una
//     mide lo que dice;
//   - los másteres de la receta son los del inventario de producción (mismo sha256);
//   - las figuras que la receta reemplaza siguen teniendo su dibujo por código (el perfil clásico).
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const sha = (ruta) => crypto.createHash("sha256").update(fs.readFileSync(ruta)).digest("hex");

module.exports = function validarCircleSnap({ J, RAIZ, ASSETS, hay, cabeceras }) {
  const mal = [];
  if (!J.receta) return mal;
  const receta = JSON.parse(fs.readFileSync(path.join(J.dir, J.receta), "utf8"));
  const regRuta = path.join(J.dir, "importados.json");
  const reg = fs.existsSync(regRuta) ? JSON.parse(fs.readFileSync(regRuta, "utf8")) : {};
  const meta = require(path.join(RAIZ, receta.metadatos)).SPRITES;
  const ids = receta.salidas.map((s) => s.id);
  for (const s of receta.salidas) {
    const r = s.id + ".webp";
    if (!hay.includes(r)) { mal.push(`ilustrado: falta ${r} (python tools/fabrica-sprites/juegos/circleandsnap/importar.py)`); continue; }
    const esperado = reg[s.id] && reg[s.id].sha256;
    if (!esperado) mal.push(`ilustrado: ${s.id} no está en importados.json`);
    else if (sha(path.join(ASSETS, r)) !== esperado) mal.push(`ilustrado: ${r} no es el que importó la receta (¿sobrescrito?)`);
    const m = meta[s.id], c = cabeceras[r];
    if (!m) mal.push(`ilustrado.js: falta ${s.id}`);
    else if (c && (c.ancho !== m.tam[0] || c.alto !== m.tam[1])) mal.push(`ilustrado.js: ${s.id} dice ${m.tam.join("×")} y mide ${c.ancho}×${c.alto}`);
  }
  for (const id of Object.keys(meta)) if (!ids.includes(id)) mal.push(`ilustrado.js: ${id} no está en la receta`);
  // los másteres, los del inventario de producción
  const invRuta = path.join(RAIZ, path.dirname(receta.origen), "inventario.json");
  if (fs.existsSync(invRuta)) {
    const inv = {};
    for (const a of JSON.parse(fs.readFileSync(invRuta, "utf8")).archivos) inv[a.archivo.replace(/^originales\//, "")] = a.sha256;
    for (const [m, h] of Object.entries(receta.masters)) if (inv[m] !== h) mal.push(`receta: el sha256 de ${m} no es el del inventario`);
  }
  // lo que reemplaza la receta conserva su dibujo por código (perfil clásico, ?sprites=0)
  const ARTE = require(path.join(RAIZ, J.figuras));
  for (const s of receta.salidas) if (s.reemplaza && !ARTE.figura(s.id)) mal.push(`receta: ${s.id} reemplaza un sprite sin dibujo por código`);
  return mal;
};
