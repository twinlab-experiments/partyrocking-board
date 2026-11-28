// Tiny Rescue: reglas propias de sus sprites (las usa tools/fabrica-sprites/validar-assets.js).
//   cada sprite con apoyo mide 2 × su caja en el mundo (games/tinyrescue/js/sprites.js, CAJAS), que
//   es la misma con la que lo encuadra la fábrica; las texturas, 2 × su repetición (TEXTURAS) de ancho.
const path = require("path");

module.exports = function ({ RAIZ, hay, cabeceras, logico }) {
  const mal = [];
  const { CAJAS, TEXTURAS } = require(path.join(RAIZ, "games", "tinyrescue", "js", "sprites.js"));
  for (const r of hay) {
    const c = cabeceras[r], l = logico(r);
    if (!c) continue;
    if (CAJAS[l]) {
      const [x0, y0, x1, y1] = CAJAS[l];
      if (c.ancho !== (x1 - x0) * 2 || c.alto !== (y1 - y0) * 2) mal.push(`${r}: mide ${c.ancho}×${c.alto} y su caja pide ${(x1 - x0) * 2}×${(y1 - y0) * 2}`);
    } else if (TEXTURAS[l]) {
      if (c.ancho !== TEXTURAS[l] * 2) mal.push(`${r}: ${c.ancho} de ancho y su repetición pide ${TEXTURAS[l] * 2}`);
    } else mal.push(`${r}: el juego no sabe dónde va (añádelo a CAJAS o TEXTURAS en js/sprites.js)`);
  }
  return mal;
};
