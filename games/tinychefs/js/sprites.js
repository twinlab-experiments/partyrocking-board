// Tiny Chefs: sus imágenes (sprites), sobre el cargador común de la plataforma
// (public/lib/sprites.js, MesaSprites: manifest, WebP, ?sprites=0, enRect, capas teñidas). Aquí,
// solo lo propio del juego: la ruta de cada alimento y cómo se pone cada estación.
//
//   TCSprites.imagen("dishes/pizza.png")  → la imagen ya cargada, o null (dibujo por código)
//
// Nombres (ver ASSETS.md): ingredients/raw/<ing>.png · ingredients/prepared/<ing>-<estado>.png ·
// dishes/<receta>.png · tools/<utensilio>.png · stations/<estación>.png (y <estación>-<huecos>.png
// para la cocina ampliada, y stations/<local>/<estación>.png para las de una casilla propia)…
(function (raiz) {
  "use strict";
  const MARGEN = 36;
  const S = new raiz.MesaSprites({ base: "assets/", margen: MARGEN });
  const imagen = (ruta) => S.imagen(ruta);
  const enRect = (ctx, ruta, z) => S.enRect(ctx, ruta, z);

  // La ruta de cada cosa.
  const rutaComida = (a) => (a.estado === "crudo" ? `ingredients/raw/${a.ing}.png` : `ingredients/prepared/${a.ing}-${a.estado}.png`);

  // Dibuja el sprite de una estación sobre su rectángulo `z` (si lo hay). `huecos`: los que tiene
  // ahora (con la cocina ampliada puede haber un sprite propio, <estación>-<huecos>.png).
  // Si la estación tiene una forma propia en su local (z.sprite), solo vale su sprite a medida: si
  // no lo hay, se dibuja por código (el de siempre mediría otra cosa).
  function estacion(ctx, id, z, huecos) {
    if (z.sprite && z.id === id) return enRect(ctx, z.sprite, z);
    if (z.propia && z.id === id) return false;
    return enRect(ctx, (huecos && imagen(`stations/${id}-${huecos}.png`)) ? `stations/${id}-${huecos}.png` : `stations/${id}.png`, z);
  }

  raiz.TCSprites = {
    cargar: () => S.cargar(), imagen, rutaComida, estacion, enRect, MARGEN,
    tenida: (ruta, color) => S.tenida(ruta, color), cuantas: () => S.cuantas(),
  };
})(typeof self !== "undefined" ? self : this);
