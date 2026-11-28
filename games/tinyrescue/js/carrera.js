// Tiny Rescue: carrera para dos (navegador). Se abre con ?modo=carrera (botón 🚩 de la barra).
//
// Dos jugadores, uno a cada lado de la mesa. La pantalla se parte en dos mitades y cada una es
// un juego completo (mundo, gestor de piezas, partida, escena y arrastre) con el mismo nivel,
// orientado hacia su jugador: la de arriba está girada 180°. Cada uno tiene su panel a su
// derecha, con el marcador, sus piezas y sus botones ↺ y ▶.
//
// Gana la ronda quien lleva antes `objetivo` tinis a casa; el primero en ganar 3 rondas gana la
// carrera. Si los tinis de uno se pierden, puede cambiar las piezas y volver a pulsar ▶ (pierde
// tiempo, pero no la ronda). Los niveles están en niveles-carrera.js (mundo de 1600 × 560).
(function (raiz) {
  "use strict";
  const PARA_GANAR = 3;
  const ESPERA = 3200;      // ms entre el final de una ronda y la siguiente
  const PREVISION = 10;     // segundos de recorrido que enseña la línea de puntos

  const I = {
    jugar: '<path d="M16 11 L37 24 L16 37 Z" fill="#fff" stroke="none"/>',
    pausa: '<path d="M17 12 V36 M31 12 V36" stroke-width="7"/>',
    reiniciar: '<path d="M36 22 A13 13 0 1 0 33 33"/><path d="M37 11 V22 H26"/>',
    salir: '<path d="M8 24 L24 10 L40 24"/><path d="M13 21 V38 H35 V21" fill="#fff" stroke-width="4"/>',
    otra: '<path d="M11 24 H35 M26 14 L36 24 L26 34"/>',
  };
  const svg = (n) => `<svg viewBox="0 0 48 48" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">${I[n]}</svg>`;

  function arrancar() {
    const C = raiz.TRConfig, NC = raiz.TRNivelesCarrera;
    const CC = { ...C, mundo: { ...C.mundo, ...NC.mundo } };
    document.body.classList.add("carrera");

    const mesa = new Mesa({ botonMenu: false });
    const sonido = new TRSonido();
    const raya = document.createElement("div");
    raya.className = "raya-carrera";
    document.body.appendChild(raya);

    let ronda = 0, decidida = false, campeon = null, proxima = null;

    const boton = (el, fn) => mesa.alTocar(el, () => { sonido.iniciar(); sonido.boton(); fn(); });

    // ---------------------------------------------------------------- un lado de la mesa

    function crearLado(id) {
      const el = document.createElement("div");
      el.className = "lado " + id;
      el.innerHTML = `
        <canvas class="lienzo-lado"></canvas>
        <div class="panel-carrera">
          <div class="marcador"><div class="puntos"></div><div class="contador"><canvas class="icono-tini"></canvas><span class="rescatados"></span></div></div>
          <div class="cartas"></div>
          <div class="controles">
            <div class="redondo lila b-salir" title="Volver a la aventura"></div>
            <div class="redondo lila b-reiniciar" title="Otra vez: los tinis vuelven a casa"></div>
            <div class="redondo verde grande b-jugar" title="¡Adelante! / Pausa"></div>
          </div>
        </div>
        <div class="aviso"><div class="tarjeta"><h1></h1><div class="texto"></div><div class="fila"></div></div></div>`;
      document.body.appendChild(el);
      const $ = (s) => el.querySelector(s);

      const mundo = new TRMundo(CC);
      const piezas = new TRGestorPiezas(mundo, CC);
      const partida = new TRPartida(mundo, piezas, new TRGestorNiveles(NC.niveles), CC);
      const canvas = $(".lienzo-lado"), panel = $(".panel-carrera");
      const area = () => ({ x: 0, y: 0, w: el.clientWidth - panel.offsetWidth, h: el.clientHeight });
      const escena = new TREscena(canvas, { partida, mundo, piezas, config: CC }, area);
      escena.girado = id === "arriba";
      const arrastre = new TRArrastre({ canvas, escena, piezas, inventario: panel, eventos: TREfectos.arrastre(escena, sonido) });
      TREfectos.conectar({ partida, piezas, mundo, escena, sonido });

      const j = {
        id, el, mundo, piezas, partida, escena, arrastre, puntos: 0, preverYa: true, ultimaPrevision: 0,
        el_: { puntos: $(".puntos"), rescatados: $(".rescatados"), contador: $(".contador"), cartas: $(".cartas"), jugar: $(".b-jugar"),
          aviso: $(".aviso"), titulo: $(".aviso h1"), texto: $(".aviso .texto"), fila: $(".aviso .fila") },
      };
      $(".b-reiniciar").innerHTML = svg("reiniciar");
      $(".b-salir").innerHTML = svg("salir");
      boton(j.el_.jugar, () => { if (!decidida) partida.alternar(); });
      boton($(".b-reiniciar"), () => {
        if (decidida) return;
        const seguir = partida.estado === "jugando";
        partida.reiniciar();
        if (seguir) partida.jugar();
      });
      boton($(".b-salir"), () => { location.search = ""; });
      iconoTini($(".icono-tini"), escena);

      partida.on("nivel", () => { escena.nivelCargado(); cartas(j); marcador(j); });
      partida.on("estado", () => { botones(j); j.preverYa = true; });
      piezas.on("cambio", () => { cartas(j); j.preverYa = true; });
      partida.on("tini", ({ suceso }) => {
        if (suceso === "rescatado") {
          marcador(j, true);
          if (!decidida && partida.rescatados >= partida.nivel.objetivo) ganaRonda(j);
        } else if (suceso === "perdido") marcador(j);
      });
      partida.on("fin", () => {
        if (decidida || partida.rescatados >= partida.nivel.objetivo) return;
        sonido.casi();
        avisar(j, "¡Casi!", "Cambia las piezas y pulsa ▶", 2200);
      });
      return j;
    }

    function iconoTini(c, escena) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      c.width = c.height = 40 * dpr;
      const ctx = c.getContext("2d");
      ctx.setTransform(dpr * 0.86, 0, 0, dpr * 0.86, 20 * dpr, 39 * dpr);
      escena._tini(ctx, { x: 0, y: 0, dir: 1, estado: "quieto", anim: 0, t: 0, color: "#8a6fd1" }, 0);
    }

    function botones(j) {
      const e = j.partida.estado;
      j.el_.jugar.innerHTML = svg(e === "jugando" ? "pausa" : "jugar");
      j.el_.jugar.classList.toggle("latido", !decidida && (e === "preparando" || e === "pausado"));
    }

    // Rondas ganadas (★ por ronda) y tinis en casa / los que hacen falta.
    function marcador(j, bote = false) {
      j.el_.puntos.innerHTML = Array.from({ length: PARA_GANAR }, (_, k) => `<span class="${k < j.puntos ? "si" : ""}">★</span>`).join("");
      const p = j.partida;
      j.el_.rescatados.textContent = `${p.rescatados}/${p.nivel.objetivo}`;
      j.el_.contador.classList.toggle("conseguido", p.rescatados >= p.nivel.objetivo);
      if (bote) { j.el_.contador.classList.remove("bote"); void j.el_.contador.offsetWidth; j.el_.contador.classList.add("bote"); }
    }

    // Las cartas de las piezas: se arrastran al escenario; para quitar una, se devuelve al panel.
    function cartas(j) {
      const cont = j.el_.cartas, nivel = j.partida.nivel;
      if (cont.dataset.nivel !== nivel.id) {
        cont.dataset.nivel = nivel.id;
        cont.innerHTML = "";
        for (const tipo of Object.keys(nivel.piezas)) {
          const def = TRPiezas.tipo(tipo);
          const t = document.createElement("div");
          t.className = "carta";
          t.dataset.tipo = tipo;
          t.title = `${def.nombre}: ${def.descripcion}`;
          t.appendChild(TRDibujoPiezas.icono(tipo, 150, 86));
          const n = document.createElement("div");
          n.className = "cuantas";
          t.appendChild(n);
          t.addEventListener("pointerdown", (e) => {
            sonido.iniciar();
            if (!j.arrastre.empezarNueva(e, tipo)) { sonido.no(); t.classList.add("agitar"); setTimeout(() => t.classList.remove("agitar"), 400); }
          });
          cont.appendChild(t);
        }
      }
      for (const t of cont.querySelectorAll(".carta")) {
        const q = j.piezas.quedan(t.dataset.tipo);
        t.querySelector(".cuantas").textContent = `×${q}`;
        t.classList.toggle("agotada", q <= 0);
      }
    }

    // Un aviso grande en el escenario de un lado (girado con él, así se lee desde su sitio).
    // ms = 0: se queda; botones: [[icono, color, titulo, fn]].
    function avisar(j, titulo, texto, ms = 0, botonesAviso = []) {
      const a = j.el_;
      a.titulo.textContent = titulo;
      a.texto.textContent = texto;
      a.fila.innerHTML = "";
      for (const [icono, color, tit, fn] of botonesAviso) {
        const b = document.createElement("div");
        b.className = `redondo ${color} grande`;
        b.title = tit;
        b.innerHTML = svg(icono);
        boton(b, fn);
        a.fila.appendChild(b);
      }
      a.aviso.classList.toggle("con-botones", botonesAviso.length > 0);
      a.aviso.classList.add("visible");
      clearTimeout(j.avisoT);
      if (ms) j.avisoT = setTimeout(() => a.aviso.classList.remove("visible"), ms);
    }

    // ---------------------------------------------------------------- rondas

    function empezarRonda(i) {
      clearTimeout(proxima);
      ronda = i;
      decidida = false;
      const n = NC.niveles[i % NC.niveles.length];
      for (const l of lados) {
        l.arrastre.activo = true;
        l.partida.cargarNivel(i % NC.niveles.length);
        avisar(l, `Ronda ${i + 1}`, `${n.nombre}: ¡${n.objetivo} tinis a casa!`, 2000);
      }
    }

    function ganaRonda(j) {
      decidida = true;
      j.puntos++;
      const o = otro(j);
      // El que pierde se queda quieto; los tinis del que gana siguen hasta casa.
      for (const l of lados) { l.arrastre.cancelarTodo(); l.arrastre.activo = false; marcador(l); botones(l); }
      o.partida.pausar();
      sonido.victoria();
      for (const m of TRMundo.metas(j.partida.nivel)) j.escena.confeti(m.x, m.y - 120, 90);
      if (j.puntos >= PARA_GANAR) {
        campeon = j;
        const fila = [["otra", "verde", "Otra carrera", otraCarrera], ["salir", "lila", "Volver a la aventura", () => { location.search = ""; }]];
        avisar(j, "¡Has ganado la carrera!", `${j.puntos} – ${o.puntos}`, 0, fila);
        avisar(o, "¡Gana el otro lado!", `${o.puntos} – ${j.puntos}`, 0, fila);
        return;
      }
      avisar(j, "¡Ronda para ti!", `${j.puntos} – ${o.puntos}`, ESPERA - 400);
      avisar(o, "¡Ronda para el otro lado!", `${o.puntos} – ${j.puntos}`, ESPERA - 400);
      proxima = setTimeout(() => empezarRonda(ronda + 1), ESPERA);
    }

    // Otra carrera: marcador a cero, empezando por el nivel siguiente.
    function otraCarrera() {
      campeon = null;
      for (const l of lados) l.puntos = 0;
      empezarRonda(ronda + 1);
    }

    const lados = ["abajo", "arriba"].map(crearLado);
    const otro = (j) => lados[1 - lados.indexOf(j)];

    // ---------------------------------------------------------------- previsualización

    function prever(j, ahora) {
      const e = j.partida.estado;
      if (decidida || (e !== "preparando" && e !== "pausado")) { j.escena.prevision = null; return; }
      const arrastrando = j.arrastre.activos.size > 0;
      if (!j.preverYa && !(arrastrando && ahora - j.ultimaPrevision > 120)) return;
      j.preverYa = false;
      j.ultimaPrevision = ahora;
      j.escena.prevision = TRPrevision.conArrastre(j.mundo, j.piezas.piezas, [...j.arrastre.activos.values()], j.partida.nivel, CC, j.partida.nivel.prevision || PREVISION);
      if (arrastrando) j.preverYa = true;
    }

    // ---------------------------------------------------------------- bucle: los dos lados a paso fijo

    let acumulado = 0, ultimo = performance.now(), turno = 0;
    function bucle(t) {
      const dt = Math.min(0.1, (t - ultimo) / 1000);
      ultimo = t;
      acumulado += dt;
      let pasos = 0;
      while (acumulado >= C.paso && pasos < 10) {
        // (se alterna quién va primero en cada paso: si los dos llegan a la vez, nadie tiene ventaja fija)
        turno = 1 - turno;
        lados[turno].partida.actualizar(C.paso);
        lados[1 - turno].partida.actualizar(C.paso);
        acumulado -= C.paso;
        pasos++;
      }
      if (pasos === 10) acumulado = 0;
      for (const l of lados) { prever(l, t); l.escena.frame(t / 1000, dt); }
      requestAnimationFrame(bucle);
    }

    window.addEventListener("resize", () => { for (const l of lados) l.escena.redimensionar(); });
    window.addEventListener("keydown", (e) => {
      sonido.iniciar();
      if (e.key === "m" || e.key === "M") sonido.silencio = !sonido.silencio;
    });

    empezarRonda(0);
    requestAnimationFrame(bucle);

    // Para depurar y para las pruebas en el navegador.
    raiz.tinyrescue = { mesa, sonido, lados, carrera: { get ronda() { return ronda; }, get decidida() { return decidida; }, get campeon() { return campeon && campeon.id; }, empezarRonda, otraCarrera } };
  }

  raiz.TRCarrera = { arrancar };
})(typeof self !== "undefined" ? self : this);
