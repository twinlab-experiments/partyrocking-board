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

  const DECORADOS = { sol, nube, hierba, flecha };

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

  function formaObjeto(g, pb) {
    if (pb.forma === "circulo") {
      const ps = Array.from({ length: 25 }, (_, i) => ({ x: pb.centro.x + pb.radio * Math.cos((i / 24) * 6.283), y: pb.centro.y + pb.radio * Math.sin((i / 24) * 6.283) }));
      g.fillStyle = pb.color || "#c9b8a6";
      camino(g, ps); g.fill();
      rayado(g, ps, { color: TINTA, separacion: 10, alfa: 0.25 });
      cera(g, ps, { color: TINTA, ancho: 3.5, cerrado: true });
      return;
    }
    g.fillStyle = pb.color || "#e0b27a";
    camino(g, pb.puntos); g.fill();
    // vetas de madera, a lo largo del lado más largo
    let largo = 0, angulo = 0;
    pb.puntos.forEach((a, i) => {
      const b = pb.puntos[(i + 1) % pb.puntos.length], l = Math.hypot(b.x - a.x, b.y - a.y);
      if (l > largo) { largo = l; angulo = Math.atan2(b.y - a.y, b.x - a.x); }
    });
    rayado(g, pb.puntos, { color: mezclar(pb.color || "#e0b27a", "#6b4a2a", 0.5), separacion: 7, angulo, ancho: 1.5, alfa: 0.5, semilla: 8 });
    cera(g, pb.puntos, { color: TINTA, ancho: 3.5, cerrado: true, semilla: 9 });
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

  class Renderizador {
    constructor(canvas, juego) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.juego = juego;               // {fisica, partida, dibujo}
      this.particulas = [];
      this.textos = [];
      this.fondo = null;
      this.redimensionar();
    }

    get fisica() { return this.juego.fisica; }

    redimensionar() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const W = window.innerWidth, H = window.innerHeight;
      this.canvas.width = Math.round(W * dpr);
      this.canvas.height = Math.round(H * dpr);
      this.canvas.style.width = W + "px";
      this.canvas.style.height = H + "px";
      const { ancho, alto } = C.mundo;
      this.dpr = dpr;
      this.escala = Math.min(W / ancho, H / alto);
      this.ox = (W - ancho * this.escala) / 2;
      this.oy = (H - alto * this.escala) / 2;
      this.k = dpr * this.escala;       // píxeles reales por unidad del mundo
      this.fondo = null;                // se repinta
      for (const c of this.fisica.dinamicos()) if (c.plugin.pb) c.plugin.pb.sprite = null;
      this.spriteBola = null;
    }

    pantallaAMundo(x, y) { return { x: (x - this.ox) / this.escala, y: (y - this.oy) / this.escala }; }
    mundoAPantalla(x, y) { return { x: x * this.escala + this.ox, y: y * this.escala + this.oy }; }

    nivelCargado() { this.fondo = null; this.particulas = []; this.textos = []; }

    _transformarMundo(ctx) { ctx.setTransform(this.k, 0, 0, this.k, this.ox * this.dpr, this.oy * this.dpr); }

    // ---------------------------------------------------------------- fondo (papel + escenario)

    _pintarFondo() {
      const nivel = this.juego.partida.nivel;
      const W = this.canvas.width, H = this.canvas.height;
      const fondo = lienzo(W, H);
      const g = fondo.getContext("2d");

      // Papel: color, rayas de cuaderno, grano y viñeta.
      g.fillStyle = nivel.color || "#fbf3df";
      g.fillRect(0, 0, W, H);
      this._transformarMundo(g);
      const { ancho, alto } = C.mundo;
      const ext = 2000;
      g.strokeStyle = "rgba(120, 160, 210, 0.28)";
      g.lineWidth = 2;
      for (let y = -ext + 18; y < alto + ext; y += 54) { g.beginPath(); g.moveTo(-ext, y); g.lineTo(ancho + ext, y); g.stroke(); }
      g.strokeStyle = "rgba(230, 110, 110, 0.3)";
      g.beginPath(); g.moveTo(64, -ext); g.lineTo(64, alto + ext); g.stroke();
      g.setTransform(1, 0, 0, 1, 0, 0);
      const r = azar(7);
      for (let i = 0; i < (W * H) / 1400; i++) {
        g.fillStyle = `rgba(120, 90, 50, ${r() * 0.08})`;
        g.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 2);
      }
      const vin = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75);
      vin.addColorStop(0, "rgba(0,0,0,0)");
      vin.addColorStop(1, "rgba(90, 60, 20, 0.18)");
      g.fillStyle = vin;
      g.fillRect(0, 0, W, H);

      // Escenario en su propia capa (con grano de cera) y encima del papel.
      const capa = lienzo(W, H);
      const e = capa.getContext("2d");
      this._transformarMundo(e);
      for (const d of nivel.decoracion || []) if (d.tipo !== "hierba" && DECORADOS[d.tipo]) DECORADOS[d.tipo](e, d);
      (nivel.solidos || []).forEach((s, i) => {
        e.save();
        e.translate(7, 9);
        e.fillStyle = SOMBRA;
        camino(e, s.puntos); e.fill();
        e.restore();
        e.fillStyle = s.color || "#cfd8c0";
        camino(e, s.puntos); e.fill();
        rayado(e, s.puntos, { color: mezclar(s.color || "#cfd8c0", "#3a2f25", 0.35), separacion: 13, alfa: 0.35, semilla: i + 1 });
        cera(e, s.puntos, { color: TINTA, ancho: 4, cerrado: true, semilla: i + 40 });
      });
      for (const d of nivel.decoracion || []) if (d.tipo === "hierba") hierba(e, d);
      aplicarGrano(e, W, H, 0.22);
      g.drawImage(capa, 0, 0);
      this.fondo = fondo;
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
      if (pb.tipo === "objeto") return this._sprite(pb, (g) => formaObjeto(g, pb), pb.puntos, pb.radio);
      if (pb.tipo === "bola") return this._sprite(pb, (g) => formaBola(g, pb.radio), null, pb.radio);
      return null;
    }

    _ponerSprite(ctx, cuerpo, sp, escala = 1, dy = 0) {
      const p = cuerpo.position;
      ctx.save();
      ctx.translate(p.x + 6, p.y + 8 + dy);
      ctx.rotate(cuerpo.angle);
      if (escala !== 1) ctx.scale(escala, escala);
      ctx.drawImage(sp.s, sp.x, sp.y, sp.w, sp.h);
      ctx.restore();
      ctx.save();
      ctx.translate(p.x, p.y + dy);
      ctx.rotate(cuerpo.angle);
      if (escala !== 1) ctx.scale(escala, escala);
      ctx.drawImage(sp.c, sp.x, sp.y, sp.w, sp.h);
      ctx.restore();
    }

    // ---------------------------------------------------------------- papelera

    _papelera(ctx, t) {
      const f = this.fisica, p = f.papelera;
      if (!p) return;
      const { x, y, ancho: w, alto: h, abertura: ab } = p;
      const pts = [{ x: x - w / 2, y }, { x: x + w / 2, y }, { x: x + w / 2 + ab, y: y - h }, { x: x - w / 2 - ab, y: y - h }];
      const feliz = this.juego.partida.estado === "ganado";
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
      cera(ctx, pts, { color: TINTA, ancho: 4, cerrado: true, semilla: 501 });
      // borde
      cera(ctx, [{ x: x - w / 2 - ab - 8, y: y - h }, { x: x + w / 2 + ab + 8, y: y - h }], { color: "#7d93a8", ancho: 14, semilla: 502, pasadas: 2 });
      cera(ctx, [{ x: x - w / 2 - ab - 8, y: y - h - 7 }, { x: x + w / 2 + ab + 8, y: y - h - 7 }], { color: TINTA, ancho: 2.5, semilla: 503, pasadas: 1 });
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

    // ---------------------------------------------------------------- ayuda (trazo fantasma + lápiz)

    _ayuda(ctx, t) {
      const { partida, fisica } = this.juego;
      const ayuda = partida.nivel.ayuda;
      if (!ayuda || fisica.dibujos.length || partida.estado !== "preparando" || this.juego.dibujo.activos().length) return;
      ctx.save();
      ctx.setLineDash([16, 14]);
      ctx.lineDashOffset = -t / 40;
      ctx.strokeStyle = "rgba(74, 64, 54, 0.4)";
      ctx.lineWidth = 6;
      ctx.lineCap = "round";
      camino(ctx, ayuda, false); ctx.stroke();
      ctx.restore();
      // un lápiz que recorre el trazo
      const u = ((t / 2200) % 1.3) / 1.0;
      if (u > 1) return;
      const L = ayuda.length - 1, i = Math.min(L - 1, Math.floor(u * L)), f = u * L - i;
      const p = { x: ayuda[i].x + (ayuda[i + 1].x - ayuda[i].x) * f, y: ayuda[i].y + (ayuda[i + 1].y - ayuda[i].y) * f };
      lapiz(ctx, p.x, p.y);
    }

    // ---------------------------------------------------------------- partículas y textos

    polvo(x, y, color, n = 10, fuerza = 1) {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, v = (20 + Math.random() * 90) * fuerza;
        this.particulas.push({ tipo: "polvo", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vida: 0, max: 0.4 + Math.random() * 0.4, tam: 2 + Math.random() * 4, color });
      }
    }

    confeti(x, y, n = 80) {
      const colores = C.dibujo.colores.concat(["#ffd65a", "#ffffff"]);
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2, v = 400 + Math.random() * 700;
        this.particulas.push({ tipo: Math.random() < 0.25 ? "estrella" : "confeti", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
          vida: 0, max: 1.6 + Math.random() * 1.2, tam: 8 + Math.random() * 10, color: colores[i % colores.length], ang: Math.random() * 6, va: (Math.random() - 0.5) * 12 });
      }
    }

    texto(texto, x, y, color = TINTA) { this.textos.push({ texto, x, y, color, vida: 0, max: 1.4 }); }

    _particulas(ctx, dt) {
      const s = dt / 1000;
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
      if (!this.fondo) this._pintarFondo();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(this.fondo, 0, 0);
      this._transformarMundo(ctx);

      this._ayuda(ctx, t);

      const ahora = fisica.tiempo;
      for (const o of fisica.objetos) {
        this._ponerSprite(ctx, o, this._spriteDe(o));
        const pv = o.plugin.pb.pivote;
        if (pv) {
          const c = Math.cos(o.angle), s = Math.sin(o.angle);
          const x = o.position.x + pv.x * c - pv.y * s, y = o.position.y + pv.x * s + pv.y * c;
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

      // La bola respira un poco mientras espera.
      const espera = !partida.corriendo() ? Math.sin(t / 380) * 2.5 - 2.5 : 0;
      this._ponerSprite(ctx, fisica.bola, this._spriteDe(fisica.bola), 1, espera);

      this._papelera(ctx, t);

      for (const tr of dibujo.activos()) {
        cera(ctx, tr.puntos.length > 1 ? tr.puntos : [tr.puntos[0], { x: tr.puntos[0].x + 0.1, y: tr.puntos[0].y }],
          { color: tr.color, ancho: C.dibujo.grosor, semilla: 1 });
        const u = tr.puntos[tr.puntos.length - 1];
        if (tr.bloqueado) {
          ctx.save(); ctx.strokeStyle = "#c0392b"; ctx.lineWidth = 4; ctx.lineCap = "round";
          ctx.beginPath(); ctx.moveTo(u.x - 9, u.y - 9); ctx.lineTo(u.x + 9, u.y + 9); ctx.moveTo(u.x + 9, u.y - 9); ctx.lineTo(u.x - 9, u.y + 9); ctx.stroke();
          ctx.restore();
        }
      }

      this._particulas(ctx, dt);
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

  function lapiz(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.7);
    ctx.lineJoin = "round";
    ctx.strokeStyle = TINTA; ctx.lineWidth = 3;
    ctx.fillStyle = "#f6d38a"; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(10, -22); ctx.lineTo(-10, -22); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = TINTA; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(4, -8); ctx.lineTo(-4, -8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#f2b134"; ctx.fillRect(-10, -92, 20, 70); ctx.strokeRect(-10, -92, 20, 70);
    ctx.fillStyle = "#e88a9a"; ctx.fillRect(-10, -112, 20, 20); ctx.strokeRect(-10, -112, 20, 20);
    ctx.restore();
  }

  raiz.PBRender = { Renderizador, cera, LETRA };
})(typeof self !== "undefined" ? self : this);
