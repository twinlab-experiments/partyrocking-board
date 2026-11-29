// Paper Ball Physics: un "lado" de juego completo (navegador).
//
// Monta física, partida, dibujo, renderizador y entrada para un mundo, y conecta los efectos
// comunes (polvo, sonidos, "¡Uy!"). El juego normal usa un lado; el duelo usa dos sobre el
// mismo lienzo, cada uno en su mitad.
//
//   const lado = PBLado.crear({ canvas, sonido, niveles, config?, almacen?, vista?, alCambiar? })
//   lado.avanzar(t, dt)   en cada fotograma: tiempo, física a paso fijo y dibujo
//
// alCambiar() se llama cuando cambia algo que puede afectar a los botones (dibujos, chinchetas).
(function (raiz) {
  "use strict";

  function crear({ canvas, sonido, niveles, config = raiz.PBConfig, almacen, vista, alCambiar = () => {} }) {
    const C = config;
    const fisica = new PBFisica(C);
    const gestor = new PBGestorNiveles(niveles, almacen || undefined);
    const partida = new PBPartida(fisica, gestor, C);
    const dibujo = new PBDibujo(partida, C);
    const render = new PBRender.Renderizador(canvas, { fisica, partida, dibujo }, { config: C, vista });

    const entrada = new PBEntrada(canvas, {
      render, dibujo,
      acciones: {
        alEmpezar: () => sonido.iniciar(),
        alAvanzar: (avance, color) => sonido.lapiz(avance, color),
        alTerminar: () => {},
        // ¿El toque cae sobre una chincheta o un dibujo? (entonces no se dibuja)
        objetivoEn: (p) => {
          const ch = fisica.chinchetaEn(p);
          if (ch) return { cuerpo: ch.cuerpo, ch };
          const cuerpo = fisica.dibujoEn(p);
          return cuerpo ? { cuerpo } : null;
        },
        tocar: (p) => partida.alternarChincheta(p),
        borrar: (cuerpo) => partida.borrarDibujo(cuerpo),
      },
    });
    render.entrada = entrada;

    // ---------------------------------------------------------------- sucesos → efectos

    partida.on("nivel", () => { render.nivelCargado(); dentroAntes = false; });

    partida.on("dibujo", ({ cuerpo }) => {
      const pb = cuerpo.plugin.pb;
      pb.nacidoMs = performance.now();
      const pts = pb.puntos || [pb.centro];
      for (let i = 0; i < pts.length; i += Math.max(1, Math.floor(pts.length / 8))) {
        render.polvo(cuerpo.position.x + pts[i].x, cuerpo.position.y + pts[i].y, pb.color, 4, 0.8);
      }
      sonido.materializar(pb.color);
      alCambiar();
    });

    partida.on("quitado", ({ cuerpo, motivo }) => {
      if (motivo !== "fuera") {
        const pb = cuerpo.plugin.pb;
        const pts = pb.puntos || [pb.centro];
        const c = Math.cos(cuerpo.angle), s = Math.sin(cuerpo.angle);
        for (let i = 0; i < pts.length; i += Math.max(1, Math.floor(pts.length / 10))) {
          render.polvo(cuerpo.position.x + pts[i].x * c - pts[i].y * s, cuerpo.position.y + pts[i].x * s + pts[i].y * c, pb.color, 5, 1.2);
        }
        if (motivo === "borrar" || motivo === "deshacer") sonido.borrar();
      }
      alCambiar();
    });

    partida.on("chincheta", ({ ch, quitada }) => {
      render.polvo(ch.x, ch.y, quitada ? "#b9a58c" : "#e4572e", 6, 0.5);
      sonido.chincheta(quitada);
      alCambiar();
    });

    partida.on("perdida", () => {
      const b = fisica.bola.position, M = C.mundo;
      render.texto("¡Uy!", Math.max(120, Math.min(M.ancho - 120, b.x)), Math.min(M.alto - 80, Math.max(140, b.y)));
      sonido.perdida();
      setTimeout(() => render.polvo(fisica.inicioBola.x, fisica.inicioBola.y, "#d8d2c4", 18, 1.2), C.perdida.espera * 1000);
    });

    fisica.on("muelle", ({ x, y }) => { sonido.muelle(); render.polvo(x, y, "#e4572e", 8, 0.8); });
    fisica.on("boton", ({ x, y }) => { sonido.interruptor(); render.polvo(x, y - 10, "#3bb273", 10, 0.8); });
    dibujo.on("bloqueado", ({ punto, color }) => render.polvo(punto.x, punto.y, color, 6, 0.6));

    fisica.on("impacto", ({ v, x, y, a, b, masa }) => {
      const bola = a === "bola" || b === "bola";
      sonido.impacto(v, { bola, masa });
      if (v > 6) render.polvo(x, y, "#b9a58c", Math.min(10, Math.round(v / 2)), 0.6);
      if (bola && v > 3) render.golpe(x, y, v);
    });

    // ---------------------------------------------------------------- bucle: física a paso fijo

    const PASO = C.fisica.paso;
    let acumulado = 0, dentroAntes = false;

    function avanzar(t, dt) {
      if (!document.hidden) partida.pasarTiempo(dt / 1000);
      if (partida.corriendo()) {
        acumulado += dt;
        let pasos = 0;
        while (acumulado >= PASO && pasos < 4) { partida.actualizar(); acumulado -= PASO; pasos++; }
        if (pasos === 4) acumulado = 0; // si el equipo va justo, mejor ir lento que a saltos
        const dentro = fisica.bolaEnPapelera();
        if (dentro && !dentroAntes) { sonido.papelera(); render.papeleraGolpe(); }
        dentroAntes = dentro;
      } else acumulado = 0;
      render.frame(t, dt);
    }

    return { fisica, gestor, partida, dibujo, render, entrada, avanzar };
  }

  raiz.PBLado = { crear };
})(typeof self !== "undefined" ? self : this);
