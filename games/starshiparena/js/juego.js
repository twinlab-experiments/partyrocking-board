// Starship Arena: el arranque. Junta la mesa (sucesos de fichas, piezas de dos y tres contactos y
// dedos), la entrada, la partida, el dibujo, el sonido y la interfaz, y lleva el bucle: la
// simulación a paso fijo (1/60 s) y el dibujo a lo que dé la pantalla (120 Hz en la Lenovo).
//
// Los jugadores están en los lados estrechos de la mesa (el 1 a la izquierda, el 2 a la derecha).
// Dos modos: el DUELO (por defecto: cada jugador en su mitad, gira y dispara a los meteoritos y al
// rival; con uno solo, el rival es el ordenador) y las MISIONES cooperativas (?modo=coop).
//
// En la dirección: ?modo=duelo|coop · ?mision=<id> (cooperativo) · ?fichas=0 (sin fichas en pantalla: solo piezas físicas) ·
// ?uncontacto=1 (experimental: un dedo o una pieza de un solo contacto en una base es una nave) ·
// ?sprites=0 · ?efectos=poco|nada · ?sim=1 (o F2: simulador, también con piezas de dos contactos).
(function (raiz) {
  "use strict";
  const q = new URLSearchParams(location.search);
  const C = raiz.SAConfig, NIVELES = raiz.SANiveles;

  const mesa = new Mesa({ parejas: true });
  const gestor = new MesaGestorNiveles(NIVELES, window.localStorage, "starshiparena.progreso");
  const modo = q.get("modo") === "coop" || (q.get("mision") && q.get("modo") !== "duelo") ? "coop" : "duelo";
  const partida = modo === "duelo" ? new SADuelo(C) : new SAPartida(C, NIVELES);
  const render = new SARender(document.getElementById("lienzo"), { partida, mesa, C });
  const sonido = new SASonido();
  const entrada = new SAEntrada(partida, { aMundo: (x, y) => render.aMundo(x, y), fijarRumbo: (uid, g) => mesa.fijarRumbo(uid, g) });
  if (raiz.SASprites) SASprites.cargar().then(() => { render.fondo = null; });
  SAEfectos.conectar({ partida, render, sonido });

  const pedida = NIVELES.findIndex((n) => n.id === q.get("mision"));
  if (modo === "coop") partida.cargar(pedida >= 0 ? pedida : gestor.inicial());
  // Cambiar de modo es abrir la página con el otro (conservando ?fichas, ?sim, ?sprites…).
  function abrir(modoNuevo, mision) {
    const p = new URLSearchParams(location.search);
    p.set("modo", modoNuevo); if (mision) p.set("mision", mision); else p.delete("mision");
    location.search = p.toString();
  }

  // ---------------------------------------------------------------- entrada

  for (const tipo of ["cogida", "puesta", "movida", "perdida", "recuperada", "quitada", "soltada", "tocada"]) {
    mesa.on("pieza:" + tipo, (p) => { sonido.iniciar(); entrada.pieza(tipo, p); quitarFichasSobrantes(); });
  }
  if (q.get("uncontacto") === "1") for (const tipo of ["dedo:abajo", "dedo:movido", "dedo:arriba", "dedo:cancelado"]) mesa.on(tipo, (d) => entrada.dedo(tipo, d));
  // Duelo: tocar (o arrastrar) en tu mitad gira tu nave hacia ahí; si aún no está puesta, la pone.
  else if (modo === "duelo") for (const tipo of ["dedo:abajo", "dedo:movido"]) mesa.on(tipo, (d) => {
    const el = document.elementFromPoint(d.x, d.y);
    if (el && el.closest("#barra, .sa-tarjeta")) return;
    sonido.iniciar();
    const j = entrada.apuntar(d.x, d.y);
    const f = j && fichas.get(j);
    if (f && !partida.nave(j).vinculada) { entrada.pieza("cogida", f.instantanea()); entrada.apuntar(d.x, d.y); }
  });
  // Al soltar una ficha, vuelve encima de su nave (la nave no sale de su mitad en el duelo).
  mesa.on("pieza:soltada", (p) => {
    const f = p.ficha, j = f && f.datos.jugador, n = j && partida.nave(j);
    if (n && n.vinculada) { const s = render.aPantalla(n.x, n.y); f.mover(s.x, s.y); }
  });
  addEventListener("pointerdown", () => sonido.iniciar(), true);
  // Cada toque en la arena hace una onda en la rejilla de luz (del color de la mitad, en el duelo).
  mesa.on("dedo:abajo", (d) => {
    const el = document.elementFromPoint(d.x, d.y);
    if (el && el.closest("#barra, .sa-tarjeta")) return;
    const w = render.aMundo(d.x, d.y), lado = w.x < C.mundo.ancho / 2 ? 1 : 2;
    render.onda(w.x, w.y, partida.duelo ? SARender.COLOR[lado] : "#5fe3ff", 0.6);
  });

  // Fichas en pantalla (una nave por base) para jugar con el ratón o los dedos. Si un jugador pone
  // una pieza física, su ficha se quita.
  const fichas = new Map();
  function ponerFichas() {
    if (q.get("fichas") === "0") return;
    for (const b of C.bases) {
      if (fichas.has(b.jugador)) continue;
      const p = render.aPantalla(b.x, b.y);
      fichas.set(b.jugador, mesa.ficha({ tipo: "nave-" + b.jugador, x: p.x, y: p.y, angulo: b.angulo, tamano: C.nave.radioMm * 2.2, girable: true,
        clase: "sa-ficha", color: b.color, nombre: b.nombre, datos: { jugador: b.jugador } }));
    }
  }
  function quitarFichasSobrantes() {
    for (const [j, f] of fichas) {
      const n = partida.nave(j);
      if (n.vinculada && n.origen !== "ficha") { f.quitar(); fichas.delete(j); }
    }
  }
  // al cambiar el tamaño de la ventana, las fichas siguen a su nave
  addEventListener("resize", () => {
    render.redimensionar();
    for (const [j, f] of fichas) {
      const n = partida.nave(j), w = n.vinculada ? n : C.bases[j - 1], p = render.aPantalla(w.x, w.y);
      f.tamano = C.nave.radioMm * 2.2; f.mover(p.x, p.y);
    }
  });
  ponerFichas();

  // ---------------------------------------------------------------- interfaz

  const ui = new SAUI({
    mesa, partida, gestor, sonido,
    elegir: (i) => { if (modo !== "coop") return abrir("coop", NIVELES[i].id); ui.ocultarFin(); partida.cargar(i); },
    duelo: () => { if (modo !== "duelo") return abrir("duelo"); ui.ocultarFin(); partida.reiniciar(); },
    reiniciar: () => { ui.ocultarFin(); partida.reiniciar(); },
    siguiente: () => { ui.ocultarFin(); partida.cargar(Math.min(NIVELES.length - 1, partida.indice + 1)); },
  });
  partida.on("fin", (r) => {
    if (r.ok && !partida.duelo) gestor.completar(partida.indice, r.estrellas);
    setTimeout(() => { if (partida.resultado === r) ui.mostrarFin(r); }, 2200);
  });
  addEventListener("keydown", (e) => {
    sonido.iniciar();
    if (e.key === "r" || e.key === "R") { ui.ocultarFin(); partida.reiniciar(); }
    else if (e.key === "m" || e.key === "M") { sonido.silencio = !sonido.silencio; ui.botones(); }
    else if (e.key >= "1" && e.key <= String(NIVELES.length)) ui.elegir(Number(e.key) - 1);
    else if (e.key === "d" || e.key === "D") ui.duelo();
  });

  // ---------------------------------------------------------------- bucle

  let antes = performance.now(), acumulado = 0, cuenta = -1;
  function bucle(ahora) {
    const dt = Math.min(0.1, (ahora - antes) / 1000);
    antes = ahora;
    acumulado += dt;
    let pasos = 0;
    while (acumulado >= C.paso && pasos < 6) { partida.actualizar(C.paso); acumulado -= C.paso; pasos++; }
    if (pasos === 6) acumulado = 0;
    // pitidos de la cuenta atrás
    if (partida.estado === "cuentaAtras") {
      const c = Math.ceil(C.cuentaAtras - partida.cuenta);
      if (c !== cuenta) { cuenta = c; sonido.cuenta(false); }
    } else if (cuenta > 0 && partida.estado === "jugando") { cuenta = -1; sonido.cuenta(true); }
    render.frame(ahora / 1000, dt);
    requestAnimationFrame(bucle);
  }
  requestAnimationFrame(bucle);

  raiz.starshiparena = { mesa, modo, partida, render, entrada, sonido, ui, gestor, C, fichas };
})(typeof self !== "undefined" ? self : this);
