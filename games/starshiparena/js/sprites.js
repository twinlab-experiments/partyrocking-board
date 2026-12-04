// Starship Arena: sus imágenes (sprites), sobre el cargador común (public/lib/sprites.js,
// MesaSprites). Las genera la fábrica (tools/fabrica-sprites/juegos/starshiparena/), en vista
// cenital; si una no está, o con ?sprites=0, se dibuja por código.
//
// Cada sprite tiene su objeto centrado: OCUPA[ruta] dice qué fracción del ancho de la imagen ocupa
// el objeto (el resto es margen para la sombra). Así se dibuja a su tamaño en el mundo:
//   SASprites.dibujar(ctx, ruta, x, y, diametro, angulo, {color, alfa})
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica(null);
  else raiz.SASprites = fabrica(raiz.MesaSprites);
})(typeof self !== "undefined" ? self : this, function (MesaSprites) {
  "use strict";
  // (lo que mide el objeto respecto al ancho de su imagen: lo pone la fábrica al encuadrar)
  const OCUPA = {
    "ships/interceptor-cian.png": 0.78, "ships/interceptor-naranja.png": 0.78,
    "ships/tanque-cian.png": 0.78, "ships/tanque-naranja.png": 0.78,
    "enemies/meteorito-1.png": 0.8, "enemies/meteorito-2.png": 0.8, "enemies/meteorito-3.png": 0.8,
    "enemies/dron.png": 0.8,
    "objects/energia.png": 0.7, "objects/nucleo.png": 0.84, "objects/base.png": 0.9,
    "objects/recarga.png": 0.9, "objects/agujero.png": 0.9,
    "backdrop/planeta-1.png": 0.9, "backdrop/planeta-2.png": 0.9,
  };
  if (!MesaSprites) return { OCUPA };

  const S = new MesaSprites({ base: "assets/" });
  function dibujar(ctx, ruta, x, y, diametro, angulo = 0, op = {}) {
    const img = op.color ? S.tenida(ruta, op.color) : S.imagen(ruta);
    if (!img) return false;
    const w = diametro / (OCUPA[ruta] || 0.8), h = (w * img.height) / img.width;
    ctx.save();
    ctx.translate(x, y);
    if (angulo) ctx.rotate((angulo * Math.PI) / 180);
    if (op.alfa !== undefined) ctx.globalAlpha *= op.alfa;
    ctx.drawImage(img, -w / 2, -h / 2, w, h);
    ctx.restore();
    return true;
  }
  return { OCUPA, dibujar, cargar: () => S.cargar(), imagen: (r) => S.imagen(r), cuantas: () => S.cuantas() };
});
