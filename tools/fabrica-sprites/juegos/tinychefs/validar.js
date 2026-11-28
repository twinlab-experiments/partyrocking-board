// Tiny Chefs: reglas propias de sus sprites (las usa tools/fabrica-sprites/validar-assets.js).
//   stations/<estación>.png: 2 × (ancho + 2·MARGEN) de ancho, y de alto 2 × (alto + MARGEN + lo de
//     arriba), con el rectángulo de su clase de casilla (config.js), esté en el local que esté;
//   stations/<estación>-<capa>.png: lo mismo que su estación;
//   stations/<local>/<estación>.png: la medida de su casilla propia en ese local (locales.js).
const path = require("path");

const MARGEN = 36;

module.exports = function ({ RAIZ, ASSETS, hay, cabeceras, cabecera, logico }) {
  const mal = [];
  const C = require(path.join(RAIZ, "games", "tinychefs", "js", "config.js"));
  const Locales = require(path.join(RAIZ, "games", "tinychefs", "js", "locales.js"));
  for (const r of hay) {
    if (!r.startsWith("stations/")) continue;
    const c = cabeceras[r];
    if (!c) continue;
    const id = path.basename(logico(r), ".png").split("-")[0];
    const partes = r.split("/"), local = partes.length === 3 ? partes[1] : null;
    const f = C.formas[id];
    const z = local ? Locales.zonas(C, local).estaciones[id] || {} : f ? Object.values(C.casillas).find((k) => k.clase === f.clase) : C.zonas.estaciones[id];
    if (local && !z.propia) { mal.push(`${r}: en el local ${local}, ${id} no tiene casilla propia`); continue; }
    if (!z) { mal.push(`${r}: no hay estación «${id}»`); continue; }
    if (c.ancho !== (z.w + 2 * MARGEN) * 2) mal.push(`${r}: ancho ${c.ancho}, debe ser ${(z.w + 2 * MARGEN) * 2}`);
    if (c.alto < (z.h + 2 * MARGEN) * 2 || c.alto % 2) mal.push(`${r}: alto ${c.alto}, debe ser par y al menos ${(z.h + 2 * MARGEN) * 2}`);
    const base = hay.find((x) => logico(x) === `stations/${id}.png`);
    if (!local && logico(r) !== `stations/${id}.png` && base) {
      const b = cabeceras[base] || cabecera(path.join(ASSETS, base));
      if (b.ancho !== c.ancho || b.alto !== c.alto) mal.push(`${r}: la capa no mide lo mismo que stations/${id}.png`);
    }
  }
  return mal;
};
