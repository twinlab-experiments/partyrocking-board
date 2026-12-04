// Starship Arena: reglas propias de sus sprites (las usa tools/fabrica-sprites/validar-assets.js).
//   cada sprite es cuadrado y el juego sabe qué fracción ocupa su objeto (games/starshiparena/js/
//   sprites.js, OCUPA), que es la misma con la que lo encuadra la fábrica.
const path = require("path");

module.exports = function ({ RAIZ, hay, cabeceras, logico }) {
  const mal = [];
  const { OCUPA } = require(path.join(RAIZ, "games", "starshiparena", "js", "sprites.js"));
  for (const r of hay) {
    const c = cabeceras[r];
    if (!c) continue;
    if (c.ancho !== c.alto) mal.push(`${r}: debe ser cuadrado (${c.ancho}×${c.alto})`);
    if (!OCUPA[logico(r)]) mal.push(`${r}: el juego no sabe su tamaño (añádelo a OCUPA en js/sprites.js)`);
  }
  return mal;
};
