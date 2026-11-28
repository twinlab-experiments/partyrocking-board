// Tiny Rescue: editor de niveles (navegador). Se abre con ?modo=editor (🛠 en el selector de niveles).
//
// Herramientas (arriba a la izquierda): roca (arrastrar de esquina a esquina), casa, meta, bayas,
// charco, erizo, cinta, botón con su puerta, agua, decoración y borrar; el paisaje y deshacer.
// A la derecha, el panel: cuántos tinis salen, cuántos tienen que llegar, cuánto enseña la línea
// de puntos y el inventario (tocar una pieza suma una; su «−», quita una).
// Acciones (arriba a la derecha): probar (se juega igual que en el juego y, al ganar, se graba la
// solución), guardar en «Mis niveles» (en este navegador; se juegan también desde el selector
// de niveles), exportar como .json para añadirlo a niveles.js, nuevo y volver.
// Las operaciones sobre el nivel están en editor-nivel.js.
(function (raiz) {
  "use strict";
  const CLAVE = "tinyrescue.mios";

  const HERRAMIENTAS = [
    { id: "roca", icono: "🪨", titulo: "Roca: arrastra de una esquina a la otra" },
    { id: "casa", icono: "🏠", titulo: "Casa: toca el suelo (tócala otra vez para girarla)" },
    { id: "meta", icono: "⭐", titulo: "Meta: toca el suelo" },
    { id: "baya", icono: "🫐", titulo: "Baya: toca donde va (hasta tres)" },
    { id: "charco", icono: "💧", titulo: "Charco: toca el suelo" },
    { id: "erizo", icono: "🦔", titulo: "Erizo dormido: toca el suelo" },
    { id: "cinta", icono: "⏩", titulo: "Cinta: toca el suelo (tócala otra vez para cambiar el sentido)" },
    { id: "boton", icono: "🔴", titulo: "Botón: toca donde va y luego dónde va su puerta (o una cinta)" },
    { id: "agua", icono: "🌊", titulo: "Agua: toca a qué altura (tócala otra vez para quitarla)" },
    { id: "decorar", icono: "🌼", titulo: "Flores, arbustos y árboles: toca el suelo" },
    { id: "borrar", icono: "🧽", titulo: "Borrar: toca lo que quieras quitar" },
  ];

  const I = {
    jugar: '<path d="M16 11 L37 24 L16 37 Z" fill="#fff" stroke="none"/>',
    pausa: '<path d="M17 12 V36 M31 12 V36" stroke-width="7"/>',
    reiniciar: '<path d="M36 22 A13 13 0 1 0 33 33"/><path d="M37 11 V22 H26"/>',
    salir: '<path d="M8 24 L24 10 L40 24"/><path d="M13 21 V38 H35 V21" fill="#fff" stroke-width="4"/>',
  };
  const svg = (n) => `<svg viewBox="0 0 48 48" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">${I[n]}</svg>`;
  const copia = (o) => JSON.parse(JSON.stringify(o));

  function arrancar() {
    const C = raiz.TRConfig, E = raiz.TREditorNivel;
    const Clases = { Mundo: raiz.TRMundo, GestorPiezas: raiz.TRGestorPiezas, GestorNiveles: raiz.TRGestorNiveles, Partida: raiz.TRPartida };
    document.body.classList.add("editor");

    const mesa = new Mesa({ botonMenu: false });
    const sonido = new TRSonido();

    let mios = cargarMios();
    const pedido = new URLSearchParams(location.search).get("nivel");
    const elegido = mios.find((m) => m.id === pedido) || mios[mios.length - 1];
    let nivel = elegido ? copia(elegido) : E.nuevo();
    let herramienta = "roca", probando = false, gesto = null, botonPendiente = null;
    const historia = [];

    // ---------------------------------------------------------------- pantalla

    const raizEl = document.createElement("div");
    raizEl.className = "editor-tr";
    raizEl.innerHTML = `
      <canvas class="lienzo-editor"></canvas>
      <div class="barra-editor">
        <div class="grupo herramientas"></div>
        <div class="grupo acciones"></div>
      </div>
      <div class="panel-editor">
        <div class="ajustes">
          <div class="ajuste" data-a="tinis" title="Cuántos tinis salen de casa"><canvas class="icono-tini"></canvas><div class="menos">−</div><span></span><div class="mas">+</div></div>
          <div class="ajuste" data-a="objetivo" title="Cuántos tienen que llegar (★)"><b>🏠</b><div class="menos">−</div><span></span><div class="mas">+</div></div>
          <div class="ajuste" data-a="prevision" title="Cuántos segundos del camino enseña la línea de puntos antes de ▶"><b>👁</b><span></span></div>
        </div>
        <div class="marcador"><div class="contador"><canvas class="icono-tini"></canvas><span class="rescatados"></span></div></div>
        <div class="cartas"></div>
        <div class="controles">
          <div class="redondo lila b-reiniciar" title="Otra vez: los tinis vuelven a casa"></div>
          <div class="redondo verde grande b-jugar" title="¡Adelante! / Pausa (espacio)"></div>
        </div>
      </div>
      <div class="aviso-editor"></div>`;
    document.body.appendChild(raizEl);
    const $ = (s) => raizEl.querySelector(s);
    const canvas = $(".lienzo-editor"), panel = $(".panel-editor"), cajaHerr = $(".herramientas"), cajaAcc = $(".acciones");

    const mundo = new TRMundo(C);
    const piezas = new TRGestorPiezas(mundo, C);
    const gestor = new TRGestorNiveles([nivel]);
    const partida = new TRPartida(mundo, piezas, gestor, C);
    const area = () => ({ x: 0, y: 0, w: raizEl.clientWidth - panel.offsetWidth, h: raizEl.clientHeight });
    const escena = new TREscena(canvas, { partida, mundo, piezas }, area);
    const arrastre = new TRArrastre({ canvas, escena, piezas, inventario: panel, eventos: TREfectos.arrastre(escena, sonido) });
    arrastre.activo = false;
    TREfectos.conectar({ partida, piezas, mundo, escena, sonido });

    const boton = (el, fn) => mesa.alTocar(el, (d) => { sonido.iniciar(); sonido.boton(); fn(d); });
    function crearBoton(padre, icono, titulo, fn, clase = "herr") {
      const b = document.createElement("div");
      b.className = clase;
      b.innerHTML = icono.startsWith("<") ? icono : `<span class="emoji">${icono}</span>`;
      b.title = titulo;
      boton(b, fn);
      padre.appendChild(b);
      return b;
    }

    const bHerr = HERRAMIENTAS.map((h) => {
      const b = crearBoton(cajaHerr, h.icono, h.titulo, () => { herramienta = h.id; cancelarBoton(); decir(h.titulo); pintar(); });
      b.dataset.h = h.id;
      return b;
    });
    crearBoton(cajaHerr, "🎨", "Paisaje: pradera, tarde, montaña o noche", () => cambiar(() => E.paisaje(nivel)));
    const bDeshacer = crearBoton(cajaHerr, "↩️", "Deshacer (Ctrl+Z)", deshacer);

    const bProbar = crearBoton(cajaAcc, "▶️", "Probar el nivel", alternarPrueba);
    const listaMios = document.createElement("div");
    listaMios.className = "mios";
    cajaAcc.appendChild(listaMios);
    crearBoton(cajaAcc, "💾", "Guardar en Mis niveles", guardar);
    crearBoton(cajaAcc, "📤", "Exportar como .json (formato de niveles.js)", exportar);
    crearBoton(cajaAcc, "🆕", "Nivel nuevo", () => { historia.push(JSON.stringify(nivel)); ponerNivel(E.nuevo()); decir("Nivel nuevo"); });
    crearBoton(cajaAcc, svg("salir"), "Volver a la aventura", () => { location.search = ""; }, "redondo lila");

    // Ajustes del panel
    for (const aj of raizEl.querySelectorAll(".ajuste")) {
      const a = aj.dataset.a;
      if (a === "prevision") { boton(aj, () => cambiar(() => E.prevision(nivel))); continue; }
      boton(aj.querySelector(".menos"), () => cambiar(() => E[a](nivel, -1)));
      boton(aj.querySelector(".mas"), () => cambiar(() => E[a](nivel, +1)));
    }
    for (const c of raizEl.querySelectorAll(".icono-tini")) iconoTini(c);
    $(".b-reiniciar").innerHTML = svg("reiniciar");
    boton($(".b-jugar"), () => partida.alternar());
    boton($(".b-reiniciar"), () => { const seguir = partida.estado === "jugando"; partida.reiniciar(); if (seguir) partida.jugar(); });

    function iconoTini(c) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      c.width = c.height = 40 * dpr;
      const ctx = c.getContext("2d");
      ctx.setTransform(dpr * 0.86, 0, 0, dpr * 0.86, 20 * dpr, 39 * dpr);
      escena._tini(ctx, { x: 0, y: 0, dir: 1, estado: "quieto", anim: 0, t: 0, color: "#8a6fd1" }, 0);
    }

    const aviso = $(".aviso-editor");
    function decir(texto, ms = 3500) {
      aviso.textContent = texto;
      aviso.classList.add("visible");
      clearTimeout(decir.t);
      decir.t = setTimeout(() => aviso.classList.remove("visible"), ms);
    }

    // Las cartas del inventario. Editando: todas las piezas, tocar suma una y «−» quita una.
    // Probando: solo las del nivel, y se arrastran al escenario como en el juego.
    function cartas() {
      const cont = $(".cartas");
      const tipos = probando ? Object.keys(nivel.piezas) : TRPiezas.catalogo.map((d) => d.tipo);
      const clave = (probando ? "p:" : "e:") + tipos.join(",");
      if (cont.dataset.clave !== clave) {
        cont.dataset.clave = clave;
        cont.innerHTML = "";
        for (const tipo of tipos) {
          const def = TRPiezas.tipo(tipo);
          const t = document.createElement("div");
          t.className = "carta";
          t.dataset.tipo = tipo;
          t.title = `${def.nombre}: ${def.descripcion}`;
          t.appendChild(TRDibujoPiezas.icono(tipo, 150, 86));
          const n = document.createElement("div");
          n.className = "cuantas";
          t.appendChild(n);
          if (probando) {
            t.addEventListener("pointerdown", (e) => {
              sonido.iniciar();
              if (!arrastre.empezarNueva(e, tipo)) { sonido.no(); t.classList.add("agitar"); setTimeout(() => t.classList.remove("agitar"), 400); }
            });
          } else {
            const menos = document.createElement("div");
            menos.className = "menos";
            menos.textContent = "−";
            t.appendChild(menos);
            mesa.alTocar(t, (d) => {
              sonido.iniciar();
              const enMenos = document.elementFromPoint(d.x, d.y)?.closest(".menos");
              cambiar(() => E.inventario(nivel, tipo, enMenos ? -1 : +1));
            });
          }
          cont.appendChild(t);
        }
      }
      for (const t of cont.querySelectorAll(".carta")) {
        const q = probando ? piezas.quedan(t.dataset.tipo) : nivel.piezas[t.dataset.tipo] || 0;
        t.querySelector(".cuantas").textContent = `×${q}`;
        t.classList.toggle("agotada", q <= 0);
      }
    }

    function marcador() {
      $(".rescatados").textContent = `${partida.rescatados}/${nivel.objetivo}`;
      $(".marcador .contador").classList.toggle("conseguido", partida.rescatados >= nivel.objetivo);
    }

    function pintar() {
      for (const b of bHerr) b.classList.toggle("elegida", !probando && b.dataset.h === herramienta);
      raizEl.classList.toggle("probando", probando);
      bProbar.innerHTML = `<span class="emoji">${probando ? "✋" : "▶️"}</span>`;
      bProbar.title = probando ? "Volver a editar" : "Probar el nivel";
      bDeshacer.classList.toggle("apagado", !historia.length);
      $('.ajuste[data-a="tinis"] span').textContent = nivel.tinis;
      $('.ajuste[data-a="objetivo"] span').textContent = nivel.objetivo;
      $('.ajuste[data-a="prevision"] span').textContent = `${nivel.prevision || 20} s`;
      const e = partida.estado;
      $(".b-jugar").innerHTML = svg(e === "jugando" ? "pausa" : "jugar");
      $(".b-jugar").classList.toggle("latido", probando && (e === "preparando" || e === "pausado"));
      listaMios.innerHTML = "";
      mios.forEach((m, i) => {
        const b = document.createElement("div");
        b.className = "punto" + (m.id === nivel.id ? " actual" : "");
        b.textContent = i + 1;
        b.title = m.nombre;
        boton(b, () => { if (m.id === nivel.id) return; historia.push(JSON.stringify(nivel)); ponerNivel(copia(m)); decir(m.nombre); });
        listaMios.appendChild(b);
      });
      cartas();
      marcador();
    }

    // ---------------------------------------------------------------- cambios en el nivel

    function recargar() {
      arrastre.cancelarTodo();
      partida.cargarNivel(0);
      preverYa = true;
      pintar();
    }

    function ponerNivel(n) {
      nivel = n;
      gestor.niveles[0] = n;
      if (probando) salirDePrueba();
      cancelarBoton();
      recargar();
    }

    // Aplica un cambio (y lo apunta para deshacerlo). Si no cambia nada, suena «no».
    function cambiar(fn) {
      const antes = JSON.stringify(nivel);
      if (probando || !fn()) { sonido.no(); return false; }
      historia.push(antes);
      if (historia.length > 60) historia.shift();
      sonido.pieza();
      recargar();
      return true;
    }

    function deshacer() {
      if (probando || !historia.length) { sonido.no(); return; }
      const n = JSON.parse(historia.pop());
      // (si se deshace hasta otro de Mis niveles, se vuelve a ese)
      nivel = n;
      gestor.niveles[0] = n;
      cancelarBoton();
      recargar();
      decir("Deshecho", 1200);
    }

    function cancelarBoton() {
      if (!botonPendiente) return;
      botonPendiente = null;
      if (E.limpiar(nivel)) recargar();
    }

    function alternarPrueba() {
      if (probando) { salirDePrueba(); recargar(); decir("A editar"); return; }
      cancelarBoton();
      const mal = E.problemas(nivel);
      if (mal.length) { sonido.no(); decir(mal[0]); return; }
      if (!Object.keys(nivel.piezas).length) decir("Sin piezas en el inventario: toca alguna del panel");
      else decir("Pon piezas y pulsa ▶. Si ganas, se graba la solución");
      probando = true;
      arrastre.activo = true;
      recargar();
    }

    function salirDePrueba() {
      probando = false;
      arrastre.cancelarTodo();
      arrastre.activo = false;
    }

    partida.on("nivel", () => escena.nivelCargado());
    partida.on("estado", () => { preverYa = true; pintar(); });
    piezas.on("cambio", () => { preverYa = true; cartas(); });
    partida.on("tini", ({ suceso }) => { if (suceso === "rescatado" || suceso === "perdido") marcador(); });
    partida.on("fin", (r) => {
      if (!probando) return;
      if (r.ok) {
        sonido.victoria();
        for (const m of TRMundo.metas(nivel)) escena.confeti(m.x, m.y - 120, 60);
        E.grabarSolucion(nivel, piezas.piezas, r.estrellas);
        decir(`¡Ganado! ${"★".repeat(r.estrellas)} Solución grabada (${nivel.soluciones.length}): guárdalo con 💾`, 5000);
      } else {
        sonido.casi();
        decir(`¡Casi! ${r.rescatados} de ${r.objetivo}. Cambia las piezas y pulsa ▶`);
      }
    });

    // ---------------------------------------------------------------- Mis niveles y exportar

    function cargarMios() {
      try { const l = JSON.parse(localStorage.getItem(CLAVE)); return Array.isArray(l) ? l : []; } catch { return []; }
    }

    function guardar() {
      const i = mios.findIndex((m) => m.id === nivel.id);
      if (i < 0 && /^Mi nivel$/.test(nivel.nombre)) nivel.nombre = `Mi nivel ${mios.length + 1}`;
      if (i >= 0) mios[i] = copia(nivel); else mios.push(copia(nivel));
      const avisos = E.revisar(nivel, Clases);
      try {
        localStorage.setItem(CLAVE, JSON.stringify(mios));
        decir(avisos.length ? `Guardado. Ojo: ${avisos[0]}` : "Guardado en Mis niveles (también en ▦ del juego)", 5000);
      } catch { decir("No se ha podido guardar"); }
      pintar();
    }

    function exportar() {
      const avisos = E.revisar(nivel, Clases);
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([JSON.stringify(nivel, null, 2)], { type: "application/json" }));
      a.download = nivel.id + ".json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      decir(avisos.length ? `Exportado. Ojo: ${avisos[0]}` : "Exportado: " + a.download, 5000);
    }

    // ---------------------------------------------------------------- gestos sobre el escenario

    const enMundo = (e) => escena.pantallaAMundo(e.clientX, e.clientY);
    canvas.addEventListener("pointerdown", (e) => {
      if (probando || (e.pointerType === "mouse" && e.button !== 0) || !escena.contiene(e.clientX, e.clientY)) return;
      e.preventDefault();
      sonido.iniciar();
      gesto = { id: e.pointerId, a: enMundo(e), b: enMundo(e) };
      try { canvas.setPointerCapture(e.pointerId); } catch {}
    });
    canvas.addEventListener("pointermove", (e) => { if (gesto && gesto.id === e.pointerId) gesto.b = enMundo(e); });
    canvas.addEventListener("pointercancel", () => { gesto = null; });
    canvas.addEventListener("pointerup", (e) => {
      if (!gesto || gesto.id !== e.pointerId) return;
      const g = gesto, p = g.b, h = herramienta;
      gesto = null;
      if (h === "roca") { if (!cambiar(() => E.roca(nivel, g.a, g.b))) decir("Arrastra de una esquina a la otra (un poco más grande)"); }
      else if (h === "casa" || h === "meta" || h === "decorar") { if (!cambiar(() => E[h](nivel, p))) decir("Toca encima de una roca"); }
      else if (h === "baya") { if (!cambiar(() => E.baya(nivel, p))) decir((nivel.bayas || []).length >= E.MAX_BAYAS ? "Ya hay tres bayas: borra una con 🧽" : "Ahí no cabe una baya"); }
      else if (h === "charco" || h === "erizo" || h === "cinta") { if (!cambiar(() => E.elemento(nivel, h, p))) decir("Toca encima de una roca"); }
      else if (h === "agua") cambiar(() => E.agua(nivel, p));
      else if (h === "borrar") { if (!cambiar(() => E.borrarEn(nivel, p))) decir("Ahí no hay nada que borrar"); }
      else if (h === "boton") {
        if (!botonPendiente) {
          let id = null;
          if (cambiar(() => (id = E.boton(nivel, p)) !== null)) { botonPendiente = id; decir("Ahora toca dónde va su puerta (o una cinta)", 6000); }
          else decir("Toca encima de una roca");
        } else {
          const id = botonPendiente;
          if (cambiar(() => E.conectar(nivel, id, p))) { botonPendiente = null; decir("Botón y puerta listos"); }
          else decir("Toca encima de una roca para la puerta");
        }
      }
    });

    // Encima del escenario, editando: una rejilla suave, la roca que se está dibujando y el botón
    // que espera su puerta.
    function encima(t) {
      if (probando) return;
      const ctx = escena.ctx;
      ctx.save();
      escena._mundo(ctx);
      ctx.fillStyle = "rgba(75,58,90,0.12)";
      for (let x = 0; x <= C.mundo.ancho; x += 80) for (let y = C.mundo.franjaUI + 30; y <= C.mundo.alto; y += 80) ctx.fillRect(x - 2, y - 2, 4, 4);
      if (gesto && herramienta === "roca") {
        const a = gesto.a, b = gesto.b, g = C.mundo.rejilla, aj = (v) => Math.round(v / g) * g;
        const x1 = aj(Math.min(a.x, b.x)), x2 = aj(Math.max(a.x, b.x)), y1 = aj(Math.min(a.y, b.y));
        let y2 = aj(Math.max(a.y, b.y));
        if (y2 >= C.mundo.alto - 60) y2 = C.mundo.alto;
        ctx.fillStyle = "rgba(201,154,179,0.35)"; ctx.fillRect(x1, y1, x2 - x1, y2 - y1);
        ctx.strokeStyle = "#7d6fd8"; ctx.lineWidth = 5; ctx.setLineDash([14, 10]); ctx.strokeRect(x1, y1, x2 - x1, y2 - y1);
      }
      const b = botonPendiente && (nivel.elementos || []).find((e) => e.id === botonPendiente);
      if (b) {
        ctx.setLineDash([]);
        ctx.strokeStyle = "#e5534b"; ctx.lineWidth = 5; ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 6);
        ctx.beginPath(); ctx.arc(b.x, b.y - 12, 40, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();
    }

    // ---------------------------------------------------------------- previsualización

    let preverYa = true, ultimaPrevision = 0;
    function prever(ahora) {
      const e = partida.estado;
      if (e !== "preparando" && e !== "pausado") { escena.prevision = null; return; }
      const arrastrando = arrastre.activos.size > 0;
      if (!preverYa && !(arrastrando && ahora - ultimaPrevision > 120)) return;
      preverYa = false;
      ultimaPrevision = ahora;
      // Editando se ve el camino entero (sin piezas); probando, lo que diga el nivel.
      const seg = probando ? nivel.prevision || 20 : 40;
      escena.prevision = TRPrevision.conArrastre(mundo, piezas.piezas, [...arrastre.activos.values()], nivel, C, seg);
      if (arrastrando) preverYa = true;
    }

    // ---------------------------------------------------------------- bucle

    window.addEventListener("resize", () => escena.redimensionar());
    window.addEventListener("keydown", (e) => {
      sonido.iniciar();
      if (e.key === " " && probando) { e.preventDefault(); partida.alternar(); }
      else if ((e.key === "z" || e.key === "Z") && (e.ctrlKey || e.metaKey)) { e.preventDefault(); deshacer(); }
      else if (e.key === "Escape") cancelarBoton();
    });

    let acumulado = 0, ultimo = performance.now();
    function bucle(t) {
      const dt = Math.min(0.1, (t - ultimo) / 1000);
      ultimo = t;
      acumulado += dt;
      let pasos = 0;
      while (acumulado >= C.paso && pasos < 10) { partida.actualizar(C.paso); acumulado -= C.paso; pasos++; }
      if (pasos === 10) acumulado = 0;
      prever(t);
      escena.frame(t / 1000, dt);
      encima(t / 1000);
      requestAnimationFrame(bucle);
    }

    recargar();
    decir("Elige una herramienta y toca el escenario");
    requestAnimationFrame(bucle);

    // Para depurar y para las pruebas en el navegador.
    raiz.tinyrescue = {
      mesa, mundo, piezas, partida, escena, arrastre, sonido,
      editor: { get nivel() { return nivel; }, get probando() { return probando; }, get mios() { return mios; }, alternarPrueba, guardar, deshacer, elegir: (h) => { herramienta = h; pintar(); } },
    };
  }

  raiz.TREditor = { arrancar };
})(typeof self !== "undefined" ? self : this);
