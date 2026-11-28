// Tiny Chefs: interfaz (barra de arriba, pausa, fin del servicio y selector de niveles).
// Pastillas grandes, iconos y poco texto. Los botones usan mesa.alTocar (ratón o dedo; no se
// disparan con las patas de las piezas físicas).
(function (raiz) {
  "use strict";
  const D = raiz.TCDibujo;

  const I = {
    gorro: '<path d="M14 30 C6 30 5 18 13 16 C13 8 24 5 28 11 C32 5 43 8 41 17 C48 19 46 31 38 30 Z" fill="#fff" stroke="#3b2f2a" stroke-width="3" stroke-linejoin="round"/><rect x="15" y="30" width="22" height="10" rx="3" fill="#fff" stroke="#3b2f2a" stroke-width="3"/>',
    hoja: '<path d="M8 40 C8 20 22 8 42 8 C42 28 30 40 8 40 Z" fill="#5cb85c"/><path d="M10 38 L32 16" stroke="#3d8b3d" stroke-width="3" stroke-linecap="round"/>',
    reloj: '<circle cx="24" cy="26" r="15" fill="none" stroke="#fff" stroke-width="4.5"/><path d="M24 17 V26 L30 30" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none"/><path d="M19 7 H29" stroke="#fff" stroke-width="4.5" stroke-linecap="round"/>',
    plato: '<circle cx="24" cy="24" r="16" fill="none" stroke="#fff" stroke-width="4.5"/><circle cx="24" cy="24" r="8" fill="none" stroke="#fff" stroke-width="3"/>',
    pausa: '<path d="M17 13 V35 M31 13 V35" stroke="#3b2f2a" stroke-width="7" stroke-linecap="round"/>',
    jugar: '<path d="M17 11 L37 24 L17 37 Z" fill="#3b2f2a" stroke="#3b2f2a" stroke-width="3" stroke-linejoin="round"/>',
    reiniciar: '<path d="M36 22 A13 13 0 1 0 33 33" fill="none" stroke="#3b2f2a" stroke-width="5" stroke-linecap="round"/><path d="M37 11 V22 H26" fill="none" stroke="#3b2f2a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>',
    sonido: '<path d="M9 19 H16 L25 11 V37 L16 29 H9 Z" fill="#3b2f2a"/><path d="M30 18 C33 21 33 27 30 30 M34 14 C40 19 40 29 34 34" fill="none" stroke="#3b2f2a" stroke-width="4" stroke-linecap="round"/>',
    silencio: '<path d="M9 19 H16 L25 11 V37 L16 29 H9 Z" fill="#3b2f2a"/><path d="M30 19 L40 29 M40 19 L30 29" stroke="#3b2f2a" stroke-width="4" stroke-linecap="round"/>',
    niveles: '<g fill="#3b2f2a"><rect x="10" y="10" width="11" height="11" rx="3"/><rect x="27" y="10" width="11" height="11" rx="3"/><rect x="10" y="27" width="11" height="11" rx="3"/><rect x="27" y="27" width="11" height="11" rx="3"/></g>',
    lados: '<g fill="#3b2f2a"><circle cx="24" cy="9" r="5"/><path d="M15 21 C15 14 33 14 33 21 Z"/><circle cx="24" cy="39" r="5"/><path d="M15 27 C15 34 33 34 33 27 Z"/></g>',
    girar: '<g fill="none" stroke="#3b2f2a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M37 18 A14 14 0 0 0 12 16"/><path d="M11 7 V17 H21"/><path d="M11 30 A14 14 0 0 0 36 32"/><path d="M37 41 V31 H27"/></g>',
    siguiente: '<path d="M11 24 H35 M26 14 L36 24 L26 34" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>',
    otra: '<path d="M36 22 A13 13 0 1 0 33 33" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M37 11 V22 H26" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>',
    gente: '<g fill="#8a7a70"><circle cx="17" cy="17" r="6"/><circle cx="32" cy="17" r="6"/><path d="M7 38 C7 28 27 28 27 38 Z M22 38 C22 28 42 28 42 38 Z"/></g>',
    lapiz: '<path d="M10 38 L12 28 L30 10 L38 18 L20 36 Z" fill="#f19a3e" stroke="#3b2f2a" stroke-width="3" stroke-linejoin="round"/><path d="M10 38 L12 28 L20 36 Z" fill="#3b2f2a"/>',
    cerrar: '<path d="M14 14 L34 34 M34 14 L14 34" stroke="#3b2f2a" stroke-width="5" stroke-linecap="round"/>',
  };
  const svg = (n) => `<svg viewBox="0 0 48 48">${I[n]}</svg>`;
  const mmss = (s) => { s = Math.ceil(s); return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; };

  class Interfaz {
    constructor({ mesa, partida, niveles, sonido, acciones }) {
      Object.assign(this, { mesa, partida, niveles, sonido, acciones });
      const $ = (id) => document.getElementById(id);
      this.el = {
        nivel: $("nivel"), estrellas: $("estrellas"), puntos: $("puntos"), reloj: $("reloj"), relojTexto: $("reloj-texto"), relojIcono: $("reloj-icono"),
        bNiveles: $("b-niveles"), bGirar: $("b-girar"), bLados: $("b-lados"), pistaB: $("pista-b"),
        estrellasB: $("estrellas-b"), puntosB: $("puntos-b"), relojTextoB: $("reloj-texto-b"), relojIconoB: $("reloj-icono-b"), bSonido: $("b-sonido"), bPausa: $("b-pausa"), bReiniciar: $("b-reiniciar"),
        pausa: $("pausa"), bSeguir: $("b-seguir"), fin: $("fin"), finTitulo: $("fin-titulo"), finEstrellas: $("fin-estrellas"), finTexto: $("fin-texto"),
        nivelTexto: $("nivel-texto"), jugadoresHud: $("jugadores-hud"), jugadores: $("jugadores"),
        bOtra: $("b-otra"), bSiguiente: $("b-siguiente"), bFinNiveles: $("b-fin-niveles"), selector: $("selector"), rejilla: $("rejilla"), bCerrar: $("b-cerrar"), pista: $("pista"),
      };
      $("logo-gorro").innerHTML = svg("gorro");
      $("logo-hoja").innerHTML = svg("hoja");
      $("jugadores-ico").innerHTML = svg("gente");
      // cuántos cocinan: escala las estrellas
      for (const d of this.el.jugadores.querySelectorAll("[data-n]")) mesa.alTocar(d, () => { sonido.boton(); acciones.jugadores(+d.dataset.n); this.jugadores(); });
      this.el.bNiveles.innerHTML = svg("niveles");
      this.el.bGirar.innerHTML = svg("girar");
      this.el.bLados.innerHTML = svg("lados");
      this.el.bReiniciar.innerHTML = svg("reiniciar");
      this.el.bSeguir.innerHTML = svg("jugar");
      this.el.bOtra.innerHTML = svg("otra");
      this.el.bSiguiente.innerHTML = svg("siguiente");
      this.el.bFinNiveles.innerHTML = svg("niveles").replaceAll("#3b2f2a", "#fff");
      this.el.bCerrar.innerHTML = svg("cerrar");
      const b = (el, fn) => mesa.alTocar(el, () => { sonido.iniciar(); sonido.boton(); fn(); });
      b(this.el.bPausa, acciones.alternar);
      b(this.el.bSeguir, acciones.alternar);
      b(this.el.bReiniciar, acciones.reiniciar);
      b(this.el.bOtra, acciones.reiniciar);
      b(this.el.bSiguiente, acciones.siguiente);
      b(this.el.bFinNiveles, () => this.selector(true));
      b(this.el.bNiveles, () => this.selector(!this.el.selector.classList.contains("visible")));
      b(this.el.bCerrar, () => this.selector(false));
      b(this.el.bGirar, acciones.girar);
      b(this.el.bLados, () => { acciones.lados(); this.botones(); });
      // modo de dos lados: una copia de la tarjeta del final, girada para el otro lado
      const tarjeta = this.el.fin.querySelector(".tarjeta");
      this.el.finCopia = tarjeta.cloneNode(true);
      this.el.finCopia.classList.add("copia");
      for (const x of this.el.finCopia.querySelectorAll("[id]")) x.removeAttribute("id");
      this.el.fin.insertBefore(this.el.finCopia, tarjeta);
      const accionFin = { niveles: () => this.selector(true), otra: acciones.reiniciar, siguiente: acciones.siguiente };
      for (const x of this.el.finCopia.querySelectorAll("[data-b]")) b(x, accionFin[x.dataset.b]);
      b(this.el.bSonido, () => { sonido.silencio = !sonido.silencio; this.botones(); });
      mesa.alTocar(this.el.selector, () => {});
      this._ultimo = {};
      this.botones();
    }

    botones() {
      const e = this.partida.estado;
      this.el.bPausa.innerHTML = svg(e === "pausado" ? "jugar" : "pausa");
      this.el.bPausa.classList.toggle("apagado", e === "terminado");
      this.el.bSonido.innerHTML = svg(this.sonido.silencio ? "silencio" : "sonido");
      this.el.pausa.classList.toggle("visible", e === "pausado");
      this.el.bLados.classList.toggle("encendido", document.body.classList.contains("dos-lados"));
    }

    nivel() {
      const p = this.partida, n = p.nivel;
      this.el.nivelTexto.textContent = n.libre ? "Cocina libre" : n.mio ? n.nombre : `Nivel ${p.indice + 1}`;
      this.jugadores();
      this.el.nivel.title = n.nombre;
      this._ultimo = {};
      this.ocultarFin();
      this.marcador();
      this.botones();
      this.pista(n.libre || !n.pista ? n.pista || n.nombre : `${n.nombre}: ${n.pista}`);
    }

    // Estrellas, puntos y reloj (se llama cada fotograma; solo toca el DOM si algo cambia).
    marcador() {
      const p = this.partida, n = p.nivel;
      const meta = n.estrellas ? p.umbrales[2] : null;
      const est = n.libre ? -1 : p.estrellasDe(p.puntos);
      const texto = n.libre || meta == null ? `${p.puntos}` : `${p.puntos} / ${meta}`;   // (un nivel del editor aún sin estrellas: solo los puntos)
      if (this._ultimo.est !== est) {
        this._ultimo.est = est;
        this.el.estrellas.innerHTML = n.libre ? "" : [1, 2, 3].map((k) => `<span class="${k <= est ? "si" : ""}">★</span>`).join("");
        if (est > 0) { this.el.estrellas.classList.remove("bote"); void this.el.estrellas.offsetWidth; this.el.estrellas.classList.add("bote"); }
      }
      if (this._ultimo.texto !== texto) { this._ultimo.texto = texto; this.el.puntos.textContent = texto; this.el.puntosB.textContent = texto; }
      if (this._ultimo.estB !== est) { this._ultimo.estB = est; this.el.estrellasB.innerHTML = this.el.estrellas.innerHTML; }
      let reloj, icono, prisa = false;
      if (p.tiempo !== null) { reloj = mmss(p.tiempo); icono = "reloj"; prisa = p.tiempo <= 15 && p.estado === "jugando"; }
      else if (n.objetivo && !n.libre) { reloj = `${p.servidos} / ${n.objetivo}`; icono = "plato"; }
      else { reloj = `${p.servidos}`; icono = "plato"; }
      if (this._ultimo.reloj !== reloj) {
        this._ultimo.reloj = reloj;
        this.el.relojTexto.textContent = reloj;
        this.el.relojTextoB.textContent = reloj;
        if (prisa) this.sonido.tictac();
      }
      if (this._ultimo.icono !== icono) { this._ultimo.icono = icono; this.el.relojIcono.innerHTML = this.el.relojIconoB.innerHTML = svg(icono); }
      this.el.reloj.classList.toggle("prisa", prisa);
    }

    jugadores() {
      const n = this.partida.jugadores;
      for (const d of this.el.jugadores.querySelectorAll("[data-n]")) d.classList.toggle("si", +d.dataset.n === n);
      this.el.jugadoresHud.innerHTML = this.partida.libre ? "" : svg("gente") + n;
      this._ultimo = {};
    }

    ocultarPista() { this.el.pista.classList.remove("visible"); this.el.pistaB.classList.remove("visible"); }

    pista(texto) {
      if (!texto) return;
      this.el.pista.textContent = this.el.pistaB.textContent = texto;
      this.el.pista.classList.add("visible"); this.el.pistaB.classList.add("visible");
      clearTimeout(this._pista);
      this._pista = setTimeout(() => this.ocultarPista(), 6500);
    }

    mostrarFin(r) {
      this.el.finTitulo.textContent = r.ok ? (r.ultimo ? "¡Restaurante de cinco tenedores!" : r.estrellas === 3 ? "¡Servicio perfecto!" : "¡Buen servicio!") : "¡Casi!";
      this.el.finEstrellas.innerHTML = [1, 2, 3].map((k) => `<span class="${k <= r.estrellas ? "ganada" : "vacia"}" style="animation-delay:${0.1 + k * 0.22}s">★</span>`).join("");
      const platos = `${r.servidos} plato${r.servidos === 1 ? "" : "s"} servido${r.servidos === 1 ? "" : "s"}`;
      const racha = r.mejorRacha >= 3 ? ` · racha de ${r.mejorRacha}` : "";
      this.el.finTexto.innerHTML = `<b>${r.puntos}</b> puntos · ${platos}${racha}` + (r.ok ? "" : `<br><small>Para la primera estrella hacen falta ${r.umbrales[0]}</small>`)
        + (r.ok && r.estrellas < 3 ? `<br><small>★★★ con ${r.umbrales[2]} puntos${r.jugadores > 1 ? ": ¡repartíos el trabajo!" : ""}</small>` : "");
      this.el.bSiguiente.style.display = r.ok && !r.ultimo ? "" : "none";
      // la copia para el otro lado
      const c = this.el.finCopia;
      c.querySelector(".fin-titulo").textContent = this.el.finTitulo.textContent;
      c.querySelector(".estrellas-fin").innerHTML = this.el.finEstrellas.innerHTML;
      c.querySelector(".texto").innerHTML = this.el.finTexto.innerHTML;
      c.querySelector('[data-b="siguiente"]').style.display = this.el.bSiguiente.style.display;
      this.el.fin.classList.toggle("bien", r.ok);
      this.el.fin.classList.add("visible");
    }
    ocultarFin() { this.el.fin.classList.remove("visible"); }

    selector(abrir) {
      const s = this.el.selector;
      if (!abrir) { s.classList.remove("visible"); return; }
      const rej = this.el.rejilla, L = raiz.TCLocales;
      rej.innerHTML = "";
      let titulo = false, local = null, destino = rej;
      // el editor de niveles (con el nivel puesto, si es uno de los míos): va con la cocina libre
      const editor = () => {
        const ed = document.createElement("div");
        ed.className = "nivel-carta editar";
        ed.innerHTML = `<div class="num">${svg("lapiz")}</div><div class="nom">Editor de niveles</div><div class="est">crea el tuyo</div>`;
        destino.appendChild(ed);
        this.mesa.alTocar(ed, () => {
          this.sonido.boton();
          const n = this.partida.nivel;
          location.search = "?modo=editor" + (n.mio ? "&nivel=" + encodeURIComponent(n.id) : "");
        });
      };
      for (let i = 0; i < this.niveles.total; i++) {
        const n = this.niveles.nivel(i), e = this.niveles.estrellas(i), abierto = this.niveles.desbloqueado(i);
        // los del editor, después, con su título (en su propia rejilla)
        if (n.mio && !titulo) {
          titulo = true;
          const h = document.createElement("div"); h.className = "titulo-mios"; h.textContent = "Mis niveles"; rej.appendChild(h);
          destino = document.createElement("div"); destino.className = "rejilla-mios"; rej.appendChild(destino);
        }
        // una fila por local, con su nombre a la izquierda
        const id = L ? L.de(n) : null;
        if (!n.mio && L && id !== local) {
          local = id;
          const l = L.LOCALES[id], et = document.createElement("div");
          et.className = "local-etiqueta";
          et.style.background = (l.tema && l.tema.acento) || "#3f9a4a";
          et.innerHTML = `<div class="ico">${l.icono}</div><div>${l.nombre}</div>`;
          rej.appendChild(et);
        }
        const c = document.createElement("div");
        c.className = "nivel-carta" + (abierto ? "" : " cerrado") + (i === this.partida.indice ? " actual" : "") + (n.libre ? " libre" : "") + (n.mio ? " mio" : "");
        const num = n.libre ? "∞" : n.mio ? svg("lapiz") : abierto ? i + 1 : "🔒";
        c.innerHTML = `<div class="num">${num}</div><div class="nom">${n.nombre}</div><canvas class="platos"></canvas>` +
          (n.libre ? `<div class="est">sin prisas</div>` : `<div class="est">${[1, 2, 3].map((k) => `<span class="${k <= e ? "si" : ""}">★</span>`).join("")}</div>`);
        destino.appendChild(c);
        this._platos(c.querySelector("canvas"), n.recetas);
        if (abierto) this.mesa.alTocar(c, () => { this.sonido.boton(); this.selector(false); this.acciones.irA(i); });
        if (n.libre) editor();
      }
      if (!this.niveles.niveles.some((n) => n.libre)) editor();
      s.classList.add("visible");
    }

    // Los platos de cada nivel, dibujados en pequeño en su tarjeta.
    _platos(c, recetas) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2), w = 230, h = 64;
      c.width = w * dpr; c.height = h * dpr;
      const ctx = c.getContext("2d");
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const paso = Math.min(46, (w - 20) / recetas.length);
      recetas.forEach((r, k) => D.receta(ctx, r, w / 2 - ((recetas.length - 1) * paso) / 2 + k * paso, 30, 0.46));
    }
  }

  raiz.TCInterfaz = Interfaz;
})(typeof self !== "undefined" ? self : this);
