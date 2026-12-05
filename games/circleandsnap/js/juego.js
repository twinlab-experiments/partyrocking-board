// Circle & Snap: el arranque. Junta las reglas (partida), la entrada (trazos con el dedo o el
// ratón, cada puntero con su color), la foto, las voces, la música, los efectos, los guías y las
// pantallas: portada → mapa de destinos → escena → álbum. Lleva el bucle (las reglas a paso fijo de
// 1/60 s y el dibujo a lo que dé la pantalla).
//
// En la dirección: ?destino=kitchen|farm|safari (empieza ahí) · ?nivel=1|2 · ?semilla=N ·
// ?sprites=0 (dibujo por código) · ?efectos=poco|nada · ?privados=0 (sin el paquete autorizado) ·
// ?voces=sistema (sin los audios locales).
(function (raiz) {
  "use strict";
  const q = new URLSearchParams(location.search);
  const C = raiz.CSConfig, E = raiz.CSEscenarios, V = raiz.CSVocabulario, A = raiz.CSArte;

  const mesa = new Mesa();
  const sprites = new MesaSprites({ base: "assets/" });
  const pintor = new CSPintor(sprites);
  const render = new CSRender(document.getElementById("lienzo"), { pintor, C, sprites });
  const sonido = new CSSonido();
  const efectos = new MesaEfectos({ max: 900 });
  const album = new CSAlbum(E.DESTINOS, window.localStorage, { clave: C.claves.album, fotos: window.indexedDB ? CSAlbum.fotosIndexadas(C.claves.fotos) : CSAlbum.fotosEnMemoria() });
  const ajustes = (() => { try { return JSON.parse(localStorage.getItem(C.claves.ajustes)) || {}; } catch { return {}; } })();
  const guardarAjustes = () => { try { localStorage.setItem(C.claves.ajustes, JSON.stringify(ajustes)); } catch {} };
  if (q.get("nivel")) ajustes.nivel = Number(q.get("nivel")) === 2 ? 2 : 1;
  ajustes.nivel = ajustes.nivel || 1;

  const guias = {};
  for (const [hueco, g] of Object.entries(C.guias)) guias[hueco] = new CSPersonajes.Guia(hueco, g);

  const S = {
    pantalla: "portada", t: 0, partida: null, foto: null, muertos: [], tarjeta: 0, bocadillo: null,
    trans: null, albumDestino: "kitchen", tocada: null, giro: null, girada: false, nuevo: null, finEscena: null,
    listo: false,
  };

  // ---------------------------------------------------------------- carga
  // (hasta que están los sprites no se empieza ninguna escena: el perfil de cada destino, clásico o
  // ilustrado, se decide con lo que haya cargado y ya no cambia durante la partida)
  const cargado = Promise.all([sprites.cargar(), album.cargar(), q.get("voces") === "sistema" ? null : sonido.cargarVoces(), CSPersonajes.cargarPrivados()]).then(([, , , privados]) => {
    pintor.vaciar(); render.olvidarFondos();
    for (const [hueco, g] of Object.entries(guias)) g.ilustrada = CSPersonajes.ilustradaPara(hueco, pintor);
    if (privados) for (const [hueco, d] of Object.entries(privados)) guias[hueco].privado = d;
    ui.iconos(sprites);
    S.listo = true;
    ui.estado();
  });
  // El perfil de un destino: el ilustrado si están todos sus sprites; si no (o con ?sprites=0), el clásico.
  const perfilDe = (id) => (S.listo ? E.perfilPosible(id, (fig) => pintor.hay(fig)) : "clasico");

  // ---------------------------------------------------------------- voces y guías
  sonido.alHablar = (quien, frase) => {
    const g = guias[quien];
    if (g) { g.hablando = true; S.bocadillo = { quien, texto: frase.texto, t: 0 }; }
  };
  sonido.alCallar = (quien) => { const g = guias[quien]; if (g) g.hablando = false; if (S.bocadillo && S.bocadillo.quien === quien) S.bocadillo.fin = true; };
  const decir = (id) => sonido.decir(id);

  // ---------------------------------------------------------------- pantallas
  function irA(pantalla, accion) {
    if (S.trans) return;
    S.trans = { u: 0, dir: 1, accion: () => { S.pantalla = pantalla; if (accion) accion(); ui.estado(); } };
  }

  function empezarEscena(id) {
    const d = E.destino(id, perfilDe(id));
    S.partida = new CSPartida(C, d, { semilla: Number(q.get("semilla")) || Date.now() % 1e9, nivel: ajustes.nivel, hechas: album.hechas(id) });
    S.foto = null; S.muertos = []; S.tarjeta = 0; S.finEscena = null;
    efectos.vaciar(); render.props = {};
    conectarPartida(S.partida);
    sonido.musicaDe(id);
    sonido.precargar(["snap", "bien1", "bien2", "bien3", "bien4", "pagina", "pegatina", ...d.objetivos.flatMap((p) => ["find_" + p, "word_" + p, "sayit_" + p, "where_" + p]), ...d.distractores.map((p) => "thats_" + p)]);
    if (!ajustes.vistoComo) { decir("comoSeJuega"); ajustes.vistoComo = true; guardarAjustes(); }
    S.partida.empezar();
  }

  function abrirAlbum(destino) {
    S.albumDestino = destino || S.albumDestino;
    sonido.musicaDe("album");
    irA("album", () => { decir("album"); guias.bluey.poner("saludar", 1.5); });
  }

  // ---------------------------------------------------------------- las reglas → lo que se ve y se oye
  function conectarPartida(p) {
    p.on("mision", ({ palabra, n }) => {
      S.tarjeta = 0;
      guias.bluey.poner(n === 0 ? "saludar" : "reposo", 1.2);
      decir("find_" + palabra);
    });

    p.on("acierto", ({ objeto, resultado, palabra }) => {
      sonido.callarTodo();
      sonido.enfoque();
      guias.bingo.poner("sorpresa", 0.8);
      const btn = document.getElementById("btn-album").getBoundingClientRect();
      const destino = render.aMundo(btn.left + btn.width / 2, btn.top + btn.height / 2, S.girada);
      S.foto = new CSFoto(C, { poligono: resultado.poligono, color: resultado.color, forma: p.forma(objeto), palabra, destino, efectos: efectos.nivel }, {
        alDisparo: (f) => {
          capturar(f, p);
          sonido.obturador();
          efectos.lanzar("destello", f.marco.x, f.marco.y, { escala: f.marco.lado / 160, capa: "arriba" });
          efectos.lanzar("estrellitas", f.marco.x, f.marco.y, { n: 14, escala: 1.4, capa: "arriba" });
          decir("snap");
        },
        alRevelar: () => {
          sonido.revelar();
          guias.bluey.poner("alegria", 1.4); guias.bingo.poner("alegria", 1.4);
          decir("word_" + palabra).then(() => decir("sayit_" + palabra)).then(() => new Promise((ok) => setTimeout(ok, 1300))).then(() => { if (S.foto) S.foto.listo = true; });
        },
        alVolar: () => { sonido.vuelo(); decir(V.BIEN[Math.floor(Math.random() * V.BIEN.length)]); },
        alLlegar: (f) => {
          sonido.pegar();
          ui.pegar();
          efectos.lanzar("estrellitas", f.destino.x, f.destino.y, { n: 10, capa: "arriba" });
          if (f.url) album.guardarFoto(p.destino.id, palabra, f.url).then(() => ui.estado());
          S.foto = null;
          p.confirmarCaptura();
        },
      });
    });

    p.on("fallo", ({ tipo, objeto, palabra, resultado }) => {
      if (resultado && resultado.puntos) S.muertos.push({ puntos: resultado.puntos, color: resultado.color, vida: 1 });
      sonido.callarTodo();
      if (tipo === "otro" && objeto) {
        sonido.mal();
        sonido.voz(V.PALABRAS[objeto.palabra].sonido);
        guias.bingo.poner("sorpresa", 1.2);
        decir("thats_" + objeto.palabra).then(() => decir("otra_" + palabra));
        return;
      }
      guias.bingo.poner("hablar", 1);
      decir({ vacio: "vacio", abierto: "abierto", grande: "grande", ambiguo: "ambiguo", casi: "casi", garabato: "comoSeJuega" }[tipo] || "comoSeJuega");
    });

    p.on("pista", ({ nivel, objeto, palabra, pedida }) => {
      if (!objeto) return;
      const f = p.forma(objeto);
      if (nivel >= 2) { S.tarjeta = Math.max(S.tarjeta, 0.01); guias.bingo.poner("señalar", 3, { x: f.x, y: f.y }); }
      if (nivel >= 3) sonido.pista();
      if (sonido.hablando && !pedida) return;
      sonido.callarTodo();
      if (nivel === 1) decir(pedida ? "find_" + palabra : "where_" + palabra);
      else if (nivel === 2) decir("mira").then(() => decir("find_" + palabra));
      else decir("find_" + palabra);
    });

    p.on("trazos:cancelados", () => {});
    p.on("toque", ({ objeto, prop }) => {
      if (objeto) {
        sonido.voz(V.PALABRAS[objeto.palabra].sonido);
        const f = p.forma(objeto);
        efectos.lanzar(objeto.def.anim === "comida" ? "estrellitas" : "corazones", f.x, f.y - f.ry * 0.6, { n: 5, capa: "arriba" });
      }
      if (prop) {
        render.tocarProp(prop);
        if (prop.sonido && sonido[prop.sonido]) sonido[prop.sonido]();
        const [px, py] = prop.zona ? [(prop.zona[0] + prop.zona[2]) / 2, (prop.zona[1] + prop.zona[3]) / 2] : [prop.x, prop.y];
        if (prop.tipo === "sol" || prop.tipo === "brillo" || prop.tipo === "pintado") efectos.lanzar("estrellitas", px, py, { n: 8, capa: "arriba" });
      }
    });

    p.on("completada", ({ destino }) => {
      guias.bluey.poner("celebrar", 3.5); guias.bingo.poner("celebrar", 3.5);
      sonido.fiesta();
      for (let i = 0; i < 5; i++) setTimeout(() => efectos.lanzar("confeti", 300 + Math.random() * 1320, -20, { n: 40, capa: "arriba" }), i * 260);
      S.finEscena = decir("pagina").then(() => decir("pegatina")).then(() => abrirAlbum(destino));
    });
  }

  // La foto: la escena tal cual (sin interfaz, trazo ni guías) recortada al marco.
  const aux = document.createElement("canvas");
  aux.width = C.mundo.ancho; aux.height = C.mundo.alto;
  function capturar(f, p) {
    const g = aux.getContext("2d");
    g.setTransform(1, 0, 0, 1, 0, 0);
    render.escena(g, p, { t: S.t, limpia: true });
    const L = C.foto.lado, m = f.marco, out = document.createElement("canvas");
    out.width = L; out.height = L;
    const o = out.getContext("2d");
    o.fillStyle = "#ffffff"; o.fillRect(0, 0, L, L);
    // (el recorte puede salirse del mundo: se ajusta)
    const x0 = Math.max(0, m.x - m.lado / 2), y0 = Math.max(0, m.y - m.lado / 2);
    const x1 = Math.min(C.mundo.ancho, m.x + m.lado / 2), y1 = Math.min(C.mundo.alto, m.y + m.lado / 2);
    const k = L / m.lado;
    o.drawImage(aux, x0, y0, x1 - x0, y1 - y0, (x0 - (m.x - m.lado / 2)) * k, (y0 - (m.y - m.lado / 2)) * k, (x1 - x0) * k, (y1 - y0) * k);
    f.imagen = out;
    try { f.url = out.toDataURL("image/jpeg", 0.85); } catch { f.url = null; }
  }

  // ---------------------------------------------------------------- entrada (trazos y toques)
  const canvas = render.canvas;
  const punteros = new Map();          // id → {p0, t0, trazo: bool, movido}
  const aMundo = (e) => render.aMundo(e.clientX, e.clientY, S.girada);

  canvas.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.preventDefault();
    sonido.iniciar();
    const p = aMundo(e);
    const info = { p0: p, t0: performance.now(), trazo: false };
    if (S.pantalla === "escena" && S.partida && !S.trans) info.trazo = S.partida.empezarTrazo(e.pointerId, p);
    punteros.set(e.pointerId, info);
    try { canvas.setPointerCapture(e.pointerId); } catch {}
  });
  canvas.addEventListener("pointermove", (e) => {
    const info = punteros.get(e.pointerId);
    if (!info) return;
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    let avance = 0, ultimo = null;
    for (const ev of evs.length ? evs : [e]) { ultimo = aMundo(ev); if (info.trazo) avance += S.partida.moverTrazo(e.pointerId, ultimo); }
    if (ultimo && Math.hypot(ultimo.x - info.p0.x, ultimo.y - info.p0.y) > 18) info.movido = true;
    if (avance > 0) {
      sonido.cera();
      if (Math.random() < 0.25) {
        const t = S.partida.trazos.get(e.pointerId);
        efectos.lanzar("purpurina", ultimo.x, ultimo.y, { n: 1, colores: [t ? t.color : "#ffffff", "#ffffff"], capa: "arriba" });
      }
    }
  });
  const fin = (e, cancelado) => {
    const info = punteros.get(e.pointerId);
    if (!info) return;
    punteros.delete(e.pointerId);
    const p = aMundo(e);
    if (info.trazo) {
      if (cancelado) { S.partida.cancelarTrazo(e.pointerId); return; }
      const res = S.partida.terminarTrazo(e.pointerId);
      if (res && res.tipo === "corto") S.partida.tocar(p);
      return;
    }
    if (cancelado || info.movido) return;
    tocarPantalla(p);
  };
  canvas.addEventListener("pointerup", (e) => fin(e, false));
  canvas.addEventListener("pointercancel", (e) => fin(e, true));

  function tocarPantalla(p) {
    if (S.trans) return;
    if (S.pantalla === "escena" && S.partida) { S.partida.tocar(p); return; }
    const z = render.zonaEn(p);
    if (!z) return;
    if (z.tipo === "jugar") {
      sonido.boton(); sonido.musicaDe("menu");
      irA("mapa", () => {
        if (!ajustes.saludado) { decir("hola"); decir("holaBingo"); ajustes.saludado = true; guardarAjustes(); guias.bluey.poner("saludar", 2.5); guias.bingo.poner("alegria", 1.5); }
        decir("elige");
      });
    } else if (z.tipo === "destino") {
      if (!S.listo) return;                           // (aún cargando: el perfil no está decidido)
      sonido.boton(); sonido.callarTodo();
      decir(z.id);
      guias.bluey.poner("alegria", 1.2);
      irA("escena", () => empezarEscena(z.id));
    } else if (z.tipo === "album") {
      sonido.boton(); abrirAlbum(S.albumDestino);
    } else if (z.tipo === "pestaña" && z.id !== S.albumDestino) {
      sonido.pagina(); S.albumDestino = z.id; S.giro = 0;
    } else if (z.tipo === "foto") {
      if (z.hecha) { sonido.callarTodo(); decir("word_" + z.palabra); S.tocada = { palabra: z.palabra, u: 1 }; }
      else { sonido.pop(); S.tocada = { palabra: z.palabra, u: 0.6 }; }
    }
  }

  // ---------------------------------------------------------------- interfaz (botones)
  const ui = new CSUI(mesa, {
    repetir: () => {
      if (S.pantalla === "escena" && S.partida && S.partida.estado === "mision") { sonido.callarTodo(); S.partida.pedirPista(); }
      else if (S.pantalla === "mapa") { sonido.callarTodo(); decir("elige"); }
    },
    album: () => { if (S.pantalla !== "album") abrirAlbum(S.partida ? S.partida.destino.id : S.albumDestino); },
    mapa: () => { sonido.callarTodo(); sonido.musicaDe("menu"); irA("mapa", () => decir("elige")); },
    girar: () => { S.girada = !S.girada; document.body.classList.toggle("girada", S.girada); },
    silencio: () => { sonido.silencio = !sonido.silencio; if (sonido.silencio) sonido.callarTodo(); ui.estado(); },
    nivel: () => { ajustes.nivel = ajustes.nivel === 2 ? 1 : 2; guardarAjustes(); ui.estado(); },
    borrar: () => album.borrar().then(() => { render.fotos.clear(); ui.estado(); }),
  }, () => ({ pantalla: S.pantalla, silencio: sonido.silencio, nivel: ajustes.nivel, fotos: album.total(), voz: sonido.listaVoces && sonido.listaVoces.size ? "audio" : "sistema" }));

  // ---------------------------------------------------------------- bucle
  let antes = performance.now(), acumulado = 0;
  function bucle(ahora) {
    const dt = Math.min(0.1, (ahora - antes) / 1000);
    antes = ahora;
    acumulado += dt;
    while (acumulado >= C.paso) { if (S.pantalla === "escena" && S.partida && !S.trans) S.partida.actualizar(C.paso); acumulado -= C.paso; }
    actualizar(dt);
    dibujar();
    requestAnimationFrame(bucle);
  }

  function actualizar(dt) {
    S.t += dt;
    if (S.trans) {
      S.trans.u += dt * 2.6 * S.trans.dir;
      if (S.trans.dir > 0 && S.trans.u >= 1) { S.trans.u = 1; S.trans.dir = -1; S.trans.accion(); }
      else if (S.trans.dir < 0 && S.trans.u <= 0) S.trans = null;
    }
    for (const g of Object.values(guias)) { g.boca = sonido.boca(g.hueco); g.actualizar(dt); }
    if (S.bocadillo) { S.bocadillo.t += dt; if (S.bocadillo.fin) S.bocadillo.salir = (S.bocadillo.salir || 0) + dt; if (S.bocadillo.salir > 0.5) S.bocadillo = null; }
    if (S.foto) S.foto.actualizar(dt);
    if (S.foto && S.foto.fase === "vuelo" && Math.random() < 0.5) { const p = S.foto.posicion(); efectos.lanzar("estrellitas", p.x, p.y, { n: 1, capa: "arriba" }); }
    render.actualizarProps(dt);
    S.muertos = S.muertos.filter((m) => (m.vida -= dt * 1.6) > 0);
    const p = S.partida;
    if (p && S.pantalla === "escena") {
      const ver = ajustes.nivel === 1 || p.pista >= 2;
      S.tarjeta = p.estado === "mision" && ver ? Math.min(1, S.tarjeta + dt * 3) : Math.max(0, S.tarjeta - dt * 3);
      // (la olla del clásico echa vapor de partículas; la ilustrada lleva su vapor dibujado)
      if (p.destino.id === "kitchen" && p.destino.perfil === "clasico") { const o = p.destino.props.find((x) => x.id === "olla"); if (o) efectos.seguir("olla", "vapor", o.x, o.y - 120, { capa: "arriba" }); }
    }
    if (S.tocada) { S.tocada.u -= dt * 1.5; if (S.tocada.u <= 0) S.tocada = null; }
    if (S.giro != null) { S.giro += dt * 3; if (S.giro >= 1) S.giro = null; }
    efectos.actualizar(dt);
  }

  function dibujar() {
    const c = render.empezar(), t = S.t;
    switch (S.pantalla) {
      case "portada": render.portada(c, t); break;
      case "mapa": render.mapa(c, { album, t, destinos: E.DESTINOS, nuevo: null }); break;
      case "album": render.album(c, { album, destino: S.albumDestino, destinos: E.DESTINOS, t, tocada: S.tocada, giro: S.giro }); break;
      case "escena": {
        const p = S.partida;
        render.escena(c, p, { t, pista: p.pista, efectos });
        for (const m of S.muertos) render.cera(c, m.puntos, m.color, m.vida * 0.8);
        for (const tr of p.trazos.values()) render.cera(c, tr.puntos, tr.color);
        if (S.foto) S.foto.dibujar(c, render);
        render.tarjeta(c, p.palabra, t, S.tarjeta);
        break;
      }
      default:
    }
    // (en el álbum no: el libro ocupa la mesa entera)
    if (S.pantalla !== "portada" && S.pantalla !== "album") {
      for (const g of [guias.bluey, guias.bingo]) g.dibujar(c, pintor);
      if (S.bocadillo) { const u = Math.min(1, S.bocadillo.t * 5) * (1 - Math.min(1, (S.bocadillo.salir || 0) * 2)); render.bocadillo(c, guias[S.bocadillo.quien], S.bocadillo.texto, u); }
    }
    efectos.dibujar(c, "arriba");
    render.transicion(c, S.trans ? S.trans.u : 0);
    render.terminar();
  }

  // Empezar directamente en un destino (pruebas y adultos con prisa), cuando esté todo cargado.
  if (E.destino(q.get("destino"))) cargado.then(() => { S.pantalla = "escena"; sonido.musicaDe(q.get("destino")); empezarEscena(q.get("destino")); ui.estado(); });
  ui.estado();
  requestAnimationFrame(bucle);

  // Para las pruebas en el navegador (test/e2e/circleandsnap.js).
  raiz.circleandsnap = {
    S, album, sonido, render, guias, efectos,
    get partida() { return S.partida; },
    get listo() { return S.listo; },
    perfilDe,
    // La silueta de un objeto en px de pantalla (para dibujar un círculo a su alrededor).
    forma(palabra) {
      const p = S.partida, o = p && p.objeto(palabra);
      if (!o) return null;
      const f = p.forma(o), a = render.aPantalla(f.x, f.y), k = render.vista.k;
      return { x: a.x, y: a.y, rx: f.rx * k, ry: f.ry * k };
    },
    zonas: () => render.zonas.map((z) => { const a = render.aPantalla(z.x0, z.y0), b = render.aPantalla(z.x1, z.y1); return { ...z, cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 }; }),
  };
})(typeof self !== "undefined" ? self : this);
