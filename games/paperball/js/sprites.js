// Paper Ball: sus imágenes (sprites) de papel recortado, sobre el cargador común de la plataforma
// (public/lib/sprites.js, MesaSprites). Las genera la fábrica (tools/fabrica-sprites/juegos/
// paperball/); si una no está, o con ?sprites=0, se dibuja por código como siempre. Los trazos de
// cera (lo que dibuja el jugador, los contornos) siguen siempre por código.
//
// Cada sprite cubre un trozo del mundo alrededor de su APOYO (el centro de la bola, de una chincheta
// o de un decorado; el centro de la base de la papelera): CAJAS[ruta] = [x0, y0, x1, y1] en unidades
// del mundo, a 2 px por unidad. Así se dibuja exactamente donde el dibujo por código. (Estas cajas
// son las de la fábrica; la validación comprueba que el tamaño de cada imagen coincide.)
//
//   PBSprites.en(ctx, ruta, x, y, {color, escala})  dibuja con el apoyo en (x, y); color: la tiñe
//   PBSprites.patron(ctx, ruta, color)               un patrón que se repite (la cartulina)
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica(null);
  else raiz.PBSprites = fabrica(raiz.MesaSprites);
})(typeof self !== "undefined" ? self : this, function (MesaSprites) {
  "use strict";

  const CAJAS = {
    "objects/bola.png": [-32, -32, 32, 32],
    "objects/papelera.png": [-140, -212, 152, 26],
    "objects/papelera-fondo.png": [-140, -212, 152, 26],
    "objects/chincheta.png": [-16, -16, 24, 26],
    "decor/sol.png": [-126, -126, 140, 142],          // (radio 70)
    "decor/nube.png": [-118, -84, 130, 80],           // (tamaño 1)
    "decor/engranaje.png": [-48, -48, 58, 60],        // (radio 40)
    "decor/luna.png": [-66, -66, 72, 74],             // (radio 60)
    "decor/estrella.png": [-12, -12, 16, 16],         // (radio 10; gris: se tiñe)
    "decor/hierba.png": [-26, -36, 30, 8],
    "decor/flecha.png": [-84, -56, 16, 18],
    "objects/eje.png": [-14, -14, 20, 22],
    // máquinas (en el marco de cada una, como en el dibujo por código)
    "machines/muelle-base.png": [-80, 8, 86, 32],      // (ancho 150: se estira)
    "machines/muelle-resortes.png": [-56, 0, 56, 18],
    "machines/muelle-tapa.png": [-84, -6, 84, 10],
    "machines/extremos/cinta-izq.png": [-2, -2, 26, 28],   // (apoyo: la esquina de arriba a la izquierda)
    "machines/extremos/cinta-der.png": [-26, -2, 2, 28],   // (apoyo: la esquina de arriba a la derecha)
    "machines/rodillo.png": [-10, -10, 10, 10],
    "machines/extremos/ventilador-izq.png": [-2, -2, 12, 48],
    "machines/extremos/ventilador-der.png": [-12, -2, 2, 48],
    "machines/helice.png": [-22, -22, 22, 22],
    "machines/boton-base.png": [-72, -10, 80, 10],     // (ancho 120: se estira)
    "machines/boton-tapa.png": [-66, -20, 66, 0],      // (gris: roja o verde)
    // personajes (apoyo: la punta)
    "characters/cera.png": [-16, -96, 16, 4],          // (gris: se tiñe del color de la cera)
    "characters/cera-papel.png": [-16, -96, 16, 4],
    "characters/lapiz.png": [-14, -116, 14, 4],
  };
  // texturas que se repiten: unidades del mundo por repetición (la cinta y el ventilador, a lo ancho)
  const TEXTURAS = { "textures/cartulina.png": 256, "textures/cinta.png": 32, "textures/ventilador.png": 28 };

  if (!MesaSprites) return { CAJAS, TEXTURAS };      // (en Node: solo los datos, para la validación)

  const S = new MesaSprites({ base: "assets/" });
  return {
    CAJAS, TEXTURAS,
    en: (ctx, ruta, x, y, op) => S.enCaja(ctx, ruta, CAJAS[ruta], x, y, op),
    patron: (ctx, ruta, color) => (TEXTURAS[ruta] ? S.patron(ctx, ruta, TEXTURAS[ruta], color) : null),
    cargar: () => S.cargar(), imagen: (r) => S.imagen(r), cuantas: () => S.cuantas(),
  };
});
