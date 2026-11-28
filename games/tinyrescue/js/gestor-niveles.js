// Tiny Rescue: gestor de niveles (Level Manager). Orden, desbloqueo y mejores estrellas,
// guardados en un almacén con getItem/setItem (localStorage en el navegador, memoria en Node).
// Los niveles hechos con el editor (nivel.mio) van después de los de la aventura: siempre están
// abiertos y no cuentan para saber por dónde se empieza.
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica();
  else raiz.TRGestorNiveles = fabrica();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const CLAVE = "tinyrescue.progreso";

  function memoria() {
    const m = new Map();
    return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
  }

  class GestorNiveles {
    constructor(niveles, almacen = memoria()) {
      this.niveles = niveles;
      this.almacen = almacen;
      let p = {};
      try { p = JSON.parse(almacen.getItem(CLAVE)) || {}; } catch {}
      this.mejores = p.estrellas && typeof p.estrellas === "object" ? p.estrellas : {};
    }

    get total() { return this.niveles.length; }
    nivel(i) { return this.niveles[i]; }
    estrellas(i) { return this.mejores[this.niveles[i].id] || 0; }
    completado(i) { return this.estrellas(i) > 0; }
    desbloqueado(i) { return i === 0 || !!this.niveles[i].mio || this.completado(i - 1) || this.completado(i); }
    inicial() {
      const aventura = this.niveles.filter((n) => !n.mio).length;
      const i = this.niveles.findIndex((n, k) => !n.mio && !this.completado(k));
      return i === -1 ? Math.max(0, aventura - 1) : i;
    }

    completar(i, estrellas) {
      const id = this.niveles[i].id;
      this.mejores[id] = Math.max(this.mejores[id] || 0, estrellas);
      try { this.almacen.setItem(CLAVE, JSON.stringify({ estrellas: this.mejores })); } catch {}
    }
  }

  return GestorNiveles;
});
