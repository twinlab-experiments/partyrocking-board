// Tiny Chefs: entrada con ratón y dedos (Mouse/Touch Input Adapter + Drag and Drop Controller).
//
// Traduce Pointer Events en operaciones semánticas de la cocina. Cada puntero (pointerId) lleva
// su propio gesto, así varios jugadores cocinan a la vez sin pisarse:
//
//   arrastrar desde la despensa, una estación o un plato    → coger … soltar (o vuelve a su sitio)
//   un toque corto en una estación                           → tocar (cortar, saltear, voltear, fregar)
//   mantener pulsada una estación                            → empezarAccion … terminarAccion (batir, remover, fregar)
//   arrastrar un utensilio hasta su estación y moverlo       → utensilio (toques) o acción (mantener)
//   un toque en un utensilio                                 → lo elige (para piezas físicas sin identificar)
//   un toque en el bocadillo de un pedido                    → el recetario (los pasos en dibujos)
//
// En las estaciones que se mantienen, la acción empieza al bajar el dedo si lo que hay aún está por
// hacer; si el dedo se mueve enseguida, se convierte en arrastre. Si ya está hecho (o no hay nada
// que hacerle), pulsar siempre es coger: se puede arrastrar tan despacio como se quiera.
// Mientras se arrastra, la escena resalta los destinos válidos.
(function (raiz) {
  "use strict";
  const TOQUE = { ms: 350, px: 14 };
  const PASO_TOQUE = 70;          // px de movimiento de un utensilio de "toques" = un toque

  class Entrada {
    // eventos: {empezar(), coger(ag, x, y), soltar(r, ag, destino, x, y), tocar(est, i, r), utensilio(u, est, i, r), elegir(u), recetario(b)}
    constructor({ superficie, escena, cocina, partida, aMundo, eventos = {} }) {
      Object.assign(this, { superficie, escena, cocina, partida, aMundo, eventos });
      this.C = escena.C;
      this.gestos = new Map();    // pointerId → gesto
      superficie.addEventListener("pointerdown", (e) => this._abajo(e));
      window.addEventListener("pointermove", (e) => this._mover(e));
      window.addEventListener("pointerup", (e) => this._arriba(e));
      window.addEventListener("pointercancel", (e) => this._cancelar(e.pointerId));
    }

    _q(id) { return "p" + id; }

    _abajo(e) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      this.eventos.empezar && this.eventos.empezar();
      if (this.partida.estado !== "jugando") return;
      const p = this.aMundo(e.clientX, e.clientY), q = this._q(e.pointerId);
      // el recetario abierto: un toque encima lo cierra (y no hace nada más)
      const rec = this.escena.recetario;
      if (rec) { this.escena.recetario = null; if (rec.rect && this.escena.dentro(rec.rect, p.x, p.y)) { e.preventDefault(); return; } }
      const b = this.escena.bocadilloEn(p.x, p.y);
      if (b) { e.preventDefault(); if (!rec || rec.mesa !== b.mesa || rec.j !== b.j) this.eventos.recetario && this.eventos.recetario({ ...b, x: p.x, y: p.y }); return; }
      const o = this.escena.origenEn(p.x, p.y);
      if (!o) return;
      e.preventDefault();
      try { this.superficie.setPointerCapture(e.pointerId); } catch {}
      const g = { id: e.pointerId, q, x: p.x, y: p.y, x0: p.x, y0: p.y, t0: performance.now(), movido: false };
      if (o.tipo === "utensilio") {
        Object.assign(g, { modo: "utensilio", u: o.u, ag: { clase: "utensilio", u: o.u }, recorrido: 0, ultimoMov: 0 });
      } else if (o.tipo === "despensa") {
        const ag = this.cocina.coger(q, { tipo: "despensa", ing: o.ing });
        if (!ag) { this.eventos.soltar && this.eventos.soltar({ ok: false, motivo: "cerrada" }, null, null, p.x, p.y); return; }
        Object.assign(g, { modo: "arrastre", ag });
        this.eventos.coger && this.eventos.coger(ag, p.x, p.y);
      } else {
        Object.assign(g, { modo: "pendiente", est: o.est, i: o.i, origen: o.origen });
        // estaciones que se mantienen: la acción empieza ya, si queda algo por hacer
        const a = o.origen && o.origen.tipo === "hueco" ? this.cocina.item(o.est, o.i) : null;
        const porHacer = !a || (a.objetivo && a.hecho !== o.est && a.estado !== "quemado");
        if (porHacer && this.cocina.empezarAccion(q, o.est, o.i)) g.manteniendo = true;
      }
      this.gestos.set(e.pointerId, g);
      this._pintar();
    }

    _mover(e) {
      const g = this.gestos.get(e.pointerId);
      if (!g) return;
      e.preventDefault();
      const p = this.aMundo(e.clientX, e.clientY);
      const d = Math.hypot(p.x - g.x, p.y - g.y);
      g.x = p.x; g.y = p.y;
      if (Math.hypot(p.x - g.x0, p.y - g.y0) > TOQUE.px) g.movido = true;

      if (g.modo === "pendiente" && g.movido && g.origen) {
        // ¿arrastrar lo que hay? Solo si se mueve enseguida (si no, se está batiendo/removiendo)
        const rapido = !g.manteniendo || performance.now() - g.t0 < 300;
        if (rapido) {
          const ag = this.cocina.coger(g.q, g.origen);
          if (ag) {
            if (g.manteniendo) { this.cocina.terminarAccion(g.q); g.manteniendo = false; }
            Object.assign(g, { modo: "arrastre", ag });
            this.eventos.coger && this.eventos.coger(ag, p.x, p.y);
          } else if (!g.manteniendo) g.modo = "nada";
        }
      }
      if (g.modo === "arrastre") {
        g.destino = this.escena.destinoEn(p.x, p.y);
        g.valido = this.cocina.puedeSoltar(g.q, g.destino) && (!g.destino || g.destino.tipo !== "mesa" || this._mesaQuiere(g.ag.plato, g.destino.mesa));
      }
      if (g.modo === "utensilio") this._utensilio(g, d);
      this._pintar();
    }

    // Un utensilio sobre una estación: los de toques, un toque cada PASO_TOQUE px de movimiento;
    // los de mantener, la acción mientras se mueve (se para si se queda quieto).
    _utensilio(g, d) {
      const def = this.C.utensilios[g.u];
      const dest = this.escena.destinoEn(g.x, g.y);
      const est = dest && dest.tipo === "estacion" && def.estaciones.includes(dest.est) && this.cocina.activa(dest.est) ? dest.est : null;
      g.sobre = est ? { est, i: dest.i } : null;
      g.destino = est ? dest : null;
      g.valido = !!est;
      if (!est) { if (g.enAccion) { this.cocina.terminarAccion(g.q); g.enAccion = false; } return; }
      g.ultimoMov = performance.now();
      if (def.como === "toques") {
        g.recorrido += d;
        while (g.recorrido >= PASO_TOQUE) {
          g.recorrido -= PASO_TOQUE;
          const r = this.cocina.utensilio(g.q, g.u, est, dest.i);
          this.eventos.utensilio && this.eventos.utensilio(g.u, est, dest.i, r);
        }
      } else if (!g.enAccion || g.enAccion.est !== est || g.enAccion.i !== dest.i) {
        const r = this.cocina.utensilio(g.q, g.u, est, dest.i);
        g.enAccion = r.ok ? { est, i: dest.i } : false;
        if (r.ok) this.eventos.utensilio && this.eventos.utensilio(g.u, est, dest.i, r);
      }
    }

    _arriba(e) {
      const g = this.gestos.get(e.pointerId);
      if (!g) return;
      this.gestos.delete(e.pointerId);
      const p = this.aMundo(e.clientX, e.clientY);
      g.x = p.x; g.y = p.y;
      const corto = !g.movido && performance.now() - g.t0 < TOQUE.ms;
      if (g.modo === "arrastre") {
        const destino = this.escena.destinoEn(p.x, p.y);
        const r = this.cocina.soltar(g.q, destino);
        this.eventos.soltar && this.eventos.soltar(r, g.ag, destino, p.x, p.y);
      } else if (g.modo === "pendiente") {
        if (g.manteniendo) this.cocina.terminarAccion(g.q);
        if (corto) {
          const r = this.cocina.tocar(g.est, g.i);
          this.eventos.tocar && this.eventos.tocar(g.est, g.i, r, !!g.manteniendo);
        }
      } else if (g.modo === "utensilio") {
        if (g.enAccion) this.cocina.terminarAccion(g.q);
        if (corto) this.eventos.elegir && this.eventos.elegir(g.u);
      }
      this._pintar();
    }

    _cancelar(id) {
      const g = this.gestos.get(id);
      if (!g) return;
      this.gestos.delete(id);
      this.cocina.cancelar(g.q);
      this.cocina.terminarAccion(g.q);
      this._pintar();
    }

    cancelarTodo() { for (const id of [...this.gestos.keys()]) this._cancelar(id); }

    // Gestos cerca de un punto del escenario (para el adaptador de utensilios físicos: las patas de
    // una pieza también llegan como Pointer Events).
    gestosCerca(x, y, r) { return [...this.gestos.values()].filter((g) => Math.hypot(g.x - x, g.y - y) < r).map((g) => ({ id: g.id, movido: g.movido, edad: performance.now() - g.t0 })); }
    cancelarGesto(id) { this._cancelar(id); }

    // Cada fotograma: un utensilio de mantener que se queda quieto deja de hacer efecto.
    actualizar() {
      const ahora = performance.now();
      for (const g of this.gestos.values()) {
        if (g.modo === "utensilio" && g.enAccion && ahora - g.ultimoMov > 300) { this.cocina.terminarAccion(g.q); g.enAccion = false; }
      }
      // si lo que se llevaba ya no existe (se ha reiniciado el nivel), se suelta
      for (const g of this.gestos.values()) if (g.modo === "arrastre" && !this.cocina.agarre(g.q)) g.modo = "nada";
      this._pintar();
    }

    _pintar() {
      const arr = [];
      for (const g of this.gestos.values()) {
        if (g.modo === "arrastre" || (g.modo === "utensilio" && g.movido)) arr.push({ ag: g.ag, x: g.x, y: g.y, destino: g.destino, valido: g.valido, moviendo: performance.now() - (g.ultimoMov || 0) < 150 });
      }
      this.escena.arrastres = arr;
      // destinos válidos para todo lo que se arrastra (estaciones y mesas)
      const destinos = new Set();
      for (const g of this.gestos.values()) {
        if (g.modo === "arrastre") {
          for (const est of Object.keys(this.C.estaciones)) if (this.cocina.puedeSoltar(g.q, { tipo: "estacion", est })) destinos.add("est:" + est);
          if (g.ag.clase === "plato") this.escena.comensales.mesas.forEach((m, i) => { if (this._mesaQuiere(g.ag.plato, i)) destinos.add("mesa:" + i); });
        } else if (g.modo === "utensilio" && g.movido) {
          for (const est of this.C.utensilios[g.u].estaciones) if (this.cocina.activa(est)) destinos.add("est:" + est);
        }
      }
      this.escena.destinos = destinos;
      this.escena.utensiliosEnUso = new Map([...this.gestos.values()].filter((g) => g.modo === "utensilio" && g.movido).map((g) => [g.u, { x: g.x, y: g.y }]));
    }

    _mesaQuiere(plato, i) {
      const r = raiz.TCRecetas.recetaDe(plato.contenido, this.cocina.recetas);
      return !!r && this.escena.comensales.quiere(i, r.id);
    }
  }

  raiz.TCEntrada = Entrada;
})(typeof self !== "undefined" ? self : this);
