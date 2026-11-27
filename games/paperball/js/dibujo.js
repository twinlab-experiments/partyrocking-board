// Paper Ball Physics: sistema de dibujo (Drawing System). Sin DOM.
//
// Lleva los trazos que se están dibujando, uno por dedo o puntero (varios jugadores pueden
// dibujar a la vez). Un trazo no puede atravesar nada: si choca con un objeto, se para ahí.
// Al terminar, lo simplifica y lo convierte en cuerpo físico a través de la partida.
//
//   empezar(id, p)   → true si se puede empezar ahí (no dentro de algo)
//   mover(id, p)     → añade puntos (con distancia mínima); devuelve lo avanzado (para el sonido)
//   terminar(id)     → el cuerpo creado, o null
//   cancelar(id)
//   activos()        → [{puntos, color, bloqueado}] para dibujarlos en tiempo real
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica(require("./config.js"), require("./geometria.js"));
  else raiz.PBDibujo = fabrica(raiz.PBConfig, raiz.PBGeometria);
})(typeof self !== "undefined" ? self : this, function (C, G) {
  "use strict";

  class SistemaDibujo {
    constructor(partida, config = C) {
      this.partida = partida;
      this.C = config;
      this.trazos = new Map();
      this.siguienteColor = 0;
      this.colorElegido = null;   // null: cada trazo con el siguiente color (arcoíris); si no, ese color
      this.oyentes = {};
    }

    on(evento, fn) { (this.oyentes[evento] = this.oyentes[evento] || []).push(fn); }
    _emitir(evento, dato) { for (const fn of this.oyentes[evento] || []) fn(dato); }

    _dentroDelMundo(p) {
      const { ancho, alto } = this.C.mundo;
      return { x: Math.max(0, Math.min(ancho, p.x)), y: Math.max(0, Math.min(alto, p.y)) };
    }

    empezar(id, p) {
      p = this._dentroDelMundo(p);
      if (this.partida.fisica.ocupado(p)) return false;
      const colores = this.C.dibujo.colores;
      const color = this.colorElegido || colores[this.siguienteColor++ % colores.length];
      this.trazos.set(id, { puntos: [p], color, bloqueado: false });
      return true;
    }

    mover(id, p) {
      const t = this.trazos.get(id);
      if (!t || t.bloqueado) return 0;
      p = this._dentroDelMundo(p);
      const ultimo = t.puntos[t.puntos.length - 1];
      const d = G.dist(ultimo, p);
      if (d < this.C.dibujo.pasoMin) return 0;
      // Avanza en pasos cortos para no saltarse objetos finos.
      const n = Math.ceil(d / (this.C.dibujo.grosor * 0.75));
      let avance = 0;
      for (let i = 1; i <= n; i++) {
        const q = { x: ultimo.x + ((p.x - ultimo.x) * i) / n, y: ultimo.y + ((p.y - ultimo.y) * i) / n };
        const prev = t.puntos[t.puntos.length - 1];
        if (this.partida.fisica.bloqueado(prev, q)) {
          t.bloqueado = true;
          this._emitir("bloqueado", { punto: prev, color: t.color });
          break;
        }
        if (i === n || G.dist(prev, q) >= this.C.dibujo.pasoMin) { t.puntos.push(q); avance += G.dist(prev, q); }
      }
      return avance;
    }

    terminar(id) {
      const t = this.trazos.get(id);
      if (!t) return null;
      this.trazos.delete(id);
      const forma = G.prepararTrazo(t.puntos, { ...this.C.dibujo, bloqueado: t.bloqueado });
      if (!forma) return null;
      // Un puntito no puede aparecer dentro de algo.
      if (forma.tipo === "punto" && this.partida.fisica.ocupado(forma.centro)) return null;
      return this.partida.dibujar(forma, t.color);
    }

    cancelar(id) { this.trazos.delete(id); }
    cancelarTodo() { this.trazos.clear(); }

    activos() { return [...this.trazos.values()]; }

    // Dibuja un trazo entero de golpe (pruebas, demostraciones, futuras repeticiones).
    trazar(puntos, id = "auto") {
      if (!this.empezar(id, puntos[0])) return null;
      for (const p of puntos.slice(1)) this.mover(id, p);
      return this.terminar(id);
    }
  }

  return SistemaDibujo;
});
