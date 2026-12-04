// Starship Arena: el dibujo (Canvas 2D). Vista cenital de la arena de 1920 × 1080 unidades,
// escalada entera a la pantalla (con bandas si no es 16:9).
//
//   - El fondo (el espacio, las nebulosas, las estrellas lejanas y los planetas) se pinta una vez
//     en una caché; en cada fotograma, todo lo demás encima.
//   - Las naves de las piezas físicas NO se dibujan (la pieza las tapa): solo lo de fuera de su
//     silueta, a su tamaño en mm: el halo, el anillo del escudo, la marca del frente, la llama del
//     propulsor y los disparos, que salen del borde. Las fichas de la pantalla sí llevan su nave.
//   - Lo de cada jugador (su panel, sus mensajes) mira hacia su borde: los jugadores están en los
//     lados estrechos, el 1 a la izquierda (girado 90°) y el 2 a la derecha (girado −90°).
//   - Sprites de la fábrica (SASprites) con dibujo por código de respaldo; partículas del módulo
//     común (MesaEfectos).
//   - Estética NEÓN (inspirada en los arcades de los 80): el suelo es una rejilla de luz que se
//     enciende bajo cada nave y hace ondas con los impactos y los toques; las naves dejan estelas de
//     luz de su color; los disparos son haces; en el duelo, la línea del medio es un muro láser que
//     chispea al cruzarlo un disparo; las explosiones son fragmentos de neón, con un pequeño temblor
//     y un destello en los golpes fuertes; y unas líneas de barrido muy suaves. Con ?efectos=nada,
//     sin ondas, estelas, temblores ni barrido (la rejilla queda quieta).
(function (raiz) {
  "use strict";
  const F = raiz.SAFisica;
  const SP = () => raiz.SASprites;
  const TAU = Math.PI * 2, RAD = Math.PI / 180;
  const COLOR = { 1: "#39d6ff", 2: "#ffad54" }, NOMBRE_COLOR = { 1: "cian", 2: "naranja" };
  const ENEMIGO = "#c58bff", ENERGIA = "#5ee08f", AMBAR = "#ffbf47", FONDO = "#070a1a";
  const REJILLA = 60;                       // lado de cada casilla de la rejilla de luz
  const NEON = "#5fe3ff";
  const LETRA = "'Trebuchet MS', 'Segoe UI', system-ui, sans-serif";

  function lienzo(w, h) { const c = document.createElement("canvas"); c.width = Math.max(1, w); c.height = Math.max(1, h); return c; }
  function azar(s) { return () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; }; }
  const circulo = (ctx, x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); };
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

  class Render {
    constructor(canvas, juego) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.juego = juego;                    // {partida, mesa, C}
      this.C = juego.C;
      const ME = raiz.MesaEfectos;
      this.ef = ME ? new ME({ max: 900 }) : null;
      this.vivo = !ME || ME.nivelGuardado() !== "nada";
      this.previas = new Map();              // jugador → posición anterior (para el propulsor)
      this.estelas = new Map();              // jugador → [{x, y, t}] (la estela de luz)
      this.ondas = [];                       // ondas en la rejilla: {x, y, t0, color, fuerza}
      this.temblor = null; this.flash = null;
      this.lados = new WeakMap();            // disparo → lado del muro en que estaba (duelo)
      this.redimensionar();
    }

    redimensionar() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const W = window.innerWidth, H = window.innerHeight, { ancho, alto } = this.C.mundo;
      this.canvas.width = Math.round(W * dpr); this.canvas.height = Math.round(H * dpr);
      this.canvas.style.width = W + "px"; this.canvas.style.height = H + "px";
      this.dpr = dpr;
      this.escala = Math.min(W / ancho, H / alto);
      this.ox = (W - ancho * this.escala) / 2; this.oy = (H - alto * this.escala) / 2;
      this.k = this.escala * dpr;
      // las naves miden lo que la pieza física (con la calibración de la mesa)
      const m = this.juego.mesa;
      if (m) this.C.nave.radio = m.mmAPx(this.C.nave.radioMm) / this.escala;
      this.fondo = null;
    }

    aMundo(x, y) { return { x: (x - this.ox) / this.escala, y: (y - this.oy) / this.escala }; }
    aPantalla(x, y) { return { x: x * this.escala + this.ox, y: y * this.escala + this.oy }; }
    _mundo(ctx) { ctx.setTransform(this.k, 0, 0, this.k, this.ox * this.dpr, this.oy * this.dpr); }

    // ---------------------------------------------------------------- fondo

    _pintarFondo() {
      const W = this.canvas.width, H = this.canvas.height, f = lienzo(W, H), g = f.getContext("2d");
      g.fillStyle = "#04050d"; g.fillRect(0, 0, W, H);
      this._mundo(g);
      const { ancho, alto } = this.C.mundo, r = azar(4242), ext = 500;
      const cielo = g.createRadialGradient(ancho / 2, alto / 2, 80, ancho / 2, alto / 2, ancho * 0.75);
      cielo.addColorStop(0, "#111a3a"); cielo.addColorStop(0.55, FONDO); cielo.addColorStop(1, "#03040b");
      g.fillStyle = cielo; g.fillRect(-ext, -ext, ancho + 2 * ext, alto + 2 * ext);
      // la rejilla de luz del suelo (cada 4 casillas, una línea más brillante)
      this._rejilla(g, 0, 0, ancho, alto, (mayor) => (mayor ? "rgba(95,227,255,0.16)" : "rgba(95,227,255,0.06)"), 1.6);
      // nebulosas de poco contraste (para no confundirlas con peligros)
      for (const [x, y, rad, c] of [[380, 760, 520, "rgba(150,60,220,0.12)"], [1560, 300, 560, "rgba(30,170,220,0.10)"], [1100, 900, 420, "rgba(230,60,160,0.07)"], [700, 180, 380, "rgba(60,120,240,0.08)"]]) {
        const n = g.createRadialGradient(x, y, 10, x, y, rad);
        n.addColorStop(0, c); n.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = n; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
      }
      // estrellas lejanas
      for (let i = 0; i < 420; i++) {
        const x = -ext + r() * (ancho + 2 * ext), y = -ext + r() * (alto + 2 * ext), t = r();
        g.fillStyle = t < 0.08 ? "#ffe9b8" : t < 0.16 ? "#bfe6ff" : "#dfe6ff";
        g.globalAlpha = 0.25 + r() * 0.55;
        circulo(g, x, y, 0.8 + r() * (t < 0.05 ? 2.4 : 1.4)); g.fill();
      }
      g.globalAlpha = 1;
      // planetas lejanos, apagados (junto a los bordes largos, donde no hay jugadores)
      g.globalAlpha = 0.55;
      if (!(SP() && SP().dibujar(g, "backdrop/planeta-1.png", 420, 990, 230))) this._planeta(g, 420, 990, 115, "#6a5ac8", "#3b2f7a");
      if (!(SP() && SP().dibujar(g, "backdrop/planeta-2.png", 1520, 90, 170))) this._planeta(g, 1520, 90, 85, "#2fb3a6", "#1b5d6a", true);
      g.globalAlpha = 1;
      // viñeta (los bordes, más oscuros: como una pantalla de tubo)
      const vin = g.createRadialGradient(ancho / 2, alto / 2, alto * 0.45, ancho / 2, alto / 2, ancho * 0.72);
      vin.addColorStop(0, "rgba(0,0,0,0)"); vin.addColorStop(1, "rgba(0,0,0,0.45)");
      g.fillStyle = vin; g.fillRect(-ext, -ext, ancho + 2 * ext, alto + 2 * ext);
      this.fondo = f;
    }

    // Las líneas de la rejilla dentro de un rectángulo (estilo(mayor) → color; grosor).
    _rejilla(g, x0, y0, x1, y1, estilo, grosor = 2) {
      g.lineWidth = grosor;
      const i0 = Math.ceil(x0 / REJILLA), i1 = Math.floor(x1 / REJILLA), j0 = Math.ceil(y0 / REJILLA), j1 = Math.floor(y1 / REJILLA);
      for (let i = i0; i <= i1; i++) { g.strokeStyle = estilo(i % 4 === 0); g.beginPath(); g.moveTo(i * REJILLA, y0); g.lineTo(i * REJILLA, y1); g.stroke(); }
      for (let j = j0; j <= j1; j++) { g.strokeStyle = estilo(j % 4 === 0); g.beginPath(); g.moveTo(x0, j * REJILLA); g.lineTo(x1, j * REJILLA); g.stroke(); }
    }

    // ---------------------------------------------------------------- neón: ondas, temblor y destello

    // Una onda que recorre la rejilla desde (x, y) (mundo), encendiéndola de un color.
    onda(x, y, color = NEON, fuerza = 1) {
      if (!this.vivo) return;
      this.ondas.push({ x, y, t0: this.t || 0, color, fuerza });
      if (this.ondas.length > 8) this.ondas.shift();
    }
    sacudir(fuerza = 1) { if (this.vivo && (!this.temblor || this.temblor.fuerza <= fuerza)) this.temblor = { t0: this.t || 0, fuerza }; }
    destellar(color = "#ffffff", fuerza = 0.25) { if (this.vivo) this.flash = { t0: this.t || 0, color, fuerza }; }

    // La rejilla viva: se enciende bajo cada nave (de su color) y donde pasa una onda.
    _rejillaViva(ctx, t) {
      if (!this.vivo) return;
      const P = this.juego.partida, r = this.C.nave.radio;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const n of P.naves) {
        if (!n.vinculada || !n.conectada) continue;
        const c = COLOR[n.jugador], R = r * 1.8;
        const h = ctx.createRadialGradient(n.x, n.y, r * 0.5, n.x, n.y, R);
        h.addColorStop(0, c + "30"); h.addColorStop(1, c + "00");
        ctx.fillStyle = h; circulo(ctx, n.x, n.y, R); ctx.fill();
        ctx.save(); circulo(ctx, n.x, n.y, R); ctx.clip();
        ctx.globalAlpha = 0.32 + 0.1 * Math.sin(t * 6 + n.jugador);
        this._rejilla(ctx, n.x - R, n.y - R, n.x + R, n.y + R, () => c, 2.5);
        ctx.restore();
      }
      this.ondas = this.ondas.filter((o) => t - o.t0 < 1.1);
      for (const o of this.ondas) {
        const u = (t - o.t0) / 1.1, rad = 40 + u * 760 * o.fuerza, ancho = 70;
        ctx.save();
        ctx.beginPath(); ctx.arc(o.x, o.y, rad + ancho / 2, 0, TAU); ctx.arc(o.x, o.y, Math.max(0, rad - ancho / 2), 0, TAU, true); ctx.clip();
        ctx.globalAlpha = (1 - u) * 0.6;
        this._rejilla(ctx, o.x - rad - ancho, o.y - rad - ancho, o.x + rad + ancho, o.y + rad + ancho, () => o.color, 3);
        ctx.restore();
        ctx.globalAlpha = (1 - u) * 0.35; ctx.strokeStyle = o.color; ctx.lineWidth = 6;
        circulo(ctx, o.x, o.y, rad); ctx.stroke();
      }
      ctx.restore();
    }

    // El marco de la arena: una línea de neón que respira.
    _marco(ctx, t) {
      const { ancho, alto } = this.C.mundo, P = this.juego.partida;
      const c = P.duelo ? null : NEON;
      ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.lineJoin = "round";
      const pulso = 0.5 + 0.2 * Math.sin(t * 2);
      for (const [w, a] of [[14, 0.08], [6, 0.22], [2, 0.85]]) {
        ctx.lineWidth = w; ctx.globalAlpha = a * pulso * 1.6;
        if (c) { ctx.strokeStyle = c; rr(ctx, 14, 14, ancho - 28, alto - 28, 36); ctx.stroke(); continue; }
        // en el duelo, cada mitad del marco con el color de su jugador
        for (const b of this.C.bases) {
          const izq = b.x < ancho / 2;
          ctx.save(); ctx.beginPath(); ctx.rect(izq ? 0 : ancho / 2, 0, ancho / 2, alto); ctx.clip();
          ctx.strokeStyle = COLOR[b.jugador]; rr(ctx, 14, 14, ancho - 28, alto - 28, 36); ctx.stroke();
          ctx.restore();
        }
      }
      ctx.restore();
    }

    // Líneas de barrido (como una pantalla de tubo), muy suaves, y el destello de los golpes fuertes.
    _pantalla(ctx, t) {
      if (!this.vivo) return;
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (!this.barrido) {
        const c = lienzo(4, 4), g = c.getContext("2d");
        g.fillStyle = "rgba(0,0,0,0.16)"; g.fillRect(0, 0, 4, 2);
        this.barrido = this.ctx.createPattern(c, "repeat");
      }
      ctx.fillStyle = this.barrido; ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
      if (this.flash) {
        const u = (t - this.flash.t0) / 0.35;
        if (u >= 1) this.flash = null;
        else { ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = this.flash.fuerza * (1 - u); ctx.fillStyle = this.flash.color; ctx.fillRect(0, 0, this.canvas.width, this.canvas.height); }
      }
      ctx.restore();
    }

    // La estela de luz de cada nave (como las motos de los arcades): una cinta de su color que se apaga.
    _estela(ctx, n, t) {
      let e = this.estelas.get(n.jugador);
      if (!e) this.estelas.set(n.jugador, (e = []));
      const u = e[e.length - 1];
      if (n.conectada && !n.averiada && (!u || Math.hypot(n.x - u.x, n.y - u.y) > 6)) e.push({ x: n.x, y: n.y, t });
      while (e.length && t - e[0].t > 1.3) e.shift();
      if (!this.vivo || e.length < 2) return;
      const c = COLOR[n.jugador];
      ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.lineCap = "round";
      for (const [w, a] of [[30, 0.12], [12, 0.35], [4, 0.9]]) {
        ctx.lineWidth = w; ctx.strokeStyle = w === 4 ? "#ffffff" : c;
        for (let i = 1; i < e.length; i++) {
          const f = 1 - (t - e[i].t) / 1.3;
          if (f <= 0) continue;
          ctx.globalAlpha = a * f;
          ctx.beginPath(); ctx.moveTo(e[i - 1].x, e[i - 1].y); ctx.lineTo(e[i].x, e[i].y); ctx.stroke();
        }
      }
      ctx.restore();
    }

    _planeta(g, x, y, r, c1, c2, anillo) {
      const p = g.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
      p.addColorStop(0, c1); p.addColorStop(1, c2);
      g.fillStyle = p; circulo(g, x, y, r); g.fill();
      if (anillo) { g.strokeStyle = "rgba(200,240,240,0.5)"; g.lineWidth = 6; g.beginPath(); g.ellipse(x, y, r * 1.7, r * 0.45, -0.4, 0, TAU); g.stroke(); }
    }

    // ---------------------------------------------------------------- fotograma

    frame(t, dt) {
      const ctx = this.ctx, P = this.juego.partida;
      if (!this.fondo) this._pintarFondo();
      this.t = t;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(this.fondo, 0, 0);
      this._mundo(ctx);
      // el temblor de los golpes fuertes (corto y pequeño)
      if (this.temblor) {
        const u = (t - this.temblor.t0) / 0.35;
        if (u >= 1) this.temblor = null;
        else { const k = (1 - u) * 9 * this.temblor.fuerza; ctx.translate(Math.sin(t * 90) * k, Math.cos(t * 77) * k); }
      }
      if (this.ef) this.ef.actualizar(dt);
      this._estrellasVivas(ctx, t);
      this._rejillaViva(ctx, t);
      this._marco(ctx, t);
      if (P.duelo) this._campo(ctx, t);
      for (const n of P.naves) if (n.vinculada) this._estela(ctx, n, t);
      this._bases(ctx, t);
      for (const rc of P.recargas) this._recarga(ctx, rc, t);
      for (const a of P.agujeros) this._agujero(ctx, a, t);
      if (P.nucleo) this._nucleo(ctx, t);
      for (const e of P.energias) this._energia(ctx, e, t);
      for (const a of P.avisos) this._aviso(ctx, a, t);
      if (this.ef) this.ef.dibujar(ctx, "debajo");
      for (const m of P.meteoritos) this._meteorito(ctx, m, t);
      for (const d of P.drones) this._dron(ctx, d, t);
      this._disparos(ctx, t);
      for (const n of P.naves) if (n.vinculada) this._nave(ctx, n, t, dt);
      if (this.ef) this.ef.dibujar(ctx);
      this._paneles(ctx, t);
      this._mensajes(ctx, t);
      this._pantalla(ctx, t);
    }

    // unas pocas estrellas que titilan encima del fondo fijo
    _estrellasVivas(ctx, t) {
      if (!this.vivo) return;
      const r = azar(77);
      for (let i = 0; i < 40; i++) {
        const x = r() * 1920, y = r() * 1080, f = 0.5 + 0.5 * Math.sin(t * (1 + r() * 2) + i);
        ctx.globalAlpha = 0.15 + 0.6 * f * f;
        ctx.fillStyle = "#ffffff"; circulo(ctx, x, y, 1 + f * 1.4); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    // ---------------------------------------------------------------- duelo: las dos mitades

    // Cada mitad con un poco del color de su jugador, y en el medio un campo de fuerza (las naves no
    // lo cruzan; los disparos sí).
    _campo(ctx, t) {
      const { ancho, alto } = this.C.mundo, medio = ancho / 2;
      for (const b of this.C.bases) {
        const izq = b.x < medio, g = ctx.createLinearGradient(izq ? 0 : ancho, 0, medio, 0);
        g.addColorStop(0, COLOR[b.jugador] + "1c"); g.addColorStop(1, COLOR[b.jugador] + "00");
        ctx.fillStyle = g; ctx.fillRect(izq ? 0 : medio, 0, medio, alto);
      }
      // el muro láser: un halo, dos haces que vibran y pulsos de energía que lo recorren
      ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.lineCap = "round";
      const brillo = ctx.createLinearGradient(medio - 40, 0, medio + 40, 0);
      brillo.addColorStop(0, "rgba(200,120,255,0)"); brillo.addColorStop(0.5, "rgba(200,120,255,0.22)"); brillo.addColorStop(1, "rgba(200,120,255,0)");
      ctx.fillStyle = brillo; ctx.fillRect(medio - 40, 0, 80, alto);
      const vibra = this.vivo ? Math.sin(t * 31) * 1.5 : 0;
      for (const [dx, w, c, a] of [[-6, 3, COLOR[1], 0.8], [6, 3, COLOR[2], 0.8], [vibra, 2, "#ffffff", 0.9]]) {
        ctx.strokeStyle = c; ctx.lineWidth = w; ctx.globalAlpha = a * (0.85 + 0.15 * Math.sin(t * 13 + dx));
        ctx.beginPath(); ctx.moveTo(medio + dx, 30); ctx.lineTo(medio + dx, alto - 30); ctx.stroke();
      }
      if (this.vivo) for (let k = 0; k < 4; k++) {
        const y = ((t * 380 + k * 270) % (alto + 200)) - 100;
        const gr = ctx.createLinearGradient(0, y - 70, 0, y + 70);
        gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.5, "rgba(255,255,255,0.9)"); gr.addColorStop(1, "rgba(255,255,255,0)");
        ctx.globalAlpha = 1; ctx.strokeStyle = gr; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(medio, y - 70); ctx.lineTo(medio, y + 70); ctx.stroke();
      }
      ctx.restore();
    }

    // ---------------------------------------------------------------- bases y núcleo

    _bases(ctx, t) {
      const P = this.juego.partida, R = this.C.nave.radio * this.C.radioBase;
      for (const b of this.C.bases) {
        const n = P.nave(b.jugador), c = COLOR[b.jugador];
        ctx.save();
        ctx.translate(b.x, b.y);
        if (!(SP() && SP().dibujar(ctx, "objects/base.png", 0, 0, R * 2, b.angulo, { alfa: 0.6 }))) {
          ctx.fillStyle = "rgba(20,30,58,0.85)"; circulo(ctx, 0, 0, R); ctx.fill();
          ctx.strokeStyle = "rgba(160,180,230,0.35)"; ctx.lineWidth = 4; circulo(ctx, 0, 0, R * 0.8); ctx.stroke();
        }
        // el anillo del jugador: gira y respira si espera su nave
        const espera = !n.vinculada || n.averiada || (n.vinculada && !n.conectada && n.desconectada);
        ctx.strokeStyle = c; ctx.lineWidth = espera ? 7 : 4;
        ctx.globalAlpha = espera ? 0.6 + 0.4 * Math.sin(t * 4) : 0.55;
        ctx.setLineDash([22, 14]); ctx.lineDashOffset = -t * 30;
        circulo(ctx, 0, 0, R); ctx.stroke();
        ctx.setLineDash([]); ctx.globalAlpha = 1;
        if (!n.vinculada) {      // una nave fantasma: «pon aquí tu nave»
          ctx.globalAlpha = 0.35 + 0.2 * Math.sin(t * 3);
          this._naveDibujo(ctx, 0, 0, this.C.nave.radio, b.angulo, b.jugador, "estandar");
          ctx.globalAlpha = 1;
        }
        ctx.restore();
      }
    }

    _nucleo(ctx, t) {
      const P = this.juego.partida, n = P.nucleo, f = n.vida / this.C.nucleo.vida;
      const golpe = Math.max(0, 1 - (P.t - n.golpe) / 0.4);
      ctx.save();
      ctx.translate(n.x, n.y);
      // halo protector
      const h = ctx.createRadialGradient(0, 0, n.radio * 0.6, 0, 0, n.radio * 1.9);
      h.addColorStop(0, `rgba(94,224,143,${0.08 + 0.1 * f})`); h.addColorStop(1, "rgba(94,224,143,0)");
      ctx.fillStyle = h; circulo(ctx, 0, 0, n.radio * 1.9); ctx.fill();
      const s = 1 + golpe * 0.06 * Math.sin(P.t * 60);
      ctx.scale(s, s);
      if (!(SP() && SP().dibujar(ctx, "objects/nucleo.png", 0, 0, n.radio * 2.2, t * 6))) {
        ctx.fillStyle = "#2a3a66"; circulo(ctx, 0, 0, n.radio); ctx.fill();
        ctx.strokeStyle = "#8fa6d8"; ctx.lineWidth = 6; circulo(ctx, 0, 0, n.radio * 0.82); ctx.stroke();
        ctx.fillStyle = "#5ee08f"; circulo(ctx, 0, 0, n.radio * 0.38 * (0.9 + 0.1 * Math.sin(t * 3))); ctx.fill();
      }
      ctx.restore();
      // la energía del núcleo: un anillo alrededor (verde → ámbar → rojo), que se ve desde los dos lados
      const col = f > 0.6 ? ENERGIA : f > 0.3 ? AMBAR : "#ff6b6b";
      ctx.lineCap = "round";
      ctx.strokeStyle = "rgba(255,255,255,0.12)"; ctx.lineWidth = 12; circulo(ctx, n.x, n.y, n.radio * 1.35); ctx.stroke();
      ctx.strokeStyle = col; ctx.lineWidth = 12;
      ctx.beginPath(); ctx.arc(n.x, n.y, n.radio * 1.35, -Math.PI / 2, -Math.PI / 2 + TAU * f); ctx.stroke();
      if (golpe > 0) { ctx.strokeStyle = `rgba(255,120,120,${golpe})`; ctx.lineWidth = 6; circulo(ctx, n.x, n.y, n.radio * (1.4 + (1 - golpe) * 0.5)); ctx.stroke(); }
      ctx.lineCap = "butt";
    }

    // ---------------------------------------------------------------- objetos y peligros

    _recarga(ctx, rc, t) {
      const P = this.juego.partida, quedan = Math.max(0, (rc.hasta - P.t) / this.C.recarga.dura);
      const nace = Math.min(1, (P.t - rc.desde) / 0.5);
      ctx.save(); ctx.translate(rc.x, rc.y); ctx.scale(nace, nace);
      if (!(SP() && SP().dibujar(ctx, "objects/recarga.png", 0, 0, rc.r * 1.5, t * 10))) {
        ctx.fillStyle = "rgba(94,224,143,0.12)"; circulo(ctx, 0, 0, rc.r); ctx.fill();
      }
      ctx.strokeStyle = ENERGIA; ctx.lineWidth = 6; ctx.setLineDash([16, 12]); ctx.lineDashOffset = t * 40;
      ctx.globalAlpha = 0.7 + 0.3 * Math.sin(t * 5);
      circulo(ctx, 0, 0, rc.r); ctx.stroke(); ctx.setLineDash([]);
      ctx.globalAlpha = 1;
      ctx.lineWidth = 8; ctx.lineCap = "round";
      ctx.beginPath(); ctx.arc(0, 0, rc.r + 14, -Math.PI / 2, -Math.PI / 2 + TAU * quedan); ctx.stroke();
      // la cruz verde (el símbolo de recargar)
      ctx.fillStyle = ENERGIA; ctx.globalAlpha = 0.9;
      ctx.fillRect(-8, -30, 16, 60); ctx.fillRect(-30, -8, 60, 16);
      ctx.restore();
    }

    _agujero(ctx, a, t) {
      const P = this.juego.partida, avisando = P.t < a.activo;
      ctx.save(); ctx.translate(a.x, a.y);
      if (avisando) {         // aviso: anillos ámbar que se cierran
        const u = (P.t - a.desde) / (a.activo - a.desde);
        ctx.strokeStyle = AMBAR; ctx.lineWidth = 5; ctx.setLineDash([14, 10]); ctx.lineDashOffset = -t * 50;
        for (let k = 0; k < 2; k++) { ctx.globalAlpha = 0.4 + 0.5 * Math.abs(Math.sin(t * 6)); circulo(ctx, 0, 0, a.r * (1.6 - u * 0.6 - k * 0.2)); ctx.stroke(); }
        ctx.setLineDash([]); ctx.globalAlpha = 1;
        this._exclamacion(ctx, 0, 0, 36);
        ctx.restore();
        return;
      }
      const fin = Math.min(1, (a.hasta - P.t) / 0.6), nace = Math.min(1, (P.t - a.activo) / 0.6);
      ctx.scale(Math.min(fin, nace), Math.min(fin, nace));
      const halo = ctx.createRadialGradient(0, 0, a.r * 0.2, 0, 0, a.r * 1.6);
      halo.addColorStop(0, "rgba(150,90,230,0.35)"); halo.addColorStop(1, "rgba(150,90,230,0)");
      ctx.fillStyle = halo; circulo(ctx, 0, 0, a.r * 1.6); ctx.fill();
      if (!(SP() && SP().dibujar(ctx, "objects/agujero.png", 0, 0, a.r * 1.5, -t * 40))) {
        ctx.rotate(-t * 0.7);
        for (let k = 0; k < 3; k++) { ctx.strokeStyle = `rgba(190,140,255,${0.7 - k * 0.2})`; ctx.lineWidth = 7 - k * 2; ctx.beginPath(); ctx.ellipse(0, 0, a.r * (0.75 - k * 0.12), a.r * (0.32 - k * 0.04), k * 0.6, 0, TAU); ctx.stroke(); }
        ctx.fillStyle = "#04040a"; circulo(ctx, 0, 0, a.r * 0.32); ctx.fill();
      }
      ctx.restore();
      // el borde del peligro (donde empieza a quitar escudo), con su patrón
      ctx.strokeStyle = "rgba(190,140,255,0.55)"; ctx.lineWidth = 4; ctx.setLineDash([6, 10]);
      circulo(ctx, a.x, a.y, a.r * 0.75); ctx.stroke(); ctx.setLineDash([]);
    }

    _energia(ctx, e, t) {
      const P = this.juego.partida, quedan = e.hasta - P.t, parpadea = quedan < 2 && Math.sin(t * 20) > 0;
      const r = this.C.energia.r * (1 + 0.08 * Math.sin(t * 5 + e.x));
      if (parpadea) return;
      const h = ctx.createRadialGradient(e.x, e.y, 2, e.x, e.y, r * 2.4);
      h.addColorStop(0, "rgba(94,224,143,0.55)"); h.addColorStop(1, "rgba(94,224,143,0)");
      ctx.fillStyle = h; circulo(ctx, e.x, e.y, r * 2.4); ctx.fill();
      if (SP() && SP().dibujar(ctx, "objects/energia.png", e.x, e.y, r * 2.2, Math.sin(t * 2 + e.y) * 15)) return;
      ctx.fillStyle = "#123d2a"; circulo(ctx, e.x, e.y, r); ctx.fill();
      ctx.strokeStyle = ENERGIA; ctx.lineWidth = 4; circulo(ctx, e.x, e.y, r); ctx.stroke();
      this._rayo(ctx, e.x, e.y, r * 0.7, ENERGIA);
    }

    _rayo(ctx, x, y, s, color) {
      ctx.fillStyle = color; ctx.beginPath();
      ctx.moveTo(x + s * 0.15, y - s); ctx.lineTo(x - s * 0.55, y + s * 0.15); ctx.lineTo(x - s * 0.05, y + s * 0.15);
      ctx.lineTo(x - s * 0.2, y + s); ctx.lineTo(x + s * 0.55, y - s * 0.2); ctx.lineTo(x + s * 0.05, y - s * 0.2); ctx.closePath(); ctx.fill();
    }

    _estrella(ctx, x, y, r) {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
      ctx.closePath(); ctx.fill();
    }

    _exclamacion(ctx, x, y, s) {
      ctx.fillStyle = AMBAR;
      rr(ctx, x - s * 0.12, y - s * 0.75, s * 0.24, s * 0.9, s * 0.1); ctx.fill();
      circulo(ctx, x, y + s * 0.42, s * 0.14); ctx.fill();
    }

    // El aviso de que algo va a entrar: un anillo ámbar con «!» en el borde y una flecha hacia dentro.
    _aviso(ctx, a, t) {
      const P = this.juego.partida, u = Math.min(1, (P.t - a.desde) / (a.t - a.desde));
      const { ancho, alto } = this.C.mundo, m = 70;
      const x = Math.max(m, Math.min(ancho - m, a.x)), y = Math.max(m, Math.min(alto - m, a.y));
      const color = a.enemigo.tipo === "dron" ? ENEMIGO : AMBAR;
      ctx.save(); ctx.translate(x, y);
      ctx.globalAlpha = 0.5 + 0.5 * Math.abs(Math.sin(t * 8));
      ctx.strokeStyle = color; ctx.lineWidth = 5; ctx.setLineDash([10, 8]);
      circulo(ctx, 0, 0, 46 - u * 14); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = "rgba(16,24,46,0.85)"; circulo(ctx, 0, 0, 26); ctx.fill();
      if (a.enemigo.tipo === "dron") this._caraDron(ctx, 0, 0, 18, 0); else this._exclamacion(ctx, 0, 0, 30);
      ctx.rotate(a.angulo * RAD);
      ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, -78 - u * 10); ctx.lineTo(-14, -58); ctx.lineTo(14, -58); ctx.fill();
      ctx.restore();
      ctx.globalAlpha = 1;
    }

    _meteorito(ctx, m, t) {
      const P = this.juego.partida, golpe = Math.max(0, 1 - (P.t - m.golpe) / 0.15);
      const ruta = `enemies/meteorito-${m.forma + 1}.png`;
      // un halo de neón (ámbar: peligro) alrededor de la roca
      ctx.save(); ctx.globalCompositeOperation = "lighter";
      const hm = ctx.createRadialGradient(m.x, m.y, m.r * 0.7, m.x, m.y, m.r * 1.45);
      hm.addColorStop(0, "rgba(255,191,71,0)"); hm.addColorStop(0.45, "rgba(255,191,71,0.22)"); hm.addColorStop(1, "rgba(255,191,71,0)");
      ctx.fillStyle = hm; circulo(ctx, m.x, m.y, m.r * 1.45); ctx.fill();
      ctx.restore();
      ctx.save();
      if (golpe) ctx.filter = `brightness(${1 + golpe})`;
      if (!(SP() && SP().dibujar(ctx, ruta, m.x, m.y, m.r * 2.1, m.giro))) {
        ctx.translate(m.x, m.y); ctx.rotate(m.giro * RAD);
        const r = azar(m.forma * 31 + 7), ps = [];
        for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, d = m.r * (0.78 + r() * 0.3); ps.push([Math.cos(a) * d, Math.sin(a) * d]); }
        ctx.fillStyle = "#6b6478"; ctx.beginPath(); ps.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#a69eb5";
        ctx.beginPath(); ctx.moveTo(ps[5][0] * 0.2, ps[5][1] * 0.2); for (let i = 5; i < 9; i++) ctx.lineTo(ps[i][0], ps[i][1]); ctx.lineTo(ps[0][0], ps[0][1]); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#857d94"; circulo(ctx, m.r * 0.25, m.r * 0.2, m.r * 0.16); ctx.fill();
      }
      ctx.restore();
    }

    _caraDron(ctx, x, y, s, mira) {
      ctx.fillStyle = "#2a1f44"; rr(ctx, x - s, y - s * 0.42, s * 2, s * 0.84, s * 0.42); ctx.fill();
      ctx.fillStyle = "#f4ecff";
      for (const k of [-1, 1]) { circulo(ctx, x + k * s * 0.45 + mira, y, s * 0.2); ctx.fill(); }
    }

    _dron(ctx, d, t) {
      const P = this.juego.partida, golpe = Math.max(0, 1 - (P.t - d.golpe) / 0.15);
      // a punto de disparar: se ilumina
      const carga = d.dispara ? Math.max(0, 1 - (d.disparo - P.t) / 0.6) : 0;
      ctx.save();
      if (carga > 0) { ctx.fillStyle = `rgba(255,120,220,${carga * 0.45})`; circulo(ctx, d.x, d.y, d.r * (1.3 + carga * 0.4)); ctx.fill(); }
      ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.strokeStyle = "#ff5fd2"; ctx.globalAlpha = 0.5 + 0.3 * Math.sin(t * 6 + d.fase);
      ctx.lineWidth = 4; circulo(ctx, d.x, d.y, d.r * 1.25); ctx.stroke(); ctx.restore();
      if (golpe) ctx.filter = `brightness(${1 + golpe})`;
      const flota = Math.sin(t * 3 + d.fase) * 4;
      if (!(SP() && SP().dibujar(ctx, "enemies/dron.png", d.x, d.y + flota, d.r * 2.2, 0))) {
        ctx.translate(d.x, d.y + flota);
        ctx.fillStyle = "#b689f0"; ctx.beginPath();
        for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; ctx.lineTo(Math.cos(a) * d.r, Math.sin(a) * d.r * 0.8); }
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = "#e6d4ff"; ctx.lineWidth = 3; ctx.stroke();
        ctx.translate(-d.x, -d.y - flota);
      }
      ctx.filter = "none";
      // los ojos miran a su objetivo (siluetas amistosas)
      const m = F.dir(d.angulo);
      this._caraDron(ctx, d.x, d.y + flota, d.r * 0.55, m.x * d.r * 0.08);
      ctx.restore();
    }

    _disparos(ctx, t) {
      const P = this.juego.partida;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.lineCap = "round";
      const medio = this.C.mundo.ancho / 2;
      for (const d of P.disparos) {
        const amigo = d.de !== "enemigo", c = amigo ? COLOR[d.de] : "#ff5fd2", l = amigo ? 46 : 0;
        // en el duelo, al cruzar el muro láser: chispas y una onda pequeña
        if (P.duelo && amigo) {
          const lado = d.x < medio, antes = this.lados.get(d);
          if (antes !== undefined && antes !== lado && this.ef) this.ef.lanzar("chispas", medio, d.y, { n: 6, colores: ["#ffffff", c], brillo: true, escala: 0.8 });
          this.lados.set(d, lado);
        }
        const u = F.dir(d.angulo);
        if (amigo) {
          // (el halo de su color con mezcla normal: sumado sobre el azul noche, el naranja salía marrón)
          ctx.globalCompositeOperation = "source-over";
          ctx.strokeStyle = c; ctx.globalAlpha = 0.55; ctx.lineWidth = 16;
          ctx.beginPath(); ctx.moveTo(d.x - u.x * l, d.y - u.y * l); ctx.lineTo(d.x, d.y); ctx.stroke();
          ctx.globalCompositeOperation = "lighter";
          ctx.globalAlpha = 0.25; ctx.lineWidth = 34;
          ctx.beginPath(); ctx.moveTo(d.x - u.x * l * 1.3, d.y - u.y * l * 1.3); ctx.lineTo(d.x, d.y); ctx.stroke();
          ctx.globalAlpha = 1; ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 6;
          ctx.beginPath(); ctx.moveTo(d.x - u.x * l * 0.75, d.y - u.y * l * 0.75); ctx.lineTo(d.x, d.y); ctx.stroke();
          ctx.fillStyle = c; circulo(ctx, d.x, d.y, 6); ctx.fill();
        } else {
          const g = ctx.createRadialGradient(d.x, d.y, 1, d.x, d.y, d.r * 2.2);
          g.addColorStop(0, "#ffffff"); g.addColorStop(0.4, c); g.addColorStop(1, "rgba(255,95,210,0)");
          ctx.fillStyle = g; circulo(ctx, d.x, d.y, d.r * 2.2 * (1 + 0.15 * Math.sin(t * 20))); ctx.fill();
        }
      }
      ctx.restore();
    }

    // ---------------------------------------------------------------- naves

    // La nave por código (respaldo): flecha con cabina, alas y propulsores, a lo largo de su rumbo.
    _naveDibujo(ctx, x, y, r, angulo, j, clase) {
      const S = SP(), ruta = `ships/${(this.C.clases[clase] || {}).sprite || "interceptor"}-${NOMBRE_COLOR[j]}.png`;
      if (S && S.dibujar(ctx, ruta, x, y, r * 2, angulo)) return;
      ctx.save(); ctx.translate(x, y); ctx.rotate(angulo * RAD);
      const c = COLOR[j], s = r / 60;
      ctx.scale(s, s);
      ctx.fillStyle = "rgba(0,0,0,0.25)"; ctx.beginPath(); ctx.moveTo(8, -50); ctx.lineTo(58, 44); ctx.lineTo(8, 26); ctx.lineTo(-42, 44); ctx.closePath(); ctx.fill();
      ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(0, -58); ctx.lineTo(50, 36); ctx.lineTo(16, 24); ctx.lineTo(0, 36); ctx.lineTo(-16, 24); ctx.lineTo(-50, 36); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.lineWidth = 4; ctx.lineJoin = "round"; ctx.stroke();
      ctx.fillStyle = "#24345e"; ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(13, 6); ctx.lineTo(0, 14); ctx.lineTo(-13, 6); ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    _nave(ctx, n, t, dt) {
      const P = this.juego.partida, C = this.C, r = C.nave.radio, c = COLOR[n.jugador];
      const fisica = n.origen === "pareja" || n.origen === "triangulo";
      const activa = P.activa(n), u = F.dir(n.angulo);
      // velocidad (para el propulsor y la estela)
      const prev = this.previas.get(n.jugador) || { x: n.x, y: n.y };
      const v = dt > 0 ? Math.hypot(n.x - prev.x, n.y - prev.y) / dt : 0;
      this.previas.set(n.jugador, { x: n.x, y: n.y });
      ctx.save();
      if (!n.conectada) ctx.globalAlpha = 0.45 + 0.25 * Math.sin(t * 4);
      // propulsor: detrás, fuera de la silueta de la pieza
      if (this.ef && n.conectada && !n.averiada) {
        const cola = { x: n.x - u.x * r * 1.02, y: n.y - u.y * r * 1.02 };
        const colores = n.jugador === 1 ? ["#ffffff", "#bff4ff", "#39d6ff", "#1b3f7a"] : ["#ffffff", "#ffe2b8", "#ffad54", "#7a3a12"];
        this.ef.seguir("propulsor" + n.jugador, "propulsor", cola.x, cola.y, { angulo: n.angulo + 180, escala: (r / 120) * (0.7 + Math.min(1, v / 500) * 0.6), colores, ritmo: 26 + Math.min(50, v / 10), alfa: 0.7, capa: "debajo" });
      }
      // halo de su color (lo que se ve alrededor de la pieza)
      const h = ctx.createRadialGradient(n.x, n.y, r * 0.8, n.x, n.y, r * 1.55);
      h.addColorStop(0, c + "00"); h.addColorStop(0.25, c + "50"); h.addColorStop(1, c + "00");
      ctx.fillStyle = h; circulo(ctx, n.x, n.y, r * 1.5); ctx.fill();
      // la nave (solo para las fichas y los dedos: la pieza física ya está ahí)
      if (!fisica) this._naveDibujo(ctx, n.x, n.y, r * 0.95, n.angulo, n.jugador, n.clase);
      // el escudo: un anillo fuera de la pieza que dice cuánto queda (y brilla al recibir un golpe)
      const f = Math.max(0, n.escudo / P.escudoMax(n)), golpe = Math.max(0, 1 - (P.t - n.golpe) / 0.5);
      const R = P.radioEscudo(n) + 10;
      ctx.lineCap = "round";
      ctx.strokeStyle = "rgba(255,255,255,0.12)"; ctx.lineWidth = 9; circulo(ctx, n.x, n.y, r * 1.12); ctx.stroke();
      ctx.strokeStyle = f > 0.35 ? c : "#ff6b6b";
      ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha *= 0.35; ctx.lineWidth = 24;
      ctx.beginPath(); ctx.arc(n.x, n.y, r * 1.12, -Math.PI / 2, -Math.PI / 2 + TAU * f); ctx.stroke(); ctx.restore();
      ctx.lineWidth = 9;
      ctx.beginPath(); ctx.arc(n.x, n.y, r * 1.12, -Math.PI / 2, -Math.PI / 2 + TAU * f); ctx.stroke();
      ctx.save(); ctx.strokeStyle = "#ffffff"; ctx.globalAlpha *= 0.7; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(n.x, n.y, r * 1.12, -Math.PI / 2, -Math.PI / 2 + TAU * f); ctx.stroke(); ctx.restore();
      // la carga del súper: un arco fino por fuera
      if (n.super > 0 && !P.superActivo(n)) {
        ctx.strokeStyle = "#ffe27a"; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.arc(n.x, n.y, r * 1.24, -Math.PI / 2, -Math.PI / 2 + (TAU * n.super) / 100); ctx.stroke();
      }
      if (golpe > 0 || (P.superActivo(n) && P._clase(n).habilidad === "escudo")) {
        const burbuja = ctx.createRadialGradient(n.x, n.y, R * 0.7, n.x, n.y, R);
        burbuja.addColorStop(0, "rgba(255,255,255,0)"); burbuja.addColorStop(1, c + "aa");
        ctx.globalAlpha *= Math.max(golpe, P.superActivo(n) ? 0.8 : 0);
        ctx.fillStyle = burbuja; circulo(ctx, n.x, n.y, R); ctx.fill();
        ctx.globalAlpha = n.conectada ? 1 : 0.6;
      }
      // el frente: un chevrón delante de la pieza (para saber hacia dónde dispara)
      ctx.save(); ctx.translate(n.x, n.y); ctx.rotate(n.angulo * RAD);
      ctx.fillStyle = c; ctx.globalAlpha *= activa ? 1 : 0.4;
      ctx.beginPath(); ctx.moveTo(0, -r * 1.48); ctx.lineTo(-r * 0.16, -r * 1.3); ctx.lineTo(r * 0.16, -r * 1.3); ctx.closePath(); ctx.fill();
      if (fisica) { ctx.globalAlpha *= 0.5; ctx.beginPath(); ctx.moveTo(0, -r * 1.68); ctx.lineTo(-r * 0.12, -r * 1.54); ctx.lineTo(r * 0.12, -r * 1.54); ctx.closePath(); ctx.fill(); }
      ctx.restore();
      // en el duelo, la mira: hacia dónde va a disparar (para aprender a girar)
      if (P.duelo && activa) {
        ctx.save(); ctx.strokeStyle = c; ctx.globalAlpha = 0.35; ctx.lineWidth = 5; ctx.setLineDash([4, 22]); ctx.lineCap = "round";
        ctx.lineDashOffset = -t * 60;
        ctx.beginPath(); ctx.moveTo(n.x + u.x * r * 1.7, n.y + u.y * r * 1.7); ctx.lineTo(n.x + u.x * r * 5.5, n.y + u.y * r * 5.5); ctx.stroke();
        ctx.restore();
      }
      if (n.bot) this._robot(ctx, n.x - r * 1.05, n.y - r * 1.05, c);
      // ráfaga: destellos
      if (P.superActivo(n) && P._clase(n).habilidad === "rafaga") {
        ctx.strokeStyle = "#ffe27a"; ctx.lineWidth = 4; ctx.setLineDash([8, 10]); ctx.lineDashOffset = -t * 60;
        circulo(ctx, n.x, n.y, r * 1.32); ctx.stroke(); ctx.setLineDash([]);
      }
      ctx.restore();
      if (n.averiada) this._averiada(ctx, n, t);
      else if (n.desconectada) this._desconectada(ctx, n, t);
    }

    // Averiada: humo, y una línea de puntos de su color hasta su base («vuelve a casa a repararte»).
    _averiada(ctx, n, t) {
      const b = n.base, c = COLOR[n.jugador], r = this.C.nave.radio;
      if (this.ef) this.ef.seguir("humo" + n.jugador, "humo", n.x + r * 0.6, n.y - r * 0.6, { color: "#555b6e", ritmo: 6, escala: 1.2 });
      const d = Math.hypot(b.x - n.x, b.y - n.y);
      if (d > r * 1.6) {
        ctx.save();
        ctx.strokeStyle = c; ctx.lineWidth = 8; ctx.lineCap = "round"; ctx.setLineDash([2, 26]); ctx.lineDashOffset = -t * 70;
        ctx.globalAlpha = 0.85;
        ctx.beginPath(); ctx.moveTo(n.x + ((b.x - n.x) / d) * r * 1.4, n.y + ((b.y - n.y) / d) * r * 1.4); ctx.lineTo(b.x, b.y); ctx.stroke();
        ctx.restore();
      }
      // la llave inglesa, fuera de la pieza
      this._icono(ctx, "llave", n.x + r * 1.05, n.y - r * 1.05, c, t);
    }

    // Desconectada (se ha soltado la pieza): un anillo que respira y una mano («cógela otra vez»).
    _desconectada(ctx, n, t) {
      const r = this.C.nave.radio, c = COLOR[n.jugador];
      ctx.save();
      ctx.strokeStyle = c; ctx.lineWidth = 6; ctx.setLineDash([12, 12]); ctx.lineDashOffset = t * 30;
      ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 4);
      circulo(ctx, n.x, n.y, r * (1.5 + 0.08 * Math.sin(t * 4))); ctx.stroke();
      ctx.restore();
      this._icono(ctx, "mano", n.x + r * 1.05, n.y - r * 1.05, c, t);
    }

    // La nave del ordenador lleva una carita de robot (que se sepa que no es de nadie).
    _robot(ctx, x, y, c) {
      ctx.save(); ctx.translate(x, y);
      ctx.fillStyle = "rgba(16,24,46,0.92)"; ctx.strokeStyle = c; ctx.lineWidth = 4;
      rr(ctx, -26, -20, 52, 40, 12); ctx.fill(); ctx.stroke();
      ctx.fillStyle = c; circulo(ctx, -10, -2, 6); ctx.fill(); circulo(ctx, 10, -2, 6); ctx.fill();
      ctx.fillRect(-10, 9, 20, 4); ctx.fillRect(-2, -30, 4, 10); circulo(ctx, 0, -32, 4); ctx.fill();
      ctx.restore();
    }

    _icono(ctx, tipo, x, y, c, t) {
      ctx.save(); ctx.translate(x, y + Math.sin(t * 4) * 4);
      ctx.fillStyle = "rgba(16,24,46,0.92)"; ctx.strokeStyle = c; ctx.lineWidth = 4;
      circulo(ctx, 0, 0, 30); ctx.fill(); ctx.stroke();
      ctx.fillStyle = c; ctx.strokeStyle = c; ctx.lineCap = "round";
      if (tipo === "llave") {
        ctx.rotate(-0.7); ctx.lineWidth = 7;
        ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(0, 16); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, -10, 9, 0.6, Math.PI * 2 - 2.2); ctx.lineWidth = 6; ctx.stroke();
      } else {
        ctx.beginPath(); ctx.ellipse(0, 6, 11, 10, 0, 0, TAU); ctx.fill();
        for (let k = -1; k <= 1; k++) { rr(ctx, -9 + (k + 1) * 6.5, -16, 5.5, 18, 2.7); ctx.fill(); }
        rr(ctx, 10, -2, 5.5, 13, 2.7); ctx.fill();
      }
      ctx.restore();
    }

    // ---------------------------------------------------------------- paneles (cada uno hacia su jugador)

    // Dibuja con el texto hacia el jugador j: el 1 está en el lado estrecho de la izquierda (lo lee
    // girado 90°) y el 2 en el de la derecha (−90°).
    _hacia(ctx, j, cx, cy, fn) {
      ctx.save(); ctx.translate(cx, cy);
      ctx.rotate(j === 1 ? Math.PI / 2 : -Math.PI / 2);
      fn(ctx);
      ctx.restore();
    }

    // Dónde va lo de cada jugador: su panel, pegado a su borde y en el extremo contrario a su base
    // (a su derecha), y sus mensajes, en el centro de su mitad.
    _sitioPanel(b) {
      const { ancho, alto } = this.C.mundo;
      return { x: b.x < ancho / 2 ? 50 : ancho - 50, y: b.y < alto / 2 ? alto - 300 : 300 };
    }
    _sitioMensaje(j) {
      const { ancho, alto } = this.C.mundo;
      return { x: j === 1 ? ancho / 4 : (ancho * 3) / 4, y: alto / 2 };
    }

    _paneles(ctx, t) {
      const P = this.juego.partida, { ancho, alto } = this.C.mundo;
      for (const b of this.C.bases) {
        const n = P.nave(b.jugador), c = COLOR[b.jugador];
        const s = this._sitioPanel(b);
        this._hacia(ctx, b.jugador, s.x, s.y, (g) => {
          g.fillStyle = "rgba(6,10,26,0.86)"; g.strokeStyle = c; g.lineWidth = 3;
          rr(g, -210, -36, 420, 72, 22); g.fill(); g.stroke();
          g.save(); g.globalCompositeOperation = "lighter"; g.globalAlpha = 0.35 + 0.1 * Math.sin(t * 3); g.lineWidth = 12;
          rr(g, -210, -36, 420, 72, 22); g.stroke(); g.restore();
          g.fillStyle = c; circulo(g, -170, 0, 22); g.fill();
          g.fillStyle = "#0e162c"; g.font = `900 26px ${LETRA}`; g.textAlign = "center"; g.textBaseline = "middle";
          g.fillText(String(b.jugador), -170, 1);
          if (!n.vinculada) {
            g.fillStyle = "#c9d4f2"; g.font = `700 24px ${LETRA}`; g.textAlign = "left";
            g.fillText("Pon tu nave en tu base", -136, 1);
            return;
          }
          // escudo y súper
          const f = Math.max(0, n.escudo / P.escudoMax(n));
          g.fillStyle = "rgba(255,255,255,0.12)"; rr(g, -136, -20, 220, 16, 8); g.fill(); rr(g, -136, 6, 220, 10, 5); g.fill();
          g.fillStyle = n.averiada ? "#ff6b6b" : c; rr(g, -136, -20, Math.max(16, 220 * f), 16, 8); g.fill();
          g.fillStyle = P.superActivo(n) ? "#fff6c8" : "#ffe27a"; rr(g, -136, 6, Math.max(10, (220 * (P.superActivo(n) ? 1 : n.super)) / 100), 10, 5); g.fill();
          if (P.duelo) {      // las rondas ganadas, en estrellas
            for (let k = 0; k < this.C.duelo.rondas; k++) { g.fillStyle = k < P.rondas[b.jugador] ? "#ffe27a" : "rgba(255,255,255,0.2)"; this._estrella(g, 128 + k * 40, 0, 16); }
            return;
          }
          // las misiones: las oleadas, en puntitos (verdes las superadas)
          const N = P.oleadas();
          for (let k = 0; k < N; k++) {
            const x = 190 - (N - 1 - k) * 28, hecha = k < P.oleada || (k === P.oleada && P.estado === "entreOleadas") || P.estado === "ganado";
            g.fillStyle = hecha ? ENERGIA : k === P.oleada ? "#ffffff" : "rgba(255,255,255,0.2)";
            circulo(g, x, 0, k === P.oleada && !hecha ? 10 + Math.sin(t * 5) * 2 : 9); g.fill();
          }
        });
      }
    }

    // Los mensajes grandes, una vez hacia cada lado de la mesa.
    _mensajes(ctx, t) {
      const P = this.juego.partida;
      if (P.duelo) return this._mensajesDuelo(ctx, t);
      let texto = null, sub = null, color = "#ffffff";
      if (P.estado === "esperando") { texto = P.nivel.nombre; sub = "Pon tu nave en tu base para empezar"; color = "#ffffff"; }
      else if (P.estado === "cuentaAtras") { texto = String(Math.max(1, Math.ceil(this.C.cuentaAtras - P.cuenta))); sub = P.nivel.pista; color = "#ffe27a"; }
      else if (P.estado === "entreOleadas") { texto = "¡Oleada superada!"; sub = `Ahora la oleada ${P.oleada + 2}`; color = ENERGIA; }
      else if (P.estado === "jugando" && P.t - (this.inicioOleada || -9) < 1.6) { texto = `Oleada ${P.oleada + 1}`; color = "#ffffff"; }
      if (!texto) return;
      const { ancho, alto } = this.C.mundo;
      void ancho; void alto;
      for (const j of [1, 2]) this._hacia(ctx, j, this._sitioMensaje(j).x, this._sitioMensaje(j).y, (g) => {
        g.textAlign = "center"; g.textBaseline = "middle";
        g.font = `900 ${texto.length < 4 ? 120 : 64}px ${LETRA}`;
        g.lineWidth = 12; g.strokeStyle = "rgba(10,15,31,0.85)"; g.fillStyle = color;
        g.strokeText(texto, 0, 0); g.fillText(texto, 0, 0);
        if (sub) { g.font = `700 30px ${LETRA}`; g.lineWidth = 8; g.fillStyle = "#c9d4f2"; g.strokeText(sub, 0, texto.length < 4 ? 92 : 62); g.fillText(sub, 0, texto.length < 4 ? 92 : 62); }
      });
    }
  }

  // El duelo: cada lado lee lo suyo («¡Ronda para ti!» / «¡Ronda para el rival!»).
  Render.prototype._mensajesDuelo = function (ctx, t) {
    const P = this.juego.partida, { ancho, alto } = this.C.mundo, D = this.C.duelo;
    for (const j of [1, 2]) {
      const n = P.nave(j);
      let texto = null, sub = null, color = "#ffffff";
      if (P.estado === "esperando") { texto = "Duelo"; sub = n.vinculada ? "¡Preparado!" : "Pon tu nave en tu base (o toca tu lado)"; }
      else if (P.estado === "cuentaAtras") { texto = String(Math.max(1, Math.ceil(this.C.cuentaAtras - P.cuenta))); sub = P.ronda === 1 ? "Gira tu nave: dispara a los meteoritos y a tu rival" : `Ronda ${P.ronda}`; color = "#ffe27a"; }
      else if (P.estado === "jugando" && P.t - (this.inicioRonda || -9) < 1.4) { texto = "¡Ya!"; color = COLOR[j]; }
      else if (P.estado === "finRonda") {
        const g = P.ganadorRonda;
        texto = g === null ? "¡Empate!" : g === j ? "¡Ronda para ti!" : "¡Ronda para tu rival!";
        color = g === j ? "#ffe27a" : "#c9d4f2";
        sub = `${P.rondas[j]} – ${P.rondas[j === 1 ? 2 : 1]}  (gana quien llegue a ${D.rondas})`;
      } else if (P.estado === "ganado" && P.t - P.tFin < 2.1) {      // (luego sale el cartel con los botones)
        texto = P.resultado.ganador === j ? "¡Has ganado!" : P.nave(j === 1 ? 2 : 1).bot ? "¡Gana el robot!" : "¡Buen duelo!";
        color = P.resultado.ganador === j ? "#ffe27a" : "#c9d4f2";
      }
      if (!texto || (n.bot && P.estado !== "esperando")) continue;
      void ancho; void alto;
      this._hacia(ctx, j, this._sitioMensaje(j).x, this._sitioMensaje(j).y, (g) => {
        g.textAlign = "center"; g.textBaseline = "middle";
        g.font = `900 ${texto.length < 4 ? 120 : 64}px ${LETRA}`;
        g.lineWidth = 12; g.strokeStyle = "rgba(10,15,31,0.85)"; g.fillStyle = color;
        g.strokeText(texto, 0, 0); g.fillText(texto, 0, 0);
        if (sub) { const y = texto.length < 4 ? 92 : 62; g.font = `700 30px ${LETRA}`; g.lineWidth = 8; g.fillStyle = "#c9d4f2"; g.strokeText(sub, 0, y); g.fillText(sub, 0, y); }
      });
    }
  };

  Render.COLOR = COLOR;
  raiz.SARender = Render;
})(typeof self !== "undefined" ? self : this);
