// Paper Ball Physics: interfaz (botones grandes, iconos dibujados y casi sin texto).
//
//   arriba a la izquierda   el estuche: arcoíris (cada trazo de un color) o una cera fija
//   arriba en el centro     los mundos (📓 ⚙️ 🌙), ✏️ el modo libre, ⚔️ el duelo, 🛠️ el editor
//                           y los niveles del mundo
//   arriba a la derecha     deshacer, reiniciar, sonido, girar la vista y ▶/⏸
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
    todo: '<path d="M6 19 H12 L20 12 V36 L12 29 H6 Z" fill="#fff6d8"/><path d="M25 19 C28 22 28 26 25 29"/><path d="M34 32 V12 L44 9 V29"/><circle cx="31" cy="33" r="3.5" fill="#4a4036"/><circle cx="41" cy="30" r="3.5" fill="#4a4036"/>',
    efectos: '<path d="M9 19 H16 L25 11 V37 L16 29 H9 Z" fill="#fff6d8"/><path d="M31 18 C34 21 34 27 31 30 M35 14 C41 19 41 29 35 34"/>',
    nada: '<path d="M9 19 H16 L25 11 V37 L16 29 H9 Z" fill="#fff6d8"/><path d="M31 19 L41 29 M41 19 L31 29"/>',
    siguiente: '<path d="M10 24 H36 M26 13 L37 24 L26 35"/>',
    girar: '<path d="M38 18 A15 15 0 0 0 11 16"/><path d="M10 7 V17 H20"/><path d="M10 30 A15 15 0 0 0 37 32"/><path d="M38 41 V31 H28"/>',
  };
  const svg = (nombre) => `<svg viewBox="0 0 48 48" fill="none" stroke="#4a4036" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">${I[nombre]}</svg>`;

  class Interfaz {
    constructor({ mesa, partida, gestor, sonido, dibujo, colores, acciones }) {
      this.mesa = mesa;
      this.partida = partida;
      this.gestor = gestor;
      this.sonido = sonido;
      this.dibujo = dibujo;
      this.colores = colores;
      this.acciones = acciones;
      const $ = (id) => document.getElementById(id);
      this.el = {
        jugar: $("b-jugar"), deshacer: $("b-deshacer"), reiniciar: $("b-reiniciar"), sonido: $("b-sonido"), girar: $("b-girar"),
        mundos: $("mundos"), puntos: $("niveles"), contador: $("contador"), pista: $("pista"), estuche: $("estuche"),
        fin: $("fin"), finTitulo: $("fin-titulo"), estrellas: $("fin-estrellas"), usados: $("fin-usados"),
        otra: $("b-otra"), siguiente: $("b-siguiente"),
      };
      this.el.deshacer.innerHTML = svg("deshacer");
      this.el.reiniciar.innerHTML = svg("reiniciar");
      this.el.girar.innerHTML = svg("girar");
      this.el.otra.innerHTML = svg("reiniciar");
      this.el.siguiente.innerHTML = svg("siguiente");
      this._botones();
      this._estuche();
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
      this._boton(this.el.sonido, () => { this.sonido.siguienteModo(); this.sonidoIcono(); });
      this._boton(this.el.girar, a.girar);
      this._boton(this.el.otra, a.reiniciar);
      this._boton(this.el.siguiente, a.siguiente);
    }

    // Estuche: la primera cera es el arcoíris; las demás fijan un color para los trazos.
    _estuche() {
      const opciones = [null, ...this.colores];
      this.ceras = opciones.map((color) => {
        const c = document.createElement("div");
        c.className = "cera" + (color ? "" : " arcoiris");
        if (color) c.style.background = color;
        c.title = color ? "Esta cera" : "Todos los colores";
        this.el.estuche.appendChild(c);
        this._boton(c, () => this.elegirCera(color));
        return { c, color };
      });
      this.elegirCera(null);
    }

    elegirCera(color) {
      this.dibujo.colorElegido = color;
      for (const { c, color: k } of this.ceras) c.classList.toggle("elegida", k === color);
    }

    sonidoIcono() {
      const m = this.sonido.modo;
      this.el.sonido.innerHTML = svg(m);
      this.el.sonido.title = { todo: "Música y sonidos (M)", efectos: "Solo sonidos (M)", nada: "Sin sonido (M)" }[m];
    }

    // Estado de la partida: icono de ▶/⏸, latido del ▶ mientras se prepara, fin de nivel.
    estado() {
      const e = this.partida.estado;
      this.el.jugar.innerHTML = svg(e === "jugando" || e === "ganado" ? "pausa" : "jugar");
      this.el.jugar.classList.toggle("latido", e === "preparando" || e === "pausado");
      this.el.deshacer.classList.toggle("apagado", !this.partida.pila.length);
    }

    // Mundos y niveles del mundo actual (o el contador de canastas en el modo libre).
    nivel() {
      const p = this.partida, g = this.gestor;
      (this._quitar || []).forEach((q) => q());
      this._quitar = [];
      document.body.classList.toggle("libre", p.libre);
      const mundoActual = p.libre ? -1 : p.nivel.mundo || 0;

      this.el.mundos.innerHTML = "";
      g.mundos.forEach((m, k) => {
        const indices = g.delMundo(k);
        const abierto = indices.length && g.desbloqueado(indices[0]);
        const b = document.createElement("div");
        b.className = "mundo" + (k === mundoActual ? " actual" : "") + (abierto ? "" : " cerrado");
        b.textContent = m.icono;
        b.title = m.nombre;
        this.el.mundos.appendChild(b);
        if (abierto) {
          // Al entrar en un mundo: su primer nivel sin superar (o el primero).
          const destino = indices.find((i) => g.desbloqueado(i) && !g.completado(i)) ?? indices[0];
          this._quitar.push(this._boton(b, () => this.acciones.irA(destino)));
        }
      });
      if (g.libre) {
        const b = document.createElement("div");
        b.className = "mundo" + (p.libre ? " actual" : "");
        b.textContent = "✏️";
        b.title = g.libre.nombre;
        this.el.mundos.appendChild(b);
        this._quitar.push(this._boton(b, () => this.acciones.libre()));
      }
      for (const [accion, icono, titulo] of [["duelo", "⚔️", "Duelo: dos jugadores, uno a cada lado de la mesa"], ["editor", "🛠️", "Editor de niveles"]]) {
        if (!this.acciones[accion]) continue;
        const b = document.createElement("div");
        b.className = "mundo";
        b.textContent = icono;
        b.title = titulo;
        this.el.mundos.appendChild(b);
        this._quitar.push(this._boton(b, () => this.acciones[accion]()));
      }

      this.el.puntos.innerHTML = "";
      if (!p.libre) {
        for (const i of g.delMundo(mundoActual)) {
          const n = g.estrellas(i);
          const b = document.createElement("div");
          b.className = "nivel" + (i === p.indice ? " actual" : "") + (g.completado(i) ? " hecho" : "") + (g.desbloqueado(i) ? "" : " cerrado");
          b.title = g.nivel(i).nombre;
          b.innerHTML = `<div class="punto">${i + 1}</div><div class="mini">${"★".repeat(n)}<span>${"★".repeat(3 - n)}</span></div>`;
          this.el.puntos.appendChild(b);
          if (g.desbloqueado(i)) this._quitar.push(this._boton(b, () => this.acciones.irA(i)));
        }
      }
      this.contador(p.canastas);

      this.el.pista.textContent = p.nivel.pista || "";
      this.el.pista.classList.remove("oculta");
      clearTimeout(this._pista);
      this._pista = setTimeout(() => this.el.pista.classList.add("oculta"), 6000);
      this.ocultarFin();
      this.estado();
    }

    contador(n) { this.el.contador.textContent = `🗑️ ${n}`; }

    // Fin de nivel: las estrellas ganadas (salen una a una) y cuántos dibujos se han usado.
    mostrarFin(ultimo, estrellas = 3, usados = 0) {
      this.el.finTitulo.textContent = ultimo ? "¡Todos conseguidos!" : estrellas === 3 ? "¡Genial!" : "¡Muy bien!";
      this.el.estrellas.innerHTML = [1, 2, 3].map((k) => `<span class="${k <= estrellas ? "ganada" : "vacia"}" style="animation-delay:${0.15 + k * 0.25}s">★</span>`).join("");
      const lapices = Math.min(usados, 8);
      this.el.usados.textContent = usados ? "✏️".repeat(lapices) + (usados > 8 ? ` ×${usados}` : "") : "";
      this.el.fin.classList.add("visible");
    }

    ocultarFin() { this.el.fin.classList.remove("visible"); }
  }

  raiz.PBInterfaz = Interfaz;
})(typeof self !== "undefined" ? self : this);
