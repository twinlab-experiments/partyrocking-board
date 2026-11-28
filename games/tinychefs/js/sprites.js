// Tiny Chefs: imágenes de los gráficos (sprites), con el dibujo por código como respaldo.
//
// Lee assets/manifest.json: la lista de ficheros que hay en assets/ (rutas relativas, por ejemplo
// "ingredients/raw/tomate.webp"). El juego los pide siempre por su nombre .png: el fichero puede
// ser un WebP (lo que genera la fábrica: pesa unas 7 veces menos) o un PNG. Solo se piden los que están en la lista, así no hay errores 404
// por las imágenes que aún no existen. Si una imagen no está (o no ha cargado todavía), las
// funciones de dibujo usan su dibujo por código.
//
//   TCSprites.imagen("dishes/pizza.png")  → la imagen ya cargada, o null
//
// Nombres (ver ASSETS.md): ingredients/raw/<ing>.png · ingredients/prepared/<ing>-<estado>.png ·
// dishes/<receta>.png · tools/<utensilio>.png · stations/<estación>.png (y <estación>-<huecos>.png
// para la cocina ampliada)…
//
// ?sprites=0 no carga ninguna imagen: el juego se ve con los dibujos por código (para comparar).
//
// Estaciones: el sprite mide 2× su rectángulo de config.js más un margen de MARGEN px a los lados
// y abajo (para la sombra) y lo que haga falta arriba (lo que sobresale, como una campana); el
// margen de arriba se deduce del tamaño de la imagen. Así lo genera tools/tinychefs-assets.
(function (raiz) {
  "use strict";
  const imagenes = new Map();     // ruta → Image (cuando ha cargado)

  const MARGEN = 36;

  function cargar(base = "assets/") {
    if (typeof fetch === "undefined") return Promise.resolve();
    if (typeof location !== "undefined" && new URLSearchParams(location.search).get("sprites") === "0") return Promise.resolve();
    return fetch(base + "manifest.json")
      .then((r) => (r.ok ? r.json() : []))
      .then((lista) => Promise.all((Array.isArray(lista) ? lista : []).map((ruta) => new Promise((ok) => {
        const img = new Image();
        // decodificada antes de usarla (así el primer dibujo no da tirones)
        img.onload = () => (img.decode ? img.decode() : Promise.resolve()).catch(() => {}).then(() => { imagenes.set(ruta.replace(/\.webp$/, ".png"), img); ok(); });
        img.onerror = () => ok();
        img.src = base + ruta;
      }))))
      .catch(() => {});
  }

  const imagen = (ruta) => imagenes.get(ruta) || null;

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

  // Cualquier sprite hecho con el encuadre de un rectángulo del escenario (estaciones, muebles):
  // mide 2× el rectángulo más MARGEN a los lados y abajo, y lo que haga falta arriba.
  function enRect(ctx, ruta, z) {
    const img = imagen(ruta);
    if (!img) return false;
    const w = img.width / 2, h = img.height / 2, arriba = h - z.h - MARGEN;
    ctx.drawImage(img, z.x - MARGEN, z.y - arriba, w, h);
    return true;
  }

  // Una capa en gris claro teñida de un color (multiplicar y recortar con su transparencia): así
  // los comensales se combinan con cualquier ropa, piel y pelo sin una imagen por combinación. Se
  // tiñe una vez y se guarda (por ruta y color).
  const tenidas = new Map();
  function tenida(ruta, color) {
    const clave = ruta + color;
    if (tenidas.has(clave)) return tenidas.get(clave);
    const img = imagen(ruta);
    if (!img || typeof document === "undefined") return null;
    const c = document.createElement("canvas");
    c.width = img.width; c.height = img.height;
    const g = c.getContext("2d");
    g.drawImage(img, 0, 0);
    g.globalCompositeOperation = "multiply";
    g.fillStyle = color; g.fillRect(0, 0, c.width, c.height);
    g.globalCompositeOperation = "destination-in";
    g.drawImage(img, 0, 0);
    tenidas.set(clave, c);
    return c;
  }

  raiz.TCSprites = { cargar, imagen, rutaComida, estacion, enRect, tenida, MARGEN, cuantas: () => imagenes.size };
})(typeof self !== "undefined" ? self : this);
