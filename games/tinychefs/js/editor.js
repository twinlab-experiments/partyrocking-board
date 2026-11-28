// Tiny Chefs: editor de niveles (?modo=editor), la interfaz. La lógica está en editor-nivel.js.
//
// Un panel a la derecha con todo lo que define un nivel (recetas, mesas, tiempo, paciencia,
// llegadas, platos y opciones). La cocina de detrás enseña al momento qué estaciones e
// ingredientes abre. «Probar» juega el nivel tal cual; «Estrellas» lo juega un cocinero de prueba
// y propone los puntos de cada estrella; «Guardar» lo deja en «Mis niveles» (en este navegador,
// tinychefs.mios), que salen en el selector después de la aventura; «Exportar» descarga el JSON
// para copiarlo en niveles.js.
(function (raiz) {
  "use strict";
  const E = raiz.TCEditorNivel, R = raiz.TCRecetas, D = raiz.TCDibujo;
  const CLAVE = "tinychefs.mios";

  const leerMios = () => { try { return JSON.parse(localStorage.getItem(CLAVE)) || []; } catch { return []; } };
  const guardarMios = (l) => { try { localStorage.setItem(CLAVE, JSON.stringify(l)); } catch {} };
  const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  // El nivel que se va a editar: el de ?nivel=<id> en Mis niveles, o uno nuevo.
  function nivelInicial() {
    const id = new URLSearchParams(location.search).get("nivel");
    const m = leerMios().find((n) => n.id === id);
    return m ? E.completar({ ...m, mio: true }) : E.nuevo();
  }

  class Editor {
    constructor({ mesa, partida, niveles, sonido, nivel }) {
      Object.assign(this, { mesa, partida, niveles, sonido, nivel });
      this.editando = true;
      this.Clases = { Cocina: raiz.TCCocina, Comensales: raiz.TCComensales, Partida: raiz.TCPartida, GestorNiveles: raiz.MesaGestorNiveles };
      document.body.classList.add("editor");
      this._construir();
      this._aplicar();
    }

    // ---------------------------------------------------------------- panel

    _construir() {
      const capa = document.createElement("div");
      capa.id = "editor";
      capa.innerHTML = `
        <div class="ed-panel">
          <div class="ed-cabecera"><h1>Editor de niveles</h1><input class="ed-nombre" maxlength="28" spellcheck="false"></div>
          <div class="ed-seccion"><h2>Recetas que se piden <span class="ed-local"></span></h2><div class="ed-recetas"></div></div>
          <div class="ed-rejilla">
            <div class="ed-ajuste"><h2>Mesas</h2><div class="ed-opciones" data-a="mesas"></div></div>
            <div class="ed-ajuste"><h2>Platos por mesa</h2><div class="ed-opciones" data-a="platosMesa"></div></div>
            <div class="ed-ajuste ancho"><h2>Tiempo</h2><div class="ed-opciones" data-a="duracion"></div></div>
            <div class="ed-ajuste" data-si="sinReloj"><h2>Platos para acabar</h2><div class="ed-contador" data-a="objetivo"></div></div>
            <div class="ed-ajuste"><h2>Paciencia</h2><div class="ed-contador" data-a="paciencia"></div></div>
            <div class="ed-ajuste ancho"><h2>Llegan comensales</h2><div class="ed-opciones" data-a="ritmo"></div></div>
            <div class="ed-ajuste"><h2>Platos limpios</h2><div class="ed-contador" data-a="platos"></div></div>
          </div>
          <div class="ed-seccion"><h2>Opciones</h2><div class="ed-interruptores"></div></div>
          <div class="ed-estrellas"><div class="ed-umbrales"></div><div class="ed-boton verde" data-b="estrellas">Calcular estrellas</div></div>
          <div class="ed-avisos"></div>
          <div class="ed-acciones">
            <div class="ed-boton naranja" data-b="probar">Probar</div>
            <div class="ed-boton" data-b="guardar">Guardar</div>
            <div class="ed-boton" data-b="exportar">Exportar</div>
            <div class="ed-boton" data-b="nuevo">Nuevo</div>
            <div class="ed-boton lila" data-b="volver">Volver al juego</div>
          </div>
          <div class="ed-mios"></div>
        </div>
        <div class="ed-editar ed-boton naranja" data-b="editar">Editar el nivel</div>`;
      document.getElementById("escenario").appendChild(capa);
      this.el = capa;
      const $ = (s) => capa.querySelector(s);
      this.$ = $;
      const b = (el, fn) => this.mesa.alTocar(el, () => { this.sonido.iniciar(); this.sonido.boton(); fn(); });

      // recetas: tarjetas con su dibujo
      for (const id of Object.keys(R.RECETAS)) {
        const t = document.createElement("div");
        t.className = "ed-receta"; t.dataset.r = id;
        t.innerHTML = `<canvas></canvas><span>${R.RECETAS[id].nombre}</span>`;
        $(".ed-recetas").appendChild(t);
        const c = t.querySelector("canvas"), dpr = Math.min(window.devicePixelRatio || 1, 2);
        c.width = c.height = 90 * dpr;
        const ctx = c.getContext("2d"); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        D.receta(ctx, id, 45, 45, 0.82);
        b(t, () => this._cambiar(() => E.receta(this.nivel, id, !this.nivel.recetas.includes(id))));
      }
      // opciones de una lista
      const lista = (a, valores, texto, fn) => {
        const caja = $(`.ed-opciones[data-a="${a}"]`);
        for (const v of valores) {
          const o = document.createElement("div");
          o.className = "ed-opcion"; o.dataset.v = String(v); o.textContent = texto(v);
          caja.appendChild(o);
          b(o, () => this._cambiar(() => fn(this.nivel, v)));
        }
      };
      lista("mesas", [3, 4], String, E.mesas);
      lista("platosMesa", [1, 2], String, E.platosMesa);
      lista("duracion", E.DURACIONES, (v) => (v ? mmss(v) : "Sin reloj"), E.duracion);
      lista("ritmo", Object.keys(E.RITMOS), (v) => ({ tranquilo: "Despacio", normal: "Normal", rapido: "Deprisa" }[v]), E.ritmo);
      // contadores − n +
      const contador = (a, paso, fn, unidad = "") => {
        const caja = $(`.ed-contador[data-a="${a}"]`);
        caja.innerHTML = `<div class="ed-mas">−</div><span></span><div class="ed-mas">+</div>`;
        const [menos, , mas] = caja.children;
        b(menos, () => this._cambiar(() => fn(this.nivel, -paso)));
        b(mas, () => this._cambiar(() => fn(this.nivel, paso)));
        caja.dataset.unidad = unidad;
      };
      contador("objetivo", 1, E.objetivo);
      contador("paciencia", 10, E.paciencia, " s");
      contador("platos", 1, E.platos);
      // interruptores
      const NOMBRES = { quemar: "La comida se quema", abandonan: "Se van si esperan mucho", fregadero: "Hay que fregar", horaPunta: "Hora punta", guia: "Mano que guía" };
      for (const o of E.OPCIONES) {
        const s = document.createElement("div");
        s.className = "ed-interruptor"; s.dataset.o = o; s.innerHTML = `<i></i>${NOMBRES[o]}`;
        $(".ed-interruptores").appendChild(s);
        b(s, () => this._cambiar(() => E.opcion(this.nivel, o, !this.nivel[o])));
      }
      // nombre
      const nombre = $(".ed-nombre");
      nombre.addEventListener("input", () => { E.nombre(this.nivel, nombre.value); this._guardarSiEsMio(); });
      nombre.addEventListener("keydown", (e) => e.stopPropagation());    // (que las teclas no lleguen al juego)
      // botones
      const acciones = {
        estrellas: () => this.calcular(),
        probar: () => this.probar(),
        editar: () => this.editar(),
        guardar: () => this.guardar(),
        exportar: () => this.exportar(),
        nuevo: () => { this.nivel = E.nuevo(); this._aplicar(); },
        volver: () => { location.search = this.guardado ? "?nivel=" + encodeURIComponent(this.nivel.id) : ""; },
      };
      for (const x of capa.querySelectorAll("[data-b]")) b(x, acciones[x.dataset.b]);
    }

    _cambiar(fn) { fn(); this._aplicar(); }

    // Pinta el panel con el nivel y lo carga en la cocina de detrás (sin que pase el tiempo).
    _aplicar() {
      const n = this.nivel, $ = this.$;
      if (document.activeElement !== $(".ed-nombre")) $(".ed-nombre").value = n.nombre;
      for (const t of this.el.querySelectorAll(".ed-receta")) t.classList.toggle("si", n.recetas.includes(t.dataset.r));
      const L = raiz.TCLocales && n.local && raiz.TCLocales.LOCALES[n.local];
      $(".ed-local").textContent = L ? `· en ${L.icono} ${L.nombre}` : "· no caben en un mismo local";
      const valor = { mesas: n.mesas, platosMesa: n.platosMesa, duracion: n.duracion, ritmo: n.ritmo };
      for (const caja of this.el.querySelectorAll(".ed-opciones")) for (const o of caja.children) o.classList.toggle("si", o.dataset.v === String(valor[caja.dataset.a]));
      for (const caja of this.el.querySelectorAll(".ed-contador")) caja.querySelector("span").textContent = n[caja.dataset.a] + (caja.dataset.unidad || "");
      for (const s of this.el.querySelectorAll(".ed-interruptor")) {
        s.classList.toggle("si", !!n[s.dataset.o]);
        s.classList.toggle("apagado", s.dataset.o === "horaPunta" && !n.duracion);
      }
      this.el.querySelector('[data-si="sinReloj"]').style.visibility = n.duracion ? "hidden" : "";
      $(".ed-umbrales").innerHTML = n.estrellas
        ? n.estrellas.map((u, i) => `<span><b>${"★".repeat(i + 1)}</b> ${u}</span>`).join("") + (n.prueba ? `<small>un cocinero de prueba saca ${n.prueba.puntos}</small>` : "")
        : `<small>Sin estrellas: calcúlalas (un cocinero de prueba juega el nivel)</small>`;
      const avisos = E.revisar(n);
      $(".ed-avisos").innerHTML = avisos.map((a) => `<div>${esc(a)}</div>`).join("");
      this._mios();
      // la cocina de detrás
      this.niveles.niveles[0] = E.exportar(n);
      this.partida.cargarNivel(0);
    }

    _mios() {
      const caja = this.$(".ed-mios");
      const mios = leerMios();
      caja.innerHTML = mios.length ? "<h2>Mis niveles</h2>" : "";
      for (const m of mios) {
        const c = document.createElement("div");
        c.className = "ed-mio" + (m.id === this.nivel.id ? " si" : "");
        c.innerHTML = `<span>${esc(m.nombre)}</span><i title="Borrar">×</i>`;
        caja.appendChild(c);
        this.mesa.alTocar(c.querySelector("span"), () => { this.sonido.boton(); this.nivel = E.completar({ ...m, mio: true }); this.guardado = true; this._aplicar(); });
        this.mesa.alTocar(c.querySelector("i"), () => { this.sonido.boton(); guardarMios(leerMios().filter((x) => x.id !== m.id)); if (m.id === this.nivel.id) this.guardado = false; this._mios(); });
      }
    }

    // ---------------------------------------------------------------- acciones

    aviso(texto) {
      const a = this.$(".ed-avisos");
      a.innerHTML = `<div class="bien">${esc(texto)}</div>` + a.innerHTML;
    }

    calcular() {
      const boton = this.$('[data-b="estrellas"]');
      boton.textContent = "Calculando…";
      // (deja que se pinte el «Calculando…» antes de la simulación, que bloquea un momento)
      return new Promise((ok) => setTimeout(() => {
        E.calcularEstrellas(this.nivel, this.Clases);
        boton.textContent = "Calcular estrellas";
        this._aplicar();
        this._guardarSiEsMio();
        ok(this.nivel.estrellas);
      }, 30));
    }

    async probar() {
      if (!this.nivel.local) return;            // (recetas de locales distintos: no se puede jugar)
      if (!this.nivel.estrellas) await this.calcular();
      this.editando = false;
      document.body.classList.add("probando");
      this.partida.cargarNivel(0);
    }

    editar() {
      this.editando = true;
      document.body.classList.remove("probando");
      this._aplicar();
    }

    async guardar() {
      if (!this.nivel.estrellas) await this.calcular();
      const mios = leerMios().filter((m) => m.id !== this.nivel.id);
      mios.push(E.exportar(this.nivel));
      guardarMios(mios);
      this.guardado = true;
      this._aplicar();
      this.aviso("Guardado en «Mis niveles»: sale en el selector de niveles del juego");
    }

    _guardarSiEsMio() {
      if (!this.guardado) return;
      guardarMios(leerMios().map((m) => (m.id === this.nivel.id ? E.exportar(this.nivel) : m)));
    }

    async exportar() {
      if (!this.nivel.estrellas) await this.calcular();
      const json = JSON.stringify(E.exportar(this.nivel, { paraFichero: true }), null, 2);
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([json], { type: "application/json" }));
      a.download = this.nivel.id + ".json";
      document.body.appendChild(a); a.click(); a.remove();
      this.aviso("Descargado " + a.download + ": cópialo en js/niveles.js");
    }
  }

  raiz.TCEditor = { Editor, nivelInicial, leerMios, CLAVE };
})(typeof self !== "undefined" ? self : this);
