// Paper Ball Physics: gestor de niveles (Level Manager).
// Sabe cuántos niveles hay, cuáles están desbloqueados, cuáles completados y la mejor
// puntuación (estrellas) de cada uno. El progreso se guarda en un almacén con
// getItem/setItem (localStorage en el navegador, un objeto en memoria en las pruebas).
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
      this.mejores = p.estrellas && typeof p.estrellas === "object" ? p.estrellas : {};
    }

    get total() { return this.niveles.length; }
    get mundos() { return this.niveles.mundos || [{ nombre: "", icono: "", papel: "cuaderno" }]; }
    get libre() { return this.niveles.libre || null; }
    // Índices de los niveles de un mundo.
    delMundo(m) { return this.niveles.map((n, i) => ((n.mundo || 0) === m ? i : -1)).filter((i) => i >= 0); }
    nivel(i) { return this.niveles[i]; }
    completado(i) { return this.completados.has(this.niveles[i].id); }
    estrellas(i) { return this.mejores[this.niveles[i].id] || (this.completado(i) ? 1 : 0); }

    // Se puede jugar el 1, y cada uno cuyo anterior está completado.
    desbloqueado(i) { return i === 0 || this.completado(i - 1) || this.completado(i); }

    // El primero sin completar (o el último).
    inicial() {
      const i = this.niveles.findIndex((_, k) => !this.completado(k));
      return i === -1 ? this.total - 1 : i;
    }

    completar(i, estrellas = 1) {
      const id = this.niveles[i].id;
      this.completados.add(id);
      this.mejores[id] = Math.max(this.mejores[id] || 0, estrellas);
      try { this.almacen.setItem(CLAVE, JSON.stringify({ completados: [...this.completados], estrellas: this.mejores })); } catch {}
    }
  }

  return GestorNiveles;
});
