// Simulador de piezas: para desarrollar sin pantalla táctil ni piezas de verdad.
//
// Lo carga mesa.js con F2 o con ?sim=1 (y se queda puesto hasta ?sim=0 o F2 otra vez).
// Saca una bandeja con las piezas del catálogo. Cada pieza virtual genera sus tres
// toques en las posiciones exactas de sus patas, así que pasa por el mismo reconocedor
// que una pieza real.
//
//   arrastrar desde la bandeja   poner una pieza (va en el aire hasta que se suelta)
//   arrastrar una pieza          moverla (sin levantarla)
//   rueda o Q / E encima         girarla 15° (con Mayús, 1°)
//   clic derecho o soltarla en la bandeja   quitarla
//   clic en la mesa              un dedo
(function () {
  "use strict";

  class MesaSimulador {
    constructor(mesa) {
      this.mesa = mesa;
      this.piezas = []; // {n, tipo, x, y (px), angulo, el}
      this.n = 0;
      this.encima = null;

      this.bandeja = document.createElement("div");
      this.bandeja.className = "mesa-sim-bandeja";
      this.bandeja.dataset.sim = "";
      this.bandeja.innerHTML = `<b>Simulador</b><small>arrastra · rueda gira · clic dcho quita · F2</small>`;
      for (const t of mesa.catalogo) {
        const it = document.createElement("div");
        it.className = "mesa-sim-item";
        it.innerHTML = `<i style="background:${t.color}"></i>${t.nombre}`;
        it.addEventListener("pointerdown", (e) => {
          if (e.button !== 0) return;
          // Recién sacada de la bandeja va "en la mano": no toca la mesa hasta soltarla.
          const p = this._crear(t.id, e.clientX, e.clientY, true);
          this._arrastrar(p, e);
        });
        this.bandeja.appendChild(it);
      }
      document.body.appendChild(this.bandeja);

      this._tecla = (e) => {
        if (!this.encima || (e.key !== "q" && e.key !== "e" && e.key !== "Q" && e.key !== "E")) return;
        this._girar(this.encima, (e.key.toLowerCase() === "q" ? -1 : 1) * (e.shiftKey ? 1 : 15));
      };
      window.addEventListener("keydown", this._tecla);
    }

    // Los toques que la mesa debe ver ahora (px).
    toques() {
      const k = this.mesa.mmPorPx;
      const out = [];
      for (const p of this.piezas) {
        if (p.enAire) continue;
        const t = (p.angulo * Math.PI) / 180;
        this.mesa.tipo(p.tipo).patas.forEach((pata, i) => {
          const q = MesaPiezas.rotar(pata, t);
          out.push({ id: `s${p.n}-${i}`, x: p.x + q.x / k, y: p.y + q.y / k });
        });
      }
      return out;
    }

    destruir() {
      window.removeEventListener("keydown", this._tecla);
      this.piezas.forEach((p) => p.el.remove());
      this.bandeja.remove();
      this.piezas = [];
    }

    _crear(tipo, x, y, enAire = false) {
      const pl = this.mesa.tipo(tipo);
      const k = this.mesa.mmPorPx;
      const d = (2 * pl.radio + 10) / k; // la base de la pieza: un poco más que sus patas
      const el = document.createElement("div");
      el.className = "mesa-sim-pieza";
      el.dataset.sim = "";
      el.style.cssText = `width:${d}px;height:${d}px;margin:${-d / 2}px 0 0 ${-d / 2}px;--c:${pl.color}`;
      el.innerHTML = `<span class="mesa-sim-frente"></span>` +
        pl.patas.map((p) => `<span class="mesa-sim-pata" style="left:${d / 2 + p.x / k}px;top:${d / 2 + p.y / k}px"></span>`).join("");
      const p = { n: ++this.n, tipo, x, y, angulo: 0, el, enAire };
      el.addEventListener("pointerdown", (e) => { if (e.button === 0) this._arrastrar(p, e); });
      el.addEventListener("contextmenu", (e) => { e.preventDefault(); this._quitar(p); });
      el.addEventListener("wheel", (e) => { e.preventDefault(); this._girar(p, Math.sign(e.deltaY) * (e.shiftKey ? 1 : 15)); }, { passive: false });
      el.addEventListener("pointerenter", () => { this.encima = p; });
      el.addEventListener("pointerleave", () => { if (this.encima === p) this.encima = null; });
      document.body.appendChild(el);
      this.piezas.push(p);
      this._pintar(p);
      return p;
    }

    _arrastrar(p, e) {
      e.preventDefault();
      const dx = p.x - e.clientX, dy = p.y - e.clientY;
      p.el.setPointerCapture(e.pointerId);
      p.el.classList.add("arrastrando");
      const mover = (ev) => { p.x = ev.clientX + dx; p.y = ev.clientY + dy; this._pintar(p); };
      const soltar = (ev) => {
        p.el.removeEventListener("pointermove", mover);
        p.el.removeEventListener("pointerup", soltar);
        p.el.removeEventListener("pointercancel", soltar);
        p.el.classList.remove("arrastrando");
        const r = this.bandeja.getBoundingClientRect();
        if (ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom) return this._quitar(p);
        p.enAire = false;
        this.mesa._tick();
      };
      p.el.addEventListener("pointermove", mover);
      p.el.addEventListener("pointerup", soltar);
      p.el.addEventListener("pointercancel", soltar);
    }

    _girar(p, grados) {
      p.angulo = (((p.angulo + grados) % 360) + 360) % 360;
      this._pintar(p);
    }

    _quitar(p) {
      p.el.remove();
      this.piezas = this.piezas.filter((q) => q !== p);
      if (this.encima === p) this.encima = null;
      this.mesa._tick();
    }

    _pintar(p) {
      p.el.style.transform = `translate(${p.x}px, ${p.y}px) rotate(${p.angulo}deg)`;
      this.mesa._tick();
    }
  }

  window.MesaSimulador = MesaSimulador;
})();
