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
//
// Si la mesa usa piezas de DOS contactos (new Mesa({ parejas: true })), la bandeja también las
// tiene, con dos opciones para parecerse a la Lenovo:
//   «solo al sujetarla»  sus contactos solo se ven mientras se arrastra (la mano cierra el
//                        circuito); al soltarla desaparecen, como con la pieza experimental;
//   «parpadeo»           a ratos se pierde un contacto (o los dos) y vuelve con otro id.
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
      // piezas de dos contactos y sus opciones
      this.soloSujeta = true;
      this.parpadeo = false;
      if (mesa.parejas) {
        for (const t of mesa.parejas.tipos) {
          const it = document.createElement("div");
          it.className = "mesa-sim-item";
          it.innerHTML = `<i class="mesa-sim-dos" style="--c:${t.color}"></i>${t.nombre || t.id}`;
          it.addEventListener("pointerdown", (e) => {
            if (e.button !== 0) return;
            // (se arrastra ya apoyada en la mesa: mientras se sujeta, la pantalla ve sus dos contactos)
            const p = this._crear(t.id, e.clientX, e.clientY, false, t);
            this._arrastrar(p, e);
          });
          this.bandeja.appendChild(it);
        }
        const opcion = (texto, clave) => {
          const l = document.createElement("label");
          l.className = "mesa-sim-opcion";
          l.innerHTML = `<input type="checkbox" ${this[clave] ? "checked" : ""}> ${texto}`;
          l.querySelector("input").addEventListener("change", (e) => { this[clave] = e.target.checked; this.mesa._tick(); });
          this.bandeja.appendChild(l);
        };
        opcion("solo al sujetarla", "soloSujeta");
        opcion("parpadeo", "parpadeo");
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
      const ahora = performance.now();
      for (const p of this.piezas) {
        if (p.enAire) continue;
        const t = (p.angulo * Math.PI) / 180;
        if (p.dos) {           // pieza de dos contactos: a lo largo de su eje (o de ala a ala)
          if (this.soloSujeta && !p.sujeta) continue;
          const g = t + (p.dos.eje === "ancho" ? Math.PI / 2 : 0), r = p.dos.mm / 2 / k;
          [-1, 1].forEach((s, i) => {
            if (this.parpadeo && this._caido(p, i, ahora)) return;
            out.push({ id: `s${p.n}-${i}-${p.gen[i]}`, x: p.x + Math.sin(g) * r * s, y: p.y - Math.cos(g) * r * s });
          });
          continue;
        }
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

    // Un contacto de una pieza de dos que parpadea: a ratos (unas 1,5 veces por segundo) se cae entre
    // 50 y 250 ms y, al volver, la pantalla le da otro id.
    _caido(p, i, ahora) {
      const c = p.caida[i];
      if (c.hasta > ahora) return true;
      if (c.hasta) { c.hasta = 0; p.gen[i]++; }
      const dt = Math.min(100, ahora - (c.visto || ahora));
      c.visto = ahora;
      if (Math.random() < dt * 0.0015) { c.hasta = ahora + 50 + Math.random() * 200; return true; }
      return false;
    }

    _crear(tipo, x, y, enAire = false, dos = null) {
      const pl = dos ? { color: dos.color || "#39d6ff", radio: dos.mm / 2 + 6, patas: [] } : this.mesa.tipo(tipo);
      const k = this.mesa.mmPorPx;
      const d = (2 * pl.radio + 10) / k; // la base de la pieza: un poco más que sus patas
      const el = document.createElement("div");
      el.className = "mesa-sim-pieza" + (dos ? " mesa-sim-pieza-dos" : "");
      el.dataset.sim = "";
      el.style.cssText = `width:${d}px;height:${d}px;margin:${-d / 2}px 0 0 ${-d / 2}px;--c:${pl.color}`;
      const patas = dos
        ? [-1, 1].map((s) => (dos.eje === "ancho" ? { x: (s * dos.mm) / 2, y: 0 } : { x: 0, y: (s * dos.mm) / 2 }))
        : pl.patas;
      el.innerHTML = `<span class="mesa-sim-frente"></span>` +
        patas.map((p) => `<span class="mesa-sim-pata" style="left:${d / 2 + p.x / k}px;top:${d / 2 + p.y / k}px"></span>`).join("");
      const p = { n: ++this.n, tipo, x, y, angulo: 0, el, enAire, dos, sujeta: false, gen: [0, 0], caida: [{}, {}] };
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
      p.sujeta = true;
      if (p.dos) { p.gen = p.gen.map((g) => g + 1); }    // al volver a cogerla, la pantalla da ids nuevos
      const mover = (ev) => { p.x = ev.clientX + dx; p.y = ev.clientY + dy; this._pintar(p); };
      const soltar = (ev) => {
        p.el.removeEventListener("pointermove", mover);
        p.el.removeEventListener("pointerup", soltar);
        p.el.removeEventListener("pointercancel", soltar);
        p.el.classList.remove("arrastrando");
        p.sujeta = false;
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
