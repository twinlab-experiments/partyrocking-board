// Paper Ball Physics: editor de niveles (navegador). Se abre con ?modo=editor.
//
// Herramientas (arriba a la izquierda): bloque (arrastrar de esquina a esquina), suelo a mano
// alzada, bola, papelera, trampolín, cinta, ventilador, botón con compuerta, borrar y papel.
// Acciones (arriba a la derecha): probar el nivel (se juega igual que en el juego), guardarlo en
// "Mis niveles" (en este navegador), exportarlo como .json para añadirlo a niveles.js, empezar
// uno nuevo y volver al juego. Las operaciones sobre el nivel están en editor-nivel.js.
(function (raiz) {
  "use strict";
  const CLAVE = "paperball.mios";

  const HERRAMIENTAS = [
    { id: "bloque", icono: "🟫", titulo: "Bloque: arrastra de una esquina a la otra" },
    { id: "suelo", icono: "✏️", titulo: "Suelo a mano alzada: dibuja su contorno" },
    { id: "bola", icono: "⚪", titulo: "Bola: toca donde empieza" },
    { id: "papelera", icono: "🗑️", titulo: "Papelera: toca donde va su base" },
    { id: "muelle", icono: "🦘", titulo: "Trampolín: toca donde va su cara" },
    { id: "cinta", icono: "➡️", titulo: "Cinta transportadora" },
    { id: "ventilador", icono: "🌀", titulo: "Ventilador (sopla hacia arriba)" },
    { id: "boton", icono: "🔴", titulo: "Botón con su compuerta" },
    { id: "borrar", icono: "🧽", titulo: "Borrar: toca lo que quieras quitar" },
  ];

  function arrancar() {
    const C = raiz.PBConfig, E = raiz.PBEditorNivel, G = raiz.PBGeometria;
    document.body.classList.add("editor");
    const mesa = new Mesa();
    const sonido = new PBSonido(C.dibujo.colores);
    const canvas = document.getElementById("lienzo");

    let mios = cargarMios();
    let nivel = mios.length ? copia(mios[mios.length - 1]) : E.nuevo(0);
    const niveles = [nivel];
    niveles.mundos = PBNiveles.mundos;

    const lado = PBLado.crear({ canvas, sonido, niveles, alCambiar: () => pintar() });
    const { partida, render, entrada } = lado;
    entrada.activa = false;

    let herramienta = "bloque", probando = false, gesto = null;

    // ---------------------------------------------------------------- interfaz

    const $ = (tag, clase, padre) => { const e = document.createElement(tag); if (clase) e.className = clase; if (padre) padre.appendChild(e); return e; };
    const caja = $("div", "editor-herramientas", document.body);
    const acciones = $("div", "editor-acciones", document.body);
    const centro = $("div", "editor-centro", document.body);
    const listaMios = $("div", "editor-mios", centro);
    const aviso = $("div", "editor-aviso", centro);

    function boton(padre, icono, titulo, fn) {
      const b = $("div", "boton peque", padre);
      b.innerHTML = `<span class="emoji">${icono}</span>`;
      b.title = titulo;
      mesa.alTocar(b, () => { sonido.iniciar(); sonido.boton(); fn(); });
      return b;
    }

    const bHerr = HERRAMIENTAS.map((h) => {
      const b = boton(caja, h.icono, h.titulo, () => { herramienta = h.id; decir(h.titulo); pintar(); });
      b.dataset.h = h.id;
      return b;
    });
    boton(caja, "🎨", "Cambiar el papel (cuaderno, cuadrícula, noche)", () => cambiar(() => E.cambiarMundo(nivel)));

    const bProbar = boton(acciones, "▶️", "Probar el nivel", alternarPrueba);
    const bJugar = boton(acciones, "⏯", "¡Adelante! / Pausa (mientras pruebas)", () => partida.alternar());
    boton(acciones, "💾", "Guardar en Mis niveles", guardar);
    boton(acciones, "📤", "Exportar como .json", exportar);
    boton(acciones, "🆕", "Nivel nuevo", () => { nivel = E.nuevo(nivel.mundo || 0); niveles[0] = nivel; salirDePrueba(); recargar(); decir("Nivel nuevo"); });
    boton(acciones, "📓", "Volver al juego", () => { location.search = ""; });

    function decir(texto) {
      aviso.textContent = texto;
      aviso.classList.remove("oculta");
      clearTimeout(decir.t);
      decir.t = setTimeout(() => aviso.classList.add("oculta"), 3500);
    }

    function pintar() {
      for (const b of bHerr) b.classList.toggle("elegida", !probando && b.dataset.h === herramienta);
      caja.classList.toggle("apagada", probando);
      bProbar.innerHTML = `<span class="emoji">${probando ? "✋" : "▶️"}</span>`;
      bProbar.title = probando ? "Volver a editar" : "Probar el nivel";
      bJugar.style.display = probando ? "" : "none";
      bJugar.classList.toggle("latido", probando && (partida.estado === "preparando" || partida.estado === "pausado"));
      listaMios.innerHTML = "";
      mios.forEach((m, i) => {
        const b = $("div", "punto" + (m.id === nivel.id ? " actual" : ""), listaMios);
        b.textContent = i + 1;
        b.title = m.nombre;
        mesa.alTocar(b, () => { nivel = copia(m); niveles[0] = nivel; salirDePrueba(); recargar(); decir(`${m.nombre} ${i + 1}`); });
      });
    }

    // ---------------------------------------------------------------- cambios en el nivel

    function recargar() {
      partida.cargarNivel(0);
      pintar();
    }

    // Aplica un cambio; si el nivel no se puede montar, lo deshace.
    function cambiar(fn) {
      const antes = JSON.stringify(nivel);
      if (!fn()) { sonido.borrar(); return false; }
      try { recargar(); } catch (e) {
        Object.assign(nivel, JSON.parse(antes));
        recargar();
        decir("Esa forma no vale");
        return false;
      }
      sonido.materializar(C.dibujo.colores[nivel.solidos.length % C.dibujo.colores.length]);
      return true;
    }

    function alternarPrueba() {
      if (probando) { salirDePrueba(); recargar(); decir("A editar"); return; }
      const mal = E.problemas(nivel);
      if (mal.length) { decir(mal[0]); return; }
      probando = true;
      entrada.activa = true;
      recargar();
      decir("Dibuja y pulsa ⏯");
    }

    function salirDePrueba() {
      probando = false;
      entrada.cancelarTodo();
      entrada.activa = false;
    }

    partida.on("victoria", () => {
      const p = lado.fisica.papelera;
      render.confeti(p.x, p.y - p.alto, 80);
      render.texto("¡Funciona!", p.x, p.y - p.alto - 60, "#e4572e");
      sonido.victoria();
    });
    partida.on("estado", () => pintar());

    // ---------------------------------------------------------------- Mis niveles y exportar

    function cargarMios() {
      try { const l = JSON.parse(localStorage.getItem(CLAVE)); return Array.isArray(l) ? l : []; } catch { return []; }
    }

    function guardar() {
      const i = mios.findIndex((m) => m.id === nivel.id);
      if (i >= 0) mios[i] = copia(nivel); else mios.push(copia(nivel));
      try { localStorage.setItem(CLAVE, JSON.stringify(mios)); decir("Guardado en Mis niveles"); } catch { decir("No se ha podido guardar"); }
      pintar();
    }

    function exportar() {
      const texto = JSON.stringify(nivel, null, 2);
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([texto], { type: "application/json" }));
      a.download = nivel.id + ".json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      decir("Exportado: " + a.download);
    }

    function copia(o) { return JSON.parse(JSON.stringify(o)); }

    // ---------------------------------------------------------------- gestos sobre el papel

    const mundo = (e) => render.pantallaAMundo(e.clientX, e.clientY);

    canvas.addEventListener("pointerdown", (e) => {
      if (probando || (e.pointerType === "mouse" && e.button !== 0)) return;
      e.preventDefault();
      sonido.iniciar();
      gesto = { id: e.pointerId, a: mundo(e), puntos: [mundo(e)], b: mundo(e) };
      try { canvas.setPointerCapture(e.pointerId); } catch {}
    });
    canvas.addEventListener("pointermove", (e) => {
      if (!gesto || gesto.id !== e.pointerId) return;
      const q = mundo(e);
      gesto.b = q;
      if (G.dist(q, gesto.puntos[gesto.puntos.length - 1]) > 6) gesto.puntos.push(q);
    });
    const fin = (e) => {
      if (!gesto || gesto.id !== e.pointerId) return;
      const g = gesto;
      gesto = null;
      const h = herramienta;
      if (h === "bloque") cambiar(() => E.bloque(nivel, g.a, g.b));
      else if (h === "suelo") { if (!cambiar(() => E.suelo(nivel, g.puntos))) decir("Dibuja un contorno más grande y sin cruzarse"); }
      else if (h === "bola") cambiar(() => E.bola(nivel, g.b));
      else if (h === "papelera") cambiar(() => E.papelera(nivel, g.b));
      else if (h === "borrar") cambiar(() => E.borrarEn(nivel, g.b));
      else cambiar(() => E.maquina(nivel, h, g.b));
    };
    canvas.addEventListener("pointerup", fin);
    canvas.addEventListener("pointercancel", () => { gesto = null; });

    // Vista previa del gesto (encima del dibujo del nivel).
    function previa() {
      if (!gesto) return;
      const ctx = render.ctx;
      ctx.save();
      render._transformarMundo(ctx);
      ctx.strokeStyle = "#e4572e"; ctx.lineWidth = 5; ctx.setLineDash([12, 10]); ctx.lineCap = "round";
      ctx.beginPath();
      if (herramienta === "bloque") {
        ctx.rect(Math.min(gesto.a.x, gesto.b.x), Math.min(gesto.a.y, gesto.b.y), Math.abs(gesto.b.x - gesto.a.x), Math.abs(gesto.b.y - gesto.a.y));
      } else if (herramienta === "suelo") {
        gesto.puntos.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      } else {
        ctx.arc(gesto.b.x, gesto.b.y, 20, 0, Math.PI * 2);
      }
      ctx.stroke();
      ctx.restore();
    }

    // ---------------------------------------------------------------- bucle

    window.addEventListener("resize", () => render.redimensionar());
    window.addEventListener("keydown", (e) => {
      sonido.iniciar();
      if (e.key === " " && probando) { e.preventDefault(); partida.alternar(); }
      else if ((e.key === "z" || e.key === "Z") && probando) partida.deshacer();
    });

    let ultimo = performance.now();
    function bucle(t) {
      const dt = Math.min(100, t - ultimo);
      ultimo = t;
      lado.avanzar(t, dt);
      previa();
      requestAnimationFrame(bucle);
    }

    recargar();
    decir("Elige una herramienta y toca el papel");
    requestAnimationFrame(bucle);

    raiz.paperball = { editor: { get nivel() { return nivel; }, get probando() { return probando; }, alternarPrueba, guardar, elegir: (h) => { herramienta = h; pintar(); } }, partida, render, fisica: lado.fisica, mesa };
  }

  raiz.PBEditor = { arrancar };
})(typeof self !== "undefined" ? self : this);
