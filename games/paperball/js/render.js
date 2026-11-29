// Paper Ball Physics: renderizador (Renderer). Canvas 2D, todo dibujado por código.
//
// Lee el estado de la física sin tocarlo. Estilo: hoja de cuaderno, lápiz de grafito y ceras.
//   - El papel y el escenario fijo se pintan una vez por nivel (o al cambiar el tamaño) en un
//     lienzo aparte.
//   - Cada cuerpo móvil se pinta una vez en su propio sprite, en coordenadas locales, y luego se
//     coloca con su posición y su giro: la textura no "baila" al moverse y cuesta muy poco.
//   - El temblor de los trazos depende del índice de cada punto, así que es estable.
(function (raiz) {
  "use strict";
  const C = raiz.PBConfig;

  const TINTA = "#4a4036";       // grafito
  const SOMBRA = "rgba(70, 45, 20, 0.16)";

  // Cada mundo tiene su papel. En la cartulina de noche, el lápiz es tiza clara.
  const PAPELES = {
    cuaderno: { lineas: "rayas", raya: "rgba(120, 160, 210, 0.28)", margen: "rgba(230, 110, 110, 0.3)", tinta: TINTA, grano: "120, 90, 50", vineta: "rgba(90, 60, 20, 0.18)", sombra: SOMBRA },
    cuadricula: { lineas: "cuadros", raya: "rgba(110, 150, 205, 0.2)", margen: null, tinta: TINTA, grano: "120, 90, 50", vineta: "rgba(90, 60, 20, 0.16)", sombra: SOMBRA },
    noche: { lineas: null, raya: null, margen: null, tinta: "#ece6f7", grano: "255, 255, 255", vineta: "rgba(0, 0, 10, 0.4)", sombra: "rgba(0, 0, 10, 0.35)" },
  };
  const LETRA = '"Segoe Print", "Comic Sans MS", "Chalkboard SE", "Bradley Hand", cursive';

  // ---------------------------------------------------------------- utilidades

  function hash(a, b) {
    let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  function azar(semilla) {
    let s = (semilla >>> 0) || 1;
    return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  }

  function lienzo(w, h) {
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.ceil(w));
    c.height = Math.max(1, Math.ceil(h));
    return c;
  }

  function mezclar(hex, otro, t) {
    const a = parseInt(hex.slice(1), 16), b = parseInt(otro.slice(1), 16);
    const c = (s) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t);
    return `rgb(${c(16)}, ${c(8)}, ${c(0)})`;
  }

  // Añade puntos intermedios para que el temblor también se note en los tramos rectos largos.
  function subdividir(ps, paso, cerrado) {
    const out = [];
    const n = cerrado ? ps.length : ps.length - 1;
    for (let i = 0; i < n; i++) {
      const a = ps[i], b = ps[(i + 1) % ps.length];
      const k = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / paso));
      for (let j = 0; j < k; j++) out.push({ x: a.x + ((b.x - a.x) * j) / k, y: a.y + ((b.y - a.y) * j) / k });
    }
    if (!cerrado) out.push(ps[ps.length - 1]);
    return out;
  }

  function camino(ctx, ps, cerrado = true) {
    ctx.beginPath();
    ps.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    if (cerrado) ctx.closePath();
  }

  // Trazo de cera o lápiz: varias pasadas con un pequeño temblor.
  function cera(ctx, ps, op) {
    const { color, ancho, cerrado = false, semilla = 1, pasadas = 3, temblor = 1.4, alfa = 0.9 } = op;
    if (!ps || ps.length < 2) return;
    const pts = subdividir(ps, 12, cerrado);
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = color;
    for (let k = 0; k < pasadas; k++) {
      ctx.globalAlpha = alfa * (k === 0 ? 1 : 0.5);
      ctx.lineWidth = ancho * (k === 0 ? 1 : 0.5 + 0.15 * k);
      const amp = temblor * (k === 0 ? 1 : 1.8);
      ctx.beginPath();
      pts.forEach((p, i) => {
        const x = p.x + (hash(i + semilla * 7919, k * 31 + 1) - 0.5) * 2 * amp;
        const y = p.y + (hash(i + semilla * 7919, k * 31 + 2) - 0.5) * 2 * amp;
        if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      });
      if (cerrado) ctx.closePath();
      ctx.stroke();
    }
    ctx.restore();
  }

  // Rayado de lápiz dentro de un polígono.
  function rayado(ctx, ps, { color, separacion = 12, angulo = -0.9, ancho = 2, alfa = 0.45, semilla = 1 }) {
    let minx = Infinity, miny = Infinity, maxx = -Infinity, maxy = -Infinity;
    for (const p of ps) { minx = Math.min(minx, p.x); miny = Math.min(miny, p.y); maxx = Math.max(maxx, p.x); maxy = Math.max(maxy, p.y); }
    const cx = (minx + maxx) / 2, cy = (miny + maxy) / 2, r = Math.hypot(maxx - minx, maxy - miny) / 2 + 4;
    const dx = Math.cos(angulo), dy = Math.sin(angulo);
    ctx.save();
    camino(ctx, ps);
    ctx.clip();
    ctx.strokeStyle = color;
    ctx.lineWidth = ancho;
    ctx.globalAlpha = alfa;
    ctx.lineCap = "round";
    let i = 0;
    for (let t = -r; t <= r; t += separacion, i++) {
      const j = (hash(i, semilla) - 0.5) * separacion * 0.5;
      const ox = cx - dy * (t + j), oy = cy + dx * (t + j);
      ctx.beginPath();
      ctx.moveTo(ox - dx * r, oy - dy * r);
      ctx.lineTo(ox + dx * r, oy + dy * r);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Grano de papel/cera: puntitos que se "comen" un poco el color.
  let grano = null;
  function patronGrano() {
    if (grano) return grano;
    grano = lienzo(128, 128);
    const g = grano.getContext("2d");
    const r = azar(99);
    for (let i = 0; i < 1600; i++) {
      g.fillStyle = `rgba(0,0,0,${0.15 + r() * 0.6})`;
      g.fillRect(r() * 128, r() * 128, 1 + r() * 1.5, 1 + r() * 1.5);
    }
    return grano;
  }
  function aplicarGrano(ctx, w, h, fuerza) {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = "destination-out";
    ctx.globalAlpha = fuerza;
    ctx.fillStyle = ctx.createPattern(patronGrano(), "repeat");
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  // ---------------------------------------------------------------- decorados

  function sol(ctx, d) {
    const n = 14;
    ctx.save();
    ctx.fillStyle = "#ffd65a";
    ctx.globalAlpha = 0.85;
    ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    rayado(ctx, Array.from({ length: 24 }, (_, i) => ({ x: d.x + d.r * Math.cos((i / 24) * Math.PI * 2), y: d.y + d.r * Math.sin((i / 24) * Math.PI * 2) })),
      { color: "#f4a72a", separacion: 9, alfa: 0.5, semilla: 3 });
    cera(ctx, Array.from({ length: 25 }, (_, i) => ({ x: d.x + d.r * Math.cos((i / 24) * Math.PI * 2), y: d.y + d.r * Math.sin((i / 24) * Math.PI * 2) })),
      { color: "#e8932a", ancho: 4, semilla: 5 });
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + 0.1;
      const r1 = d.r + 16, r2 = d.r + 34 + (i % 2) * 14;
      cera(ctx, [{ x: d.x + r1 * Math.cos(a), y: d.y + r1 * Math.sin(a) }, { x: d.x + r2 * Math.cos(a), y: d.y + r2 * Math.sin(a) }],
        { color: "#f0a530", ancho: 5, semilla: 10 + i });
    }
    ctx.restore();
  }

  function nube(ctx, d) {
    const s = d.s || 1;
    const bolas = [[-70, 10, 36], [-30, -12, 46], [20, -20, 52], [66, 0, 40], [30, 18, 38], [-20, 22, 36]];
    ctx.save();
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    for (const [x, y, r] of bolas) { ctx.beginPath(); ctx.arc(d.x + x * s, d.y + y * s, r * s, 0, Math.PI * 2); ctx.fill(); }
    // contorno: solo los arcos de fuera
    ctx.strokeStyle = "#9bb3c9";
    ctx.lineWidth = 3;
    ctx.globalAlpha = 0.8;
    for (const [x, y, r] of bolas) {
      ctx.beginPath();
      ctx.arc(d.x + x * s, d.y + y * s, r * s, Math.PI * 0.95 + (x > 0 ? 0.3 : 0), Math.PI * 2.05 - (x < 0 ? 0.3 : 0));
      ctx.stroke();
    }
    ctx.restore();
  }

  function hierba(ctx, d) {
    for (let i = 0; i < 5; i++) {
      const x = d.x + (i - 2) * 7;
      cera(ctx, [{ x, y: d.y }, { x: x + (i - 2) * 4, y: d.y - 18 - (i % 2) * 8 }], { color: "#5c9e4a", ancho: 3, semilla: d.x + i, pasadas: 1 });
    }
  }

  function flecha(ctx, d) {
    cera(ctx, [{ x: d.x - 70, y: d.y - 40 }, { x: d.x, y: d.y }], { color: "#e4572e", ancho: 6, semilla: 4 });
    cera(ctx, [{ x: d.x - 30, y: d.y - 4 }, { x: d.x, y: d.y }, { x: d.x - 12, y: d.y - 34 }], { color: "#e4572e", ancho: 6, semilla: 6 });
  }

  // Luna creciente: un círculo al que se le borra un trozo (se dibuja en su propia capa).
  function luna(ctx, d) {
    ctx.save();
    ctx.fillStyle = "#f6eec5";
    ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill();
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath(); ctx.arc(d.x + d.r * 0.45, d.y - d.r * 0.2, d.r * 0.85, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // (con s, los segundos: titilan, cada una a su ritmo)
  function estrellas(ctx, d, s) {
    const r = azar(Math.round(d.x * 7 + d.y));
    ctx.save();
    for (let i = 0; i < (d.n || 20); i++) {
      const x = d.x + (r() - 0.5) * d.w, y = d.y + (r() - 0.5) * d.h;
      const brillo = s === undefined ? 1 : 0.8 + 0.2 * Math.sin(s * (1.5 + (i % 5) * 0.4) + i * 1.7);
      ctx.globalAlpha = (0.5 + r() * 0.5) * brillo;
      const rr = (3 + r() * 6) * (s === undefined ? 1 : 0.75 + 0.35 * brillo), color = r() < 0.3 ? "#ffd65a" : "#f3edd9";
      if (!(SP() && SP().en(ctx, "decor/estrella.png", x, y, { color, escala: rr / 10 }))) estrella(ctx, x, y, rr, color);
    }
    ctx.restore();
  }

  function engranaje(ctx, d) {
    const n = 10, r = d.r, ps = [];
    for (let i = 0; i < n * 2; i++) {
      const a0 = (i / (n * 2)) * Math.PI * 2, rr = i % 2 ? r * 0.78 : r;
      ps.push({ x: d.x + rr * Math.cos(a0 - 0.08), y: d.y + rr * Math.sin(a0 - 0.08) });
      ps.push({ x: d.x + rr * Math.cos(a0 + 0.08), y: d.y + rr * Math.sin(a0 + 0.08) });
    }
    cera(ctx, ps, { color: "#9aa4ad", ancho: 4, cerrado: true, semilla: d.x, alfa: 0.7 });
    cera(ctx, Array.from({ length: 13 }, (_, i) => ({ x: d.x + r * 0.3 * Math.cos((i / 12) * 6.283), y: d.y + r * 0.3 * Math.sin((i / 12) * 6.283) })),
      { color: "#9aa4ad", ancho: 3, semilla: d.y, alfa: 0.7 });
  }

  const DECORADOS = { sol, nube, hierba, flecha, luna, estrellas, engranaje };
  // los que tienen sprite de papel recortado: su ruta y su escala (el sprite es del tamaño de referencia)
  const DECORADOS_SPRITE = {
    sol: (d) => ["decor/sol.png", d.r / 70],
    nube: (d) => ["decor/nube.png", d.s || 1],
    engranaje: (d) => ["decor/engranaje.png", d.r / 40],
    luna: (d) => ["decor/luna.png", d.r / 60],
    hierba: () => ["decor/hierba.png", 1],
    flecha: () => ["decor/flecha.png", 1],
  };
  const SP = () => raiz.PBSprites;
  // Los decorados que se mueven (decorados vivos): el trozo del mundo que ocupa cada uno alrededor de
  // su apoyo, con su sombra. Se pintan una vez en su propio recorte y se mueven en cada fotograma.
  const VIVOS = {
    sol: (d) => [-1.85 * d.r, -1.85 * d.r, 2.05 * d.r, 2.05 * d.r],
    luna: (d) => [-1.15 * d.r, -1.15 * d.r, 1.3 * d.r, 1.3 * d.r],
    engranaje: (d) => [-1.25 * d.r, -1.25 * d.r, 1.5 * d.r, 1.5 * d.r],
    nube: (d) => [-125 * (d.s || 1), -90 * (d.s || 1), 135 * (d.s || 1), 88 * (d.s || 1)],
    hierba: () => [-30, -42, 34, 10],
    estrellas: null,          // (se dibujan una a una en cada fotograma: titilan)
  };

  function decorado(ctx, d) {
    const s = DECORADOS_SPRITE[d.tipo] && SP();
    if (s) {
      const [ruta, escala] = DECORADOS_SPRITE[d.tipo](d);
      if (s.en(ctx, ruta, d.x, d.y, { escala })) return;
    }
    DECORADOS[d.tipo](ctx, d);
  }

  // ---------------------------------------------------------------- formas de los cuerpos

  function formaDibujo(g, pb) {
    if (pb.forma === "punto") {
      g.fillStyle = pb.color;
      g.globalAlpha = 0.9;
      g.beginPath(); g.arc(pb.centro.x, pb.centro.y, pb.radio, 0, Math.PI * 2); g.fill();
      g.globalAlpha = 1;
      cera(g, Array.from({ length: 13 }, (_, i) => ({ x: pb.centro.x + pb.radio * Math.cos((i / 12) * 6.283), y: pb.centro.y + pb.radio * Math.sin((i / 12) * 6.283) })),
        { color: mezclar(pb.color, "#000000", 0.25), ancho: 3, semilla: pb.id });
    } else if (pb.forma === "cerrado") {
      g.fillStyle = pb.color;
      g.globalAlpha = 0.25;
      camino(g, pb.puntos); g.fill();
      g.globalAlpha = 1;
      rayado(g, pb.puntos, { color: pb.color, separacion: 9, ancho: 3, alfa: 0.6, semilla: pb.id });
      cera(g, pb.puntos, { color: pb.color, ancho: 7, cerrado: true, semilla: pb.id });
    } else {
      cera(g, pb.puntos, { color: pb.color, ancho: pb.grosor, semilla: pb.id });
      cera(g, pb.puntos, { color: mezclar(pb.color, "#ffffff", 0.35), ancho: pb.grosor * 0.35, semilla: pb.id + 1, pasadas: 1, alfa: 0.7 });
    }
  }

  function formaObjeto(g, pb, tinta = TINTA) {
    if (pb.forma === "circulo") {
      const ps = Array.from({ length: 25 }, (_, i) => ({ x: pb.centro.x + pb.radio * Math.cos((i / 24) * 6.283), y: pb.centro.y + pb.radio * Math.sin((i / 24) * 6.283) }));
      g.fillStyle = (SP() && SP().patron(g, "textures/cartulina.png", pb.color || "#c9b8a6")) || pb.color || "#c9b8a6";
      camino(g, ps); g.fill();
      rayado(g, ps, { color: tinta, separacion: 10, alfa: 0.25 });
      cera(g, ps, { color: tinta, ancho: 3.5, cerrado: true });
      return;
    }
    g.fillStyle = (SP() && SP().patron(g, "textures/cartulina.png", pb.color || "#e0b27a")) || pb.color || "#e0b27a";
    camino(g, pb.puntos); g.fill();
    // vetas de madera, a lo largo del lado más largo
    let largo = 0, angulo = 0;
    pb.puntos.forEach((a, i) => {
      const b = pb.puntos[(i + 1) % pb.puntos.length], l = Math.hypot(b.x - a.x, b.y - a.y);
      if (l > largo) { largo = l; angulo = Math.atan2(b.y - a.y, b.x - a.x); }
    });
    rayado(g, pb.puntos, { color: mezclar(pb.color || "#e0b27a", "#6b4a2a", 0.5), separacion: 7, angulo, ancho: 1.5, alfa: 0.5, semilla: 8 });
    cera(g, pb.puntos, { color: tinta, ancho: 3.5, cerrado: true, semilla: 9 });
  }

  // Bola de papel arrugado: facetas "low poly" con luz desde arriba a la izquierda.
  function formaBola(g, r) {
    const rnd = azar(2024);
    const n = 13;
    const borde = Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2 + (rnd() - 0.5) * 0.3;
      const rr = r * (0.93 + rnd() * 0.09);
      return { x: Math.cos(a) * rr, y: Math.sin(a) * rr };
    });
    const dentro = [{ x: -r * 0.12, y: -r * 0.1 }, { x: r * 0.35, y: r * 0.2 }, { x: -r * 0.3, y: r * 0.35 }, { x: r * 0.15, y: -r * 0.45 }];
    g.fillStyle = "#f3f0e8";
    camino(g, borde); g.fill();
    const luz = { x: -0.6, y: -0.8 };
    for (let i = 0; i < n; i++) {
      const a = borde[i], b = borde[(i + 1) % n];
      const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      let mejor = dentro[0], dm = Infinity;
      for (const p of dentro) { const d = Math.hypot(p.x - m.x, p.y - m.y); if (d < dm) { dm = d; mejor = p; } }
      const c = { x: (a.x + b.x + mejor.x) / 3, y: (a.y + b.y + mejor.y) / 3 };
      const l = (c.x * luz.x + c.y * luz.y) / r;          // -1 (sombra) … 1 (luz)
      const v = Math.round(222 + l * 26 + (rnd() - 0.5) * 16);
      g.fillStyle = `rgb(${v}, ${v - 2}, ${v - 8})`;
      g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.lineTo(mejor.x, mejor.y); g.closePath(); g.fill();
    }
    for (let i = 0; i < dentro.length; i++) {
      const a = dentro[i], b = dentro[(i + 1) % dentro.length];
      const v = Math.round(214 + (a.x * luz.x + a.y * luz.y) / r * 20);
      g.fillStyle = `rgb(${v}, ${v - 2}, ${v - 7})`;
      g.beginPath(); g.moveTo(0, 0); g.lineTo(a.x, a.y); g.lineTo(b.x, b.y); g.closePath(); g.fill();
    }
    // pliegues
    g.strokeStyle = "rgba(90, 80, 70, 0.35)";
    g.lineWidth = 1.2;
    for (let i = 0; i < n; i += 2) {
      let mejor = dentro[i % dentro.length];
      g.beginPath(); g.moveTo(borde[i].x, borde[i].y); g.lineTo(mejor.x, mejor.y); g.stroke();
    }
    cera(g, borde.concat([borde[0]]), { color: TINTA, ancho: 2.4, cerrado: true, semilla: 77, temblor: 0.8, pasadas: 2 });
  }

  // ---------------------------------------------------------------- renderizador

  // Opciones (para el modo duelo, en el que dos mundos comparten el lienzo):
  //   config   la configuración del mundo (su tamaño), si no es la normal
  //   vista    () => {x, y, w, h, girado}: el trozo de pantalla (px CSS) donde se dibuja este
  //            mundo, girado 180° si `girado`. Con vista, el tamaño del lienzo lo pone quien
  //            lo comparte, y el renderizador solo pinta dentro de su trozo.
  class Renderizador {
    constructor(canvas, juego, op = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.juego = juego;               // {fisica, partida, dibujo}
      this.C = op.config || C;
      this.vista = op.vista || null;
      this.particulas = [];              // (sin el módulo común de efectos: las partículas de siempre)
      // Efectos (purpurina, confeti de papel, polvo, virutas de cera, estela de la bola…): el módulo
      // común public/lib/efectos.js. Con efectos «nada», los decorados tampoco se mueven.
      const ME = raiz.MesaEfectos;
      this.ef = ME ? new ME({ max: 800 }) : null;
      this.vivo = !!ME && ME.nivelGuardado() !== "nada";
      this.vivos = [];                   // los decorados vivos del nivel (sus recortes)
      this.escenario = null;             // el escenario aparte del papel (si hay decorados vivos detrás)
      this._puntas = [];                 // dónde estaba la punta de cada trazo (virutas de cera)
      this.textos = [];
      this.fondo = null;
      this.redimensionar();
    }

    get fisica() { return this.juego.fisica; }

    // El papel del nivel actual (según su mundo).
    get papel() {
      const { partida } = this.juego, n = partida.nivel;
      const mundos = partida.gestor.mundos;
      return PAPELES[n.papel || (mundos[n.mundo || 0] || {}).papel] || PAPELES.cuaderno;
    }

    redimensionar() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const W = window.innerWidth, H = window.innerHeight;
      if (!this.vista) {
        this.canvas.width = Math.round(W * dpr);
        this.canvas.height = Math.round(H * dpr);
        this.canvas.style.width = W + "px";
        this.canvas.style.height = H + "px";
      }
      const v = (this.v = this.vista ? this.vista() : { x: 0, y: 0, w: W, h: H, girado: false });
      const { ancho, alto } = this.C.mundo;
      this.dpr = dpr;
      this.escala = Math.min(v.w / ancho, v.h / alto);
      this.ox = v.x + (v.w - ancho * this.escala) / 2;
      this.oy = v.y + (v.h - alto * this.escala) / 2;
      this.k = dpr * this.escala;       // píxeles reales por unidad del mundo
      this.fondo = null;                // se repinta
      for (const c of this.fisica.dinamicos()) if (c.plugin.pb) c.plugin.pb.sprite = null;
      this.spriteBola = null;
    }

    // Con la vista girada 180° (para los del otro lado de la mesa), el lienzo se gira con CSS
    // y aquí solo hay que dar la vuelta a las coordenadas de pantalla.
    // En el duelo, la vista de un jugador se gira dentro de su trozo (v.girado).
    pantallaAMundo(x, y) {
      if (this.girado) { x = window.innerWidth - x; y = window.innerHeight - y; }
      const v = this.v;
      if (v.girado) { x = 2 * v.x + v.w - x; y = 2 * v.y + v.h - y; }
      return { x: (x - this.ox) / this.escala, y: (y - this.oy) / this.escala };
    }
    mundoAPantalla(x, y) {
      let p = { x: x * this.escala + this.ox, y: y * this.escala + this.oy };
      const v = this.v;
      if (v.girado) p = { x: 2 * v.x + v.w - p.x, y: 2 * v.y + v.h - p.y };
      return this.girado ? { x: window.innerWidth - p.x, y: window.innerHeight - p.y } : p;
    }

    // ¿El punto de pantalla cae en el trozo de este mundo?
    contiene(x, y) {
      const v = this.v;
      return x >= v.x && x <= v.x + v.w && y >= v.y && y <= v.y + v.h;
    }

    // El trozo de este mundo en píxeles reales del lienzo.
    _rect() {
      const v = this.v, d = this.dpr;
      return { x: Math.round(v.x * d), y: Math.round(v.y * d), w: Math.round(v.w * d), h: Math.round(v.h * d) };
    }

    // Al cambiar de nivel, la hoja de antes se pasa como la página de un cuaderno.
    nivelCargado() {
      const n = this.juego.partida.nivel, id = n && (n.id || n.nombre);
      if (this._dibujado && this.vivo && id !== this._nivelId) this._pagina = { img: this._foto(), t0: performance.now() };
      this._nivelId = id;
      this.fondo = null; this.particulas = []; this.textos = []; this._puntas = [];
      if (this.ef) this.ef.vaciar();
    }
    _foto() {
      const R = this._rect(), c = lienzo(R.w, R.h);
      c.getContext("2d").drawImage(this.canvas, R.x, R.y, R.w, R.h, 0, 0, R.w, R.h);
      return c;
    }
    _pasarPagina(ctx) {
      const pg = this._pagina;
      if (!pg) return;
      const u = (performance.now() - pg.t0) / 750;
      if (u >= 1) { this._pagina = null; return; }
      const R = this._rect(), e = u * u * (3 - 2 * u), borde = Math.round(R.w * (1 - e)), d = this.dpr;
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (borde > 0) ctx.drawImage(pg.img, 0, 0, borde, R.h, R.x, R.y, borde, R.h);
      // la sombra que deja la hoja al levantarse, sobre la nueva…
      const sw = 70 * d;
      let gr = ctx.createLinearGradient(R.x + borde, 0, R.x + borde + sw, 0);
      gr.addColorStop(0, `rgba(60,45,30,${0.3 * (1 - u)})`); gr.addColorStop(1, "rgba(60,45,30,0)");
      ctx.fillStyle = gr; ctx.fillRect(R.x + borde, R.y, sw, R.h);
      // …y el doblez: el revés de la hoja, cada vez más estrecho
      const dw = Math.min(borde, (150 * (1 - u) + 12) * d);
      gr = ctx.createLinearGradient(R.x + borde - dw, 0, R.x + borde, 0);
      gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.55, "rgba(252,248,238,0.96)"); gr.addColorStop(1, "rgba(212,200,178,1)");
      ctx.fillStyle = gr; ctx.fillRect(R.x + borde - dw, R.y, dw, R.h);
      ctx.restore();
    }

    _transformarMundo(ctx) {
      const v = this.v, d = this.dpr;
      if (v.girado) {
        const cx = (v.x + v.w / 2) * d, cy = (v.y + v.h / 2) * d;
        ctx.setTransform(-this.k, 0, 0, -this.k, 2 * cx - this.ox * d, 2 * cy - this.oy * d);
      } else ctx.setTransform(this.k, 0, 0, this.k, this.ox * d, this.oy * d);
    }

    // ---------------------------------------------------------------- fondo (papel + escenario)

    _pintarFondo() {
      const nivel = this.juego.partida.nivel;
      const W = this.canvas.width, H = this.canvas.height;
      const fondo = lienzo(W, H);
      const g = fondo.getContext("2d");

      // Papel: color, rayas de cuaderno (o cuadrícula), grano y viñeta (solo en su trozo).
      const papel = this.papel;
      const R = this._rect();
      g.beginPath(); g.rect(R.x, R.y, R.w, R.h); g.clip();
      g.fillStyle = nivel.color || "#fbf3df";
      g.fillRect(R.x, R.y, R.w, R.h);
      this._transformarMundo(g);
      const { ancho, alto } = this.C.mundo;
      const ext = 2000;
      if (papel.lineas) {
        g.strokeStyle = papel.raya;
        g.lineWidth = 2;
        for (let y = -ext + 18; y < alto + ext; y += 54) { g.beginPath(); g.moveTo(-ext, y); g.lineTo(ancho + ext, y); g.stroke(); }
        if (papel.lineas === "cuadros") {
          for (let x = -ext + 30; x < ancho + ext; x += 54) { g.beginPath(); g.moveTo(x, -ext); g.lineTo(x, alto + ext); g.stroke(); }
        }
      }
      if (papel.margen) {
        g.strokeStyle = papel.margen;
        g.beginPath(); g.moveTo(64, -ext); g.lineTo(64, alto + ext); g.stroke();
      }
      g.setTransform(1, 0, 0, 1, 0, 0);
      const r = azar(7);
      for (let i = 0; i < (R.w * R.h) / 1400; i++) {
        g.fillStyle = `rgba(${papel.grano}, ${r() * 0.08})`;
        g.fillRect(R.x + r() * R.w, R.y + r() * R.h, 1 + r() * 2, 1 + r() * 2);
      }
      const mx = R.x + R.w / 2, my = R.y + R.h / 2;
      const vin = g.createRadialGradient(mx, my, Math.min(R.w, R.h) * 0.35, mx, my, Math.max(R.w, R.h) * 0.75);
      vin.addColorStop(0, "rgba(0,0,0,0)");
      vin.addColorStop(1, papel.vineta);
      g.fillStyle = vin;
      g.fillRect(R.x, R.y, R.w, R.h);

      // Escenario en su propia capa (con grano de cera) y encima del papel.
      const capa = lienzo(W, H);
      const e = capa.getContext("2d");
      e.beginPath(); e.rect(R.x, R.y, R.w, R.h); e.clip();
      this._transformarMundo(e);
      const vivos = this.vivo ? (nivel.decoracion || []).filter((d) => d.tipo in VIVOS && DECORADOS[d.tipo]) : [];
      for (const d of nivel.decoracion || []) if (d.tipo !== "hierba" && DECORADOS[d.tipo] && !vivos.includes(d)) decorado(e, d);
      (nivel.solidos || []).forEach((s, i) => {
        e.save();
        e.translate(7, 9);
        e.fillStyle = papel.sombra;
        camino(e, s.puntos); e.fill();
        e.restore();
        const carton = SP() && SP().patron(e, "textures/cartulina.png", s.color || "#cfd8c0");
        e.fillStyle = carton || s.color || "#cfd8c0";
        camino(e, s.puntos); e.fill();
        if (!carton) rayado(e, s.puntos, { color: mezclar(s.color || "#cfd8c0", "#3a2f25", 0.35), separacion: 13, alfa: 0.35, semilla: i + 1 });
        cera(e, s.puntos, { color: s.estilo === "nube" ? "#9bb3c9" : papel.tinta, ancho: 4, cerrado: true, semilla: i + 40 });
      });
      for (const d of nivel.decoracion || []) if (d.tipo === "hierba" && !vivos.includes(d)) decorado(e, d);
      aplicarGrano(e, W, H, 0.22);
      this.vivos = vivos.map((d) => this._recorte(d));
      // Con decorados vivos detrás, el escenario va aparte y se pone encima en cada fotograma.
      this.escenario = vivos.some((d) => d.tipo !== "hierba") ? capa : null;
      if (!this.escenario) g.drawImage(capa, 0, 0);
      this.fondo = fondo;
    }

    // Un decorado vivo pintado una vez en su recorte (a la resolución de la pantalla, con su grano).
    _recorte(d) {
      if (!VIVOS[d.tipo]) return { d };
      const [x0, y0, x1, y1] = VIVOS[d.tipo](d), k = this.k, w = x1 - x0, h = y1 - y0;
      const c = lienzo(Math.max(1, Math.ceil(w * k)), Math.max(1, Math.ceil(h * k))), g = c.getContext("2d");
      g.setTransform(k, 0, 0, k, -(d.x + x0) * k, -(d.y + y0) * k);
      decorado(g, d);
      aplicarGrano(g, c.width, c.height, 0.22);
      return { d, c, x0, y0, w, h, fase: (d.x * 0.013 + d.y * 0.007) % 6.283 };
    }

    // Los decorados vivos se mueven poco y despacio, para no distraer: el sol y la luna se mecen, la
    // nube va y viene, el engranaje gira un poco, las estrellas titilan y la hierba se mece (y se
    // aparta cuando pasa la bola). Detrás del escenario, o delante (la hierba).
    _decoradosVivos(ctx, t, delante) {
      const s = t / 1000, b = this.fisica.bola;
      for (const v of this.vivos) {
        const d = v.d;
        if ((d.tipo === "hierba") !== delante) continue;
        if (!v.c) { estrellas(ctx, d, s); continue; }
        let dx = 0, dy = 0, rot = 0, esc = 1, sesgo = 0;
        const f = v.fase;
        if (d.tipo === "sol") { rot = Math.sin(s * 0.6 + f) * 0.05; esc = 1 + Math.sin(s * 1.3 + f) * 0.015; }
        else if (d.tipo === "nube") { dx = Math.sin(s * 0.25 + f) * 14; dy = Math.sin(s * 0.5 + f) * 2; }
        else if (d.tipo === "luna") { rot = Math.sin(s * 0.4 + f) * 0.04; dy = Math.sin(s * 0.8 + f) * 3; }
        else if (d.tipo === "engranaje") rot = Math.sin(s * 1.1 + f) * 0.2;
        else if (d.tipo === "hierba") {
          const cerca = Math.max(0, 1 - Math.hypot(b.position.x - d.x, b.position.y - d.y + 20) / 90);
          sesgo = Math.sin(s * 1.7 + f) * 0.07 + cerca * Math.max(-1, Math.min(1, b.velocity.x / 6)) * 0.35;
        }
        ctx.save();
        ctx.translate(d.x + dx, d.y + dy);
        if (rot) ctx.rotate(rot);
        if (esc !== 1) ctx.scale(esc, esc);
        if (sesgo) ctx.transform(1, 0, -sesgo, 1, 0, 0);
        ctx.drawImage(v.c, v.x0, v.y0, v.w, v.h);
        ctx.restore();
      }
    }

    // ---------------------------------------------------------------- sprites

    _sprite(pb, pintar, puntos, radio) {
      if (pb.sprite && pb.sprite.k === this.k) return pb.sprite;
      let minx, miny, maxx, maxy;
      if (puntos && puntos.length) {
        minx = Math.min(...puntos.map((p) => p.x)); maxx = Math.max(...puntos.map((p) => p.x));
        miny = Math.min(...puntos.map((p) => p.y)); maxy = Math.max(...puntos.map((p) => p.y));
      } else {
        const c = pb.centro || { x: 0, y: 0 };
        minx = c.x - radio; maxx = c.x + radio; miny = c.y - radio; maxy = c.y + radio;
      }
      const pad = 16 + (pb.grosor || 0) / 2;
      const x = minx - pad, y = miny - pad, w = maxx - minx + 2 * pad, h = maxy - miny + 2 * pad;
      const k = this.k;
      const c = lienzo(w * k, h * k);
      const g = c.getContext("2d");
      g.setTransform(k, 0, 0, k, -x * k, -y * k);
      pintar(g);
      aplicarGrano(g, c.width, c.height, 0.18);
      // sombra: la silueta, oscurecida y difuminada
      const s = lienzo(c.width, c.height);
      const sg = s.getContext("2d");
      sg.filter = `blur(${Math.max(1, 3 * k)}px)`;
      sg.drawImage(c, 0, 0);
      sg.filter = "none";
      sg.globalCompositeOperation = "source-in";
      sg.fillStyle = "rgba(60, 40, 20, 0.28)";
      sg.fillRect(0, 0, s.width, s.height);
      pb.sprite = { c, s, x, y, w, h, k };
      return pb.sprite;
    }

    _spriteDe(cuerpo) {
      const pb = cuerpo.plugin.pb;
      if (pb.tipo === "dibujo") return this._sprite(pb, (g) => formaDibujo(g, pb), pb.puntos, pb.radio);
      if (pb.tipo === "objeto") return this._sprite(pb, (g) => formaObjeto(g, pb, this.papel.tinta), pb.puntos, pb.radio);
      if (pb.tipo === "bola") {
        const img = SP() && SP().imagen("objects/bola.png");
        return this._sprite(pb, (g) => (img ? SP().en(g, "objects/bola.png", 0, 0, { escala: pb.radio / 28 }) : formaBola(g, pb.radio)), null, pb.radio);
      }
      return null;
    }

    // (def: {ang, s}, la bola se aplasta un momento en la dirección del golpe)
    _ponerSprite(ctx, cuerpo, sp, escala = 1, dy = 0, def = null) {
      const p = cuerpo.position;
      const aplastar = () => { if (def) { ctx.rotate(def.ang); ctx.scale(1 - def.s, 1 + def.s * 0.6); ctx.rotate(-def.ang); } };
      ctx.save();
      ctx.translate(p.x + 6, p.y + 8 + dy);
      aplastar();
      ctx.rotate(cuerpo.angle);
      if (escala !== 1) ctx.scale(escala, escala);
      ctx.drawImage(sp.s, sp.x, sp.y, sp.w, sp.h);
      ctx.restore();
      ctx.save();
      ctx.translate(p.x, p.y + dy);
      aplastar();
      ctx.rotate(cuerpo.angle);
      if (escala !== 1) ctx.scale(escala, escala);
      ctx.drawImage(sp.c, sp.x, sp.y, sp.w, sp.h);
      ctx.restore();
    }

    // Un golpe de la bola: se aplasta un momento hacia donde ha chocado (y, si es fuerte, una onda).
    golpe(x, y, v) {
      const b = this.fisica.bola.position;
      this.golpeBola = { t0: performance.now(), ang: Math.atan2(y - b.y, x - b.x), s: Math.min(0.2, v * 0.016) };
      if (this.ef && v > 9) this.ef.lanzar("onda", x, y, { color: "#b9a58c", tam: 6, hasta: 34, alfa: 0.55, grosor: 4 });
    }
    _aplastar() {
      const g = this.golpeBola;
      if (!g || !this.vivo) return null;
      const e = (performance.now() - g.t0) / 1000;
      return e > 0.3 ? null : { ang: g.ang, s: g.s * Math.exp(-e * 12) * Math.cos(e * 32) };
    }

    // La papelera se tambalea al entrar la bola y da saltitos al ganar (solo el dibujo: la física no se mueve).
    papeleraGolpe() { this.animPapelera = { t0: performance.now(), tipo: "golpe" }; }
    saltoPapelera() { this.animPapelera = { t0: performance.now(), tipo: "salto" }; }
    _moverPapelera(ctx) {
      const a = this.animPapelera, p = this.fisica.papelera;
      if (!a || !p || !this.vivo) return;
      const e = (performance.now() - a.t0) / 1000;
      if (e > 1.6) return;
      let rot = 0, sy = 1, dy = 0;
      if (a.tipo === "golpe") { const k = Math.exp(-e * 5); rot = 0.06 * k * Math.sin(e * 24); sy = 1 - 0.06 * k * Math.cos(e * 20); }
      else { const k = Math.exp(-e * 2.2), sal = Math.abs(Math.sin(e * 7.5)); dy = -sal * 34 * k; sy = 1 + (sal - 0.5) * 0.12 * k; }
      ctx.translate(p.x, p.y + dy); ctx.rotate(rot); ctx.scale(2 - sy, sy); ctx.translate(-p.x, -p.y);
    }

    // ---------------------------------------------------------------- papelera

    _papelera(ctx, t) { ctx.save(); this._moverPapelera(ctx); this._papeleraDibujo(ctx, t); ctx.restore(); }
    _papeleraDibujo(ctx, t) {
      const f = this.fisica, p = f.papelera;
      if (!p) return;
      const { x, y, ancho: w, alto: h, abertura: ab } = p;
      const pts = [{ x: x - w / 2, y }, { x: x + w / 2, y }, { x: x + w / 2 + ab, y: y - h }, { x: x - w / 2 - ab, y: y - h }];
      const conSprite = SP() && SP().imagen("objects/papelera.png") && SP().imagen("objects/papelera-fondo.png");
      const feliz = this.juego.partida.estado === "ganado" || performance.now() < (this.alegreHasta || 0);
      // Papelera viajera: su camino, con flechitas en los extremos, para ver hasta dónde va.
      if (p.mueve) {
        const a = p.x0 - 20, b = p.x0 + p.mueve.dx + 20, yv = y + 4;
        ctx.save();
        ctx.strokeStyle = this.papel.lineas ? "rgba(74, 64, 54, 0.35)" : "rgba(236, 230, 247, 0.45)";
        ctx.lineWidth = 5; ctx.lineCap = "round"; ctx.setLineDash([14, 12]);
        ctx.beginPath(); ctx.moveTo(a, yv - 10); ctx.lineTo(b, yv - 10); ctx.stroke();
        ctx.setLineDash([]);
        for (const [xx, s] of [[a, -1], [b, 1]]) {
          ctx.beginPath(); ctx.moveTo(xx - 12 * s, yv - 22); ctx.lineTo(xx, yv - 10); ctx.lineTo(xx - 12 * s, yv + 2); ctx.stroke();
        }
        ctx.restore();
      }
      if (conSprite) SP().en(ctx, "objects/papelera.png", x, y);     // (con sprite: el frente de tiras, delante de la bola)
      else {
      ctx.save();
      ctx.translate(7, 9); ctx.fillStyle = SOMBRA; camino(ctx, pts); ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.globalAlpha = 0.88;
      ctx.fillStyle = "#dce6ef";
      camino(ctx, pts); ctx.fill();
      ctx.restore();
      // rejilla
      ctx.save();
      camino(ctx, pts); ctx.clip();
      ctx.strokeStyle = "rgba(110, 140, 170, 0.55)";
      ctx.lineWidth = 2.5;
      for (let i = 1; i < 9; i++) {
        const u = i / 9;
        ctx.beginPath();
        ctx.moveTo(x - w / 2 + w * u, y);
        ctx.lineTo(x - w / 2 - ab + (w + 2 * ab) * u, y - h);
        ctx.stroke();
      }
      ctx.restore();
      const tinta = this.papel.tinta;
      cera(ctx, pts, { color: tinta, ancho: 4, cerrado: true, semilla: 501 });
      // borde
      cera(ctx, [{ x: x - w / 2 - ab - 8, y: y - h }, { x: x + w / 2 + ab + 8, y: y - h }], { color: "#7d93a8", ancho: 14, semilla: 502, pasadas: 2 });
      cera(ctx, [{ x: x - w / 2 - ab - 8, y: y - h - 7 }, { x: x + w / 2 + ab + 8, y: y - h - 7 }], { color: tinta, ancho: 2.5, semilla: 503, pasadas: 1 });
      }
      // cara
      const fx = x, fy = y - h * 0.45;
      const b = f.bola.position;
      const mira = Math.hypot(b.x - fx, b.y - fy) || 1;
      const px = ((b.x - fx) / mira) * 4, py = ((b.y - fy) / mira) * 4;
      ctx.save();
      ctx.lineCap = "round";
      ctx.strokeStyle = TINTA;
      ctx.lineWidth = 4;
      if (feliz) {
        for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(fx + s * 26, fy - 8, 10, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
        ctx.fillStyle = "#c0504d";
        ctx.beginPath(); ctx.arc(fx, fy + 14, 18, 0, Math.PI); ctx.closePath(); ctx.fill(); ctx.stroke();
      } else {
        const parpadeo = (t / 1000) % 4 < 0.12;
        for (const s of [-1, 1]) {
          ctx.fillStyle = "#ffffff";
          ctx.beginPath(); ctx.ellipse(fx + s * 26, fy - 12, 11, parpadeo ? 2 : 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          if (!parpadeo) { ctx.fillStyle = TINTA; ctx.beginPath(); ctx.arc(fx + s * 26 + px, fy - 12 + py, 5, 0, Math.PI * 2); ctx.fill(); }
        }
        ctx.beginPath(); ctx.arc(fx, fy + 6, 16, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
      }
      ctx.fillStyle = "rgba(240, 120, 130, 0.35)";
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(fx + s * 46, fy + 8, 9, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    }

    // El fondo de la papelera por dentro (con sprites): va detrás de la bola.
    _papeleraFondo(ctx) {
      const p = this.fisica.papelera;
      if (!(p && SP() && SP().imagen("objects/papelera.png"))) return;
      ctx.save(); this._moverPapelera(ctx); SP().en(ctx, "objects/papelera-fondo.png", p.x, p.y); ctx.restore();
    }

    // ---------------------------------------------------------------- ayuda (trazo fantasma + lápiz)

    // Dos clases de ayuda:
    //   - la del nivel (nivel.ayuda): se ve al empezar, hasta que se dibuja algo;
    //   - la progresiva (partida.trazosAyuda): una solución entera, cuando el jugador se atasca.
    _ayuda(ctx, t) {
      const { partida, fisica, dibujo } = this.juego;
      if (partida.estado === "ganado") return;
      let trazos = partida.trazosAyuda;
      if (!trazos && partida.nivel.ayuda && !fisica.dibujos.length && partida.estado === "preparando" && !dibujo.activos().length) {
        trazos = [partida.nivel.ayuda];
      }
      if (!trazos) return;
      ctx.save();
      ctx.setLineDash([16, 14]);
      ctx.lineDashOffset = -t / 40;
      ctx.strokeStyle = "rgba(46, 134, 171, 0.45)";
      ctx.lineWidth = 6;
      ctx.lineCap = "round";
      for (const tr of trazos) { camino(ctx, tr, false); ctx.stroke(); }
      // dónde clavar (si la solución usa chinchetas)
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = 4;
      ctx.strokeStyle = "rgba(228, 87, 46, 0.8)";
      for (const p of partida.chinchetasAyuda || []) {
        ctx.beginPath(); ctx.arc(p.x, p.y, 14 + 3 * Math.sin(t / 200), 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();
      // un lápiz que recorre los trazos, uno detrás de otro
      const total = trazos.reduce((s, tr) => s + tr.length - 1, 0);
      const u = (t / (1400 + 500 * trazos.length)) % 1.3;
      if (u > 1 || !total) return;
      let k = u * total;
      for (const tr of trazos) {
        const L = tr.length - 1;
        if (k > L) { k -= L; continue; }
        const i = Math.min(L - 1, Math.floor(k)), f = k - i;
        lapiz(ctx, tr[i].x + (tr[i + 1].x - tr[i].x) * f, tr[i].y + (tr[i + 1].y - tr[i].y) * f);
        break;
      }
    }

    // ---------------------------------------------------------------- elementos (trampolín, cinta…)

    _elementos(ctx, t) {
      const f = this.fisica, tinta = this.papel.tinta;
      for (const el of f.elementos) {
        const d = el.d;
        ctx.save();
        if (el.tipo === "muelle") {
          // Cara roja sobre un muelle en zigzag; se aplasta un momento al lanzar algo.
          const k = Math.max(0, 1 - (f.tiempo - el.ultimo) / 0.25);
          const aplastado = el.ultimo >= 0 ? 5 * k * Math.cos((1 - k) * 12) : 0;
          ctx.translate(d.x, d.y); ctx.rotate(el.angulo);
          const w = el.ancho;
          if (SP() && SP().imagen("machines/muelle-tapa.png")) {    // (con sprites: base, resortes que se aplastan y tapa)
            ctx.scale(w / 150, 1);
            SP().en(ctx, "machines/muelle-base.png", 0, 0);
            ctx.save(); ctx.translate(0, 15); ctx.scale(1, (11 - aplastado) / 11); SP().en(ctx, "machines/muelle-resortes.png", 0, -15); ctx.restore();
            SP().en(ctx, "machines/muelle-tapa.png", 0, aplastado);
            ctx.restore();
            continue;
          }
          ctx.fillStyle = "#8d99a6"; ctx.strokeStyle = tinta; ctx.lineWidth = 3;
          ctx.fillRect(-w / 2, 15, w, 7); ctx.strokeRect(-w / 2, 15, w, 7);
          ctx.strokeStyle = "#5d6b78"; ctx.lineWidth = 3.5; ctx.lineJoin = "round";
          for (const s of [-0.3, 0.3]) {
            ctx.beginPath();
            for (let i = 0; i <= 6; i++) ctx.lineTo(w * s + (i % 2 ? 9 : -9), 15 - (i / 6) * (11 - aplastado));
            ctx.stroke();
          }
          ctx.fillStyle = "#e4572e"; ctx.strokeStyle = tinta; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.roundRect(-w / 2 - 4, aplastado - 2, w + 8, 8, 4); ctx.fill(); ctx.stroke();
        } else if (el.tipo === "cinta") {
          // Cinta con rodillos y flechas que avanzan.
          const w = el.ancho, x0 = d.x - w / 2, y0 = d.y;
          const tramo = SP() && SP().imagen("machines/extremos/cinta-izq.png") && SP().patron(ctx, "textures/cinta.png");
          if (tramo) {      // (con sprites: sus dos extremos y el tramo que se repite, con su sombra)
            ctx.fillStyle = this.papel.sombra; ctx.beginPath(); ctx.roundRect(x0 + 7, y0 + 9, w, 26, 13); ctx.fill();
            ctx.save(); ctx.translate(0, y0); ctx.fillStyle = tramo; ctx.fillRect(x0 + 26, 0, w - 52, 26); ctx.restore();
            SP().en(ctx, "machines/extremos/cinta-izq.png", x0, y0);
            SP().en(ctx, "machines/extremos/cinta-der.png", x0 + w, y0);
          } else {
            ctx.fillStyle = "#6f7782"; ctx.strokeStyle = tinta; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.roundRect(x0, y0, w, 26, 13); ctx.fill(); ctx.stroke();
          }
          const paso = 46, despl = ((f.tiempo * 60 * el.velocidad) % paso + paso) % paso;
          ctx.save();
          ctx.beginPath(); ctx.roundRect(x0 + 6, y0 + 3, w - 12, 20, 10); ctx.clip();
          ctx.strokeStyle = "#ffd65a"; ctx.lineWidth = 4; ctx.lineCap = "round";
          const dir = Math.sign(el.velocidad) || 1;
          for (let x = x0 - paso + despl; x < x0 + w + paso; x += paso) {
            ctx.beginPath(); ctx.moveTo(x - 6 * dir, y0 + 7); ctx.lineTo(x + 4 * dir, y0 + 13); ctx.lineTo(x - 6 * dir, y0 + 19); ctx.stroke();
          }
          ctx.restore();
          ctx.fillStyle = "#c9ced6"; ctx.strokeStyle = tinta; ctx.lineWidth = 3;
          for (const x of [x0 + 13, x0 + w - 13]) {
            const a = f.tiempo * el.velocidad * 0.15 * 60 / 8;
            if (tramo) { ctx.save(); ctx.translate(x, y0 + 13); ctx.rotate(a); SP().en(ctx, "machines/rodillo.png", 0, 0); ctx.restore(); continue; }
            ctx.beginPath(); ctx.arc(x, y0 + 13, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(x, y0 + 13); ctx.lineTo(x + 7 * Math.cos(a), y0 + 13 + 7 * Math.sin(a)); ctx.stroke();
          }
        } else if (el.tipo === "ventilador") {
          ctx.translate(d.x, d.y); ctx.rotate(el.angulo);
          const w = el.ancho;
          // el aire: rayitas que salen hacia delante
          if (el.encendido) {
            ctx.save();
            ctx.strokeStyle = this.papel.lineas ? "rgba(46, 134, 171, 0.35)" : "rgba(200, 225, 255, 0.35)";
            ctx.lineWidth = 3; ctx.lineCap = "round";
            const n = Math.max(3, Math.round(w / 60));
            for (let i = 0; i < n; i++) {
              const x = -w / 2 + ((i + 0.5) / n) * w;
              for (let j = 0; j < 4; j++) {
                const u = ((t / 1000) * 0.9 + j / 4 + hash(i, 3) * 0.25) % 1;
                const y = -u * el.alcance, l = 30 + 20 * (1 - u);
                ctx.globalAlpha = (1 - u) * 0.9;
                ctx.beginPath(); ctx.moveTo(x + Math.sin(u * 9 + i) * 6, y); ctx.lineTo(x + Math.sin(u * 9 + i + 1) * 6, y - l); ctx.stroke();
              }
            }
            ctx.restore();
          }
          const color = el.encendido ? "#9fc6d8" : "#a7adb5";
          const tramo = SP() && SP().imagen("machines/extremos/ventilador-izq.png") && SP().patron(ctx, "textures/ventilador.png", color);
          if (tramo) {      // (con sprites: la caja por trozos, teñida, con su sombra; y las hélices que giran)
            const c = Math.cos(-el.angulo), s = Math.sin(-el.angulo);
            ctx.fillStyle = this.papel.sombra; ctx.beginPath(); ctx.roundRect(-w / 2 + 7 * c - 9 * s, 7 * s + 9 * c, w, 46, 10); ctx.fill();
            ctx.save(); ctx.translate(-w / 2, 0); ctx.fillStyle = tramo; ctx.fillRect(12, 0, w - 24, 46); ctx.restore();
            SP().en(ctx, "machines/extremos/ventilador-izq.png", -w / 2, 0, { color });
            SP().en(ctx, "machines/extremos/ventilador-der.png", w / 2, 0, { color });
            const giro = el.encendido ? t / 60 : 0;
            for (const cx of w > 200 ? [-w / 4, w / 4] : [0]) { ctx.save(); ctx.translate(cx, 23); ctx.rotate(giro); SP().en(ctx, "machines/helice.png", 0, 0); ctx.restore(); }
            ctx.restore();
            continue;
          }
          ctx.fillStyle = color; ctx.strokeStyle = tinta; ctx.lineWidth = 3.5;
          ctx.beginPath(); ctx.roundRect(-w / 2, 0, w, 46, 10); ctx.fill(); ctx.stroke();
          // rejilla y hélices (giran si está encendido)
          ctx.strokeStyle = "rgba(60, 60, 70, 0.45)"; ctx.lineWidth = 2;
          for (let x = -w / 2 + 14; x < w / 2 - 8; x += 14) { ctx.beginPath(); ctx.moveTo(x, 6); ctx.lineTo(x, 40); ctx.stroke(); }
          const giro = el.encendido ? t / 60 : 0;
          ctx.fillStyle = "#f2f4f7"; ctx.strokeStyle = tinta; ctx.lineWidth = 2.5;
          for (const cx of w > 200 ? [-w / 4, w / 4] : [0]) {
            for (let k = 0; k < 3; k++) {
              const a = giro + (k * Math.PI * 2) / 3;
              ctx.beginPath(); ctx.ellipse(cx + Math.cos(a) * 9, 23 + Math.sin(a) * 9, 10, 5, a, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            }
            ctx.fillStyle = tinta; ctx.beginPath(); ctx.arc(cx, 23, 4, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = "#f2f4f7";
          }
        } else if (el.tipo === "boton") {
          // Un "cable" de puntitos hasta lo que activa, para que se entienda qué hace.
          const obj = f.elementos.find((o) => o.id === el.activa);
          if (obj) {
            const q = obj.cuerpo.position;
            ctx.save();
            ctx.setLineDash([3, 12]); ctx.lineCap = "round"; ctx.lineWidth = 5;
            ctx.strokeStyle = el.pulsado ? "rgba(59, 178, 115, 0.55)" : "rgba(228, 87, 46, 0.4)";
            ctx.lineDashOffset = -t / 60;
            ctx.beginPath(); ctx.moveTo(d.x, d.y - 8);
            ctx.quadraticCurveTo((d.x + q.x) / 2, Math.min(d.y, q.y) - 120, q.x, q.y);
            ctx.stroke();
            ctx.restore();
          }
          const w = el.ancho, alto = el.pulsado ? 5 : 12;
          if (SP() && SP().imagen("machines/boton-tapa.png")) {    // (con sprites: la base y la tapa, que se hunde)
            ctx.translate(d.x, d.y); ctx.scale(w / 120, 1);
            SP().en(ctx, "machines/boton-base.png", 0, 0);
            ctx.translate(0, -4); ctx.scale(1, alto / 12);
            SP().en(ctx, "machines/boton-tapa.png", 0, 4, { color: el.pulsado ? "#3bb273" : "#e4572e" });
            ctx.restore();
            continue;
          }
          ctx.fillStyle = "#8d99a6"; ctx.strokeStyle = tinta; ctx.lineWidth = 3;
          ctx.fillRect(d.x - w / 2 - 6, d.y - 4, w + 12, 4);
          ctx.fillStyle = el.pulsado ? "#3bb273" : "#e4572e";
          ctx.beginPath(); ctx.roundRect(d.x - w / 2, d.y - 4 - alto, w, alto, 5); ctx.fill(); ctx.stroke();
        } else if (el.tipo === "compuerta") {
          const p = el.cuerpo.position;
          const ps = el.puntos.map((q) => ({ x: q.x + p.x, y: q.y + p.y }));
          ctx.fillStyle = (SP() && SP().patron(ctx, "textures/cartulina.png", "#c98b4f")) || "#c98b4f";
          camino(ctx, ps); ctx.fill();
          ctx.save(); camino(ctx, ps); ctx.clip();
          ctx.strokeStyle = "rgba(255, 214, 90, 0.85)"; ctx.lineWidth = 9;
          for (let y = Math.min(...ps.map((q) => q.y)) - 40; y < Math.max(...ps.map((q) => q.y)) + 40; y += 34) {
            ctx.beginPath(); ctx.moveTo(p.x - 60, y + 30); ctx.lineTo(p.x + 60, y - 30); ctx.stroke();
          }
          ctx.restore();
          cera(ctx, ps, { color: tinta, ancho: 3.5, cerrado: true, semilla: 71 });
        }
        ctx.restore();
      }
    }

    // Chinchetas: el punto fijo del papel, con su sombrita.
    _chinchetas(ctx) {
      for (const ch of this.fisica.chinchetas) {
        if (SP() && SP().en(ctx, "objects/chincheta.png", ch.x, ch.y)) continue;
        ctx.save();
        ctx.fillStyle = "rgba(60, 40, 20, 0.25)";
        ctx.beginPath(); ctx.ellipse(ch.x + 5, ch.y + 7, 11, 9, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#e4572e";
        ctx.strokeStyle = TINTA; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(ch.x, ch.y, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "rgba(255, 255, 255, 0.75)";
        ctx.beginPath(); ctx.arc(ch.x - 4, ch.y - 4, 3.5, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }

    // Mantener pulsado para borrar: un círculo que se va completando.
    _borrando(ctx) {
      if (!this.entrada) return;
      for (const b of this.entrada.progresoBorrado()) {
        ctx.save();
        ctx.lineCap = "round";
        ctx.strokeStyle = "rgba(74, 64, 54, 0.2)";
        ctx.lineWidth = 9;
        ctx.beginPath(); ctx.arc(b.x, b.y, 38, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = "#c0392b";
        ctx.lineWidth = 7;
        ctx.beginPath(); ctx.arc(b.x, b.y, 38, -Math.PI / 2, -Math.PI / 2 + b.u * Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
    }

    // ---------------------------------------------------------------- partículas y textos

    polvo(x, y, color, n = 10, fuerza = 1) {
      if (this.ef) { this.ef.lanzar("polvo", x, y, { color, n, fuerza, escala: 0.8 }); return; }
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, v = (20 + Math.random() * 90) * fuerza;
        this.particulas.push({ tipo: "polvo", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vida: 0, max: 0.4 + Math.random() * 0.4, tam: 2 + Math.random() * 4, color });
      }
    }

    // Fiesta (ganar, canasta): confeti de papel de los colores de las ceras, purpurina y un destello,
    // y la papelera da saltitos.
    confeti(x, y, n = 80) {
      const colores = C.dibujo.colores.concat(["#ffd65a", "#ffffff"]);
      this.saltoPapelera();
      if (this.ef) {
        this.ef.lanzar("confeti", x, y, { n, colores, fuerza: 1.15, papel: true });
        this.ef.lanzar("purpurina", x, y, { n: Math.round(n * 0.8), fuerza: 1.1 });
        this.ef.lanzar("destello", x, y - 20, { tam: 50 });
        return;
      }
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2, v = 400 + Math.random() * 700;
        this.particulas.push({ tipo: Math.random() < 0.25 ? "estrella" : "confeti", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
          vida: 0, max: 1.6 + Math.random() * 1.2, tam: 8 + Math.random() * 10, color: colores[i % colores.length], ang: Math.random() * 6, va: (Math.random() - 0.5) * 12 });
      }
    }

    texto(texto, x, y, color = TINTA) { this.textos.push({ texto, x, y, color, vida: 0, max: 1.4 }); }

    _particulas(ctx, dt) {
      const s = dt / 1000;
      if (this.ef) this.ef.dibujar(ctx);
      this.particulas = this.particulas.filter((p) => (p.vida += s) < p.max);
      for (const p of this.particulas) {
        const t = p.vida / p.max;
        if (p.tipo === "polvo") {
          p.x += p.vx * s; p.y += p.vy * s; p.vx *= 0.92; p.vy *= 0.92;
          ctx.globalAlpha = (1 - t) * 0.8;
          ctx.fillStyle = p.color;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.tam * (1 + t), 0, Math.PI * 2); ctx.fill();
        } else {
          p.vy += 900 * s; p.vx *= 0.99; p.vy *= 0.985; p.x += p.vx * s; p.y += p.vy * s; p.ang += p.va * s;
          ctx.globalAlpha = Math.min(1, (1 - t) * 3);
          ctx.fillStyle = p.color;
          ctx.save();
          ctx.translate(p.x, p.y); ctx.rotate(p.ang);
          if (p.tipo === "estrella") estrella(ctx, 0, 0, p.tam, p.color);
          else { ctx.scale(1, Math.cos(p.ang * 2)); ctx.fillRect(-p.tam / 2, -p.tam / 3, p.tam, p.tam * 0.66); }
          ctx.restore();
        }
      }
      ctx.globalAlpha = 1;
      this.textos = this.textos.filter((x) => (x.vida += s) < x.max);
      for (const x of this.textos) {
        const t = x.vida / x.max;
        ctx.save();
        ctx.globalAlpha = Math.min(1, (1 - t) * 2.5);
        ctx.font = `bold 56px ${LETRA}`;
        ctx.textAlign = "center";
        ctx.fillStyle = x.color;
        ctx.fillText(x.texto, x.x, x.y - t * 60);
        ctx.restore();
      }
    }

    // ---------------------------------------------------------------- fotograma

    frame(t, dt) {
      const ctx = this.ctx;
      const { fisica, partida, dibujo } = this.juego;
      // (si han llegado sprites desde la última vez: el fondo y la bola se vuelven a pintar con ellos)
      const nSprites = SP() ? SP().cuantas() : 0;
      if (nSprites !== this._nSprites) { this._nSprites = nSprites; this.fondo = null; fisica.bola.plugin.pb.sprite = null; }
      if (!this.fondo) this._pintarFondo();
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (this.vista) { const R = this._rect(); ctx.beginPath(); ctx.rect(R.x, R.y, R.w, R.h); ctx.clip(); }
      ctx.drawImage(this.fondo, 0, 0);
      if (this.ef) this.ef.actualizar(dt / 1000);
      if (this.escenario) {                  // los decorados vivos, entre el papel y el escenario
        this._transformarMundo(ctx); this._decoradosVivos(ctx, t, false);
        ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(this.escenario, 0, 0);
      }
      this._transformarMundo(ctx);
      if (this.vivos.length) this._decoradosVivos(ctx, t, true);

      this._ayuda(ctx, t);
      this._elementos(ctx, t);

      const ahora = fisica.tiempo;
      for (const o of fisica.objetos) {
        this._ponerSprite(ctx, o, this._spriteDe(o));
        const pv = o.plugin.pb.pivote;
        if (pv) {
          const c = Math.cos(o.angle), s = Math.sin(o.angle);
          const x = o.position.x + pv.x * c - pv.y * s, y = o.position.y + pv.x * s + pv.y * c;
          if (SP() && SP().en(ctx, "objects/eje.png", x, y)) continue;
          ctx.fillStyle = "#9aa4ad"; ctx.strokeStyle = TINTA; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(x - 5, y); ctx.lineTo(x + 5, y); ctx.stroke();
        }
      }
      for (const d of fisica.dibujos) {
        const pb = d.plugin.pb;
        // "Cobra vida": un pequeño salto al materializarse.
        const edad = pb.nacidoMs ? (performance.now() - pb.nacidoMs) / 1000 : 1;
        const escala = edad < 0.3 ? 1 + 0.1 * Math.sin((edad / 0.3) * Math.PI) : 1;
        this._ponerSprite(ctx, d, this._spriteDe(d), escala);
      }
      this._chinchetas(ctx);

      // La bola respira un poco mientras espera.
      const espera = !partida.corriendo() ? Math.sin(t / 380) * 2.5 - 2.5 : 0;
      // la estela de la bola cuando va deprisa (debajo de todo lo demás)
      const bola = fisica.bola;
      if (this.ef) {
        const v = Math.hypot(bola.velocity.x, bola.velocity.y);
        if (v > 9 && partida.corriendo()) this.ef.seguir("estela", "estela", bola.position.x, bola.position.y, { color: "#9fb3c8", tam: 22, alfa: 0.32 * Math.min(1, (v - 9) / 8), capa: "debajo" });
        this.ef.dibujar(ctx, "debajo");
      }
      this._papeleraFondo(ctx);
      this._ponerSprite(ctx, bola, this._spriteDe(bola), 1, espera, this._aplastar());

      this._papelera(ctx, t);

      dibujo.activos().forEach((tr, i) => {
        cera(ctx, tr.puntos.length > 1 ? tr.puntos : [tr.puntos[0], { x: tr.puntos[0].x + 0.1, y: tr.puntos[0].y }],
          { color: tr.color, ancho: C.dibujo.grosor, semilla: 1 });
        const u = tr.puntos[tr.puntos.length - 1];
        // virutas de cera mientras la punta se mueve
        const ant = this._puntas[i];
        if (this.ef && !tr.bloqueado && ant && Math.hypot(u.x - ant.x, u.y - ant.y) > 2) this.ef.seguir("viruta" + i, "virutas", u.x, u.y, { color: tr.color, ritmo: 14 });
        this._puntas[i] = { x: u.x, y: u.y };
        if (!tr.bloqueado) ceraPersonaje(ctx, u.x, u.y, tr.color, t);
        if (tr.bloqueado) {
          ctx.save(); ctx.strokeStyle = "#c0392b"; ctx.lineWidth = 4; ctx.lineCap = "round";
          ctx.beginPath(); ctx.moveTo(u.x - 9, u.y - 9); ctx.lineTo(u.x + 9, u.y + 9); ctx.moveTo(u.x + 9, u.y - 9); ctx.lineTo(u.x - 9, u.y + 9); ctx.stroke();
          ctx.restore();
        }
      });

      this._borrando(ctx);
      this._particulas(ctx, dt);
      this._pasarPagina(ctx);
      ctx.restore();
      this._dibujado = true;
      void ahora;
    }
  }

  function estrella(ctx, x, y, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r;
      ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath(); ctx.fill();
  }

  // Personaje-cera: una cera con cara que va dibujando el trazo (la punta está en x, y).
  function ceraPersonaje(ctx, x, y, color, t) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(0.75 + Math.sin(t / 140) * 0.06);
    ctx.scale(1.35, 1.35);
    ctx.lineJoin = "round";
    ctx.strokeStyle = TINTA; ctx.lineWidth = 3;
    if (SP() && SP().imagen("characters/cera.png")) {     // (con sprites: la cera teñida y su envoltorio; las rayas y la cara, aquí)
      SP().en(ctx, "characters/cera.png", 0, 0, { color });
      SP().en(ctx, "characters/cera-papel.png", 0, 0);
    } else {
    // punta
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(11, -20); ctx.lineTo(-11, -20); ctx.closePath(); ctx.fill(); ctx.stroke();
    // cuerpo y envoltorio de papel
    ctx.beginPath(); ctx.roundRect(-13, -92, 26, 74, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
    ctx.beginPath(); ctx.rect(-13, -74, 26, 36); ctx.fill(); ctx.stroke();
    }
    ctx.strokeStyle = color; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-9, -68); ctx.lineTo(9, -68); ctx.moveTo(-9, -44); ctx.lineTo(9, -44); ctx.stroke();
    // cara (mira hacia la punta)
    ctx.fillStyle = TINTA;
    const parpadeo = (t / 1000) % 3 < 0.1;
    for (const s of [-1, 1]) {
      if (parpadeo) { ctx.fillRect(s * 5 - 3, -59, 6, 2); continue; }
      ctx.beginPath(); ctx.arc(s * 5, -58, 2.6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = TINTA; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, -53, 4, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    ctx.restore();
  }

  function lapiz(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.7);
    if (SP() && SP().en(ctx, "characters/lapiz.png", 0, 0)) { ctx.restore(); return; }
    ctx.lineJoin = "round";
    ctx.strokeStyle = TINTA; ctx.lineWidth = 3;
    ctx.fillStyle = "#f6d38a"; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(10, -22); ctx.lineTo(-10, -22); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = TINTA; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(4, -8); ctx.lineTo(-4, -8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#f2b134"; ctx.fillRect(-10, -92, 20, 70); ctx.strokeRect(-10, -92, 20, 70);
    ctx.fillStyle = "#e88a9a"; ctx.fillRect(-10, -112, 20, 20); ctx.strokeRect(-10, -112, 20, 20);
    ctx.restore();
  }

  raiz.PBRender = { Renderizador, cera, LETRA, PAPELES };
})(typeof self !== "undefined" ? self : this);
