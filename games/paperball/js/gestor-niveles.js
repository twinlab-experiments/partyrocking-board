// Paper Ball Physics: gestor de niveles (Level Manager).
// Sabe cuántos niveles hay, cuáles están desbloqueados y cuáles completados.
// El progreso se guarda en un almacén con getItem/setItem (localStorage en el navegador,
// un objeto en memoria en las pruebas).
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica();
  else raiz.PBGestorNiveles = fabrica();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const CLAVE = "paperball.progreso";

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
      this.completados = new Set(Array.isArray(p.completados) ? p.completados : []);
    }

    get total() { return this.niveles.length; }
    nivel(i) { return this.niveles[i]; }
    completado(i) { return this.completados.has(this.niveles[i].id); }

    // Se puede jugar el 1, y cada uno cuyo anterior está completado.
    desbloqueado(i) { return i === 0 || this.completado(i - 1) || this.completado(i); }

    // El primero sin completar (o el último).
    inicial() {
      const i = this.niveles.findIndex((_, k) => !this.completado(k));
      return i === -1 ? this.total - 1 : i;
    }

    completar(i) {
      this.completados.add(this.niveles[i].id);
      try { this.almacen.setItem(CLAVE, JSON.stringify({ completados: [...this.completados] })); } catch {}
    }
  }

  return GestorNiveles;
});
