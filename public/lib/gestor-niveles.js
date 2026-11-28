// gestor-niveles.js: orden, desbloqueo y mejores estrellas de los niveles de un juego (Level
// Manager + Progress Manager), guardados en un almacén con getItem/setItem (localStorage en el
// navegador, memoria en Node). Lo comparten los juegos: cada uno con su `clave`.
//
//   const g = new MesaGestorNiveles(niveles, localStorage, "mijuego.progreso");
//   g.desbloqueado(i) · g.estrellas(i) · g.completar(i, estrellas) · g.inicial()
//
// Los niveles con `mio: true` (hechos con un editor) o `abierto: true` están siempre abiertos y
// no cuentan para saber por dónde se empieza.
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica();
  else raiz.MesaGestorNiveles = fabrica();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  function memoria() {
    const m = new Map();
    return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
  }

  const suelto = (n) => !!(n.mio || n.abierto);

  class GestorNiveles {
    constructor(niveles, almacen = memoria(), clave = "mesa.progreso") {
      this.niveles = niveles;
      this.almacen = almacen;
      this.clave = clave;
      let p = {};
      try { p = JSON.parse(almacen.getItem(clave)) || {}; } catch {}
      this.mejores = p.estrellas && typeof p.estrellas === "object" ? p.estrellas : {};
    }

    get total() { return this.niveles.length; }
    nivel(i) { return this.niveles[i]; }
    estrellas(i) { return this.mejores[this.niveles[i].id] || 0; }
    completado(i) { return this.estrellas(i) > 0; }
    desbloqueado(i) { return i === 0 || suelto(this.niveles[i]) || this.completado(i - 1) || this.completado(i); }
    inicial() {
      const normales = this.niveles.filter((n) => !suelto(n)).length;
      const i = this.niveles.findIndex((n, k) => !suelto(n) && !this.completado(k));
      return i === -1 ? Math.max(0, normales - 1) : i;
    }

    completar(i, estrellas) {
      const id = this.niveles[i].id;
      this.mejores[id] = Math.max(this.mejores[id] || 0, estrellas);
      try { this.almacen.setItem(this.clave, JSON.stringify({ estrellas: this.mejores })); } catch {}
    }
  }

  GestorNiveles.memoria = memoria;
  return GestorNiveles;
});
