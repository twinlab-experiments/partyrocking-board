// Tiny Chefs: imágenes de los gráficos (sprites), con el dibujo por código como respaldo.
//
// Lee assets/manifest.json: la lista de ficheros que hay en assets/ (rutas relativas, por ejemplo
// "ingredients/raw/tomate.png"). Solo se piden los que están en la lista, así no hay errores 404
// por las imágenes que aún no existen. Si una imagen no está (o no ha cargado todavía), las
// funciones de dibujo usan su dibujo por código.
//
//   TCSprites.imagen("dishes/pizza.png")  → la imagen ya cargada, o null
//
// Nombres (ver ASSETS.md): ingredients/raw/<ing>.png · ingredients/prepared/<ing>-<estado>.png ·
// dishes/<receta>.png · tools/<utensilio>.png
(function (raiz) {
  "use strict";
  const imagenes = new Map();     // ruta → Image (cuando ha cargado)

  function cargar(base = "assets/") {
    if (typeof fetch === "undefined") return Promise.resolve();
    return fetch(base + "manifest.json")
      .then((r) => (r.ok ? r.json() : []))
      .then((lista) => Promise.all((Array.isArray(lista) ? lista : []).map((ruta) => new Promise((ok) => {
        const img = new Image();
        img.onload = () => { imagenes.set(ruta, img); ok(); };
        img.onerror = () => ok();
        img.src = base + ruta;
      }))))
      .catch(() => {});
  }

  const imagen = (ruta) => imagenes.get(ruta) || null;

  // La ruta de cada cosa.
  const rutaComida = (a) => (a.estado === "crudo" ? `ingredients/raw/${a.ing}.png` : `ingredients/prepared/${a.ing}-${a.estado}.png`);

  raiz.TCSprites = { cargar, imagen, rutaComida, cuantas: () => imagenes.size };
})(typeof self !== "undefined" ? self : this);
