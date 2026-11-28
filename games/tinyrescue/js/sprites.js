// Tiny Rescue: sus imágenes (sprites), sobre el cargador común de la plataforma
// (public/lib/sprites.js, MesaSprites). Las genera la fábrica (tools/fabrica-sprites/juegos/
// tinyrescue/); si una no está, o con ?sprites=0, se dibuja por código como siempre.
//
// Cada sprite cubre un trozo del mundo alrededor de su APOYO (los pies de un tini, el centro de la
// base de una pieza, la puerta de una casa): CAJAS[ruta] = [x0, y0, x1, y1] en unidades del mundo,
// a 2 px por unidad. Así se dibuja exactamente donde el dibujo por código. (Estas cajas son las de
// la fábrica; la validación comprueba que el tamaño de cada imagen coincide.)
//
//   TRSprites.en(ctx, ruta, x, y, {color, escala})  dibuja con el apoyo en (x, y); color: la tiñe
//   TRSprites.patron(ctx, ruta, color)               un patrón que se repite (texturas del terreno)
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica(null);
  else raiz.TRSprites = fabrica(raiz.MesaSprites);
})(typeof self !== "undefined" ? self : this, function (MesaSprites) {
  "use strict";

  const CAJAS = {
    "characters/tini-cuerpo.png": [-30, -54, 30, 6],
    "characters/tini-oreja.png": [-12, -40, 12, 4],
    "pieces/puente.png": [-132, -24, 132, 58],
    "pieces/trampolin.png": [-56, -40, 56, 8],
    "pieces/trampolin-lona.png": [-56, -40, 56, 8],
    "buildings/casa.png": [-72, -152, 72, 8],
    "buildings/casa-tejado.png": [-72, -152, 72, 8],
    "buildings/meta.png": [-76, -168, 76, 8],
    "buildings/meta-tejado.png": [-76, -168, 76, 8],
    "decor/arbol.png": [-76, -160, 76, 8],
    "decor/flor.png": [-28, -30, 28, 6],
    "decor/arbusto.png": [-58, -66, 58, 8],
    "decor/seta.png": [-22, -38, 22, 4],
    "decor/roca.png": [-66, -72, 66, 8],
    "backdrop/nube.png": [-104, -60, 104, 62],
    "backdrop/isla.png": [-104, -118, 104, 96],
    "pieces/rampa.png": [-86, -92, 86, 8],
    "pieces/rampa-izq.png": [-86, -92, 86, 8],
    "pieces/escalera.png": [-26, -178, 26, 8],
    "pieces/barrera.png": [-38, -94, 38, 8],
    "pieces/ventilador.png": [-42, -70, 42, 8],
    "pieces/ventilador-izq.png": [-42, -70, 42, 8],
    "pieces/ventilador-arriba.png": [-66, -36, 66, 14],
    "pieces/ventilador-aspas.png": [-24, -24, 24, 24],
    "pieces/flecha.png": [-36, -76, 36, 8],
    "pieces/flecha-izq.png": [-36, -76, 36, 8],
    "pieces/colchon.png": [-70, -40, 70, 10],
    "pieces/globos.png": [-22, -66, 22, 8],
    "pieces/globo.png": [-16, -18, 16, 22],
    "elements/boton.png": [-36, -26, 36, 6],
    "elements/boton-tapa.png": [-36, -26, 36, 6],
    "elements/puerta.png": [-20, -244, 20, 6],
    "elements/erizo.png": [-62, -72, 54, 8],
    "elements/baya.png": [-20, -26, 20, 20],
  };
  const TEXTURAS = { "textures/roca.png": 256, "textures/cesped.png": 256 };   // unidades del mundo por repetición

  if (!MesaSprites) return { CAJAS, TEXTURAS };      // (en Node: solo los datos, para la validación)

  const S = new MesaSprites({ base: "assets/" });
  const patrones = new Map();

  function en(ctx, ruta, x, y, { color = null, escala = 1 } = {}) {
    const caja = CAJAS[ruta];
    const img = caja && (color ? S.tenida(ruta, color) : S.imagen(ruta));
    if (!img) return false;
    const [x0, y0, x1, y1] = caja;
    ctx.drawImage(img, x + x0 * escala, y + y0 * escala, (x1 - x0) * escala, (y1 - y0) * escala);
    return true;
  }

  // Un patrón con la textura (teñida) a su tamaño en el mundo; anclado al origen del mundo.
  function patron(ctx, ruta, color) {
    const clave = ruta + (color || "");
    if (patrones.has(clave)) return patrones.get(clave);
    const img = color ? S.tenida(ruta, color) : S.imagen(ruta);
    if (!img || !TEXTURAS[ruta]) return null;
    const p = ctx.createPattern(img, "repeat");
    const k = TEXTURAS[ruta] / img.width;
    if (p.setTransform && typeof DOMMatrix !== "undefined") p.setTransform(new DOMMatrix().scale(k));
    patrones.set(clave, p);
    return p;
  }

  return {
    CAJAS, TEXTURAS, en, patron,
    cargar: () => S.cargar(), imagen: (r) => S.imagen(r), tenida: (r, c) => S.tenida(r, c), cuantas: () => S.cuantas(),
  };
});
