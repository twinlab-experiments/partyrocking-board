// Tiny Chefs: arranque y bucle (une los módulos).
//   cocina (TCCocina) + comedor (TCComensales) ← partida (TCPartida, niveles con MesaGestorNiveles)
//   escena (TCEscena), entrada con ratón y dedos (TCEntrada), utensilios físicos
//   (TCAdaptadorUtensilios), sonido (TCSonido), efectos (TCEfectos), interfaz (TCInterfaz)
//
// El escenario mide siempre 1920 × 1080 y se escala para caber en la pantalla (y se puede girar
// 180° para jugar desde el otro lado de la mesa). ?nivel=<id> empieza en ese nivel; ?nivel=libre,
// en la cocina libre.
(function (raiz) {
  "use strict";
  const C = raiz.TCConfig;

  const mesa = new Mesa();
  const cocina = new TCCocina(C);
  const comensales = new TCComensales(C);
  let almacen;
  try { almacen = window.localStorage; } catch {}
  const niveles = new MesaGestorNiveles(TCNiveles, almacen || undefined, "tinychefs.progreso");
  const partida = new TCPartida(cocina, comensales, niveles, C);
  const sonido = new TCSonido();
  const escenario = document.getElementById("escenario");
  const canvas = document.getElementById("lienzo");
  const escena = new TCEscena(canvas, { cocina, comensales, partida, C });

  // ---------------------------------------------------------------- escala y giro

  let escala = 1, girado = false;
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

  const entrada = new TCEntrada({ superficie: canvas, escena, cocina, partida, aMundo, eventos: TCEfectos.entrada(escena, sonido, cocina) });
  TCEfectos.conectar({ cocina, comensales, partida, escena, sonido, C });
  // Utensilios físicos (fase 2): llegan como pieza:puesta/movida/quitada de la mesa.
  new TCAdaptadorUtensilios({ mesa, cocina, escena, aMundo, alUsar: (u, est) => { if (est === "tabla") sonido.corte(); } });

  const acciones = {
    alternar: () => partida.alternar(),
    reiniciar: () => { entrada.cancelarTodo(); partida.reiniciar(); },
    siguiente: () => { entrada.cancelarTodo(); partida.siguiente(); },
    irA: (i) => { entrada.cancelarTodo(); partida.cargarNivel(i); },
    girar: () => { entrada.cancelarTodo(); girado = !girado; document.body.classList.toggle("girado", girado); ajustar(); },
  };
  const ui = new TCInterfaz({ mesa, partida, niveles, sonido, acciones });

  partida.on("nivel", () => { entrada.cancelarTodo(); escena.particulas = []; escena.textos = []; ui.nivel(); });
  partida.on("estado", ({ estado }) => { ui.botones(); if (estado !== "terminado") ui.ocultarFin(); if (estado !== "jugando") entrada.cancelarTodo(); });
  partida.on("fin", (r) => {
    if (r.ok) { sonido.victoria(); for (const [x, y] of C.zonas.mesas) escena.confeti(x, y - 60, 20 + r.estrellas * 15); }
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
  });

  // ---------------------------------------------------------------- bucle: partida a paso fijo

  let acumulado = 0, ultimo = performance.now();
  function bucle(t) {
    const dt = Math.min(0.1, (t - ultimo) / 1000);
    ultimo = t;
    entrada.actualizar();
    acumulado += dt;
    let pasos = 0;
    while (acumulado >= C.paso && pasos < 10) { partida.actualizar(C.paso); acumulado -= C.paso; pasos++; }
    if (pasos === 10) acumulado = 0;
    // sonidos de lo que se hace manteniendo pulsado
    if (partida.estado === "jugando") {
      if (cocina.ocupada("bol") && cocina.item("bol", 0)) sonido.batir();
      if (cocina.ocupada("fregadero") && cocina.sucios) sonido.fregar();
      if (cocina.ocupada("olla") && cocina.item("olla", 0)) sonido.burbujas();
    }
    escena.frame(t / 1000, partida.estado === "pausado" ? 0 : dt);
    ui.marcador();
    requestAnimationFrame(bucle);
  }

  const pedido = new URLSearchParams(location.search).get("nivel");
  const i = pedido ? TCNiveles.findIndex((n) => n.id === pedido) : -1;
  partida.cargarNivel(i >= 0 ? i : niveles.inicial());
  requestAnimationFrame(bucle);

  // Para depurar y para las pruebas en el navegador.
  raiz.tinychefs = { mesa, cocina, comensales, partida, niveles, escena, entrada, ui, sonido, aMundo, acciones };
})(typeof self !== "undefined" ? self : this);
