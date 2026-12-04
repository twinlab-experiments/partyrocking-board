// Starship Arena: la interfaz en HTML (encima del lienzo). Todo lo que hay que leer o tocar sale
// dos veces, una hacia cada lado estrecho de la mesa (el 1 a la izquierda y el 2 a la derecha). Botones con
// mesa.alTocar (dedos y ratón, nunca las patas de una pieza).
(function (raiz) {
  "use strict";
  const $ = (id) => document.getElementById(id);

  class UI {
    // op: {mesa, partida, gestor, sonido, elegir(i), duelo(), reiniciar(), siguiente()}
    constructor(op) {
      Object.assign(this, op);
      this.lados = [1, 2].map((j) => this._lado(j));
      // barra en el centro del borde largo de arriba, igual de lejos para los dos
      const barra = $("barra");
      this._boton(barra, "b-misiones", "☰", "Misiones", () => this.mostrarMisiones());
      this._boton(barra, "b-reiniciar", "↻", "Otra vez (R)", () => this.reiniciar());
      this.bSonido = this._boton(barra, "b-sonido", "", "Sonido (M)", () => { this.sonido.silencio = !this.sonido.silencio; this.botones(); });
      this.botones();
    }

    _boton(padre, id, texto, titulo, fn, clase = "") {
      const b = document.createElement("div");
      b.className = "sa-boton " + clase; if (id) b.id = id; b.title = titulo; b.innerHTML = texto;
      padre.appendChild(b);
      this.mesa.alTocar(b, () => { this.sonido.iniciar(); this.sonido.boton(); fn(); });
      return b;
    }

    // Un panel para el jugador j: el final de la misión y la lista de misiones.
    _lado(j) {
      const el = document.createElement("div");
      el.className = "sa-lado sa-lado-" + j;
      el.innerHTML = `<div class="sa-tarjeta sa-fin"><h1></h1><div class="sa-estrellas"></div><div class="sa-puntos"></div><div class="sa-fila"></div></div>
        <div class="sa-tarjeta sa-misiones"><h2>Misiones</h2><div class="sa-rejilla"></div><div class="sa-fila"></div></div>`;
      $("ui").appendChild(el);
      const fila = el.querySelector(".sa-fin .sa-fila");
      this._boton(fila, null, "↻ Otra vez", "Otra vez", () => this.reiniciar(), "grande");
      el.bSiguiente = this._boton(fila, null, "Siguiente ▶", "Siguiente misión", () => this.siguiente(), "grande verde");
      this._boton(fila, null, "☰", "Misiones", () => this.mostrarMisiones(), "grande");
      this._boton(el.querySelector(".sa-misiones .sa-fila"), null, "✕", "Cerrar", () => this.ocultarMisiones(), "grande");
      return el;
    }

    botones() { this.bSonido.innerHTML = this.sonido.silencio ? "🔇" : "🔊"; }

    mostrarFin(r) {
      const p = this.partida, ultima = p.indice >= p.niveles.length - 1;
      if (p.duelo) {           // el duelo: cada lado lee lo suyo, y el marcador
        this.lados.forEach((el, k) => {
          const j = k + 1, gana = r.ganador === j, rival = p.nave(j === 1 ? 2 : 1);
          if (p.nave(j).bot) return;          // (en el lado del ordenador no hay nadie que lo lea)
          el.querySelector(".sa-fin h1").textContent = gana ? "¡Has ganado el duelo!" : rival.bot ? "¡Gana el robot!" : "¡Buen duelo!";
          el.querySelector(".sa-estrellas").innerHTML = `<span class="ganada">${gana ? "🏆" : "🚀"}</span>`;
          el.querySelector(".sa-puntos").textContent = `${r.rondas[j]} – ${r.rondas[j === 1 ? 2 : 1]}`;
          el.bSiguiente.style.display = "none";
          el.classList.add("con-fin");
        });
        return;
      }
      for (const el of this.lados) {
        el.querySelector(".sa-fin h1").textContent = r.ok ? "¡Misión cumplida!" : "¡El núcleo se ha apagado!";
        el.querySelector(".sa-estrellas").innerHTML = r.ok ? [1, 2, 3].map((k) => `<span class="${k <= r.estrellas ? "ganada" : ""}" style="animation-delay:${0.2 + k * 0.25}s">★</span>`).join("") : "<span class='triste'>☄️</span>";
        el.querySelector(".sa-puntos").textContent = `${r.puntos} puntos`;
        el.bSiguiente.style.display = r.ok && !ultima ? "" : "none";
        el.classList.add("con-fin");
      }
    }
    ocultarFin() { for (const el of this.lados) el.classList.remove("con-fin"); }

    mostrarMisiones() {
      const g = this.gestor;
      for (const el of this.lados) {
        const rej = el.querySelector(".sa-rejilla");
        rej.innerHTML = "";
        // el duelo, siempre abierto, el primero
        const d = document.createElement("div");
        d.className = "sa-mision duelo" + (this.partida.duelo ? " actual" : "");
        d.innerHTML = `<div class="icono">⚔️</div><div class="nombre">Duelo</div><div class="mini">1 o 2</div>`;
        rej.appendChild(d);
        this.mesa.alTocar(d, () => { this.sonido.iniciar(); this.sonido.boton(); this.ocultarMisiones(); this.duelo(); });
        g.niveles.forEach((n, i) => {
          const abierta = g.desbloqueado(i), e = g.estrellas(i);
          const b = document.createElement("div");
          b.className = "sa-mision" + (abierta ? "" : " cerrada") + (i === this.partida.indice && !this.partida.duelo ? " actual" : "");
          b.innerHTML = `<div class="icono">${abierta ? n.icono : "🔒"}</div><div class="nombre">${n.nombre}</div><div class="mini">${"★".repeat(e)}<i>${"★".repeat(3 - e)}</i></div>`;
          rej.appendChild(b);
          if (abierta) this.mesa.alTocar(b, () => { this.sonido.iniciar(); this.sonido.boton(); this.ocultarMisiones(); this.elegir(i); });
        });
        el.classList.add("con-misiones");
      }
    }
    ocultarMisiones() { for (const el of this.lados) el.classList.remove("con-misiones"); }
  }

  raiz.SAUI = UI;
})(typeof self !== "undefined" ? self : this);
