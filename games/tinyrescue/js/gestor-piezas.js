// Tiny Rescue: gestor de piezas (Piece Manager). Sin DOM.
//
// Es la ÚNICA puerta para cambiar las piezas del escenario. Cualquier mecanismo de entrada
// (arrastrar con el ratón o el dedo, fichas de la mesa, piezas físicas reconocidas por la
// pantalla, sensores externos…) termina llamando a estas operaciones:
//
//   colocar({tipo, id?, x, y, orient?})  → {ok, pieza?, motivo?}    placePiece
//   mover(id, x, y)                      → {ok, motivo?}            movePiece
//   rotar(id, orient?)                   → {ok, motivo?}            rotatePiece (sin orient: la siguiente)
//   quitar(id)                           → bool                     removePiece
//   sinContacto(id) / conContacto(id)    una pieza física que la pantalla deja de ver un momento
//                                        conserva su última posición (no se quita) hasta que
//                                        vuelve a verse, se mueve o se quita explícitamente.
//   valida(tipo, x, y, orient, idIgnorado) → {ok, motivo?}         para la previsualización
//
// Modo cooperativo (repartir(true)): el inventario se reparte entre dos jugadores, "A" y "B",
// cada uno con su panel a un lado de la mesa. Cada pieza recuerda de quién es (`jugador`) y, al
// quitarla, vuelve a su inventario. quedan(tipo, jugador) cuenta las de cada uno; sin jugador,
// las de los dos.
//
// Las posiciones se ajustan a la rejilla del mundo, así las coordenadas son estables.
// Sucesos (on): "cambio" ({accion, pieza}) cada vez que cambia algo.
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica(require("./config.js"), require("./piezas.js"), require("./mundo.js"));
  else raiz.TRGestorPiezas = fabrica(raiz.TRConfig, raiz.TRPiezas, raiz.TRMundo);
})(typeof self !== "undefined" ? self : this, function (C, Piezas, Mundo) {
  "use strict";

  class GestorPiezas {
    constructor(mundo, config = C) {
      this.mundo = mundo;
      this.C = config;
      this.piezas = [];
      this.inventario = {};      // tipo → cuántas tiene el nivel
      this.oyentes = {};
      this.siguienteId = 1;
    }

    on(evento, fn) { (this.oyentes[evento] = this.oyentes[evento] || []).push(fn); }
    _emitir(evento, dato) { for (const fn of this.oyentes[evento] || []) fn(dato); }

    cargarInventario(inventario) {
      this.inventario = { ...inventario };
      this.piezas = [];
      this._repartir();
      this._cambio("vaciar", null);
    }

    // Reparte el inventario entre A y B: la mitad de cada tipo a cada uno y, si hay un número
    // impar, la que sobra va alternando (la primera a A, la siguiente a B…).
    repartir(cooperativo) {
      this.cooperativo = !!cooperativo;
      this.piezas = [];
      this._repartir();
      this._cambio("vaciar", null);
    }

    _repartir() {
      this.reparto = { A: {}, B: {} };
      let impar = 0;
      for (const [tipo, n] of Object.entries(this.inventario)) {
        if (!this.cooperativo) { this.reparto.A[tipo] = n; continue; }
        const extra = n % 2 ? (impar++ % 2 === 0 ? "A" : "B") : null;
        this.reparto.A[tipo] = Math.floor(n / 2) + (extra === "A" ? 1 : 0);
        this.reparto.B[tipo] = Math.floor(n / 2) + (extra === "B" ? 1 : 0);
      }
    }

    usadas(tipo, jugador) { return this.piezas.filter((p) => p.tipo === tipo && (!jugador || p.jugador === jugador)).length; }
    quedan(tipo, jugador) {
      if (!jugador) return (this.inventario[tipo] || 0) - this.usadas(tipo);
      return (this.reparto[jugador][tipo] || 0) - this.usadas(tipo, jugador);
    }
    pieza(id) { return this.piezas.find((p) => p.id === id) || null; }

    ajustar(v) { const g = this.C.mundo.rejilla; return Math.round(v / g) * g; }

    // ¿Se puede poner una pieza así? (dentro del mundo, fuera de la roca y sin montarse en otra)
    valida(tipo, x, y, orient, idIgnorado = null) {
      const def = Piezas.tipo(tipo);
      if (!def) return { ok: false, motivo: "tipo desconocido" };
      const p = { id: "?", tipo, x: this.ajustar(x), y: this.ajustar(y), orient: orient || def.orientaciones[0] };
      const caja = Piezas.caja(p);
      if (!this.mundo.dentroDelMundo({ x: caja.x + caja.w / 2, y: caja.y }) || !this.mundo.dentroDelMundo({ x: p.x, y: p.y })) return { ok: false, motivo: "fuera" };
      const f = def.forma(p);
      if (f.libres.some((q) => this.mundo.enSolido(q, 2, idIgnorado))) return { ok: false, motivo: "roca" };
      const encoge = (c) => ({ x: c.x + 6, y: c.y + 6, w: c.w - 12, h: c.h - 12 });
      for (const o of this.piezas) {
        if (o.id === idIgnorado) continue;
        if (Mundo.solapan(encoge(caja), encoge(Piezas.caja(o)))) return { ok: false, motivo: "encima" };
      }
      return { ok: true, pieza: p };
    }

    colocar({ tipo, id, x, y, orient, jugador }) {
      if (id && this.pieza(id)) return this.mover(id, x, y, orient);
      // Sin jugador (por ejemplo, una pieza física), de quien le queden.
      if (!jugador) jugador = this.quedan(tipo, "A") > 0 ? "A" : "B";
      if (this.quedan(tipo, jugador) <= 0) return { ok: false, motivo: "agotada" };
      const v = this.valida(tipo, x, y, orient);
      if (!v.ok) return v;
      const pieza = { ...v.pieza, id: id || `${tipo}-${this.siguienteId++}`, jugador, sinContacto: false };
      this.piezas.push(pieza);
      this._cambio("colocar", pieza);
      return { ok: true, pieza };
    }

    mover(id, x, y, orient) {
      const p = this.pieza(id);
      if (!p) return { ok: false, motivo: "no existe" };
      const v = this.valida(p.tipo, x, y, orient || p.orient, id);
      if (!v.ok) return v;
      Object.assign(p, { x: v.pieza.x, y: v.pieza.y, orient: v.pieza.orient, sinContacto: false });
      this._cambio("mover", p);
      return { ok: true, pieza: p };
    }

    rotar(id, orient) {
      const p = this.pieza(id);
      if (!p) return { ok: false, motivo: "no existe" };
      const nueva = orient || Piezas.siguienteOrientacion(p);
      if (nueva === p.orient) return { ok: true, pieza: p };
      const v = this.valida(p.tipo, p.x, p.y, nueva, id);
      if (!v.ok) return v;
      p.orient = nueva;
      this._cambio("rotar", p);
      return { ok: true, pieza: p };
    }

    quitar(id) {
      const i = this.piezas.findIndex((p) => p.id === id);
      if (i === -1) return false;
      const [p] = this.piezas.splice(i, 1);
      this._cambio("quitar", p);
      return true;
    }

    quitarTodas() { this.piezas = []; this._cambio("vaciar", null); }

    sinContacto(id) { const p = this.pieza(id); if (p) { p.sinContacto = true; this._emitir("cambio", { accion: "contacto", pieza: p }); } }
    conContacto(id) { const p = this.pieza(id); if (p) { p.sinContacto = false; this._emitir("cambio", { accion: "contacto", pieza: p }); } }

    // La pieza que hay en un punto (la última puesta, que se dibuja encima).
    piezaEn(x, y, margen = 10) {
      for (let i = this.piezas.length - 1; i >= 0; i--) {
        const c = Piezas.caja(this.piezas[i]);
        if (x >= c.x - margen && x <= c.x + c.w + margen && y >= c.y - margen && y <= c.y + c.h + margen) return this.piezas[i];
      }
      return null;
    }

    _cambio(accion, pieza) {
      this.mundo.ponerPiezas(this.piezas);
      this._emitir("cambio", { accion, pieza });
    }
  }

  return GestorPiezas;
});
