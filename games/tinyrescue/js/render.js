// Tiny Rescue: renderizador (Renderer). Canvas 2D, todo procedural.
//
// Estilo de mundo de juguete: cielo pastel con capas de montañas, nubes e islas flotantes;
// rocas facetadas (low-poly) con una capa de césped que gotea por el borde; agua con
// nenúfares; casitas redondeadas; y los tinis, bolitas con orejas de hoja.
//
//   - Lo que no se mueve (cielo, paisaje, rocas, decoración, casas) se pinta una vez por nivel
//     (o al cambiar el tamaño) en un lienzo aparte.
//   - Cada fotograma: ese fondo, las piezas, los tinis, las partículas y las previsualizaciones.
//
// El escenario ocupa el lienzo menos el inventario (a la derecha) y se ve entero siempre:
// sin scroll, sin zoom y sin cámara. El lienzo llena su contenedor: toda la pantalla en el
// juego normal, o media pantalla en la carrera para dos (con un mundo más bajo: juego.config).
// Si el contenedor está girado 180° con CSS (otro lado de la mesa), `girado` = true.
(function (raiz) {
  "use strict";
  const C = raiz.TRConfig;
  const DP = raiz.TRDibujoPiezas;

  function azar(semilla) {
    let s = (semilla >>> 0) || 1;
    return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  }
  const lienzo = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };

  const PAISAJES = {
    pradera: { cielo: ["#8fd0f5", "#c9e8fb", "#fde3ef"], lejos: "#a9a6e0", medio: "#9fd39a", roca: ["#c99ab3", "#b98aa6", "#d6abc0"], cesped: ["#a6d84f", "#8cc63f", "#c4e870"], agua: ["#7cc8f0", "#4fa6dd"], arcoiris: true, isla: true },
    tarde: { cielo: ["#f7b7a3", "#fbd3b9", "#fff1d6"], lejos: "#d39ab8", medio: "#b9cf8a", roca: ["#d3a28f", "#bf8f7f", "#e0b6a2"], cesped: ["#b5d65a", "#98c048", "#cfe57a"], agua: ["#f2b6a8", "#d98f8f"], isla: true },
    "montaña": { cielo: ["#9ec9ef", "#cfe3f6", "#eef6fb"], lejos: "#9fb0d8", medio: "#8fc9a0", roca: ["#a9a3c9", "#958fb8", "#bdb8da"], cesped: ["#9ad25a", "#7fbe45", "#bde47a"], agua: ["#7cc8f0", "#4fa6dd"], nieve: true },
    noche: { cielo: ["#1d2550", "#3b3f7a", "#6b5a9a"], lejos: "#4a4a86", medio: "#3f6a6a", roca: ["#7b6a9c", "#6a5a8a", "#8e7cb0"], cesped: ["#6fb05a", "#5a9a4a", "#8cc870"], agua: ["#3d5f9a", "#2a4478"], estrellas: true, luna: true },
  };

  // (los colores de cada pareja de portales: los mismos que dibuja render-piezas.js)
  const COLORES_PORTAL = [["#8b5cf6", "#22d3ee"], ["#f97316", "#facc15"], ["#ec4899", "#4ade80"]];

  class Escena {
    // area(): {x, y, w, h} en px CSS, dentro del lienzo: el trozo para el escenario
    constructor(canvas, juego, area) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.juego = juego;                  // {partida, mundo, piezas, config?}
      this.C = juego.config || C;
      this.area = area;
      this.particulas = [];                // (sin el módulo común de efectos: las partículas de siempre)
      // Efectos (polvo, estrellitas, confeti, purpurina, chispas de los portales…): el módulo común
      // public/lib/efectos.js. Con efectos «nada», las nubes tampoco se mueven.
      const ME = raiz.MesaEfectos;
      this.ef = ME ? new ME({ max: 700 }) : null;
      this.vivo = !!ME && ME.nivelGuardado() !== "nada";
      this.cielo = null;                   // el cielo aparte, debajo de las nubes que pasan
      this.nubes = [];
      this.fantasmas = [];                 // previsualizaciones del arrastre: {pieza, valida}
      this.golpes = new Map();             // id de pieza → instante en que se usó (animación)
      this.redimensionar();
    }

    redimensionar() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const caja = this.canvas.parentElement;
      const W = caja.clientWidth || window.innerWidth, H = caja.clientHeight || window.innerHeight;
      this.canvas.width = Math.round(W * dpr); this.canvas.height = Math.round(H * dpr);
      this.canvas.style.width = W + "px"; this.canvas.style.height = H + "px";
      const a = this.area();
      const { ancho, alto } = this.C.mundo;
      this.dpr = dpr;
      this.escala = Math.min(a.w / ancho, a.h / alto);
      this.ox = a.x + (a.w - ancho * this.escala) / 2;
      this.oy = a.y + (a.h - alto * this.escala) / 2;
      this.k = this.escala * dpr;
      this.fondo = null;
    }

    // Coordenadas de pantalla (clientX/Y) ↔ del lienzo. Con el contenedor girado 180° con CSS,
    // basta con darles la vuelta dentro del rectángulo del lienzo.
    _local(x, y) {
      const r = this.canvas.getBoundingClientRect();
      return this.girado ? { x: r.right - x, y: r.bottom - y } : { x: x - r.left, y: y - r.top };
    }
    pantallaAMundo(x, y) {
      const l = this._local(x, y);
      return { x: (l.x - this.ox) / this.escala, y: (l.y - this.oy) / this.escala };
    }
    mundoAPantalla(x, y) {
      const r = this.canvas.getBoundingClientRect();
      const p = { x: x * this.escala + this.ox, y: y * this.escala + this.oy };
      return this.girado ? { x: r.right - p.x, y: r.bottom - p.y } : { x: r.left + p.x, y: r.top + p.y };
    }
    // ¿Cae ese punto de la pantalla en el escenario?
    contiene(x, y) {
      const l = this._local(x, y), a = this.area();
      return l.x >= a.x && l.x <= a.x + a.w && l.y >= a.y && l.y <= a.y + a.h;
    }
    _mundo(ctx) { ctx.setTransform(this.k, 0, 0, this.k, this.ox * this.dpr, this.oy * this.dpr); }

    nivelCargado() { this.fondo = null; this.particulas = []; if (this.ef) this.ef.vaciar(); }

    // ---------------------------------------------------------------- fondo estático

    _pintarFondo() {
      const nivel = this.juego.partida.nivel;
      const P = PAISAJES[nivel.paisaje] || PAISAJES.pradera;
      const W = this.canvas.width, H = this.canvas.height;
      let f = lienzo(W, H), g = f.getContext("2d");
      const { ancho: AW, alto: AH } = this.C.mundo;
      const r = azar(nivel.id.length * 977 + 13);
      // El paisaje está pensado para un mundo de 1000 de alto; en uno más bajo (la carrera),
      // las alturas se encogen (v) para que se sigan viendo las montañas y las colinas.
      const v = AH / 1000;

      // cielo (toda la pantalla)
      const cielo = g.createLinearGradient(0, 0, 0, H);
      cielo.addColorStop(0, P.cielo[0]); cielo.addColorStop(0.55, P.cielo[1]); cielo.addColorStop(1, P.cielo[2]);
      g.fillStyle = cielo; g.fillRect(0, 0, W, H);
      this._mundo(g);
      const ext = 400;

      if (P.estrellas) for (let i = 0; i < 90; i++) { g.globalAlpha = 0.4 + r() * 0.6; DP.estrella(g, -ext + r() * (AW + 2 * ext), r() * 600 * v, 2 + r() * 4, "#fff6c8"); }
      g.globalAlpha = 1;
      if (P.luna) {
        const l = lienzo(140, 140), lg = l.getContext("2d");
        lg.fillStyle = "#fff4c2"; lg.beginPath(); lg.arc(70, 70, 52, 0, Math.PI * 2); lg.fill();
        lg.globalCompositeOperation = "destination-out"; lg.beginPath(); lg.arc(96, 54, 46, 0, Math.PI * 2); lg.fill();
        g.drawImage(l, 1180, 130 * v);
      }
      else { // sol con halo
        const sol = g.createRadialGradient(1300, 160 * v, 10, 1300, 160 * v, 220);
        sol.addColorStop(0, "rgba(255,250,220,0.95)"); sol.addColorStop(0.25, "rgba(255,240,200,0.5)"); sol.addColorStop(1, "rgba(255,240,200,0)");
        g.fillStyle = sol; g.fillRect(1080, 160 * v - 220, 440, 440);
      }
      if (P.arcoiris) {
        const cs = ["#ff9aa2", "#ffcf8a", "#fff3a0", "#b5ead7", "#9fd3f7", "#c7b8f5"];
        g.lineWidth = 16; g.globalAlpha = 0.35;
        cs.forEach((c, i) => { g.strokeStyle = c; g.beginPath(); g.arc(700, 720 * v, (420 - i * 15) * Math.sqrt(v), Math.PI * 1.08, Math.PI * 1.92); g.stroke(); });
        g.globalAlpha = 1;
      }
      // montañas lejanas (facetadas)
      this._montanas(g, P.lejos, 520 * v, 260 * v, r, P.nieve, ext);
      const nubes = [];
      for (let i = 0; i < 5; i++) nubes.push([-100 + i * 400 + r() * 150, (140 + r() * 160) * v, (0.7 + r() * 0.6) * Math.sqrt(v), P.estrellas ? 0.25 : 0.9]);
      if (this.vivo) {
        // Las nubes pasan despacio: el cielo queda aparte, debajo; cada nube se pinta una vez en su
        // recorte y se mueve en cada fotograma; lo demás del paisaje va en otra capa, encima.
        this.cielo = f;
        this.nubes = nubes.map((n) => this._recorteNube(...n));
        f = lienzo(W, H); g = f.getContext("2d"); this._mundo(g);
      } else { this.cielo = null; this.nubes = []; for (const n of nubes) this._nube(g, ...n); }
      if (P.isla) this._isla(g, 980, 300 * v, r);
      g.globalAlpha = 0.75; this._colinas(g, P.medio, 800 * v, r, ext); g.globalAlpha = 1;

      // rocas con césped
      for (const t of nivel.terreno) this._roca(g, t, P, r);
      // decoración y casas
      for (const d of nivel.decoracion || []) this._decor(g, d, r);
      for (const c of TRMundo.casas(nivel)) this._casa(g, c, P);
      for (const m of TRMundo.metas(nivel)) this._meta(g, m);
      // agua por delante de la base de las rocas
      if (nivel.agua) this._agua(g, nivel.agua, P, r, ext);
      // matorrales en primer plano (abajo, en las esquinas)
      for (const [x, c] of [[-40, "#f4b6c9"], [70, "#9ed46b"], [AW - 60, "#f4b6c9"], [AW + 40, "#9ed46b"]]) this._matorral(g, x, AH + 30, 70, c);
      this.fondo = f;
    }

    _montanas(g, color, base, alto, r, nieve, ext) {
      const { ancho } = this.C.mundo;
      let x = -ext;
      while (x < ancho + ext) {
        const w = 260 + r() * 240, h = alto * (0.6 + r() * 0.5);
        const pico = { x: x + w / 2 + (r() - 0.5) * 60, y: base - h };
        g.fillStyle = color;
        const pie = base + 700; // hasta abajo del todo: por los huecos entre rocas no se ve el corte
        const k = (yy) => (yy - pico.y) / (base + 200 - pico.y); // la ladera sigue igual de inclinada
        g.beginPath(); g.moveTo(pico.x - (pico.x - x + 40) * k(pie), pie); g.lineTo(pico.x, pico.y); g.lineTo(pico.x + (x + w + 40 - pico.x) * k(pie), pie); g.closePath(); g.fill();
        g.fillStyle = "rgba(255,255,255,0.18)";
        g.beginPath(); g.moveTo(pico.x, pico.y); g.lineTo(pico.x + (x + w + 40 - pico.x) * k(pie), pie); g.lineTo(pico.x + 20 * k(pie), pie); g.closePath(); g.fill();
        if (nieve) { g.fillStyle = "#f4f6ff"; g.beginPath(); g.moveTo(pico.x, pico.y); g.lineTo(pico.x - 40, pico.y + 50); g.lineTo(pico.x - 12, pico.y + 40); g.lineTo(pico.x + 8, pico.y + 56); g.lineTo(pico.x + 38, pico.y + 46); g.closePath(); g.fill(); }
        x += w * 0.7;
      }
    }

    _colinas(g, color, base, r, ext) {
      const { ancho } = this.C.mundo;
      g.fillStyle = color;
      g.beginPath(); g.moveTo(-ext, base + 400);
      for (let x = -ext; x <= ancho + ext; x += 160) g.quadraticCurveTo(x + 80, base - 60 - r() * 70, x + 160, base + r() * 20);
      g.lineTo(ancho + ext, base + 400); g.closePath(); g.fill();
      g.fillStyle = "rgba(255,255,255,0.12)";
      for (let i = 0; i < 9; i++) { const x = -100 + i * 220 + r() * 60; g.beginPath(); g.arc(x, base - 20 + r() * 30, 26 + r() * 16, 0, Math.PI * 2); g.fill(); }
    }

    _recorteNube(x, y, s, alfa) {
      const k = this.k, x0 = -160 * s, y0 = -100 * s, w = 320 * s, h = 200 * s;
      const c = lienzo(Math.ceil(w * k), Math.ceil(h * k)), g = c.getContext("2d");
      g.setTransform(k, 0, 0, k, -(x + x0) * k, -(y + y0) * k);
      this._nube(g, x, y, s, alfa);
      return { c, x, y, x0, y0, w, h, vel: 5 + 6 * s };
    }

    // Las nubes van hacia la derecha, cada una a su paso (las grandes, más deprisa: están más cerca),
    // y al salir por un lado vuelven a entrar por el otro.
    _nubesQuePasan(ctx, t) {
      const { ancho } = this.C.mundo, vuelta = ancho + 900;
      for (const n of this.nubes) {
        const x = ((n.x + 450 + t * n.vel) % vuelta + vuelta) % vuelta - 450;
        ctx.drawImage(n.c, x + n.x0, n.y + n.y0, n.w, n.h);
      }
    }

    _nube(g, x, y, s, alfa) {
      const S = raiz.TRSprites;
      if (S && S.imagen("backdrop/nube.png")) { g.save(); g.globalAlpha = alfa; S.en(g, "backdrop/nube.png", x, y, { escala: s }); g.restore(); return; }
      g.save(); g.globalAlpha = alfa;
      g.fillStyle = "rgba(170,160,220,0.35)";
      for (const [dx, dy, rr] of [[-50, 14, 30], [0, 8, 40], [50, 14, 30]]) { g.beginPath(); g.arc(x + dx * s, y + (dy + 8) * s, rr * s, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = "#ffffff";
      for (const [dx, dy, rr] of [[-50, 10, 30], [-15, -8, 38], [25, -4, 34], [55, 10, 28], [0, 14, 34]]) { g.beginPath(); g.arc(x + dx * s, y + dy * s, rr * s, 0, Math.PI * 2); g.fill(); }
      g.restore();
    }

    _isla(g, x, y, r) {
      const S = raiz.TRSprites;
      if (S && S.en(g, "backdrop/isla.png", x, y)) return;
      g.fillStyle = "#b39ac8";
      g.beginPath(); g.moveTo(x - 90, y); g.lineTo(x + 90, y); g.lineTo(x + 40, y + 50); g.lineTo(x, y + 80); g.lineTo(x - 50, y + 45); g.closePath(); g.fill();
      g.fillStyle = "#a7d873"; g.beginPath(); g.ellipse(x, y, 92, 14, 0, 0, Math.PI * 2); g.fill();
      // castillito
      g.fillStyle = "#f4e6f6";
      g.fillRect(x - 28, y - 46, 56, 40); g.fillRect(x - 40, y - 60, 16, 54); g.fillRect(x + 24, y - 60, 16, 54); g.fillRect(x - 8, y - 74, 16, 30);
      g.fillStyle = "#e58fb6";
      for (const [cx, cy, w] of [[x - 32, y - 60, 12], [x + 32, y - 60, 12], [x, y - 74, 12]]) { g.beginPath(); g.moveTo(cx - w, cy); g.lineTo(cx, cy - 22); g.lineTo(cx + w, cy); g.closePath(); g.fill(); }
      void r;
    }

    // Roca facetada con césped arriba.
    _roca(g, t, P, r) {
      const { x, y, w, h } = t;
      const S = raiz.TRSprites;
      const roca = S && S.patron(g, "textures/roca.png", P.roca[0]), cesped = S && S.patron(g, "textures/cesped.png", P.cesped[1]);
      g.save();
      // sombra
      g.fillStyle = "rgba(60,30,70,0.18)"; g.beginPath(); g.roundRect(x + 8, y + 12, w, h, 18); g.fill();
      g.beginPath(); g.roundRect(x, y, w, h, [18, 18, 6, 6]); g.clip();
      g.fillStyle = P.roca[0]; g.fillRect(x, y, w, h);
      if (roca && cesped) {          // (con sprites: la cara de piedras y la franja de césped, teñidas del paisaje)
        g.fillStyle = roca; g.fillRect(x, y, w, h);
        const luz = g.createLinearGradient(x, 0, x + w, 0);
        luz.addColorStop(0, "rgba(255,255,255,0.12)"); luz.addColorStop(0.15, "rgba(255,255,255,0)"); luz.addColorStop(0.9, "rgba(60,20,60,0)"); luz.addColorStop(1, "rgba(60,20,60,0.14)");
        g.fillStyle = luz; g.fillRect(x, y, w, h);
        const abajo = g.createLinearGradient(0, y, 0, y + h);
        abajo.addColorStop(0, "rgba(60,20,60,0)"); abajo.addColorStop(1, "rgba(60,20,60,0.3)");
        g.fillStyle = abajo; g.fillRect(x, y, w, h);
        g.restore();
        // la franja de césped: 64 de alto, desde 14 por encima del borde (se repite a lo ancho)
        g.save();
        g.translate(0, y - 14);
        g.beginPath(); g.roundRect(x - 8, 0, w + 16, 64, [12, 12, 4, 4]); g.clip();
        g.fillStyle = cesped; g.fillRect(x - 8, 0, w + 16, 64);
        g.restore();
        return;
      }
      // facetas: rejilla de triángulos con tonos un poco distintos
      const paso = 70;
      for (let fy = y; fy < y + h; fy += paso) {
        for (let fx = x - paso; fx < x + w + paso; fx += paso) {
          const j = (fy / paso) % 2 ? paso / 2 : 0;
          const a = { x: fx + j + (r() - 0.5) * 20, y: fy + (r() - 0.5) * 16 };
          const b = { x: fx + j + paso + (r() - 0.5) * 20, y: fy + (r() - 0.5) * 16 };
          const c = { x: fx + j + paso / 2 + (r() - 0.5) * 20, y: fy + paso + (r() - 0.5) * 16 };
          g.fillStyle = r() < 0.5 ? P.roca[1] : P.roca[2];
          g.globalAlpha = 0.55 + r() * 0.35;
          g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.lineTo(c.x, c.y); g.closePath(); g.fill();
        }
      }
      g.globalAlpha = 1;
      // luz a la izquierda y sombra abajo
      const luz = g.createLinearGradient(x, 0, x + w, 0);
      luz.addColorStop(0, "rgba(255,255,255,0.18)"); luz.addColorStop(0.15, "rgba(255,255,255,0)"); luz.addColorStop(0.9, "rgba(60,20,60,0)"); luz.addColorStop(1, "rgba(60,20,60,0.16)");
      g.fillStyle = luz; g.fillRect(x, y, w, h);
      const abajo = g.createLinearGradient(0, y, 0, y + h);
      abajo.addColorStop(0, "rgba(60,20,60,0)"); abajo.addColorStop(1, "rgba(60,20,60,0.28)");
      g.fillStyle = abajo; g.fillRect(x, y, w, h);
      g.restore();
      // césped: capa gruesa con "gotas" por el borde
      g.fillStyle = P.cesped[1];
      g.beginPath(); g.moveTo(x - 6, y + 6);
      g.lineTo(x - 6, y + 22);
      for (let gx = x - 6; gx < x + w + 6; gx += 22) {
        const d = 10 + r() * 14;
        g.quadraticCurveTo(gx + 5, y + 22 + d, gx + 11, y + 22 + d * 0.6);
        g.quadraticCurveTo(gx + 17, y + 18, gx + 22, y + 22);
      }
      g.lineTo(x + w + 6, y + 6); g.closePath(); g.fill();
      g.fillStyle = P.cesped[0]; g.beginPath(); g.roundRect(x - 6, y - 4, w + 12, 22, 11); g.fill();
      g.fillStyle = P.cesped[2]; g.beginPath(); g.roundRect(x + 4, y - 2, w - 8, 6, 3); g.fill();
    }

    _decor(g, d, r) {
      const { x, y } = d, s = d.s || 1;
      const S = raiz.TRSprites;
      if (S && ["arbol", "flor", "seta", "roca"].includes(d.tipo) && S.en(g, `decor/${d.tipo}.png`, x, y, { escala: s })) return;
      if (d.tipo === "flor") {
        for (let i = 0; i < 3; i++) {
          const fx = x + (i - 1) * 14 * s, fy = y - 8 - (i % 2) * 6;
          g.strokeStyle = "#5f9e3c"; g.lineWidth = 2; g.beginPath(); g.moveTo(fx, y); g.lineTo(fx, fy); g.stroke();
          g.fillStyle = ["#ffffff", "#ffd1e3", "#fff2a8"][i];
          for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; g.beginPath(); g.arc(fx + Math.cos(a) * 4, fy + Math.sin(a) * 4, 3.4, 0, Math.PI * 2); g.fill(); }
          g.fillStyle = "#f6c445"; g.beginPath(); g.arc(fx, fy, 2.6, 0, Math.PI * 2); g.fill();
        }
      } else if (d.tipo === "arbusto") {
        this._matorral(g, x, y + 4, 34 * s, "#88c95a");
      } else if (d.tipo === "arbol") {
        g.fillStyle = "#9b6b4a"; g.beginPath(); g.roundRect(x - 7, y - 70 * s, 14, 70 * s, 5); g.fill();
        for (const [dx, dy, rr, c] of [[-26, -80, 34, "#7cc057"], [24, -86, 32, "#7cc057"], [0, -112, 40, "#93d36a"], [-6, -96, 26, "#a8e07c"]]) {
          g.fillStyle = c; g.beginPath(); g.arc(x + dx * s, y + dy * s, rr * s, 0, Math.PI * 2); g.fill();
        }
      } else if (d.tipo === "seta") {
        g.fillStyle = "#fff3e6"; g.beginPath(); g.roundRect(x - 6, y - 20, 12, 20, 4); g.fill();
        g.fillStyle = "#ef6f6c"; g.beginPath(); g.ellipse(x, y - 20, 18, 12, 0, Math.PI, 0); g.fill();
        g.fillStyle = "#ffffff"; for (const [dx, dy] of [[-8, -24], [5, -27], [10, -22]]) { g.beginPath(); g.arc(x + dx, y + dy, 2.6, 0, Math.PI * 2); g.fill(); }
      } else if (d.tipo === "roca") {
        g.fillStyle = "#b9a7c9"; g.beginPath(); g.moveTo(x - 50, y); g.lineTo(x - 30, y - 40); g.lineTo(x + 20, y - 46); g.lineTo(x + 50, y); g.closePath(); g.fill();
        g.fillStyle = "#cfc0dc"; g.beginPath(); g.moveTo(x - 30, y - 40); g.lineTo(x + 20, y - 46); g.lineTo(x, y); g.closePath(); g.fill();
      }
      void r;
    }

    _matorral(g, x, y, r, color) {
      const S = raiz.TRSprites;
      if (S && S.en(g, "decor/arbusto.png", x, y + 0.6 * r, { color, escala: r / 34 })) return;
      g.fillStyle = color;
      for (const [dx, dy, k] of [[-0.8, -0.3, 0.7], [0.8, -0.3, 0.7], [0, -0.7, 0.85], [-0.3, -0.2, 0.8], [0.4, -0.1, 0.75]]) {
        g.beginPath(); g.arc(x + dx * r, y + dy * r, k * r, 0, Math.PI * 2); g.fill();
      }
      g.fillStyle = "rgba(255,255,255,0.18)"; g.beginPath(); g.arc(x - 0.2 * r, y - 0.9 * r, 0.3 * r, 0, Math.PI * 2); g.fill();
    }

    _agua(g, nivelAgua, P, r, ext) {
      const { ancho, alto } = this.C.mundo;
      const ag = g.createLinearGradient(0, nivelAgua, 0, alto + 200);
      ag.addColorStop(0, P.agua[0] + "e6"); ag.addColorStop(1, P.agua[1]);
      g.fillStyle = ag; g.fillRect(-ext, nivelAgua, ancho + 2 * ext, alto - nivelAgua + 400);
      g.strokeStyle = "rgba(255,255,255,0.55)"; g.lineWidth = 3; g.lineCap = "round";
      for (let i = 0; i < 26; i++) { const x = r() * ancho, y = nivelAgua + 12 + r() * (alto - nivelAgua); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 12, y - 5, x + 24, y); g.stroke(); }
      g.fillStyle = "#7fc96a";
      for (let i = 0; i < 5; i++) { const x = 100 + r() * (ancho - 200); g.beginPath(); g.ellipse(x, nivelAgua + 20 + r() * 30, 18, 6, 0, 0.3, Math.PI * 2 - 0.1); g.fill(); }
    }

    // La casa de los tinis: tejado de tienda (morado, o del color de su grupo) y puerta que brilla.
    _casa(g, c, P) {
      const { x, y } = c;
      const tejado = c.color ? raiz.TRCriaturas.GRUPOS[c.color] : "#b783d8";
      const S = raiz.TRSprites;
      if (S && S.imagen("buildings/casa.png")) {     // (con sprites: la casa, su tejado teñido, y la banderita)
        g.save();
        const brillo = g.createRadialGradient(x, y - 40, 4, x, y - 40, 60);
        brillo.addColorStop(0, "rgba(255,240,170,0.6)"); brillo.addColorStop(1, "rgba(255,240,170,0)");
        g.fillStyle = brillo; g.fillRect(x - 70, y - 110, 140, 110);
        S.en(g, "buildings/casa.png", x, y);
        S.en(g, "buildings/casa-tejado.png", x, y, { color: tejado });
        const s = c.dir < 0 ? -1 : 1, px = x - s * 58;
        g.strokeStyle = "#8b5a2b"; g.lineWidth = 3; g.beginPath(); g.moveTo(px, y); g.lineTo(px, y - 120); g.stroke();
        g.fillStyle = "#ffffff"; g.beginPath(); g.moveTo(px, y - 120); g.lineTo(px - s * 39, y - 110); g.lineTo(px, y - 98); g.closePath(); g.fill();
        g.fillStyle = tejado; g.beginPath(); g.arc(px - s * 15, y - 109, 6, 0, Math.PI * 2); g.fill();
        g.restore();
        return;
      }
      g.save();
      const brillo = g.createRadialGradient(x, y - 40, 4, x, y - 40, 60);
      brillo.addColorStop(0, "rgba(255,240,170,0.6)"); brillo.addColorStop(1, "rgba(255,240,170,0)");
      g.fillStyle = brillo; g.fillRect(x - 70, y - 110, 140, 110);
      g.fillStyle = "#fbe7d0"; g.beginPath(); g.roundRect(x - 46, y - 74, 92, 74, 10); g.fill();
      g.fillStyle = "#ffd77a"; g.beginPath(); g.roundRect(x - 20, y - 52, 40, 52, [20, 20, 0, 0]); g.fill();
      g.fillStyle = "#fff4c4"; g.beginPath(); g.roundRect(x - 13, y - 44, 26, 44, [13, 13, 0, 0]); g.fill();
      g.fillStyle = tejado;
      g.beginPath(); g.moveTo(x - 64, y - 66); g.quadraticCurveTo(x - 20, y - 130, x, y - 140); g.quadraticCurveTo(x + 20, y - 130, x + 64, y - 66); g.closePath(); g.fill();
      g.fillStyle = "rgba(60,20,80,0.18)";
      for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(x - 55 + i * 22, y - 66, 11, 0, Math.PI); g.fill(); }
      g.fillStyle = "#f6c445"; g.beginPath(); g.arc(x, y - 142, 6, 0, Math.PI * 2); g.fill();
      // banderita con un tini (hacia donde salen)
      const s = c.dir < 0 ? -1 : 1, px = x - s * 52;
      g.strokeStyle = "#8b5a2b"; g.lineWidth = 3; g.beginPath(); g.moveTo(px, y); g.lineTo(px, y - 120); g.stroke();
      g.fillStyle = "#ffffff"; g.beginPath(); g.moveTo(px, y - 120); g.lineTo(px - s * 39, y - 110); g.lineTo(px, y - 98); g.closePath(); g.fill();
      g.fillStyle = tejado; g.beginPath(); g.arc(px - s * 15, y - 109, 6, 0, Math.PI * 2); g.fill();
      g.restore();
      void P;
    }

    // La meta: casita con una estrella en el tejado (rosa, o del color de los que pueden entrar).
    _meta(g, m) {
      const { x, y } = m;
      const tejado = m.color ? raiz.TRCriaturas.GRUPOS[m.color] : "#ef7f9a";
      const S = raiz.TRSprites;
      if (S && S.imagen("buildings/meta.png")) {     // (con sprites: la casita, su tejado teñido y la estrella de la puerta)
        S.en(g, "buildings/meta.png", x, y);
        S.en(g, "buildings/meta-tejado.png", x, y, { color: tejado });
        DP.estrella(g, x, y - 38, 14, "#ffffff");
        DP.estrella(g, x, y - 150, 13, "#ffd34d");
        return;
      }
      g.save();
      g.fillStyle = "#fde2cf"; g.beginPath(); g.roundRect(x - 50, y - 84, 100, 84, 8); g.fill();
      g.fillStyle = "#c98a4b"; g.fillRect(x - 54, y - 8, 108, 8);
      g.fillStyle = "#ffe48a"; g.beginPath(); g.roundRect(x - 26, y - 62, 52, 62, [26, 26, 0, 0]); g.fill();
      DP.estrella(g, x, y - 34, 14, "#ffffff");
      g.fillStyle = tejado;
      g.beginPath(); g.moveTo(x - 66, y - 78); g.lineTo(x, y - 136); g.lineTo(x + 66, y - 78); g.lineTo(x + 56, y - 70); g.lineTo(x, y - 120); g.lineTo(x - 56, y - 70); g.closePath(); g.fill();
      g.fillStyle = "rgba(255,255,255,0.3)"; g.beginPath(); g.moveTo(x - 56, y - 76); g.lineTo(x, y - 126); g.lineTo(x + 56, y - 76); g.lineTo(x + 44, y - 74); g.lineTo(x, y - 112); g.lineTo(x - 44, y - 74); g.closePath(); g.fill();
      g.restore();
    }

    // ---------------------------------------------------------------- tinis

    _tini(ctx, k, t) {
      const e = k.estado;
      let x = k.x, y = k.y, alfa = 1, escalaY = 1;
      const anda = e === "caminar";
      if (anda) y -= Math.abs(Math.sin(k.anim * 11)) * 3;
      if (e === "celebrar") y -= Math.abs(Math.sin(k.t * 9)) * 26;
      if (e === "mareado") alfa = Math.max(0, 1 - k.t / 2.2);
      if (e === "caer" && k.vy > 0) escalaY = 1.06;
      ctx.save();
      ctx.globalAlpha = alfa;
      // sombra
      if (anda || e === "celebrar") { ctx.fillStyle = "rgba(60,30,60,0.2)"; ctx.beginPath(); ctx.ellipse(k.x, k.y, 17, 4.5, 0, 0, Math.PI * 2); ctx.fill(); }
      ctx.translate(x, y);
      ctx.scale(1.3, 1.3);
      const frente = e === "subir" || e === "bajar" ? 0 : k.dir;
      // pies
      ctx.fillStyle = "#e9a98f";
      const paso = anda ? Math.sin(k.anim * 11) * 4 : e === "subir" || e === "bajar" ? Math.sin(k.t * 12) * 3 : 0;
      ctx.beginPath(); ctx.ellipse(-6 + paso, -2, 5, 3.4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(6 - paso, -2, 5, 3.4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.scale(1, escalaY);
      // orejas de hoja (hacia atrás; arriba al caer o volar)
      const arriba = e === "caer" || e === "volar" || e === "celebrar";
      const aleteo = e === "volar" ? Math.sin(t * 25) * 0.3 : Math.sin(k.anim * 5) * 0.08;
      // (con sprites: la oreja de hoja teñida y el cuerpo en 3D; están en unidades del mundo, y aquí
      // se dibuja a escala 1,3)
      const S = raiz.TRSprites, oreja = S && S.tenida("characters/tini-oreja.png", k.color), bola = S && S.imagen("characters/tini-cuerpo.png");
      for (const lado of [-1, 1]) {
        ctx.save();
        ctx.translate(lado * 5 - frente * 3, -32);
        const base = frente ? -frente * (arriba ? 0.3 : 1.0) : lado * 0.5;
        ctx.rotate(base + lado * (arriba ? 0.35 : 0.15) + aleteo * lado - (frente ? 0 : 0));
        if (oreja) ctx.drawImage(oreja, -12 / 1.3, -40 / 1.3, 24 / 1.3, 44 / 1.3);
        else {
          ctx.fillStyle = k.color;
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-9, -12, 0, -26); ctx.quadraticCurveTo(9, -12, 0, 0); ctx.fill();
          ctx.strokeStyle = "rgba(0,0,0,0.15)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, -2); ctx.lineTo(0, -22); ctx.stroke();
        }
        ctx.restore();
      }
      // cuerpo
      if (bola) ctx.drawImage(bola, -30 / 1.3, -54 / 1.3, 60 / 1.3, 60 / 1.3);
      else {
        const cuerpo = ctx.createRadialGradient(-5 * (frente || 1), -26, 3, 0, -18, 20);
        cuerpo.addColorStop(0, "#fff1e6"); cuerpo.addColorStop(1, "#f1c9b1");
        ctx.fillStyle = cuerpo;
        ctx.beginPath(); ctx.ellipse(0, -18, 16, 17, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "rgba(160,100,90,0.35)"; ctx.lineWidth = 1.5; ctx.stroke();
      }
      // cara
      const fx = frente * 5;
      if (e === "mareado") {
        ctx.strokeStyle = "#3b2a3a"; ctx.lineWidth = 1.8;
        for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(fx + s * 5.5, -21, 2.8, 0, Math.PI * 1.6); ctx.stroke(); }
      } else {
        for (const s of [-1, 1]) {
          ctx.fillStyle = "#2f2233"; ctx.beginPath(); ctx.ellipse(fx + s * 5.5, -21, 2.4, 3.3, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(fx + s * 5.5 + 0.8, -22.4, 1, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.fillStyle = "rgba(240,120,140,0.45)";
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(fx + s * 10, -15, 3.4, 2.2, 0, 0, Math.PI * 2); ctx.fill(); }
      ctx.strokeStyle = "#5a3a40"; ctx.lineWidth = 1.6;
      if (e === "caer" || e === "volar") { ctx.beginPath(); ctx.arc(fx, -13, 2.2, 0, Math.PI * 2); ctx.stroke(); }
      else { ctx.beginPath(); ctx.arc(fx, -15.5, 3, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); }
      ctx.restore();
      // con globo: el hilo y el globo encima de la cabeza
      if (e === "globo") {
        ctx.save();
        ctx.strokeStyle = "rgba(75,58,90,0.6)"; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(x, y - 44); ctx.quadraticCurveTo(x - k.dir * 6, y - 66, x, y - 86); ctx.stroke();
        DP.globoDibujo(ctx, x + Math.sin(t * 3 + k.id) * 2, y - 104, 18, k.color);
        ctx.restore();
      }
      // burbuja
      if (e === "mareado") {
        ctx.save(); ctx.globalAlpha = alfa;
        ctx.strokeStyle = "rgba(255,255,255,0.9)"; ctx.fillStyle = "rgba(180,225,255,0.25)"; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(x, y - 26, 36, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "rgba(255,255,255,0.8)"; ctx.beginPath(); ctx.ellipse(x - 13, y - 44, 8, 4.5, -0.6, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }

    // ---------------------------------------------------------------- bayas, previsualización y fiesta

    // Una baya: racimo de bolitas moradas con una hoja (y un brillo que llama la atención).
    _baya(ctx, x, y, t, escala = 1) {
      ctx.save();
      ctx.translate(x, y + Math.sin(t * 2.5 + x) * 4);
      ctx.scale(escala, escala);
      const halo = ctx.createRadialGradient(0, 0, 4, 0, 0, 30);
      halo.addColorStop(0, "rgba(255,240,180,0.55)"); halo.addColorStop(1, "rgba(255,240,180,0)");
      ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.fill();
      const S = raiz.TRSprites;
      if (S && S.en(ctx, "elements/baya.png", 0, 0)) { ctx.restore(); return; }
      for (const [dx, dy] of [[-6, -3], [6, -3], [0, 6], [-7, 8], [7, 8], [0, -9]]) {
        ctx.fillStyle = "#8a3fd1"; ctx.beginPath(); ctx.arc(dx, dy + 2, 7, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#b46ef0"; ctx.beginPath(); ctx.arc(dx - 2, dy, 3, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = "#6cc04a";
      ctx.beginPath(); ctx.ellipse(-5, -15, 8, 4, -0.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(6, -15, 8, 4, 0.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // El recorrido que harán los tinis (antes de pulsar ▶): puntitos que avanzan y una señal
    // donde acaba: ✓ en la meta, ! donde se caen y ? donde se quedan dando vueltas.
    _prevision(ctx, t) {
      for (const pv of this.prevision || []) this._unaPrevision(ctx, t, pv);
    }

    _unaPrevision(ctx, t, pv) {
      if (!pv || pv.puntos.length < 2) return;
      const tinte = pv.color ? raiz.TRCriaturas.GRUPOS[pv.color] : null;
      ctx.save();
      const n = pv.puntos.length;
      for (let i = 0; i < n; i++) {
        const p = pv.puntos[i];
        const ola = (i - t * 12) % 14;
        const brilla = ola > -2 && ola < 0;
        ctx.globalAlpha = Math.min(1, 0.35 + (1 - i / n) * 0.5) * (brilla ? 1 : 0.75);
        ctx.fillStyle = brilla ? "#ffffff" : tinte || "rgba(255,255,255,0.85)";
        ctx.strokeStyle = "rgba(75,58,90,0.35)"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(p.x, p.y, brilla ? 6 : 4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      const fin = pv.puntos[n - 1];
      const marca = { meta: ["#4cc35a", "✓"], agua: ["#e5534b", "!"], mareo: ["#e5534b", "!"], fuera: ["#e5534b", "!"], atascado: ["#f2a33a", "?"] }[pv.final];
      if (marca) {
        const r = 20 + Math.sin(t * 5) * 2;
        ctx.fillStyle = marca[0]; ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(fin.x, fin.y - 34, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#ffffff"; ctx.font = "bold 28px 'Trebuchet MS', sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(marca[1], fin.x, fin.y - 33);
      }
      ctx.restore();
    }

    // Al ganar, los rescatados bailan delante de su casa (cada color, delante de la suya).
    _fiesta(ctx, t, n) {
      const metas = TRMundo.metas(this.juego.partida.nivel);
      const { COLORES, GRUPOS } = raiz.TRCriaturas;
      const porMeta = Math.ceil(Math.min(n, 10) / metas.length);
      metas.forEach((m, j) => {
        for (let i = 0; i < porMeta; i++) {
          const lado = i % 2 ? 1 : -1, fila = Math.floor(i / 2);
          const x = m.x + lado * (70 + fila * 34), y = m.y;
          const color = m.color ? GRUPOS[m.color] : COLORES[(i + j) % COLORES.length];
          this._tini(ctx, { x, y, dir: -lado, estado: "celebrar", t: t + i * 0.13 + j * 0.3, anim: t, color }, t);
        }
      });
    }

    // Botones (rojos; verdes al pisarlos) y puertas (bajan al suelo al abrirse).
    // (los erizos se dibujan después de las piezas, con `delante`, para que no los tape una rampa)
    _elementos(ctx, t, delante = false) {
      const mundo = this.juego.mundo;
      const els = (this.juego.partida.nivel.elementos || []);
      this.aperturas = this.aperturas || new Map();
      for (const e of els) {
        if (delante && e.tipo !== "erizo") continue;
        if (e.tipo === "boton") {
          const pulsado = mundo.abiertas.has(e.abre);
          const S = raiz.TRSprites;
          if (S && S.imagen("elements/boton-tapa.png")) {     // (con sprites: la tapa, roja o verde, se hunde al pisarla)
            S.en(ctx, "elements/boton-tapa.png", e.x, e.y + (pulsado ? 8 : 0), { color: pulsado ? "#4cc35a" : "#e5534b" });
            S.en(ctx, "elements/boton.png", e.x, e.y);
          } else {
            ctx.fillStyle = "#8b99ad"; DP.redondo(ctx, e.x - 32, e.y - 7, 64, 7, 3); ctx.fill();
            ctx.fillStyle = pulsado ? "#4cc35a" : "#e5534b";
            DP.redondo(ctx, e.x - 24, e.y - (pulsado ? 11 : 19), 48, pulsado ? 5 : 13, 6); ctx.fill();
            ctx.fillStyle = "rgba(255,255,255,0.45)"; DP.redondo(ctx, e.x - 18, e.y - (pulsado ? 10 : 17), 24, 3, 2); ctx.fill();
          }
          // un cable de puntitos hasta su puerta, para que se entienda qué abre
          const p = els.find((o) => o.id === e.abre);
          if (p) {
            const destino = p.tipo === "cinta" ? { x: (p.x1 + p.x2) / 2, y: p.y - 8 } : { x: p.x, y: p.y - p.alto - 6 };
            ctx.save(); ctx.setLineDash([3, 12]); ctx.lineCap = "round"; ctx.lineWidth = 5; ctx.lineDashOffset = -t * 20;
            ctx.strokeStyle = pulsado ? "rgba(76,195,90,0.6)" : "rgba(229,83,75,0.45)";
            ctx.beginPath(); ctx.moveTo(e.x, e.y - 14);
            ctx.quadraticCurveTo((e.x + destino.x) / 2, Math.min(e.y, destino.y) - 80, destino.x, destino.y); ctx.stroke();
            ctx.restore();
          }
        } else if (e.tipo === "cinta") {
          // Cinta con rodillos y flechas que avanzan en su sentido.
          const v = mundo.velCinta({ cinta: e }), w = e.x2 - e.x1, y0 = e.y;
          ctx.fillStyle = "#5f6b7d"; DP.redondo(ctx, e.x1, y0, w, 24, 12); ctx.fill();
          ctx.save(); DP.redondo(ctx, e.x1 + 6, y0 + 3, w - 12, 18, 9); ctx.clip();
          ctx.fillStyle = "#7c889a"; ctx.fillRect(e.x1, y0, w, 24);
          const paso = 44, despl = (((t * v) % paso) + paso) % paso, d = Math.sign(v) || 1;
          ctx.strokeStyle = "#ffd34d"; ctx.lineWidth = 5; ctx.lineCap = "round"; ctx.lineJoin = "round";
          for (let x = e.x1 - paso + despl; x < e.x2 + paso; x += paso) {
            ctx.beginPath(); ctx.moveTo(x - 6 * d, y0 + 6); ctx.lineTo(x + 4 * d, y0 + 12); ctx.lineTo(x - 6 * d, y0 + 18); ctx.stroke();
          }
          ctx.restore();
          ctx.fillStyle = "#c9ced6"; ctx.strokeStyle = "#3f4a5a"; ctx.lineWidth = 2.5;
          for (const x of [e.x1 + 12, e.x2 - 12]) {
            ctx.beginPath(); ctx.arc(x, y0 + 12, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            const a = (t * v) / 8;
            ctx.beginPath(); ctx.moveTo(x, y0 + 12); ctx.lineTo(x + 7 * Math.cos(a), y0 + 12 + 7 * Math.sin(a)); ctx.stroke();
          }
        } else if (e.tipo === "charco") {
          // Charco con reflejos y ondas.
          const cx = (e.x1 + e.x2) / 2, rx = (e.x2 - e.x1) / 2 + 6;
          ctx.fillStyle = "#6fb8e8"; ctx.beginPath(); ctx.ellipse(cx, e.y - 2, rx, 9, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#a9dcfa"; ctx.beginPath(); ctx.ellipse(cx - rx * 0.3, e.y - 4, rx * 0.4, 3, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = "rgba(255,255,255,0.7)"; ctx.lineWidth = 2;
          for (let i = 0; i < 2; i++) {
            const u = (t * 0.6 + i / 2) % 1;
            ctx.globalAlpha = 1 - u;
            ctx.beginPath(); ctx.ellipse(cx + rx * 0.25, e.y - 2, 6 + u * rx * 0.5, 2 + u * 4, 0, 0, Math.PI * 2); ctx.stroke();
          }
          ctx.globalAlpha = 1;
        } else if (e.tipo === "erizo" && delante) {
          // Erizo dormido: bolita marrón con púas, ojitos cerrados y "Zzz".
          const { x, y } = e, resp = Math.sin(t * 2) * 1.5;
          const S = raiz.TRSprites;
          if (S && S.imagen("elements/erizo.png")) {      // (con sprites: el erizo en 3D que respira; los ojos y los «z», encima)
            ctx.save(); ctx.translate(x, y); ctx.scale(1, 1 + resp * 0.012); S.en(ctx, "elements/erizo.png", 0, 0); ctx.restore();
            ctx.strokeStyle = "#3b2a2a"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x - 24, y - 20, 4, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
            ctx.fillStyle = "rgba(240,120,140,0.45)"; ctx.beginPath(); ctx.arc(x - 18, y - 11, 3.5, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = "#4b3a5a"; ctx.font = "bold 18px 'Trebuchet MS', sans-serif"; ctx.textAlign = "center";
            for (let i = 0; i < 3; i++) { const u = (t * 0.5 + i / 3) % 1; ctx.globalAlpha = Math.sin(u * Math.PI); ctx.fillText("z", x + 14 + u * 22, y - 56 - u * 40); }
            ctx.globalAlpha = 1;
            continue;
          }
          ctx.fillStyle = "#7a5238";
          ctx.beginPath();
          for (let i = 0; i <= 12; i++) {
            const a = Math.PI + (i / 12) * Math.PI, r = i % 2 ? 30 : 40 + resp;
            ctx.lineTo(x + 4 + Math.cos(a) * r, y - 2 + Math.sin(a) * r * 1.05);
          }
          ctx.closePath(); ctx.fill();
          ctx.fillStyle = "#f1d3b5"; ctx.beginPath(); ctx.ellipse(x - 22, y - 14, 18, 14, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#3b2a2a"; ctx.beginPath(); ctx.arc(x - 38, y - 14, 4, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = "#3b2a2a"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x - 22, y - 18, 4, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
          ctx.fillStyle = "rgba(240,120,140,0.45)"; ctx.beginPath(); ctx.arc(x - 18, y - 9, 3.5, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#4b3a5a"; ctx.font = "bold 18px 'Trebuchet MS', sans-serif"; ctx.textAlign = "center";
          for (let i = 0; i < 3; i++) {
            const u = (t * 0.5 + i / 3) % 1;
            ctx.globalAlpha = Math.sin(u * Math.PI);
            ctx.fillText("z", x + 14 + u * 22, y - 50 - u * 40);
          }
          ctx.globalAlpha = 1;
        } else if (e.tipo === "puerta") {
          const abierta = mundo.abiertas.has(e.id);
          if (abierta && !this.aperturas.has(e.id)) this.aperturas.set(e.id, t);
          if (!abierta) this.aperturas.delete(e.id);
          const u = abierta ? Math.min(1, (t - this.aperturas.get(e.id)) / 0.5) : 0;
          const h = e.alto * (1 - u);
          if (h < 1) continue;
          ctx.save();
          ctx.beginPath(); ctx.rect(e.x - 30, e.y - e.alto - 30, 60, e.alto + 30); ctx.clip();
          const y0 = e.y - h;
          const S = raiz.TRSprites;
          if (S && S.en(ctx, "elements/puerta.png", e.x, y0 + 240)) { ctx.restore(); continue; }   // (con sprite: la puerta, recortada al bajar)
          ctx.fillStyle = "#c98a4b"; DP.redondo(ctx, e.x - 15, y0, 30, h, 6); ctx.fill();
          ctx.save(); DP.redondo(ctx, e.x - 15, y0, 30, h, 6); ctx.clip();
          ctx.strokeStyle = "rgba(255,214,90,0.9)"; ctx.lineWidth = 7;
          for (let yy = y0 - 30; yy < e.y + 30; yy += 28) { ctx.beginPath(); ctx.moveTo(e.x - 20, yy + 20); ctx.lineTo(e.x + 20, yy - 10); ctx.stroke(); }
          ctx.restore();
          ctx.strokeStyle = "#8b5a2b"; ctx.lineWidth = 3; DP.redondo(ctx, e.x - 15, y0, 30, h, 6); ctx.stroke();
          ctx.restore();
        }
      }
    }

    // ---------------------------------------------------------------- partículas

    polvo(x, y, color = "#ffffff", n = 8, fuerza = 1) {
      if (this.ef) { this.ef.lanzar("polvo", x, y, { color, n, fuerza }); return; }
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, v = (30 + Math.random() * 80) * fuerza;
        this.particulas.push({ tipo: "polvo", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, vida: 0, max: 0.5 + Math.random() * 0.3, tam: 3 + Math.random() * 4, color });
      }
    }
    chispas(x, y, n = 10) {
      if (this.ef) { this.ef.lanzar("estrellitas", x, y, { n, colores: ["#ffd34d", "#ffffff"] }); return; }
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4, v = 120 + Math.random() * 180;
        this.particulas.push({ tipo: "estrella", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vida: 0, max: 0.9 + Math.random() * 0.4, tam: 5 + Math.random() * 5, color: Math.random() < 0.5 ? "#ffd34d" : "#ffffff" });
      }
    }
    // Fiesta (todos rescatados): confeti de colores, purpurina y un destello.
    confeti(x, y, n = 70) {
      const cs = ["#ff9aa2", "#ffcf8a", "#fff3a0", "#b5ead7", "#9fd3f7", "#c7b8f5", "#ffd34d"];
      if (this.ef) {
        this.ef.lanzar("confeti", x, y, { n, colores: cs, fuerza: 0.9 });
        this.ef.lanzar("purpurina", x, y, { n: Math.round(n * 0.7), fuerza: 0.9 });
        this.ef.lanzar("destello", x, y + 40, { tam: 44 });
        return;
      }
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2, v = 300 + Math.random() * 500;
        this.particulas.push({ tipo: Math.random() < 0.3 ? "estrella" : "confeti", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vida: 0, max: 1.6 + Math.random(), tam: 7 + Math.random() * 7, color: cs[i % cs.length], ang: Math.random() * 6, va: (Math.random() - 0.5) * 10 });
      }
    }
    salpicar(x, y) {
      if (this.ef) { this.ef.lanzar("gotas", x, y, { n: 14, color: "#e6f6ff", abre: 0.8 }); this.ef.lanzar("onda", x, y, { color: "#ffffff", hasta: 50, aplana: 0.3, alfa: 0.6 }); return; }
      for (let i = 0; i < 12; i++) {
        const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.6, v = 120 + Math.random() * 160;
        this.particulas.push({ tipo: "gota", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vida: 0, max: 0.7, tam: 3 + Math.random() * 3, color: "#e6f6ff" });
      }
    }

    llegada(x, y, color) {
      if (!this.ef) return this.chispas(x, y - 30, 10);
      this.ef.lanzar("destello", x, y - 40, { tam: 36 });
      this.ef.lanzar("estrellitas", x, y - 30, { n: 8, colores: ["#ffd34d", "#ffffff", color || "#ffffff"] });
      this.ef.lanzar("confeti", x, y - 40, { n: 14, fuerza: 0.5 });
    }
    aterrizaje(x, y) { if (this.ef) this.ef.lanzar("onda", x, y, { color: "#ffffff", tam: 8, hasta: 40, aplana: 0.3, alfa: 0.55, grosor: 5 }); }

    _particulas(ctx, dt) {
      if (this.ef) { this.ef.dibujar(ctx); return; }
      this.particulas = this.particulas.filter((p) => (p.vida += dt) < p.max);
      for (const p of this.particulas) {
        const u = p.vida / p.max;
        if (p.tipo === "polvo") { p.vx *= 0.9; p.vy *= 0.9; } else { p.vy += 900 * dt; }
        p.x += p.vx * dt; p.y += p.vy * dt;
        ctx.globalAlpha = Math.min(1, (1 - u) * 2);
        if (p.tipo === "estrella") DP.estrella(ctx, p.x, p.y, p.tam * (1 - u * 0.3), p.color);
        else if (p.tipo === "confeti") {
          p.ang += p.va * dt;
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.ang); ctx.scale(1, Math.cos(p.ang * 2));
          ctx.fillStyle = p.color; ctx.fillRect(-p.tam / 2, -p.tam / 3, p.tam, p.tam * 0.66); ctx.restore();
        } else { ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.tam * (p.tipo === "polvo" ? 1 + u : 1), 0, Math.PI * 2); ctx.fill(); }
      }
      ctx.globalAlpha = 1;
    }

    // ---------------------------------------------------------------- fotograma

    frame(t, dt) {
      const ctx = this.ctx;
      const { partida, piezas } = this.juego;
      // (si han llegado sprites desde la última vez, el fondo se vuelve a pintar con ellos)
      const nSprites = raiz.TRSprites ? raiz.TRSprites.cuantas() : 0;
      if (nSprites !== this._nSprites) { this._nSprites = nSprites; this.fondo = null; }
      if (!this.fondo) this._pintarFondo();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (this.cielo) {                    // el cielo, las nubes que pasan y el resto del paisaje
        ctx.drawImage(this.cielo, 0, 0);
        this._mundo(ctx); this._nubesQuePasan(ctx, t);
        ctx.setTransform(1, 0, 0, 1, 0, 0);
      }
      ctx.drawImage(this.fondo, 0, 0);
      this._mundo(ctx);
      if (this.ef) this.ef.actualizar(dt);

      // estrella sobre cada meta
      for (const m of TRMundo.metas(partida.nivel)) {
        ctx.save(); ctx.globalAlpha = 0.75 + 0.25 * Math.sin(t * 3);
        DP.estrella(ctx, m.x, m.y - 150 - 4 * Math.sin(t * 2), 18, "#ffd34d");
        ctx.restore();
      }
      this._elementos(ctx, t);

      // bayas que quedan por coger
      (partida.nivel.bayas || []).forEach((b, i) => { if (!partida.bayas.has(i)) this._baya(ctx, b.x, b.y, t); });
      if (partida.estado === "preparando" || partida.estado === "pausado") this._prevision(ctx, t);

      // piezas (los portales, con el color de su pareja)
      let nPortal = 0;
      const arrastradas = new Set(this.fantasmas.map((f) => f.origen).filter(Boolean));
      for (const p of piezas.piezas) {
        if (arrastradas.has(p.id)) continue;
        const op = p.tipo === "portal" ? { portal: Math.floor(nPortal++ / 2) } : {};
        if (p.tipo === "portal" && this.ef) this.ef.seguir("portal" + p.id, "chispas", p.x, p.y - 40, { colores: COLORES_PORTAL[op.portal % 3], ritmo: 5, escala: 0.6, fuerza: 0.5, brillo: true });
        p._golpe = this.golpes.get(p.id);
        DP.dibujar(ctx, p, t, op);
      }
      this._elementos(ctx, t, true);
      for (const k of partida.tinis) this._tini(ctx, k, t);
      if (partida.estado === "terminado" && partida.resultado && partida.resultado.ok) this._fiesta(ctx, t, partida.resultado.rescatados);
      for (const f of this.fantasmas) DP.dibujar(ctx, f.pieza, t, { fantasma: true, valida: f.valida });
      if (this.tutorial) DP.dibujar(ctx, this.tutorial, t, { fantasma: true, valida: true });
      this._particulas(ctx, dt);
    }
  }

  raiz.TREscena = Escena;
})(typeof self !== "undefined" ? self : this);
