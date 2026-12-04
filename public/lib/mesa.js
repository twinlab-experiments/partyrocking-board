// mesa.js: el SDK que cargan todas las páginas de PartyRocking Board.
//
//   <link rel="stylesheet" href="/lib/mesa.css">
//   <script src="/lib/catalogo.js"></script>
//   <script src="/lib/piezas.js"></script>
//   <script src="/lib/parejas.js"></script>   (solo si el juego usa piezas de dos contactos)
//   <script src="/lib/fichas.js"></script>
//   <script src="/lib/mesa.js"></script>
//   <script>
//     const mesa = new Mesa();
//     const f = mesa.ficha({ tipo: "ficha-roja", x: 200, y: 300 });   // fase 1: fichas en pantalla
//     mesa.on("pieza:soltada", (p) => …);  // p = {uid, tipo, nombre, color, x, y, angulo, xMm, yMm, origen, …}
//   </script>
//
// Recoge los toques de la pantalla (Pointer Events), se los pasa al Seguidor de piezas.js
// y reparte los sucesos a los juegos. También: las fichas en pantalla (fichas.js), el
// simulador de piezas físicas (F2 o ?sim=1), la calibración de la escala (mm por px),
// el botón para volver al menú y alTocar() para botones.
//
// Sucesos: pieza:cogida, pieza:movida, pieza:tocada, pieza:soltada   (fichas en pantalla)
//          pieza:puesta, pieza:movida, pieza:quitada                 (piezas físicas)
//          pieza:perdida, pieza:recuperada                           (piezas de dos contactos)
//          dedo:abajo, dedo:movido, dedo:arriba, dedo:cancelado
//          y "suceso" con cualquiera de ellos ({tipo, pieza | dedo}).
(function () {
  "use strict";

  const CLAVE_MM = "mesa.mmPorPx";
  const CLAVE_SIM = "mesa.sim";
  const MM_POR_PX_CSS = 25.4 / 96; // lo que mide un px de CSS "en teoría"; cada pantalla se calibra
  const MENU = "/games/_menu/";

  const leer = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
  const guardar = (k, v) => {
    try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, String(v)); } catch {}
  };

  function cargarScript(src) {
    return new Promise((ok, mal) => {
      const s = document.createElement("script");
      s.src = src;
      s.onload = ok;
      s.onerror = () => mal(new Error("No se pudo cargar " + src));
      document.head.appendChild(s);
    });
  }

  class Mesa {
    constructor(op = {}) {
      if (!window.MesaPiezas || !window.MesaCatalogo) throw new Error("Carga /lib/catalogo.js y /lib/piezas.js antes que /lib/mesa.js");
      this.catalogo = op.catalogo || window.MesaCatalogo;
      // Piezas de dos contactos (experimental): new Mesa({ parejas: true }) con los tipos que guarda
      // el Detector (localStorage «mesa.parejas»), o parejas: [{id, nombre, mm, tol, eje}].
      let parejas = null;
      if (op.parejas) {
        if (!window.MesaParejas) throw new Error("Carga /lib/parejas.js antes que /lib/mesa.js para usar piezas de dos contactos");
        const tipos = Array.isArray(op.parejas) ? op.parejas : MesaParejas.tiposGuardados(window.localStorage);
        parejas = new MesaParejas.Parejas(tipos, op.opcionesParejas || {});
      }
      this.seguidor = new MesaPiezas.Seguidor(this.catalogo, { ...op.seguidor, mmPorPx: this.mmPorPx, parejas });
      this.oyentes = new Map();
      this.reales = new Map(); // pointerId -> {id, x, y}
      this._fichas = new Set();
      this.sim = null;
      this._instalarEntrada();
      this._instalarSimulador();
      if (op.botonMenu !== false && !location.pathname.startsWith(MENU)) this._botonMenu();
      const bucle = () => { this._tick(); requestAnimationFrame(bucle); };
      requestAnimationFrame(bucle);
    }

    // ---------------------------------------------------------------- sucesos

    on(evento, fn) {
      if (!this.oyentes.has(evento)) this.oyentes.set(evento, new Set());
      this.oyentes.get(evento).add(fn);
      return () => this.off(evento, fn);
    }

    off(evento, fn) { this.oyentes.get(evento)?.delete(fn); }

    _emitir(evento, dato) {
      for (const fn of this.oyentes.get(evento) || []) {
        try { fn(dato); } catch (e) { console.error(e); }
      }
    }

    // ---------------------------------------------------------------- estado

    // Todo lo que hay sobre la mesa: piezas físicas (origen "fisica") y fichas en pantalla (origen "pantalla").
    piezas() { return [...this.seguidor.estado().piezas, ...this.fichas().map((f) => f.instantanea())]; }
    dedos() { return this.seguidor.estado().dedos; }
    toques() { return this._ultimos || []; }          // toques en bruto (px), reales y del simulador
    tipo(id) { return this.seguidor.tipos.get(id); }  // plantilla de una pieza: nombre, color, lados, patas (mm)…
    get parejas() { return this.seguidor.parejas; }   // piezas de dos contactos (o null)
    // Fija hacia dónde mira una pieza de dos contactos (resuelve los 180°), o le da la vuelta.
    fijarRumbo(uid, grados) { return this.parejas ? this.parejas.fijarRumbo(uid, grados) : null; }
    voltear(uid) { return this.parejas ? this.parejas.voltear(uid) : null; }

    // ---------------------------------------------------------------- fichas en pantalla (fase 1)

    ficha(op) {
      if (!window.MesaFicha) throw new Error("Carga /lib/fichas.js antes que /lib/mesa.js para usar fichas en pantalla");
      const f = new MesaFicha(this, op);
      this._fichas.add(f);
      return f;
    }

    fichas() { return [...this._fichas]; }

    _quitarFicha(f) { this._fichas.delete(f); }

    _emitirPieza(tipo, pieza) {
      this._emitir("pieza:" + tipo, pieza);
      this._emitir("suceso", { tipo, pieza });
    }

    // ---------------------------------------------------------------- escala

    get mmPorPx() { return Number(leer(CLAVE_MM)) || MM_POR_PX_CSS; }
    set mmPorPx(v) {
      guardar(CLAVE_MM, v > 0 ? v : null);
      this.seguidor.mmPorPx = this.mmPorPx;
    }
    mmAPx(mm) { return mm / this.mmPorPx; }
    pxAMm(px) { return px * this.mmPorPx; }

    // ---------------------------------------------------------------- navegación

    menu() { location.href = MENU; }
    juego(id) { location.href = "/games/" + encodeURIComponent(id) + "/"; }

    // ---------------------------------------------------------------- botones
    //
    // Los juegos NO deben usar "click": las patas de una pieza también generan clics.
    // alTocar solo responde a dedos (no a piezas): el dedo baja y sube dentro del
    // elemento sin desplazarse más de 12 mm. Devuelve una función para desactivarlo.
    alTocar(el, fn) {
      const activos = new Map();
      const encima = (d) => { const e = document.elementFromPoint(d.x, d.y); return !!e && el.contains(e); };
      const marcar = () => el.classList.toggle("mesa-pulsado", activos.size > 0);
      const quitar = [
        this.on("dedo:abajo", (d) => { if (encima(d)) { activos.set(d.id, d); marcar(); } }),
        this.on("dedo:movido", (d) => {
          const d0 = activos.get(d.id);
          if (d0 && Math.hypot(d.x - d0.x, d.y - d0.y) > this.mmAPx(12)) { activos.delete(d.id); marcar(); }
        }),
        this.on("dedo:cancelado", (d) => { activos.delete(d.id); marcar(); }),
        this.on("dedo:arriba", (d) => {
          if (!activos.delete(d.id)) return;
          marcar();
          if (encima(d)) fn(d);
        }),
      ];
      return () => quitar.forEach((q) => q());
    }

    // ---------------------------------------------------------------- simulador

    async activarSimulador() {
      guardar(CLAVE_SIM, "1");
      if (this.sim) return;
      if (!window.MesaSimulador) await cargarScript("/lib/simulador.js");
      this.sim = new MesaSimulador(this);
    }

    desactivarSimulador() {
      guardar(CLAVE_SIM, null);
      if (this.sim) this.sim.destruir();
      this.sim = null;
      this._tick();
    }

    // ---------------------------------------------------------------- interno

    _tick() {
      const toques = [...this.reales.values(), ...(this.sim ? this.sim.toques() : [])];
      this._ultimos = toques;
      for (const s of this.seguidor.actualizar(toques, performance.now())) {
        if (s.pieza) { this._emitirPieza(s.tipo, s.pieza); continue; }
        this._emitir(s.tipo.replace("dedo-", "dedo:"), s.dedo);
        this._emitir("suceso", s);
      }
    }

    _instalarEntrada() {
      // Lo que pasa sobre el simulador (bandeja y piezas virtuales) o sobre una ficha en
      // pantalla no son toques de la mesa: de eso se ocupan ellos.
      const delSim = (e) => e.target instanceof Element && e.target.closest("[data-sim], [data-ficha]");
      const abajo = (e) => {
        if (e.pointerType === "pen" || delSim(e)) return;
        if (e.pointerType === "mouse" && e.button !== 0) return;
        // (w, h: el tamaño del contacto en px, si la pantalla lo da; el Detector lo enseña)
        this.reales.set(e.pointerId, { id: "p" + e.pointerId, x: e.clientX, y: e.clientY, w: e.width || 0, h: e.height || 0 });
        this._tick();
      };
      const mueve = (e) => {
        const t = this.reales.get(e.pointerId);
        if (!t) return;
        t.x = e.clientX; t.y = e.clientY; t.w = e.width || 0; t.h = e.height || 0;
        this._tick();
      };
      const arriba = (e) => { if (this.reales.delete(e.pointerId)) this._tick(); };
      window.addEventListener("pointerdown", abajo, true);
      window.addEventListener("pointermove", mueve, true);
      window.addEventListener("pointerup", arriba, true);
      window.addEventListener("pointercancel", arriba, true);
      window.addEventListener("blur", () => { this.reales.clear(); this._tick(); });
      // Ni menú contextual (pulsación larga) ni gestos del navegador.
      window.addEventListener("contextmenu", (e) => e.preventDefault());
      document.addEventListener("touchmove", (e) => e.preventDefault(), { passive: false });
    }

    _instalarSimulador() {
      const q = new URLSearchParams(location.search).get("sim");
      if (q !== null) guardar(CLAVE_SIM, q === "0" ? null : "1");
      if (leer(CLAVE_SIM)) this.activarSimulador();
      window.addEventListener("keydown", (e) => {
        if (e.key !== "F2") return;
        e.preventDefault();
        if (this.sim) this.desactivarSimulador(); else this.activarSimulador();
      });
    }

    _botonMenu() {
      const b = document.createElement("div");
      b.className = "mesa-casa";
      b.textContent = "⌂";
      b.title = "Volver al menú";
      document.body.appendChild(b);
      this.alTocar(b, () => this.menu());
    }
  }

  window.Mesa = Mesa;
})();
