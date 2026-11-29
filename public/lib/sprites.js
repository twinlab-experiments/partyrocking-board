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
//   S.enCaja(ctx, ruta, caja, x, y, {color, escala})   la dibuja sobre su caja alrededor de un apoyo
//   S.patron(ctx, ruta, periodo, color) un patrón que se repite cada `periodo` unidades (texturas)
//   S.cuantas()                        cuántas hay cargadas
//
// - El manifest es un array de rutas relativas ("ingredients/raw/tomate.webp"). Solo se piden las
//   que están en la lista: no hay errores 404 por las imágenes que no existen.
// - Los juegos piden siempre las imágenes por su nombre .png: el fichero puede ser un WebP (lo que
//   genera la fábrica: pesa unas 7 veces menos) o un PNG.
// - ?sprites=0 en la dirección no carga ninguna: el juego se ve con sus dibujos por código.
// - enCaja: los juegos de vista lateral (Tiny Rescue, Paper Ball) dicen, para cada sprite, qué
//   trozo del mundo cubre alrededor de su punto de apoyo: caja = [x0, y0, x1, y1] en unidades del
//   mundo (la misma con la que lo encuadra la fábrica). Se dibuja en (x + x0, y + y0).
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
      this.patrones = new Map();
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

    enCaja(ctx, ruta, caja, x, y, { color = null, escala = 1 } = {}) {
      const img = caja && (color ? this.tenida(ruta, color) : this.imagen(ruta));
      if (!img) return false;
      const [x0, y0, x1, y1] = caja;
      ctx.drawImage(img, x + x0 * escala, y + y0 * escala, (x1 - x0) * escala, (y1 - y0) * escala);
      return true;
    }

    // Un patrón con la textura (teñida, si se da color) a `periodo` unidades por repetición,
    // anclado al origen de las coordenadas en las que se pinte. Uno por ruta y color.
    patron(ctx, ruta, periodo, color = null) {
      const clave = ruta + "|" + (color || "");
      if (this.patrones.has(clave)) return this.patrones.get(clave);
      const img = color ? this.tenida(ruta, color) : this.imagen(ruta);
      if (!img) return null;
      const p = ctx.createPattern(img, "repeat");
      if (p.setTransform && typeof DOMMatrix !== "undefined") p.setTransform(new DOMMatrix().scale(periodo / img.width));
      this.patrones.set(clave, p);
      return p;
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
