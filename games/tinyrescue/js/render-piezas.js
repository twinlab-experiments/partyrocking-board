// Tiny Rescue: dibujo de las piezas (aspecto de juguete). Canvas 2D, todo por código.
//
//   TRDibujoPiezas.dibujar(ctx, pieza, t, op)   en coordenadas del mundo; (x, y) = centro de la base
//     op.fantasma   previsualización semitransparente (op.valida: verde o rojo)
//     op.portal     índice de la pareja de portales (para su color)
//   TRDibujoPiezas.icono(tipo, tamaño)          un <canvas> con la pieza, para el inventario
//
// Las formas son sencillas a propósito: se podrán imprimir en 3D como piezas físicas.
(function (raiz) {
  "use strict";

  const MADERA = "#c98a4b", MADERA_OSC = "#8b5a2b", MADERA_CLARA = "#e6ad6c", TINTA = "#5b3d2e";

  function redondo(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  }

  function estrella(ctx, x, y, r, color) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r;
      ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  // Tabla de madera con vetas.
  function tabla(ctx, x, y, w, h) {
    ctx.fillStyle = MADERA;
    redondo(ctx, x, y, w, h, Math.min(5, h / 2)); ctx.fill();
    ctx.fillStyle = MADERA_CLARA;
    redondo(ctx, x + 2, y + 1.5, w - 4, Math.max(2, h * 0.3), 3); ctx.fill();
    ctx.strokeStyle = MADERA_OSC; ctx.lineWidth = 2.5;
    redondo(ctx, x, y, w, h, Math.min(5, h / 2)); ctx.stroke();
  }

  // (con sprites: la pieza en 3D, y la de su orientación si la tiene: <pieza>-izq.png)
  const S = () => raiz.TRSprites;
  const conSprite = (ctx, ruta, p, op = {}) => !!(S() && S().en(ctx, ruta, p.x, p.y, op));

  const DIBUJOS = {
    puente(ctx, p) {
      const { x, y } = p;
      if (raiz.TRSprites && raiz.TRSprites.en(ctx, "pieces/puente.png", x, y)) return;
      // arco de apoyo
      ctx.strokeStyle = MADERA_OSC; ctx.lineWidth = 9; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(x - 104, y + 6); ctx.quadraticCurveTo(x, y + 46, x + 104, y + 6); ctx.stroke();
      ctx.strokeStyle = MADERA; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(x - 104, y + 5); ctx.quadraticCurveTo(x, y + 44, x + 104, y + 5); ctx.stroke();
      for (let i = -3; i <= 3; i++) {
        const xx = x + i * 28, yy = y + 6 + 30 * (1 - (i / 3.7) ** 2) * 0.55;
        ctx.strokeStyle = MADERA_OSC; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(xx, y + 4); ctx.lineTo(xx, yy); ctx.stroke();
      }
      // tablones
      for (let i = 0; i < 12; i++) tabla(ctx, x - 120 + i * 20 + 0.5, y - 6 + (i % 2) * 1, 19, 13);
    },

    rampa(ctx, p) {
      if (conSprite(ctx, p.orient === "izq" ? "pieces/rampa-izq.png" : "pieces/rampa.png", p)) return;
      const { x, y } = p, s = p.orient === "izq" ? -1 : 1;
      ctx.save(); ctx.translate(x, y); ctx.scale(s, 1);
      // cuña de césped
      ctx.fillStyle = "#8fca5c";
      ctx.beginPath(); ctx.moveTo(-80, 0); ctx.lineTo(80, 0); ctx.lineTo(80, -80); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#74b047";
      ctx.beginPath(); ctx.moveTo(40, 0); ctx.lineTo(80, 0); ctx.lineTo(80, -80); ctx.lineTo(60, -40); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#4f7d32"; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(-80, 0); ctx.lineTo(80, 0); ctx.lineTo(80, -80); ctx.closePath(); ctx.stroke();
      // tablón inclinado
      ctx.translate(0, -40); ctx.rotate(-Math.atan2(80, 160));
      const L = Math.hypot(160, 80);
      tabla(ctx, -L / 2 + 2, -8, L - 4, 12);
      ctx.strokeStyle = MADERA_OSC; ctx.lineWidth = 1.5;
      for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.moveTo(-L / 2 + (i * L) / 6, -8); ctx.lineTo(-L / 2 + (i * L) / 6, 4); ctx.stroke(); }
      ctx.restore();
    },

    escalera(ctx, p) {
      if (conSprite(ctx, "pieces/escalera.png", p)) return;
      const { x, y } = p;
      for (let k = 1; k <= 7; k++) tabla(ctx, x - 17, y - k * 20 - 2, 34, 6);
      for (const dx of [-19, 13]) tabla(ctx, x + dx, y - 168, 7, 168);
    },

    barrera(ctx, p) {
      if (conSprite(ctx, "pieces/barrera.png", p)) return;
      const { x, y } = p;
      // tablero de rayas
      ctx.save();
      redondo(ctx, x - 26, y - 64, 52, 30, 4); ctx.clip();
      ctx.fillStyle = "#ffffff"; ctx.fillRect(x - 26, y - 64, 52, 30);
      ctx.fillStyle = "#e5534b";
      for (let i = -4; i < 6; i++) { ctx.beginPath(); ctx.moveTo(x - 26 + i * 16, y - 34); ctx.lineTo(x - 26 + i * 16 + 8, y - 34); ctx.lineTo(x - 26 + i * 16 + 38, y - 64); ctx.lineTo(x - 26 + i * 16 + 30, y - 64); ctx.closePath(); ctx.fill(); }
      ctx.restore();
      ctx.strokeStyle = "#b03a33"; ctx.lineWidth = 2.5; redondo(ctx, x - 26, y - 64, 52, 30, 4); ctx.stroke();
      // postes amarillos
      for (const dx of [-30, 22]) {
        ctx.fillStyle = "#f6c445"; redondo(ctx, x + dx, y - 80, 9, 80, 4); ctx.fill();
        ctx.fillStyle = "#fbe08a"; redondo(ctx, x + dx + 1.5, y - 78, 3, 74, 2); ctx.fill();
        ctx.strokeStyle = "#c7921c"; ctx.lineWidth = 2; redondo(ctx, x + dx, y - 80, 9, 80, 4); ctx.stroke();
        ctx.fillStyle = "#f4a531"; ctx.beginPath(); ctx.arc(x + dx + 4.5, y - 82, 6.5, 0, Math.PI * 2); ctx.fill();
      }
    },

    trampolin(ctx, p, t) {
      const { x, y } = p;
      const ang = p.orient === "der" ? 0.3 : p.orient === "izq" ? -0.3 : 0;
      const golpe = p._golpe ? Math.max(0, 1 - (t - p._golpe) / 0.3) : 0;
      const S = raiz.TRSprites, lona = S && S.imagen("pieces/trampolin-lona.png");
      if (lona && S.en(ctx, "pieces/trampolin.png", x, y)) {     // (con sprites: la base, y la lona que bota y se inclina)
        ctx.save(); ctx.translate(x, y - 18 + golpe * 5); ctx.rotate(ang);
        ctx.drawImage(lona, -56, -40 + 18, 112, 48);
        if (ang) {
          ctx.strokeStyle = "rgba(255,255,255,0.9)"; ctx.lineWidth = 3; ctx.lineCap = "round";
          ctx.beginPath(); ctx.moveTo(-14 * Math.sign(ang), -4); ctx.lineTo(16 * Math.sign(ang), -4); ctx.lineTo(10 * Math.sign(ang), -8); ctx.stroke();
        }
        ctx.restore();
        return;
      }
      // muelles
      ctx.strokeStyle = "#5f6f86"; ctx.lineWidth = 3;
      for (const dx of [-26, 0, 26]) {
        ctx.beginPath();
        for (let i = 0; i <= 6; i++) ctx.lineTo(x + dx + (i % 2 ? 5 : -5), y - 2 - (i / 6) * (14 - golpe * 5));
        ctx.stroke();
      }
      ctx.fillStyle = "#8b99ad"; redondo(ctx, x - 40, y - 4, 80, 5, 2); ctx.fill();
      ctx.save(); ctx.translate(x, y - 18 + golpe * 5); ctx.rotate(ang);
      ctx.fillStyle = "#3f6fd1"; ctx.beginPath(); ctx.ellipse(0, 0, 46, 11, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#5b8ff0"; ctx.beginPath(); ctx.ellipse(0, -2, 40, 7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.save(); ctx.scale(1, 0.38); estrella(ctx, 0, -5, 15, "#ffd34d"); ctx.restore();
      ctx.strokeStyle = "#2b4f9e"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(0, 0, 46, 11, 0, 0, Math.PI * 2); ctx.stroke();
      if (ang) { // flechita de la dirección del salto
        ctx.strokeStyle = "rgba(255,255,255,0.9)"; ctx.lineWidth = 3; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(-14 * Math.sign(ang), 0); ctx.lineTo(16 * Math.sign(ang), 0); ctx.lineTo(10 * Math.sign(ang), -4); ctx.stroke();
      }
      ctx.restore();
    },

    ventilador(ctx, p, t, op) {
      const { x, y } = p, giro = t * 14;
      const aspasImg = S() && S().imagen("pieces/ventilador-aspas.png");
      if (aspasImg && p.orient === "arriba" && conSprite(ctx, "pieces/ventilador-arriba.png", p)) {
        if (!op.icono) viento(ctx, x, y - 14, 0, -1, 400, 110, t);
        ctx.save(); ctx.translate(x, y - 15); ctx.scale(1, 0.28); ctx.rotate(giro);
        ctx.drawImage(aspasImg, -48, -48, 96, 96);
        ctx.restore();
        return;
      }
      if (aspasImg && p.orient !== "arriba" && conSprite(ctx, p.orient === "izq" ? "pieces/ventilador-izq.png" : "pieces/ventilador.png", p)) {
        const s = p.orient === "izq" ? -1 : 1;
        if (!op.icono) viento(ctx, x + s * 32, y - 32, s, 0, 300, 70, t);
        ctx.save(); ctx.translate(x + s * 6, y - 32); ctx.scale(0.86, 1); ctx.rotate(giro);
        ctx.drawImage(aspasImg, -24, -24, 48, 48);
        ctx.restore();
        return;
      }
      if (p.orient === "arriba") {
        // corriente de aire hacia arriba
        if (!op.icono) viento(ctx, x, y - 14, 0, -1, 400, 110, t);
        ctx.fillStyle = "#3a6fc9"; redondo(ctx, x - 55, y - 14, 110, 14, 6); ctx.fill();
        ctx.strokeStyle = "#274f97"; ctx.lineWidth = 2.5; redondo(ctx, x - 55, y - 14, 110, 14, 6); ctx.stroke();
        ctx.save(); ctx.translate(x, y - 15); ctx.scale(1, 0.28);
        ctx.fillStyle = "#294e91"; ctx.beginPath(); ctx.arc(0, 0, 44, 0, Math.PI * 2); ctx.fill();
        aspas(ctx, 0, 0, 40, giro);
        ctx.restore();
        return;
      }
      const s = p.orient === "izq" ? -1 : 1;
      if (!op.icono) viento(ctx, x + s * 32, y - 32, s, 0, 300, 70, t);
      ctx.fillStyle = "#6b7a90"; redondo(ctx, x - 26, y - 8, 52, 8, 3); ctx.fill();
      ctx.fillStyle = "#3a6fc9"; ctx.beginPath(); ctx.arc(x, y - 32, 30, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#294e91"; ctx.beginPath(); ctx.arc(x + s * 4, y - 32, 23, 0, Math.PI * 2); ctx.fill();
      aspas(ctx, x + s * 4, y - 32, 20, giro);
      ctx.strokeStyle = "#274f97"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y - 32, 30, 0, Math.PI * 2); ctx.stroke();
    },

    flecha(ctx, p) {
      if (conSprite(ctx, p.orient === "izq" ? "pieces/flecha-izq.png" : "pieces/flecha.png", p)) return;
      const { x, y } = p, s = p.orient === "izq" ? -1 : 1;
      tabla(ctx, x - 4, y - 62, 8, 62);
      ctx.save(); ctx.translate(x, y - 50); ctx.scale(s, 1);
      ctx.fillStyle = MADERA; ctx.strokeStyle = MADERA_OSC; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-26, -14); ctx.lineTo(12, -14); ctx.lineTo(28, 0); ctx.lineTo(12, 14); ctx.lineTo(-26, 14); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 5; ctx.lineCap = "round"; ctx.lineJoin = "round";
      ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(12, 0); ctx.moveTo(4, -7); ctx.lineTo(12, 0); ctx.lineTo(4, 7); ctx.stroke();
      ctx.restore();
    },

    colchon(ctx, p) {
      if (conSprite(ctx, "pieces/colchon.png", p)) return;
      const { x, y } = p;
      ctx.fillStyle = "#9b59c9";
      ctx.beginPath();
      ctx.moveTo(x - 58, y - 4); ctx.quadraticCurveTo(x - 64, y - 16, x - 52, y - 26);
      ctx.quadraticCurveTo(x, y - 34, x + 52, y - 26); ctx.quadraticCurveTo(x + 64, y - 16, x + 58, y - 4);
      ctx.quadraticCurveTo(x, y + 4, x - 58, y - 4); ctx.fill();
      ctx.fillStyle = "#b77ee0"; ctx.beginPath(); ctx.ellipse(x - 6, y - 22, 40, 6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.save(); ctx.translate(x, y - 16); ctx.scale(1, 0.55); estrella(ctx, 0, 0, 13, "#ffd34d"); ctx.restore();
      ctx.fillStyle = "#f2b134";
      for (const [dx, dy] of [[-58, -6], [58, -6], [-52, -25], [52, -25]]) { ctx.beginPath(); ctx.arc(x + dx, y + dy, 4.5, 0, Math.PI * 2); ctx.fill(); }
      ctx.strokeStyle = "#6e3a96"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x - 58, y - 4); ctx.quadraticCurveTo(x, y + 4, x + 58, y - 4); ctx.stroke();
    },

    // Un poste con tres globos que se mecen (cada tini que pasa se lleva uno).
    globo(ctx, p, t) {
      const { x, y } = p;
      if (!conSprite(ctx, "pieces/globos.png", p)) {
        ctx.fillStyle = "#8b99ad"; redondo(ctx, x - 16, y - 8, 32, 8, 3); ctx.fill();
        tabla(ctx, x - 3, y - 60, 6, 54);
      }
      const globos = [[-14, -96, "#ef7f9a"], [12, -104, "#ffd34d"], [0, -78, "#6fb6e8"]];
      for (const [dx, dy, color] of globos) {
        const bx = x + dx + Math.sin(t * 2 + dx) * 3, by = y + dy + Math.cos(t * 2.3 + dy) * 2;
        ctx.strokeStyle = "rgba(75,58,90,0.6)"; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(x, y - 58); ctx.quadraticCurveTo(x + dx * 0.5, (y - 58 + by) / 2, bx, by + 16); ctx.stroke();
        globoDibujo(ctx, bx, by, 15, color);
      }
    },

    portal(ctx, p, t, op) {
      const { x, y } = p;
      const colores = [["#8b5cf6", "#22d3ee"], ["#f97316", "#facc15"], ["#ec4899", "#4ade80"]][(op.portal || 0) % 3];
      ctx.save(); ctx.translate(x, y - 40);
      const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 34);
      g.addColorStop(0, "rgba(255,255,255,0.95)"); g.addColorStop(0.6, colores[1] + "aa"); g.addColorStop(1, colores[0] + "00");
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, 26, 38, 0, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = 6;
      for (let i = 0; i < 3; i++) {
        ctx.strokeStyle = i % 2 ? colores[1] : colores[0];
        ctx.beginPath(); ctx.ellipse(0, 0, 26 - i * 2, 38 - i * 3, 0, t * 3 + i * 2, t * 3 + i * 2 + 4); ctx.stroke();
      }
      ctx.restore();
      ctx.fillStyle = "#6b7a90"; redondo(ctx, x - 22, y - 6, 44, 6, 3); ctx.fill();
    },
  };

  function globoDibujo(ctx, x, y, r, color) {
    if (S() && S().en(ctx, "pieces/globo.png", x, y, { color, escala: r / 15 })) return;   // (con sprite: el globo en 3D, teñido)
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.ellipse(x, y, r * 0.85, r, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x - 3, y + r + 4); ctx.lineTo(x + 3, y + r + 4); ctx.lineTo(x, y + r - 1); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.55)"; ctx.beginPath(); ctx.ellipse(x - r * 0.3, y - r * 0.35, r * 0.2, r * 0.32, -0.5, 0, Math.PI * 2); ctx.fill();
  }

  function aspas(ctx, x, y, r, giro) {
    ctx.fillStyle = "#ffd34d"; ctx.strokeStyle = "#d9a520"; ctx.lineWidth = 1.5;
    for (let i = 0; i < 4; i++) {
      const a = giro + (i * Math.PI) / 2;
      ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5, r * 0.5, r * 0.22, a, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.fillStyle = "#8b99ad"; ctx.beginPath(); ctx.arc(x, y, r * 0.18, 0, Math.PI * 2); ctx.fill();
  }

  // Rayitas de aire que salen del ventilador en la dirección (dx, dy).
  function viento(ctx, x, y, dx, dy, largo, ancho, t) {
    ctx.save();
    ctx.lineCap = "round"; ctx.lineWidth = 4;
    const n = 5;
    for (let i = 0; i < n; i++) {
      const lado = ((i + 0.5) / n - 0.5) * ancho;
      for (let j = 0; j < 3; j++) {
        const u = ((t * 0.7 + j / 3 + i * 0.13) % 1);
        const d = u * largo, l = 26 + 16 * (1 - u);
        ctx.globalAlpha = Math.sin(u * Math.PI) * 0.6;
        ctx.strokeStyle = "#e8f7ff";
        const ox = x + dx * d + -dy * lado + Math.sin(u * 8 + i) * 5 * (dy ? 1 : 0);
        const oy = y + dy * d + dx * lado + Math.sin(u * 8 + i) * 5 * (dx ? 1 : 0);
        ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ox + dx * l, oy + dy * l); ctx.stroke();
      }
    }
    ctx.restore();
  }

  function dibujar(ctx, p, t, op = {}) {
    const f = DIBUJOS[p.tipo];
    if (!f) return;
    ctx.save();
    if (op.fantasma) ctx.globalAlpha = 0.55;
    if (p.sinContacto) ctx.globalAlpha = 0.4;
    // sombra suave en el suelo
    if (!op.icono) {
      const d = raiz.TRPiezas.tipo(p.tipo);
      ctx.save(); ctx.globalAlpha *= 0.22; ctx.fillStyle = "#3b2a4a";
      ctx.beginPath(); ctx.ellipse(p.x + 4, p.y + 2, d.ancho * 0.48, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    f(ctx, p, t, op);
    ctx.restore();
    if (op.fantasma) {
      const c = raiz.TRPiezas.caja(p);
      ctx.save();
      ctx.strokeStyle = op.valida ? "#3bb273" : "#e5534b"; ctx.fillStyle = op.valida ? "rgba(59,178,115,0.12)" : "rgba(229,83,75,0.16)";
      ctx.lineWidth = 4; ctx.setLineDash([12, 8]);
      redondo(ctx, c.x - 8, c.y - 8, c.w + 16, c.h + 16, 14); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
  }

  // Un <canvas> con la pieza (para el inventario), lo más grande que quepa en ancho × alto.
  // (los iconos que se hacen antes de que lleguen los sprites se repintan con ellos: repintarIconos)
  const iconos = [];
  function repintarIconos() { for (const f of iconos.splice(0)) f(); }

  function icono(tipo, ancho = 150, alto = 96, orient) {
    const d = raiz.TRPiezas.tipo(tipo);
    const c = document.createElement("canvas");
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = Math.round(ancho * dpr); c.height = Math.round(alto * dpr);
    c.style.width = ancho + "px"; c.style.height = alto + "px";
    const ctx = c.getContext("2d");
    const arriba = d.arriba ?? d.alto, abajo = (d.abajo || 0) + 6;
    const w = d.ancho + 16, h = arriba + abajo + 16;
    const k = Math.min(ancho / w, alto / h) * dpr;
    ctx.setTransform(k, 0, 0, k, (ancho * dpr) / 2, (alto * dpr) / 2 + ((arriba - abajo) / 2) * k);
    const p = { id: "icono", tipo, x: 0, y: 0, orient: orient || d.orientaciones[0] };
    // el ventilador se ve mejor de lado en el icono
    if (tipo === "ventilador") p.orient = "der";
    dibujar(ctx, p, 0.3, { icono: true });
    if (raiz.TRSprites && !raiz.TRSprites.cuantas()) iconos.push(() => { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, c.width, c.height); ctx.restore(); dibujar(ctx, p, 0.3, { icono: true }); });
    return c;
  }

  raiz.TRDibujoPiezas = { dibujar, icono, repintarIconos, estrella, redondo, globoDibujo };
})(typeof self !== "undefined" ? self : this);
