// Tiny Rescue: mano que enseña (primeros niveles).
//
// Si el nivel tiene `tutorial: {tipo, x, y, tocar?, orient?}`, mientras se prepara y no se ha
// puesto esa pieza, una mano la arrastra del inventario a su sitio (con la pieza en fantasma).
// Si además hay que girarla (`tocar`), cuando ya está puesta la mano da toquecitos encima hasta
// que mira hacia `orient`. En cuanto el jugador hace lo que se le enseña, desaparece.
(function (raiz) {
  "use strict";
  const Piezas = raiz.TRPiezas;
  const MANO = '<svg viewBox="0 0 64 64"><path d="M26 6c3 0 5 2 5 5v17l2-1c2-1 5 0 6 2l1 2c2-1 5 0 6 2l1 2c2-1 5 1 5 3v12c0 8-6 14-14 14h-6c-6 0-10-3-13-8l-8-13c-1-2 0-5 2-6 2-1 4-1 6 1l3 4V11c0-3 2-5 4-5z" fill="#fff" stroke="#4b3a5a" stroke-width="3" stroke-linejoin="round"/></svg>';

  class Tutorial {
    constructor({ escena, partida, piezas, arrastre, inventario }) {
      Object.assign(this, { escena, partida, piezas, arrastre, inventario });
      this.mano = document.createElement("div");
      this.mano.id = "mano";
      this.mano.innerHTML = MANO;
      document.body.appendChild(this.mano);
    }

    _esconder() { this.mano.style.opacity = "0"; this.escena.tutorial = null; }

    _poner(x, y, escala = 1, alfa = 1) {
      this.mano.style.opacity = String(alfa);
      this.mano.style.transform = `translate(${x - 14}px, ${y - 6}px) scale(${escala})`;
    }

    actualizar(t) {
      const tu = this.partida.nivel.tutorial;
      const e = this.partida.estado;
      if (!tu || (e !== "preparando" && e !== "pausado") || this.arrastre.activos.size) return this._esconder();
      const puesta = this.piezas.piezas.find((p) => p.tipo === tu.tipo);
      const def = Piezas.tipo(tu.tipo);
      const ease = (u) => (u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2);

      if (!puesta) {
        const carta = this.inventario.querySelector(`.carta[data-tipo="${tu.tipo}"]`);
        if (!carta) return this._esconder();
        const r = carta.getBoundingClientRect();
        const a = { x: r.left + r.width * 0.35, y: r.top + r.height / 2 };
        const alto = (def.arriba ?? def.alto) / 2 - (def.abajo || 0) / 2;
        const b = this.escena.mundoAPantalla(tu.x, tu.y - alto);
        const u = (t % 3) / 3;
        let x, y, escala = 1, alfa = 1, lleva = false;
        if (u < 0.15) { x = a.x; y = a.y; escala = 1 - Math.min(1, u / 0.1) * 0.15; alfa = Math.min(1, u / 0.06); }
        else if (u < 0.7) { const k = ease((u - 0.15) / 0.55); x = a.x + (b.x - a.x) * k; y = a.y + (b.y - a.y) * k; escala = 0.85; lleva = true; }
        else if (u < 0.85) { x = b.x; y = b.y; escala = 0.85 + ((u - 0.7) / 0.15) * 0.15; lleva = true; }
        else { x = b.x; y = b.y; alfa = 1 - (u - 0.85) / 0.15; }
        this._poner(x, y, escala, alfa);
        if (lleva) {
          const q = this.escena.pantallaAMundo(x, y);
          this.escena.tutorial = { id: "tutorial", tipo: tu.tipo, orient: def.orientaciones[0], x: q.x, y: q.y + alto };
        } else this.escena.tutorial = null;
        return;
      }

      this.escena.tutorial = null;
      if (tu.tocar && puesta.orient !== tu.orient) {
        const c = Piezas.caja(puesta);
        const p = this.escena.mundoAPantalla(puesta.x, c.y + c.h / 2);
        const u = (t % 1.2) / 1.2;
        this._poner(p.x, p.y, u < 0.25 ? 0.82 : 1, 1);
        return;
      }
      this._esconder();
    }
  }

  raiz.TRTutorial = Tutorial;
})(typeof self !== "undefined" ? self : this);
