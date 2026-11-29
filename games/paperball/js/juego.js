// Paper Ball Physics: arranque y bucle principal del juego normal. Une los módulos:
//   lado (PBLado: física, partida, dibujo, renderizador y entrada de un mundo)
//   sonido (PBSonido), interfaz (PBInterfaz), niveles (PBNiveles + PBGestorNiveles)
// Con ?modo=duelo arranca el duelo (duelo.js), y con ?modo=editor el editor de niveles (editor.js).
(function (raiz) {
  "use strict";
  const C = raiz.PBConfig;

  // los sprites (si los hay), en todos los modos: cada renderizador se repinta solo cuando llegan
  if (raiz.PBSprites) PBSprites.cargar();
  const modo = new URLSearchParams(location.search).get("modo");
  if (modo === "duelo") { raiz.PBDuelo.arrancar(); return; }
  if (modo === "editor") { raiz.PBEditor.arrancar(); return; }

  const mesa = new Mesa();
  const sonido = new PBSonido(C.dibujo.colores);
  const canvas = document.getElementById("lienzo");
  let almacen;
  try { almacen = window.localStorage; } catch {}
  const lado = PBLado.crear({ canvas, sonido, niveles: PBNiveles, almacen, alCambiar: () => ui.estado() });
  const { fisica, gestor, partida, dibujo, render, entrada } = lado;

  const acciones = {
    alternar: () => partida.alternar(),
    deshacer: () => partida.deshacer(),
    reiniciar: () => { entrada.cancelarTodo(); partida.reiniciar(); },
    siguiente: () => { entrada.cancelarTodo(); partida.siguiente(); },
    irA: (i) => { entrada.cancelarTodo(); partida.cargarNivel(i); },
    libre: () => { entrada.cancelarTodo(); partida.cargarLibre(); },
    duelo: () => { location.search = "?modo=duelo"; },
    editor: () => { location.search = "?modo=editor"; },
    // Girar 180° la vista y los botones, para jugar desde el otro lado de la mesa.
    girar: () => {
      entrada.cancelarTodo();
      render.girado = !render.girado;
      document.body.classList.toggle("girado", render.girado);
    },
  };
  const ui = new PBInterfaz({ mesa, partida, gestor, sonido, dibujo, colores: C.dibujo.colores, acciones });

  // ---------------------------------------------------------------- sucesos de la partida → interfaz

  partida.on("nivel", () => {
    ui.nivel();
    sonido.mundo(partida.libre ? "cuaderno" : (gestor.mundos[partida.nivel.mundo || 0] || {}).papel);
  });
  partida.on("estado", () => ui.estado());

  partida.on("ayuda", () => {
    sonido.ayuda();
    const t = partida.trazosAyuda;
    if (t && t[0] && t[0][0]) render.texto("¡Mira!", t[0][0].x, Math.max(130, t[0][0].y - 40), "#2e86ab");
  });

  partida.on("victoria", ({ ultimo, estrellas, usados }) => {
    const p = fisica.papelera;
    render.confeti(p.x, p.y - p.alto, 50 + 30 * estrellas);
    render.texto("¡Bien!", p.x, p.y - p.alto - 60, "#e4572e");
    sonido.victoria();
    setTimeout(() => { if (partida.estado === "ganado") ui.mostrarFin(ultimo, estrellas, usados); }, 1100);
  });

  // Modo libre: cada canasta, una pequeña fiesta (y la bola vuelve sola).
  partida.on("canasta", ({ canastas }) => {
    const p = fisica.papelera;
    render.confeti(p.x, p.y - p.alto, 50);
    render.texto("¡Canasta!", p.x, p.y - p.alto - 60, "#e4572e");
    render.alegreHasta = performance.now() + 1200;
    sonido.canasta();
    ui.contador(canastas);
  });

  // ---------------------------------------------------------------- teclado (atajos)

  window.addEventListener("keydown", (e) => {
    sonido.iniciar();
    if (e.key === " ") { e.preventDefault(); acciones.alternar(); }
    else if (e.key === "z" || e.key === "Z" || e.key === "Backspace") acciones.deshacer();
    else if (e.key === "r" || e.key === "R") acciones.reiniciar();
    else if ((e.key === "n" || e.key === "N" || e.key === "Enter") && partida.estado === "ganado") acciones.siguiente();
    else if (e.key === "m" || e.key === "M") { sonido.siguienteModo(); ui.sonidoIcono(); }
    else if (e.key === "g" || e.key === "G") acciones.girar();
  });

  window.addEventListener("resize", () => render.redimensionar());

  // ---------------------------------------------------------------- bucle

  let ultimo = performance.now();
  function bucle(t) {
    const dt = Math.min(100, t - ultimo);
    ultimo = t;
    lado.avanzar(t, dt);
    requestAnimationFrame(bucle);
  }

  partida.cargarNivel(gestor.inicial());
  requestAnimationFrame(bucle);

  // Para depurar y para las pruebas en el navegador.
  raiz.paperball = { mesa, fisica, gestor, partida, dibujo, sonido, render, entrada, ui };
})(typeof self !== "undefined" ? self : this);
