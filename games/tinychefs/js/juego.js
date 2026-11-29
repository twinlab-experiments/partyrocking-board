// Tiny Chefs: arranque y bucle (une los módulos).
//   cocina (TCCocina) + comedor (TCComensales) ← partida (TCPartida, niveles con MesaGestorNiveles)
//   escena (TCEscena), entrada con ratón y dedos (TCEntrada), utensilios físicos
//   (TCAdaptadorUtensilios), sonido (TCSonido), efectos (TCEfectos), interfaz (TCInterfaz)
//
// El escenario mide siempre 1920 × 1080 y se escala para caber en la pantalla (y se puede girar
// 180° para jugar desde el otro lado de la mesa). ?nivel=<id> empieza en ese nivel; ?nivel=libre,
// en la cocina libre. ?modo=editor abre el editor de niveles (editor.js) con un nivel suelto; los
// niveles guardados con él («Mis niveles») van detrás de los de la aventura.
(function (raiz) {
  "use strict";
  const C = raiz.TCConfig;

  const mesa = new Mesa();
  const cocina = new TCCocina(C);
  const comensales = new TCComensales(C);
  let almacen;
  try { almacen = window.localStorage; } catch {}
  const enEditor = new URLSearchParams(location.search).get("modo") === "editor";
  const nivelEditado = enEditor ? TCEditor.nivelInicial() : null;
  const mios = enEditor ? [] : TCEditor.leerMios().filter((n) => n && n.estrellas).map((n) => ({ ...n, mio: true }));
  const niveles = new MesaGestorNiveles(enEditor ? [TCEditorNivel.exportar(nivelEditado)] : [...TCNiveles, ...mios], almacen || undefined, "tinychefs.progreso");
  const partida = new TCPartida(cocina, comensales, niveles, C);
  const sonido = new TCSonido();
  const escenario = document.getElementById("escenario");
  const canvas = document.getElementById("lienzo");
  const escena = new TCEscena(canvas, { cocina, comensales, partida, C, capaFondo: document.getElementById("fondo") });

  // ---------------------------------------------------------------- escala y giro

  let escala = 1, girado = false, ui = null;
  function ajustar() {
    const W = C.zonas.ancho, H = C.zonas.alto;
    escala = Math.min(window.innerWidth / W, window.innerHeight / H);
    const L = (window.innerWidth - W * escala) / 2, T = (window.innerHeight - H * escala) / 2;
    escenario.style.transform = girado
      ? `translate(${L + W * escala}px, ${T + H * escala}px) scale(${escala}) rotate(180deg)`
      : `translate(${L}px, ${T}px) scale(${escala})`;
    escena.redimensionar(escala);
  }
  // De la pantalla (px) al escenario (1920 × 1080).
  function aMundo(cx, cy) {
    const r = escenario.getBoundingClientRect();
    let x = ((cx - r.left) / r.width) * C.zonas.ancho, y = ((cy - r.top) / r.height) * C.zonas.alto;
    if (girado) { x = C.zonas.ancho - x; y = C.zonas.alto - y; }
    return { x, y };
  }
  window.addEventListener("resize", ajustar);
  ajustar();

  // ---------------------------------------------------------------- entrada, efectos e interfaz

  const eventosEntrada = TCEfectos.entrada(escena, sonido, cocina);
  const empezar = eventosEntrada.empezar;
  eventosEntrada.empezar = () => { empezar(); ui && ui.ocultarPista(); };   // el primer toque quita el mensaje
  const entrada = new TCEntrada({ superficie: canvas, escena, cocina, partida, aMundo, eventos: eventosEntrada });
  TCEfectos.conectar({ cocina, comensales, partida, escena, sonido, C });
  // el diario de partidas (diario.html): para ajustar los niveles tras jugar en la mesa
  const diario = raiz.TCDiario && !enEditor ? new TCDiario(almacen || undefined) : null;
  if (diario) diario.seguir({ cocina, comensales, partida });
  TCEfectos.musica({ partida, escena, sonido });
  // Utensilios físicos (fase 2): llegan como pieza:puesta/movida/quitada de la mesa.
  new TCAdaptadorUtensilios({ mesa, cocina, escena, aMundo, entrada, alUsar: (u, est) => { if (est === "tabla") sonido.corte(); } });

  try { const j = +localStorage.getItem("tinychefs.jugadores"); if (j >= 1 && j <= 4) partida.jugadores = j; } catch {}

  const acciones = {
    // cuántos cocinan: cambia las estrellas y, con 3 o más, la cocina (por eso se empieza otra vez)
    jugadores: (n) => {
      if (n === partida.jugadores) return;
      partida.jugadores = n;
      try { localStorage.setItem("tinychefs.jugadores", String(n)); } catch {}
      entrada.cancelarTodo(); partida.reiniciar();
    },
    alternar: () => partida.alternar(),
    reiniciar: () => { entrada.cancelarTodo(); partida.reiniciar(); },
    siguiente: () => { entrada.cancelarTodo(); partida.siguiente(); },
    irA: (i) => { entrada.cancelarTodo(); partida.cargarNivel(i); },
    girar: () => { entrada.cancelarTodo(); girado = !girado; document.body.classList.toggle("girado", girado); ajustar(); },
    // Dos lados de la mesa: barra girada para los de arriba y marcador abajo para los de abajo.
    lados: (si = !escena.dosLados) => {
      escena.dosLados = si;
      document.body.classList.toggle("dos-lados", si);
      try { localStorage.setItem("tinychefs.lados", si ? "1" : "0"); } catch {}
    },
  };
  ui = new TCInterfaz({ mesa, partida, niveles, sonido, acciones });

  let ultimoLocal = null;
  partida.on("nivel", ({ nivel }) => {
    escena.ajustarHuecos(); entrada.cancelarTodo(); escena.limpiarEfectos(); escena.textos = []; ui.nivel();
    // al llegar a otro local, su cartel: «🍔 Hamburguesería»
    const L = raiz.TCLocales, id = L && L.de(nivel);
    if (L && id !== ultimoLocal && !enEditor) { const l = L.LOCALES[id]; escena.anunciar(`${l.icono} ${l.nombre}`, (l.tema && l.tema.acento) || "#3f9a4a"); }
    ultimoLocal = id;
  });
  partida.on("estado", ({ estado }) => { ui.botones(); if (estado !== "terminado") ui.ocultarFin(); if (estado !== "jugando") entrada.cancelarTodo(); });
  partida.on("fin", (r) => {
    if (r.ok) {
      sonido.victoria();
      for (const [x, y] of C.zonas.mesas) { escena.confeti(x, y - 60, 20 + r.estrellas * 15); escena.efecto("purpurina", x, y - 60, { n: 15 * r.estrellas, fuerza: 0.8 }); }
      // con ★★★, además, purpurina sobre la cocina
      if (r.estrellas >= 3) for (let k = 0; k < 3; k++) escena.efecto("purpurina", 520 + k * 320, 560, { n: 70, fuerza: 1.1 });
    }
    else sonido.casi();
    setTimeout(() => { if (partida.estado === "terminado") ui.mostrarFin(r); }, 1100);
  });

  window.addEventListener("keydown", (e) => {
    sonido.iniciar();
    if (e.key === " ") { e.preventDefault(); acciones.alternar(); }
    else if (e.key === "r" || e.key === "R") acciones.reiniciar();
    else if ((e.key === "n" || e.key === "N") && partida.resultado && partida.resultado.ok) acciones.siguiente();
    else if (e.key === "m" || e.key === "M") { sonido.silencio = !sonido.silencio; ui.botones(); }
    else if (e.key === "g" || e.key === "G") acciones.girar();
    else if (e.key === "l" || e.key === "L") { acciones.lados(); ui.botones(); }
  });

  // ---------------------------------------------------------------- bucle: partida a paso fijo

  // Calidad adaptativa: si los fotogramas tardan (pantallas 4K sin buena gráfica), se dibuja a
  // menos resolución; si vuelve a ir sobrado, se sube otra vez. Se mira cada 2 s. Si bajar la
  // resolución no mejora (lo lento es otra cosa, como componer la página), se deshace y no se
  // vuelve a intentar: no vale la pena verlo borroso para nada.
  const calidad = { suma: 0, n: 0, desde: performance.now(), bien: 0, probando: null, antes: 0, bloqueada: false };
  function adaptar(t, dt) {
    if (document.hidden || dt <= 0 || dt > 0.25) return;
    calidad.suma += dt; calidad.n++;
    if (t - calidad.desde < 2000) return;
    const media = calidad.suma / calidad.n, c = escena.calidad || 1;
    calidad.suma = calidad.n = 0; calidad.desde = t;
    if (calidad.probando !== null) {        // ¿ha servido bajarla?
      if (media > calidad.antes * 0.9) { escena.redimensionar(undefined, calidad.probando); calidad.bloqueada = true; }
      calidad.probando = null;
      return;
    }
    if (media > 1 / 55 && c > 0.5 && !calidad.bloqueada) {
      calidad.probando = c; calidad.antes = media; calidad.bien = 0;
      escena.redimensionar(undefined, Math.max(0.5, c * 0.8));
    } else if (media < 1 / 58 && c < 1 && ++calidad.bien >= 3) { escena.redimensionar(undefined, Math.min(1, c / 0.8)); calidad.bien = 0; }
  }

  let acumulado = 0, ultimo = performance.now();
  function bucle(t) {
    requestAnimationFrame(bucle);         // primero: si algo falla al dibujar, el juego sigue
    const dt = Math.min(0.1, (t - ultimo) / 1000);
    ultimo = t;
    adaptar(t, dt);
    entrada.actualizar();
    acumulado += dt;
    let pasos = 0;
    const quieto = editor && editor.editando;      // en el editor, mientras se edita, no pasa el tiempo
    while (acumulado >= C.paso && pasos < 10) { if (!quieto) partida.actualizar(C.paso); acumulado -= C.paso; pasos++; }
    if (pasos === 10) acumulado = 0;
    // sonidos de lo que se hace manteniendo pulsado
    if (partida.estado === "jugando") {
      if (cocina.ocupada("bol") && cocina.item("bol", 0)) sonido.batir();
      if (cocina.ocupada("fregadero") && cocina.sucios) sonido.fregar();
      if (cocina.ocupada("olla") && cocina.item("olla", 0)) sonido.burbujas();
    }
    escena.frame(t / 1000, partida.estado === "pausado" ? 0 : dt);
    ui.marcador();
  }

  try { if (localStorage.getItem("tinychefs.lados") === "1") acciones.lados(true); } catch {}
  ui.botones();
  const editor = enEditor ? new TCEditor.Editor({ mesa, partida, niveles, sonido, nivel: nivelEditado }) : null;
  if (!editor) {
    const pedido = new URLSearchParams(location.search).get("nivel");
    const i = pedido ? niveles.niveles.findIndex((n) => n.id === pedido) : -1;
    partida.cargarNivel(i >= 0 ? i : niveles.inicial());
  }
  // imágenes generadas (si las hay en assets/): al cargar, se vuelve a pintar el fondo
  TCSprites.cargar().then(() => { if (TCSprites.cuantas()) escena.claveFondo = ""; });
  requestAnimationFrame(bucle);

  // Para depurar y para las pruebas en el navegador.
  raiz.tinychefs = { mesa, cocina, comensales, partida, niveles, escena, entrada, ui, sonido, aMundo, acciones, editor };
})(typeof self !== "undefined" ? self : this);
