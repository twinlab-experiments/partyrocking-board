// Tiny Rescue: arrastrar y soltar (Input Adapter + Drag and Drop Controller).
//
// Traduce Pointer Events (ratón o dedos, varios a la vez) en operaciones del gestor de piezas:
//   - arrastrar una pieza del inventario al escenario   → colocar
//   - arrastrar una pieza del escenario                 → mover
//   - un toque corto sobre una pieza                    → rotar
//   - soltarla sobre el inventario (o fuera)            → quitar
// Mientras se arrastra, el escenario enseña una previsualización semitransparente: verde si
// se puede soltar ahí, roja si no.
//
// Es solo UNO de los mecanismos de entrada posibles: las piezas físicas usarán las mismas
// operaciones a través de entrada-mesa.js. Cada puntero lleva su propio arrastre, así dos
// jugadores pueden colocar piezas a la vez en zonas distintas de la pantalla.
(function (raiz) {
  "use strict";
  const Piezas = raiz.TRPiezas;
  const TOQUE = { ms: 350, px: 10 };

  class Arrastre {
    // eventos: {colocada(pieza), movida(pieza), rotada(pieza), quitada(pieza), invalida(x, y), coger()}
    constructor({ canvas, escena, piezas, inventario, eventos = {} }) {
      this.canvas = canvas;
      this.escena = escena;
      this.piezas = piezas;
      // los paneles del inventario (para saber si se suelta encima): uno, o dos en cooperativo
      this.inventarios = Array.isArray(inventario) ? inventario : [inventario];
      this.eventos = eventos;
      this.activos = new Map();       // pointerId → arrastre
      this.activo = true;

      canvas.addEventListener("pointerdown", (e) => this._enEscena(e));
      window.addEventListener("pointermove", (e) => this._mover(e));
      window.addEventListener("pointerup", (e) => this._soltar(e));
      window.addEventListener("pointercancel", (e) => this._cancelar(e.pointerId));
    }

    // Desde una tarjeta del inventario (la llama la interfaz).
    empezarNueva(e, tipo, jugador = "A") {
      if (!this.activo || this.piezas.quedan(tipo, jugador) <= 0) return false;
      e.preventDefault();
      const def = Piezas.tipo(tipo);
      const a = { id: e.pointerId, tipo, jugador, orient: def.orientaciones[0], nueva: true, origen: null,
        // la pieza aparece centrada bajo el dedo: su base queda por debajo
        dx: 0, dy: (def.arriba ?? def.alto) / 2 - (def.abajo || 0) / 2, x0: e.clientX, y0: e.clientY, t0: performance.now(), movido: true };
      this.activos.set(e.pointerId, a);
      this._actualizar(a, e);
      this.eventos.coger && this.eventos.coger();
      return true;
    }

    _enEscena(e) {
      if (!this.activo || (e.pointerType === "mouse" && e.button !== 0)) return;
      const q = this.escena.pantallaAMundo(e.clientX, e.clientY);
      const p = this.piezas.piezaEn(q.x, q.y);
      if (!p) return;
      e.preventDefault();
      const a = { id: e.pointerId, tipo: p.tipo, orient: p.orient, nueva: false, origen: p.id, dx: p.x - q.x, dy: p.y - q.y,
        x0: e.clientX, y0: e.clientY, t0: performance.now(), movido: false };
      this.activos.set(e.pointerId, a);
      this._actualizar(a, e);
      this.eventos.coger && this.eventos.coger();
    }

    _sobreInventario(x, y) {
      return this.inventarios.some((inv) => {
        const r = inv.getBoundingClientRect();
        return r.width > 0 && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
      });
    }

    _actualizar(a, e) {
      a.cx = e.clientX; a.cy = e.clientY;
      if (Math.hypot(e.clientX - a.x0, e.clientY - a.y0) > TOQUE.px) a.movido = true;
      const q = this.escena.pantallaAMundo(e.clientX, e.clientY);
      a.x = q.x + a.dx; a.y = q.y + a.dy;
      a.quitar = this._sobreInventario(e.clientX, e.clientY) || !this.escena.contiene(e.clientX, e.clientY);
      const v = a.quitar ? { ok: false } : this.piezas.valida(a.tipo, a.x, a.y, a.orient, a.origen);
      a.valida = v.ok;
      a.fantasma = { id: a.origen || "nueva", tipo: a.tipo, orient: a.orient, x: this.piezas.ajustar(a.x), y: this.piezas.ajustar(a.y) };
      this._pintar();
    }

    _mover(e) {
      const a = this.activos.get(e.pointerId);
      if (!a) return;
      e.preventDefault();
      this._actualizar(a, e);
    }

    _soltar(e) {
      const a = this.activos.get(e.pointerId);
      if (!a) return;
      this.activos.delete(e.pointerId);
      this._actualizar(a, e);
      const ev = this.eventos;
      if (!a.nueva && !a.movido && performance.now() - a.t0 < TOQUE.ms) {
        const r = this.piezas.rotar(a.origen);
        if (r.ok && ev.rotada) ev.rotada(r.pieza); else if (!r.ok && ev.invalida) ev.invalida(a.fantasma.x, a.fantasma.y);
      } else if (a.quitar) {
        if (!a.nueva) { const p = this.piezas.pieza(a.origen); this.piezas.quitar(a.origen); ev.quitada && ev.quitada(p); }
      } else if (a.valida) {
        if (a.nueva) { const r = this.piezas.colocar({ tipo: a.tipo, x: a.x, y: a.y, orient: a.orient, jugador: a.jugador }); if (r.ok && ev.colocada) ev.colocada(r.pieza); }
        else { const r = this.piezas.mover(a.origen, a.x, a.y); if (r.ok && ev.movida) ev.movida(r.pieza); }
      } else if (ev.invalida) ev.invalida(a.fantasma.x, a.fantasma.y);
      this._pintar();
    }

    _cancelar(id) { if (this.activos.delete(id)) this._pintar(); }
    cancelarTodo() { this.activos.clear(); this._pintar(); }

    // ¿Hay algo arrastrándose sobre el inventario? (para que la interfaz lo marque como papelera)
    get quitando() { return [...this.activos.values()].some((a) => a.quitar && !a.nueva); }

    _pintar() {
      this.escena.fantasmas = [...this.activos.values()].filter((a) => !a.quitar || !a.nueva).map((a) => ({ pieza: a.fantasma, valida: a.valida, origen: a.origen }));
      for (const inv of this.inventarios) inv.classList.toggle("papelera", this.quitando);
    }
  }

  raiz.TRArrastre = Arrastre;
})(typeof self !== "undefined" ? self : this);
