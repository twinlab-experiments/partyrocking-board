// Paper Ball Physics: interfaz (botones grandes, iconos dibujados y casi sin texto).
//
// Los botones usan mesa.alTocar (funcionan con clic o con el dedo, y en el futuro no se
// dispararán con las patas de las piezas físicas).
(function (raiz) {
  "use strict";

  // Iconos con trazo de lápiz (SVG en línea, sin ficheros).
  const I = {
    jugar: '<path d="M14 9 L36 24 L14 39 Z" fill="#7cc47f"/>',
    pausa: '<path d="M16 11 V37 M32 11 V37" stroke-width="7"/>',
    deshacer: '<path d="M18 14 L9 22 L18 30"/><path d="M10 22 H28 C35 22 39 27 39 32 C39 37 35 40 29 40 H22"/>',
    reiniciar: '<path d="M37 21 A14 14 0 1 0 35 33"/><path d="M38 10 V21 H27"/>',
    sonido: '<path d="M9 19 H16 L25 11 V37 L16 29 H9 Z" fill="#fff6d8"/><path d="M31 18 C34 21 34 27 31 30 M35 14 C41 19 41 29 35 34"/>',
    silencio: '<path d="M9 19 H16 L25 11 V37 L16 29 H9 Z" fill="#fff6d8"/><path d="M31 19 L41 29 M41 19 L31 29"/>',
    siguiente: '<path d="M10 24 H36 M26 13 L37 24 L26 35"/>',
  };
  const svg = (nombre) => `<svg viewBox="0 0 48 48" fill="none" stroke="#4a4036" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">${I[nombre]}</svg>`;

  class Interfaz {
    constructor({ mesa, partida, gestor, sonido, acciones }) {
      this.mesa = mesa;
      this.partida = partida;
      this.gestor = gestor;
      this.sonido = sonido;
      this.acciones = acciones;
      const $ = (id) => document.getElementById(id);
      this.el = {
        jugar: $("b-jugar"), deshacer: $("b-deshacer"), reiniciar: $("b-reiniciar"), sonido: $("b-sonido"),
        puntos: $("niveles"), pista: $("pista"), fin: $("fin"), finTitulo: $("fin-titulo"),
        otra: $("b-otra"), siguiente: $("b-siguiente"),
      };
      this.el.deshacer.innerHTML = svg("deshacer");
      this.el.reiniciar.innerHTML = svg("reiniciar");
      this.el.otra.innerHTML = svg("reiniciar");
      this.el.siguiente.innerHTML = svg("siguiente");
      this._botones();
      this.estado();
      this.sonidoIcono();
    }

    _boton(el, fn) {
      return this.mesa.alTocar(el, () => { this.sonido.iniciar(); this.sonido.boton(); fn(); });
    }

    _botones() {
      const a = this.acciones;
      this._boton(this.el.jugar, a.alternar);
      this._boton(this.el.deshacer, a.deshacer);
      this._boton(this.el.reiniciar, a.reiniciar);
      this._boton(this.el.sonido, () => { this.sonido.silencio = !this.sonido.silencio; this.sonidoIcono(); });
      this._boton(this.el.otra, a.reiniciar);
      this._boton(this.el.siguiente, a.siguiente);
    }

    sonidoIcono() { this.el.sonido.innerHTML = svg(this.sonido.silencio ? "silencio" : "sonido"); }

    // Estado de la partida: icono de ▶/⏸, latido del ▶ mientras se prepara, fin de nivel.
    estado() {
      const e = this.partida.estado;
      this.el.jugar.innerHTML = svg(e === "jugando" || e === "ganado" ? "pausa" : "jugar");
      this.el.jugar.classList.toggle("latido", e === "preparando" || e === "pausado");
      this.el.deshacer.classList.toggle("apagado", !this.partida.pila.length);
    }

    nivel() {
      const p = this.partida, g = this.gestor;
      (this._quitarPuntos || []).forEach((q) => q());
      this._quitarPuntos = [];
      this.el.puntos.innerHTML = "";
      for (let i = 0; i < g.total; i++) {
        const b = document.createElement("div");
        b.className = "punto" + (i === p.indice ? " actual" : "") + (g.completado(i) ? " hecho" : "") + (g.desbloqueado(i) ? "" : " cerrado");
        b.textContent = g.completado(i) ? "★" : String(i + 1);
        b.title = g.nivel(i).nombre;
        this.el.puntos.appendChild(b);
        if (g.desbloqueado(i)) this._quitarPuntos.push(this._boton(b, () => this.acciones.irA(i)));
      }
      this.el.pista.textContent = p.nivel.pista || "";
      this.el.pista.classList.remove("oculta");
      clearTimeout(this._pista);
      this._pista = setTimeout(() => this.el.pista.classList.add("oculta"), 6000);
      this.ocultarFin();
      this.estado();
    }

    mostrarFin(ultimo) {
      this.el.finTitulo.textContent = ultimo ? "¡Todos conseguidos!" : "¡Muy bien!";
      this.el.fin.classList.add("visible");
    }

    ocultarFin() { this.el.fin.classList.remove("visible"); }
  }

  raiz.PBInterfaz = Interfaz;
})(typeof self !== "undefined" ? self : this);
