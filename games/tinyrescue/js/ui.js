// Tiny Rescue: interfaz (barra de arriba, inventario lateral, fin de ronda y selector de niveles).
// Botones grandes, iconos y casi sin texto. Los botones usan mesa.alTocar (ratón o dedo, y en el
// futuro no se dispararán con las patas de las piezas físicas).
(function (raiz) {
  "use strict";
  const Piezas = raiz.TRPiezas;

  const I = {
    jugar: '<path d="M16 11 L37 24 L16 37 Z" fill="#fff" stroke="none"/>',
    pausa: '<path d="M17 12 V36 M31 12 V36" stroke-width="7"/>',
    reiniciar: '<path d="M36 22 A13 13 0 1 0 33 33"/><path d="M37 11 V22 H26"/>',
    sonido: '<path d="M10 19 H17 L26 11 V37 L17 29 H10 Z" fill="#fff"/><path d="M31 18 C34 21 34 27 31 30 M35 14 C41 19 41 29 35 34"/>',
    silencio: '<path d="M10 19 H17 L26 11 V37 L17 29 H10 Z" fill="#fff"/><path d="M31 19 L41 29 M41 19 L31 29"/>',
    rapido: '<path d="M10 13 L23 24 L10 35 Z M25 13 L38 24 L25 35 Z" fill="#fff" stroke="none"/>',
    lento: '<path d="M15 13 L32 24 L15 35 Z" fill="#fff" stroke="none"/>',
    niveles: '<rect x="10" y="10" width="11" height="11" rx="3" fill="#fff" stroke="none"/><rect x="27" y="10" width="11" height="11" rx="3" fill="#fff" stroke="none"/><rect x="10" y="27" width="11" height="11" rx="3" fill="#fff" stroke="none"/><rect x="27" y="27" width="11" height="11" rx="3" fill="#fff" stroke="none"/>',
    vaciar: '<path d="M13 16 H35 L32 38 H16 Z" fill="#fff" stroke="none"/><path d="M10 14 H38 M20 14 V10 H28 V14"/>',
    girar: '<path d="M37 18 A14 14 0 0 0 12 16"/><path d="M11 7 V17 H21"/><path d="M11 30 A14 14 0 0 0 36 32"/><path d="M37 41 V31 H27"/>',
    carrera: '<path d="M13 41 V8" stroke-width="4"/><path d="M15 9 H37 L31 17 L37 25 H15 Z" fill="#fff" stroke-width="3"/>',
    coop: '<circle cx="17" cy="17" r="6" fill="#fff" stroke="none"/><circle cx="32" cy="17" r="6" fill="#fff" stroke="none"/><path d="M7 38 C7 28 27 28 27 38 Z M22 38 C22 28 42 28 42 38 Z" fill="#fff" stroke="none"/>',
    siguiente: '<path d="M11 24 H35 M26 14 L36 24 L26 34"/>',
  };
  const svg = (n) => `<svg viewBox="0 0 48 48" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">${I[n]}</svg>`;

  class Interfaz {
    constructor({ mesa, partida, piezas, niveles, sonido, escena, arrastre, acciones }) {
      Object.assign(this, { mesa, partida, piezas, niveles, sonido, escena, arrastre, acciones });
      const $ = (id) => document.getElementById(id);
      this.el = {
        nombre: $("nivel-nombre"), mejores: $("mejores"), rescatados: $("rescatados"), objetivo: $("objetivo"), iconoTini: $("icono-tini"),
        contadorEl: $("contador"), bayas: $("bayas"), iconoBaya: $("icono-baya"), finBayas: $("fin-bayas"),
        jugar: $("b-jugar"), reiniciar: $("b-reiniciar"), sonido: $("b-sonido"), velocidad: $("b-velocidad"), vaciar: $("b-vaciar"), nivelesB: $("b-niveles"),
        inventario: $("inventario"), inventarioB: $("inventario-b"), coop: $("b-coop"), girar: $("b-girar"), carrera: $("b-carrera"), pista: $("pista"), fin: $("fin"), finTitulo: $("fin-titulo"), finEstrellas: $("fin-estrellas"), finTexto: $("fin-texto"),
        otra: $("b-otra"), siguiente: $("b-siguiente"), selector: $("selector"), rejilla: $("rejilla"),
      };
      this.el.reiniciar.innerHTML = svg("reiniciar");
      this.el.vaciar.innerHTML = svg("vaciar");
      this.el.nivelesB.innerHTML = svg("niveles");
      this.el.coop.innerHTML = svg("coop");
      this.el.girar.innerHTML = svg("girar");
      this.el.carrera.innerHTML = svg("carrera");
      this.el.otra.innerHTML = svg("reiniciar");
      this.el.siguiente.innerHTML = svg("siguiente");
      this._tiniIcono();
      const b = (el, fn) => mesa.alTocar(el, () => { sonido.iniciar(); sonido.boton(); fn(); });
      b(this.el.jugar, acciones.alternar);
      b(this.el.reiniciar, acciones.reiniciar);
      b(this.el.vaciar, acciones.vaciar);
      b(this.el.velocidad, () => { acciones.velocidad(); this.botones(); });
      b(this.el.sonido, () => { sonido.silencio = !sonido.silencio; this.botones(); });
      b(this.el.nivelesB, () => this.selector(!this.el.selector.classList.contains("visible")));
      b(this.el.coop, () => { acciones.cooperativo(); this.botones(); });
      b(this.el.girar, () => acciones.girar());
      b(this.el.carrera, () => { location.search = "?modo=carrera"; });
      b(this.el.otra, acciones.reiniciar);
      b(this.el.siguiente, acciones.siguiente);
      mesa.alTocar(this.el.selector, () => {}); // (los toques fuera de las tarjetas no hacen nada)
      this.botones();
    }

    _bayaIcono(c, lado = 40) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      c.width = c.height = lado * dpr;
      c.style.width = c.style.height = lado + "px";
      const ctx = c.getContext("2d");
      ctx.setTransform(dpr * lado / 60, 0, 0, dpr * lado / 60, (lado * dpr) / 2, (lado * dpr) / 2 + 4 * dpr);
      this.escena._baya(ctx, 0, 0, 0, 1);
    }

    _tiniIcono() {
      this._bayaIcono(this.el.iconoBaya, 40);
      const c = this.el.iconoTini, dpr = Math.min(window.devicePixelRatio || 1, 2);
      c.width = c.height = 44 * dpr;
      const ctx = c.getContext("2d");
      ctx.setTransform(dpr * 0.95, 0, 0, dpr * 0.95, 22 * dpr, 43 * dpr);
      this.escena._tini(ctx, { x: 0, y: 0, dir: 1, estado: "quieto", anim: 0, t: 0, color: "#8a6fd1" }, 0);
    }

    botones() {
      const e = this.partida.estado;
      this.el.jugar.innerHTML = svg(e === "jugando" ? "pausa" : "jugar");
      this.el.jugar.classList.toggle("latido", e === "preparando" || e === "pausado");
      this.el.sonido.innerHTML = svg(this.sonido.silencio ? "silencio" : "sonido");
      this.el.velocidad.innerHTML = svg(this.acciones.rapido() ? "rapido" : "lento");
      this.el.velocidad.classList.toggle("encendido", this.acciones.rapido());
      this.el.coop.classList.toggle("encendido", this.piezas.cooperativo);
      if (this.el.jugarB) {
        this.el.jugarB.innerHTML = svg(e === "jugando" ? "pausa" : "jugar");
        this.el.jugarB.classList.toggle("latido", e === "preparando" || e === "pausado");
      }
    }

    nivel() {
      const p = this.partida, n = p.nivel;
      this.el.nombre.textContent = n.mio ? `✏️ ${n.nombre}` : `Nivel ${p.indice + 1} · ${n.nombre}`;
      this.mejores();
      this.inventario();
      this.contador();
      this.pista(n.pista);
      this.ocultarFin();
      this.botones();
    }

    mejores() {
      const m = this.niveles.estrellas(this.partida.indice);
      this.el.mejores.innerHTML = [1, 2, 3].map((k) => `<span class="${k <= m ? "si" : ""}">★</span>`).join("");
    }

    // Tinis a salvo, objetivo y bayas; con `bote`, el contador da un saltito.
    contador(bote = false) {
      const p = this.partida;
      this.el.rescatados.textContent = `${p.rescatados} / ${p.nivel.tinis}`;
      this.el.objetivo.textContent = `🏠 ${p.nivel.objetivo}`;
      this.el.objetivo.classList.toggle("conseguido", p.rescatados >= p.nivel.objetivo);
      this.el.bayas.textContent = `${p.bayas.size} / ${p.totalBayas}`;
      this.el.bayas.parentElement.style.display = p.totalBayas ? "" : "none";
      if (bote) {
        this.el.contadorEl.classList.remove("bote"); void this.el.contadorEl.offsetWidth; this.el.contadorEl.classList.add("bote");
      }
    }

    // Tarjetas del inventario: dibujo de la pieza y cuántas quedan. Se arrastran al escenario.
    // En cooperativo hay dos paneles: A (a la derecha) y B (a la izquierda, girado hacia el otro
    // lado de la mesa, con su propio ▶ y ↺). Cada uno con su parte de las piezas.
    inventario() {
      this._panel(this.el.inventario, "A");
      if (this.piezas.cooperativo) this._panel(this.el.inventarioB, "B");
    }

    _panel(inv, jugador) {
      const tipos = Object.keys(this.partida.nivel.piezas);
      const clave = this.partida.nivel.id + (this.piezas.cooperativo ? "-coop" : "");
      if (inv.dataset.nivel !== clave) {
        inv.dataset.nivel = clave;
        inv.innerHTML = "";
        for (const tipo of tipos) {
          const t = document.createElement("div");
          t.className = "carta";
          t.dataset.tipo = tipo;
          t.title = `${Piezas.tipo(tipo).nombre}: ${Piezas.tipo(tipo).descripcion}`;
          t.appendChild(raiz.TRDibujoPiezas.icono(tipo, 150, 86));
          const n = document.createElement("div");
          n.className = "cuantas";
          t.appendChild(n);
          t.addEventListener("pointerdown", (e) => {
            this.sonido.iniciar();
            if (!this.arrastre.empezarNueva(e, tipo, jugador)) { this.sonido.no(); t.classList.add("agitar"); setTimeout(() => t.classList.remove("agitar"), 400); }
          });
          inv.appendChild(t);
        }
        if (jugador === "B") {
          // Controles del otro lado de la mesa (al final del panel: tras girarlo, quedan junto a ese jugador).
          const fila = document.createElement("div");
          fila.className = "controles-b";
          const reiniciar = document.createElement("div");
          reiniciar.className = "redondo lila";
          reiniciar.innerHTML = svg("reiniciar");
          this.el.jugarB = document.createElement("div");
          this.el.jugarB.className = "redondo verde grande";
          fila.append(reiniciar, this.el.jugarB);
          inv.appendChild(fila);
          const b = (el, fn) => this.mesa.alTocar(el, () => { this.sonido.iniciar(); this.sonido.boton(); fn(); });
          b(reiniciar, this.acciones.reiniciar);
          b(this.el.jugarB, this.acciones.alternar);
          this.botones();
        }
      }
      for (const t of inv.querySelectorAll(".carta")) {
        const q = this.piezas.quedan(t.dataset.tipo, jugador);
        t.querySelector(".cuantas").textContent = `×${q}`;
        t.classList.toggle("agotada", q <= 0);
      }
    }

    pista(texto) {
      if (!texto) return;
      this.el.pista.textContent = texto;
      this.el.pista.classList.add("visible");
      clearTimeout(this._pista);
      this._pista = setTimeout(() => this.el.pista.classList.remove("visible"), 5000);
    }

    mostrarFin(r) {
      this.el.finTitulo.textContent = r.ok ? (r.ultimo ? "¡Todos los niveles!" : r.estrellas === 3 ? "¡Todos a salvo!" : "¡Rescatados!") : "¡Casi!";
      this.el.finEstrellas.innerHTML = [1, 2, 3].map((k) => `<span class="${k <= r.estrellas ? "ganada" : "vacia"}" style="animation-delay:${0.1 + k * 0.22}s">★</span>`).join("");
      this.el.finTexto.textContent = r.ok ? `${r.rescatados} de ${r.total} en casa` : `${r.rescatados} de ${r.total}: hacen falta ${r.objetivo}`;
      // Las bayas: cogidas en color, las que faltan en gris (y una pista para la ★★★).
      this.el.finBayas.innerHTML = "";
      for (let i = 0; i < r.totalBayas; i++) {
        const c = document.createElement("canvas");
        this._bayaIcono(c, 46);
        if (i >= r.bayas) c.className = "falta";
        this.el.finBayas.appendChild(c);
      }
      if (r.ok && r.estrellas < 3) {
        const pista = document.createElement("span");
        pista.textContent = r.rescatados < r.total ? "¡Que lleguen todos!" : "¡Te faltan bayas!";
        this.el.finBayas.appendChild(pista);
      }
      this.el.siguiente.style.display = r.ok ? "" : "none";
      this.el.fin.classList.toggle("bien", r.ok);
      this.el.fin.classList.add("visible");
    }
    ocultarFin() { this.el.fin.classList.remove("visible"); }

    selector(abrir) {
      const s = this.el.selector;
      if (!abrir) { s.classList.remove("visible"); return; }
      const rej = this.el.rejilla;
      rej.innerHTML = "";
      const estrellas = (e) => `<div class="est">${[1, 2, 3].map((k) => `<span class="${k <= e ? "si" : ""}">★</span>`).join("")}</div>`;
      let titulo = false;
      for (let i = 0; i < this.niveles.total; i++) {
        const n = this.niveles.nivel(i), e = this.niveles.estrellas(i), abierto = this.niveles.desbloqueado(i);
        // Los niveles del editor, después de los de la aventura, con su título.
        if (n.mio && !titulo) { titulo = true; const h = document.createElement("div"); h.className = "titulo-mios"; h.textContent = "Mis niveles"; rej.appendChild(h); }
        const c = document.createElement("div");
        c.className = "nivel-carta" + (abierto ? "" : " cerrado") + (i === this.partida.indice ? " actual" : "") + (n.mio ? " mio" : "");
        c.innerHTML = `<div class="num">${n.mio ? "✏️" : abierto ? i + 1 : "🔒"}</div><div class="nom">${n.nombre}</div>${estrellas(e)}`;
        rej.appendChild(c);
        if (abierto) this.mesa.alTocar(c, () => { this.sonido.boton(); this.selector(false); this.acciones.irA(i); });
      }
      // El editor de niveles.
      const ed = document.createElement("div");
      ed.className = "nivel-carta editar";
      ed.innerHTML = `<div class="num">🛠</div><div class="nom">Editor de niveles</div><div class="est">crea el tuyo</div>`;
      rej.appendChild(ed);
      this.mesa.alTocar(ed, () => {
        this.sonido.boton();
        const n = this.partida.nivel;
        location.search = "?modo=editor" + (n.mio ? "&nivel=" + encodeURIComponent(n.id) : "");
      });
      s.classList.add("visible");
    }
  }

  raiz.TRInterfaz = Interfaz;
})(typeof self !== "undefined" ? self : this);
