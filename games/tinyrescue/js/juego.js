// Tiny Rescue: arranque y bucle (une los módulos).
//   mundo (TRMundo) ← gestor de piezas (TRGestorPiezas) ← partida (TRPartida, con los tinis)
//   escena (TREscena), arrastre (TRArrastre), piezas de la mesa (TRAdaptadorMesa),
//   sonido (TRSonido), interfaz (TRInterfaz), niveles (TRNiveles + TRGestorNiveles)
// Con ?modo=carrera arranca la carrera para dos (carrera.js) y con ?modo=editor, el editor de
// niveles (editor.js), en lugar del juego normal. Los niveles del editor («Mis niveles», en este
// navegador) se juegan después de los de la aventura.
(function (raiz) {
  "use strict";
  const C = raiz.TRConfig;
  const modo = new URLSearchParams(location.search).get("modo");
  // los sprites (si los hay), en todos los modos: cada escena repinta su fondo cuando llegan
  const sprites = raiz.TRSprites ? TRSprites.cargar() : Promise.resolve();
  sprites.then(() => { if (raiz.TRDibujoPiezas) TRDibujoPiezas.repintarIconos(); });
  if (modo === "carrera") { raiz.TRCarrera.arrancar(); return; }
  if (modo === "editor") { raiz.TREditor.arrancar(); return; }

  const mesa = new Mesa();
  const mundo = new TRMundo(C);
  const piezas = new TRGestorPiezas(mundo, C);
  let almacen;
  try { almacen = window.localStorage; } catch {}
  let mios = [];
  try { mios = JSON.parse(almacen.getItem("tinyrescue.mios")) || []; } catch {}
  const niveles = new TRGestorNiveles([...TRNiveles, ...mios.map((n) => ({ ...n, mio: true }))], almacen || undefined);
  const partida = new TRPartida(mundo, piezas, niveles, C);
  const sonido = new TRSonido();
  const canvas = document.getElementById("lienzo");
  const inventario = document.getElementById("inventario");
  const inventarioB = document.getElementById("inventario-b");

  // El escenario es la pantalla menos el inventario de la derecha.
  // En cooperativo, también menos el inventario del otro lado (a la izquierda).
  const area = () => {
    const b = inventarioB.getBoundingClientRect().width;
    return { x: b, y: 0, w: window.innerWidth - inventario.getBoundingClientRect().width - b, h: window.innerHeight };
  };
  const escena = new TREscena(canvas, { partida, mundo, piezas }, area);

  // Velocidad: rápido a mano (botón ⏩ o F) o automático, cuando ya han salido todos y nadie
  // toca nada en un rato (se quita en cuanto se toca algo).
  let rapido = false, autoRapido = false, ultimoToque = performance.now();
  const tocado = () => { ultimoToque = performance.now(); if (autoRapido) { autoRapido = false; ui.botones(); } };
  window.addEventListener("pointerdown", tocado, true);
  window.addEventListener("keydown", tocado, true);

  const acciones = {
    alternar: () => partida.alternar(),
    // Durante la ronda, ↺ devuelve los tinis a casa y vuelven a salir enseguida.
    reiniciar: () => { const seguir = partida.estado === "jugando"; partida.reiniciar(); if (seguir) partida.jugar(); },
    siguiente: () => { arrastre.cancelarTodo(); partida.siguiente(); },
    irA: (i) => { arrastre.cancelarTodo(); partida.cargarNivel(i); },
    vaciar: () => { piezas.quitarTodas(); sonido.quitar(); },
    velocidad: () => { rapido = !(rapido || autoRapido); autoRapido = false; },
    rapido: () => rapido || autoRapido,
    // Girar 180° todo el juego, para el jugador del otro lado de la mesa.
    girar: () => {
      arrastre.cancelarTodo();
      escena.girado = !escena.girado;
      document.body.classList.toggle("girado", escena.girado);
    },
    // Cooperativo: reparte las piezas entre los dos paneles (y empieza el nivel sin piezas puestas).
    cooperativo: (si = !piezas.cooperativo) => {
      arrastre.cancelarTodo();
      piezas.repartir(si);
      document.body.classList.toggle("coop", si);
      try { localStorage.setItem("tinyrescue.coop", si ? "1" : "0"); } catch {}
      partida.reiniciar();
      escena.redimensionar();
      ui.inventario();
    },
  };

  const arrastre = new TRArrastre({
    canvas, escena, piezas, inventario: [inventario, inventarioB],
    eventos: TREfectos.arrastre(escena, sonido),
  });

  const ui = new TRInterfaz({ mesa, partida, piezas, niveles, sonido, escena, arrastre, acciones });
  // Piezas físicas (fase 2): las reconoce la mesa y llegan como pieza:puesta/movida/quitada.
  new TRAdaptadorMesa({ mesa, piezas, escena, alCambiar: () => ui.inventario() });

  // ---------------------------------------------------------------- sucesos → efectos

  partida.on("nivel", () => { escena.nivelCargado(); ui.nivel(); });
  partida.on("estado", ({ estado }) => {
    if (estado !== "jugando") autoRapido = false;
    ui.botones(); ui.contador(); if (estado !== "terminado") ui.ocultarFin();
    preverYa = true;
  });
  piezas.on("cambio", () => { ui.inventario(); preverYa = true; });

  TREfectos.conectar({ partida, piezas, mundo, escena, sonido });
  partida.on("baya", () => ui.contador(true));
  partida.on("tini", ({ suceso }) => {
    if (suceso === "rescatado") ui.contador(true);
    else if (suceso === "perdido") ui.contador();
  });

  partida.on("fin", (r) => {
    if (r.ok) { sonido.victoria(); for (const m of TRMundo.metas(partida.nivel)) escena.confeti(m.x, m.y - 120, 50 + r.estrellas * 25); }
    else sonido.casi();
    ui.contador();
    ui.mejores();
    setTimeout(() => { if (partida.estado === "terminado") ui.mostrarFin(r); }, 1200);
  });

  // ---------------------------------------------------------------- teclado

  window.addEventListener("keydown", (e) => {
    sonido.iniciar();
    if (e.key === " ") { e.preventDefault(); acciones.alternar(); }
    else if (e.key === "r" || e.key === "R") acciones.reiniciar();
    else if ((e.key === "n" || e.key === "N" || e.key === "Enter") && partida.resultado && partida.resultado.ok) acciones.siguiente();
    else if (e.key === "m" || e.key === "M") { sonido.silencio = !sonido.silencio; ui.botones(); }
    else if (e.key === "f" || e.key === "F") { acciones.velocidad(); ui.botones(); }
    else if (e.key === "g" || e.key === "G") acciones.girar();
  });
  window.addEventListener("resize", () => escena.redimensionar());

  // ---------------------------------------------------------------- previsualización del recorrido
  //
  // Antes de pulsar ▶ (o en pausa), una línea de puntos enseña por dónde irán los tinis. Se
  // recalcula al cambiar las piezas y, mientras se arrastra una, contando con ella si cabe.

  let preverYa = true, ultimaPrevision = 0;
  function prever(ahora) {
    const e = partida.estado;
    if (e !== "preparando" && e !== "pausado") { escena.prevision = null; return; }
    const arrastrando = arrastre.activos.size > 0;
    if (!preverYa && !(arrastrando && ahora - ultimaPrevision > 120)) return;
    preverYa = false;
    ultimaPrevision = ahora;
    escena.prevision = TRPrevision.conArrastre(mundo, piezas.piezas, [...arrastre.activos.values()], partida.nivel, C, partida.nivel.prevision || 15);
    if (arrastrando) preverYa = true; // al soltar, se vuelve a calcular con las piezas de verdad
  }

  const tutorial = new TRTutorial({ escena, partida, piezas, arrastre, inventario });

  // ---------------------------------------------------------------- bucle: simulación a paso fijo

  let acumulado = 0, ultimo = performance.now();
  function bucle(t) {
    const dt = Math.min(0.1, (t - ultimo) / 1000);
    ultimo = t;
    if (!autoRapido && !rapido && partida.estado === "jugando" && partida.salidos >= partida.nivel.tinis && t - ultimoToque > 4000) { autoRapido = true; ui.botones(); }
    prever(t);
    tutorial.actualizar(t / 1000);
    acumulado += dt * (rapido || autoRapido ? 2 : 1);
    let pasos = 0;
    while (acumulado >= C.paso && pasos < 10) { partida.actualizar(C.paso); acumulado -= C.paso; pasos++; }
    if (pasos === 10) acumulado = 0;
    escena.frame(t / 1000, dt);
    requestAnimationFrame(bucle);
  }

  partida.cargarNivel(niveles.inicial());
  // los sprites (si los hay): al cargarse, se vuelven a pintar el fondo y el inventario con ellos
  sprites.then(() => {      // (el inventario, con los dibujos de las piezas en 3D)
    if (!raiz.TRSprites || !TRSprites.cuantas()) return;
    for (const inv of [ui.el.inventario, ui.el.inventarioB]) if (inv) inv.dataset.nivel = "";
    ui.inventario();
  });
  try { if (localStorage.getItem("tinyrescue.coop") === "1") acciones.cooperativo(true); } catch {}
  requestAnimationFrame(bucle);

  // Para depurar y para las pruebas en el navegador.
  raiz.tinyrescue = { mesa, mundo, piezas, partida, niveles, escena, arrastre, ui, sonido };
})(typeof self !== "undefined" ? self : this);
