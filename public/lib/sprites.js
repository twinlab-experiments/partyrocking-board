// sprites.js: las imágenes (sprites) de un juego, con su dibujo por código como respaldo. Lo
// comparten los juegos (como gestor-niveles.js y sonido.js); los sprites los genera la fábrica
// de tools/fabrica-sprites/.
//
//   const S = new MesaSprites({ base: "assets/", margen: 36 });
//   S.cargar()                         lee <base>manifest.json y carga (y decodifica) lo que diga
//   S.imagen("dishes/pizza.png")       la imagen ya cargada, o null (entonces: dibujo por código)
//   S.centrada(ctx, ruta, x, y, lado)  la dibuja centrada en (x, y), cabiendo en un cuadrado
//   S.enRect(ctx, ruta, z)             la dibuja sobre el rectángulo z (ver abajo)
//   S.tenida(ruta, color)              la capa en gris teñida de un color (un lienzo, guardado)
//   S.cuantas()                        cuántas hay cargadas
//
// - El manifest es un array de rutas relativas ("ingredients/raw/tomate.webp"). Solo se piden las
//   que están en la lista: no hay errores 404 por las imágenes que no existen.
// - Los juegos piden siempre las imágenes por su nombre .png: el fichero puede ser un WebP (lo que
//   genera la fábrica: pesa unas 7 veces menos) o un PNG.
// - ?sprites=0 en la dirección no carga ninguna: el juego se ve con sus dibujos por código.
// - enRect: las imágenes hechas con el encuadre de un rectángulo del escenario (estaciones,
//   muebles…) miden 2× el rectángulo más `margen` px a los lados y abajo, y lo que haga falta
//   arriba (lo que sobresale): ese margen de arriba se deduce del tamaño de la imagen.
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica();
  else raiz.MesaSprites = fabrica();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const logico = (ruta) => ruta.replace(/\.webp$/, ".png");

  class Sprites {
    constructor({ base = "assets/", margen = 36 } = {}) {
      this.base = base;
      this.margen = margen;
      this.imagenes = new Map();     // ruta lógica (.png) → Image, cuando ha cargado
      this.tenidas = new Map();
    }

    static apagados() {
      return typeof location !== "undefined" && new URLSearchParams(location.search).get("sprites") === "0";
    }

    cargar() {
      if (typeof fetch === "undefined" || Sprites.apagados()) return Promise.resolve();
      const base = this.base;
      return fetch(base + "manifest.json")
        .then((r) => (r.ok ? r.json() : []))
        .then((lista) => Promise.all((Array.isArray(lista) ? lista : []).map((ruta) => new Promise((ok) => {
          const img = new Image();
          // decodificada antes de usarla (así el primer dibujo no da tirones)
          img.onload = () => (img.decode ? img.decode() : Promise.resolve()).catch(() => {}).then(() => { this.imagenes.set(logico(ruta), img); ok(); });
          img.onerror = () => ok();
          img.src = base + ruta;
        }))))
        .catch(() => {});
    }

    imagen(ruta) { return this.imagenes.get(ruta) || null; }
    cuantas() { return this.imagenes.size; }

    centrada(ctx, ruta, x, y, lado) {
      const img = this.imagen(ruta);
      if (!img) return false;
      const k = lado / Math.max(img.width, img.height);
      ctx.drawImage(img, x - (img.width * k) / 2, y - (img.height * k) / 2, img.width * k, img.height * k);
      return true;
    }

    enRect(ctx, ruta, z) {
      const img = this.imagen(ruta);
      if (!img) return false;
      const M = this.margen, w = img.width / 2, h = img.height / 2, arriba = h - z.h - M;
      ctx.drawImage(img, z.x - M, z.y - arriba, w, h);
      return true;
    }

    // Multiplica la capa por el color y la recorta con su transparencia: una capa en gris claro
    // sirve para cualquier color (ropa, piel, pelo…) con su volumen. Una vez por ruta y color.
    tenida(ruta, color) {
      const clave = ruta + color;
      if (this.tenidas.has(clave)) return this.tenidas.get(clave);
      const img = this.imagen(ruta);
      if (!img || typeof document === "undefined") return null;
      const c = document.createElement("canvas");
      c.width = img.width; c.height = img.height;
      const g = c.getContext("2d");
      g.drawImage(img, 0, 0);
      g.globalCompositeOperation = "multiply";
      g.fillStyle = color; g.fillRect(0, 0, c.width, c.height);
      g.globalCompositeOperation = "destination-in";
      g.drawImage(img, 0, 0);
      this.tenidas.set(clave, c);
      return c;
    }
  }

  Sprites.logico = logico;
  return Sprites;
});
