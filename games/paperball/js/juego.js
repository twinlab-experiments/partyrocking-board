// Paper Ball Physics: arranque y bucle principal. Une los módulos:
//   física (PBFisica) ← partida (PBPartida) ← dibujo (PBDibujo) ← entrada (PBEntrada)
//   renderizador (PBRender), sonido (PBSonido), interfaz (PBInterfaz), niveles (PBNiveles + PBGestorNiveles)
(function (raiz) {
  "use strict";
  const C = raiz.PBConfig;

  const mesa = new Mesa();
  const fisica = new PBFisica(C);
  let almacen;
  try { almacen = window.localStorage; } catch {}
  const gestor = new PBGestorNiveles(PBNiveles, almacen || undefined);
  const partida = new PBPartida(fisica, gestor, C);
  const dibujo = new PBDibujo(partida, C);
  const sonido = new PBSonido();
  const canvas = document.getElementById("lienzo");
  const render = new PBRender.Renderizador(canvas, { fisica, partida, dibujo });

  const acciones = {
    alternar: () => partida.alternar(),
    deshacer: () => partida.deshacer(),
    reiniciar: () => { entrada.cancelarTodo(); partida.reiniciar(); },
    siguiente: () => { entrada.cancelarTodo(); partida.siguiente(); },
    irA: (i) => { entrada.cancelarTodo(); partida.cargarNivel(i); },
  };
  const ui = new PBInterfaz({ mesa, partida, gestor, sonido, acciones });

  const entrada = new PBEntrada(canvas, {
    render, dibujo,
    alEmpezar: () => sonido.iniciar(),
    alAvanzar: (avance) => sonido.lapiz(avance),
    alTerminar: () => {},
  });

  // ---------------------------------------------------------------- sucesos → efectos

  partida.on("nivel", () => { render.nivelCargado(); ui.nivel(); dentroAntes = false; });
  partida.on("estado", () => ui.estado());

  partida.on("dibujo", ({ cuerpo }) => {
    const pb = cuerpo.plugin.pb;
    pb.nacidoMs = performance.now();
    const pts = pb.puntos || [pb.centro];
    for (let i = 0; i < pts.length; i += Math.max(1, Math.floor(pts.length / 8))) {
      render.polvo(cuerpo.position.x + pts[i].x, cuerpo.position.y + pts[i].y, pb.color, 4, 0.8);
    }
    sonido.materializar();
    ui.estado();
  });

  partida.on("quitado", ({ cuerpo, motivo }) => {
    if (motivo !== "fuera") render.polvo(cuerpo.position.x, cuerpo.position.y, cuerpo.plugin.pb.color, 14, 1.4);
    ui.estado();
  });

  partida.on("perdida", () => {
    const b = fisica.bola.position;
    render.texto("¡Uy!", Math.max(120, Math.min(C.mundo.ancho - 120, b.x)), Math.min(C.mundo.alto - 80, Math.max(140, b.y)));
    sonido.perdida();
    setTimeout(() => render.polvo(fisica.inicioBola.x, fisica.inicioBola.y, "#d8d2c4", 18, 1.2), C.perdida.espera * 1000);
  });

  partida.on("victoria", ({ ultimo }) => {
    const p = fisica.papelera;
    render.confeti(p.x, p.y - p.alto, 90);
    render.texto("¡Bien!", p.x, p.y - p.alto - 60, "#e4572e");
    sonido.victoria();
    setTimeout(() => { if (partida.estado === "ganado") ui.mostrarFin(ultimo); }, 1100);
  });

  dibujo.on("bloqueado", ({ punto, color }) => render.polvo(punto.x, punto.y, color, 6, 0.6));

  fisica.on("impacto", ({ v, x, y, a, b, masa }) => {
    const bola = a === "bola" || b === "bola";
    sonido.impacto(v, { bola, masa });
    if (v > 6) render.polvo(x, y, "#b9a58c", Math.min(10, Math.round(v / 2)), 0.6);
  });

  // ---------------------------------------------------------------- teclado (atajos)

  window.addEventListener("keydown", (e) => {
    sonido.iniciar();
    if (e.key === " ") { e.preventDefault(); acciones.alternar(); }
    else if (e.key === "z" || e.key === "Z" || e.key === "Backspace") acciones.deshacer();
    else if (e.key === "r" || e.key === "R") acciones.reiniciar();
    else if ((e.key === "n" || e.key === "N" || e.key === "Enter") && partida.estado === "ganado") acciones.siguiente();
    else if (e.key === "m" || e.key === "M") { sonido.silencio = !sonido.silencio; ui.sonidoIcono(); }
  });

  window.addEventListener("resize", () => render.redimensionar());

  // ---------------------------------------------------------------- bucle: física a paso fijo, dibujo a cada fotograma

  const PASO = C.fisica.paso;
  let acumulado = 0, ultimo = performance.now(), dentroAntes = false;

  function bucle(t) {
    const dt = Math.min(100, t - ultimo);
    ultimo = t;
    if (partida.corriendo()) {
      acumulado += dt;
      let pasos = 0;
      while (acumulado >= PASO && pasos < 4) { partida.actualizar(); acumulado -= PASO; pasos++; }
      if (pasos === 4) acumulado = 0; // si el equipo va justo, mejor ir lento que a saltos
      const dentro = fisica.bolaEnPapelera();
      if (dentro && !dentroAntes) sonido.papelera();
      dentroAntes = dentro;
    } else acumulado = 0;
    render.frame(t, dt);
    requestAnimationFrame(bucle);
  }

  partida.cargarNivel(gestor.inicial());
  requestAnimationFrame(bucle);

  // Para depurar y para las pruebas en el navegador.
  raiz.paperball = { mesa, fisica, gestor, partida, dibujo, sonido, render, entrada, ui };
})(typeof self !== "undefined" ? self : this);
