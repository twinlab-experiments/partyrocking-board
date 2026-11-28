// Tiny Chefs: dibujos de los alimentos, los platos y los utensilios (Canvas 2D, sin imágenes).
// Son los gráficos provisionales: cada función dibuja centrado en (0, 0) a tamaño `s` (1 = el de
// una casilla de la despensa, unos 90 px). Para cambiarlos por sprites, basta con sustituir
// estas funciones (mismo nombre y tamaño): la lógica no sabe nada de ellos.
//
//   TCDibujo.comida(ctx, {ing, estado, partes}, x, y, s, t)
//   TCDibujo.receta(ctx, id, x, y, s)        el plato terminado (pedidos y platos completos)
//   TCDibujo.plato(ctx, contenido, x, y, s)  un plato con lo que lleve
//   TCDibujo.utensilio(ctx, id, x, y, s, angulo)
//   TCDibujo.rr(ctx, x, y, w, h, r)          rectángulo redondeado (lo usa la escena)
(function (raiz) {
  "use strict";
  const R = raiz.TCRecetas;
  const TAU = Math.PI * 2;

  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  const circulo = (ctx, x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); };
  const elipse = (ctx, x, y, rx, ry, a = 0) => { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, a, 0, TAU); };
  function sombra(ctx, x, y, rx, ry, a = 0.22) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, rx);
    g.addColorStop(0, `rgba(60,35,20,${a})`);
    g.addColorStop(1, "rgba(60,35,20,0)");
    ctx.save(); ctx.translate(x, y); ctx.scale(1, ry / rx); ctx.translate(-x, -y);
    ctx.fillStyle = g; circulo(ctx, x, y, rx); ctx.fill(); ctx.restore();
  }
  // Bola con brillo (verduras, huevos…).
  function bola(ctx, x, y, r, c1, c2, borde) {
    const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r * 1.05);
    g.addColorStop(0, c1); g.addColorStop(1, c2);
    ctx.fillStyle = g; circulo(ctx, x, y, r); ctx.fill();
    if (borde) { ctx.strokeStyle = borde; ctx.lineWidth = Math.max(1.5, r * 0.06); ctx.stroke(); }
  }
  function brillo(ctx, x, y, rx, ry, a = 0.55) {
    ctx.fillStyle = `rgba(255,255,255,${a})`; elipse(ctx, x, y, rx, ry, -0.5); ctx.fill();
  }
  // Pseudoazar fijo por número (para que los trocitos no bailen de un fotograma a otro).
  const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

  // ---------------------------------------------------------------- ingredientes

  const D = {};

  D.tomate = (ctx, e) => {
    if (e === "cortado") {
      [[-16, -8, 0.2], [14, -12, -0.3], [-2, 14, 0.5], [20, 12, 0.1]].forEach(([x, y, a], k) => {
        ctx.save(); ctx.translate(x, y); ctx.rotate(a);
        sombra(ctx, 2, 5, 20, 8, 0.18);
        bola(ctx, 0, 0, 18, "#ff6b52", "#d62d1f", "#b8241a");
        ctx.fillStyle = "#ff9a80"; circulo(ctx, 0, 0, 12); ctx.fill();
        ctx.fillStyle = "#e5402e";
        for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.ellipse(Math.cos(i * 1.57 + k) * 6, Math.sin(i * 1.57 + k) * 6, 3.6, 2, i * 1.57 + k, 0, TAU); ctx.fill(); }
        ctx.fillStyle = "#ffe0c8"; for (let i = 0; i < 4; i++) { circulo(ctx, Math.cos(i * 1.57 + k + 0.4) * 6.5, Math.sin(i * 1.57 + k + 0.4) * 6.5, 1.5); ctx.fill(); }
        ctx.restore();
      });
      return;
    }
    if (e === "batido") return salsa(ctx, "#e2392a", "#ff7a5c");
    sombra(ctx, 3, 30, 36, 10);
    bola(ctx, 0, 2, 34, "#ff7b5f", "#d42a1c", "#b5231a");
    brillo(ctx, -12, -10, 9, 5);
    ctx.fillStyle = "#3f9a3a";
    ctx.beginPath();
    for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i * TAU) / 5; ctx.lineTo(Math.cos(a) * 16, -26 + Math.sin(a) * 8); ctx.lineTo(Math.cos(a + 0.63) * 5, -26 + Math.sin(a + 0.63) * 3); }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#2f7a2c"; rr(ctx, -2.5, -38, 5, 12, 2); ctx.fill();
  };

  function salsa(ctx, c1, c2) {
    sombra(ctx, 2, 18, 38, 10, 0.2);
    ctx.fillStyle = "#f4f1ea"; elipse(ctx, 0, 6, 38, 30); ctx.fill();
    ctx.strokeStyle = "#d9d0c2"; ctx.lineWidth = 2.5; ctx.stroke();
    const g = ctx.createRadialGradient(-6, 0, 2, 0, 6, 30);
    g.addColorStop(0, c2); g.addColorStop(1, c1);
    ctx.fillStyle = g; elipse(ctx, 0, 6, 30, 23); ctx.fill();
    brillo(ctx, -10, -2, 8, 4, 0.45);
    ctx.fillStyle = "rgba(120,20,10,0.35)"; for (let i = 0; i < 6; i++) { circulo(ctx, Math.cos(i * 2.1) * 16, 6 + Math.sin(i * 2.1) * 12, 2); ctx.fill(); }
  }

  D.lechuga = (ctx, e) => {
    if (e === "cortado") {
      [[-18, -6, 0.3, "#8fd65a"], [12, -14, -0.6, "#7cc84a"], [16, 12, 1.2, "#9ae06a"], [-10, 16, 2.2, "#6fbb3f"], [0, 0, 0.9, "#a5e57a"]].forEach(([x, y, a, c]) => {
        ctx.save(); ctx.translate(x, y); ctx.rotate(a);
        ctx.fillStyle = c; ctx.strokeStyle = "#4f9a2d"; ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i <= 10; i++) { const t = (i / 10) * TAU; const r = 15 + Math.sin(t * 4) * 3; ctx.lineTo(Math.cos(t) * r, Math.sin(t) * r * 0.7); }
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = "rgba(255,255,255,0.6)"; ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(10, 0); ctx.stroke();
        ctx.restore();
      });
      return;
    }
    sombra(ctx, 3, 30, 38, 10);
    const capas = [[34, "#5aa832"], [28, "#76c043"], [21, "#92d65e"], [13, "#b5e888"]];
    capas.forEach(([r, c], k) => {
      ctx.fillStyle = c; ctx.strokeStyle = "#478f27"; ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i <= 24; i++) { const t = (i / 24) * TAU; const rr2 = r + Math.sin(t * 7 + k) * 3; ctx.lineTo(Math.cos(t) * rr2, -2 + Math.sin(t) * rr2 * 0.92); }
      ctx.closePath(); ctx.fill(); if (k < 2) ctx.stroke();
    });
    ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) { const a = i * 1.26; ctx.beginPath(); ctx.moveTo(0, -2); ctx.lineTo(Math.cos(a) * 26, -2 + Math.sin(a) * 24); ctx.stroke(); }
  };

  D.queso = (ctx) => {
    sombra(ctx, 3, 26, 38, 9);
    ctx.lineJoin = "round";
    // cuña en 2.5D: cara de arriba y frente
    ctx.fillStyle = "#e9a822";
    ctx.beginPath(); ctx.moveTo(-34, 4); ctx.lineTo(30, 4); ctx.lineTo(30, 24); ctx.lineTo(-34, 24); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ffd24a";
    ctx.beginPath(); ctx.moveTo(-34, 4); ctx.lineTo(30, 4); ctx.lineTo(26, -26); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#c98a17"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(-34, 4); ctx.lineTo(26, -26); ctx.lineTo(30, 4); ctx.lineTo(30, 24); ctx.lineTo(-34, 24); ctx.closePath(); ctx.stroke();
    ctx.fillStyle = "#e5a320";
    [[-14, 14, 5], [6, 16, 4], [20, 12, 3.5], [10, -6, 4], [20, -14, 3]].forEach(([x, y, r]) => { elipse(ctx, x, y, r, r * 0.8); ctx.fill(); });
    ctx.fillStyle = "rgba(255,255,255,0.4)"; ctx.beginPath(); ctx.moveTo(-24, 2); ctx.lineTo(18, -18); ctx.lineTo(20, -14); ctx.lineTo(-18, 2); ctx.fill();
  };

  D.carne = (ctx, e) => {
    const asada = e === "asado", quemada = e === "quemado";
    sombra(ctx, 3, 24, 38, 10);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-34, -4); ctx.bezierCurveTo(-34, -26, -6, -30, 10, -24); ctx.bezierCurveTo(32, -18, 38, 0, 32, 14); ctx.bezierCurveTo(24, 28, -20, 30, -30, 16); ctx.closePath();
    const g = ctx.createLinearGradient(0, -28, 0, 28);
    if (quemada) { g.addColorStop(0, "#3b2a24"); g.addColorStop(1, "#1d1411"); }
    else if (asada) { g.addColorStop(0, "#9c5a32"); g.addColorStop(1, "#6b3519"); }
    else { g.addColorStop(0, "#ef6a72"); g.addColorStop(1, "#c33547"); }
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = quemada ? "#0f0b09" : asada ? "#4e2610" : "#a52a3b"; ctx.lineWidth = 3; ctx.stroke();
    ctx.clip();
    if (asada || quemada) {
      ctx.strokeStyle = quemada ? "#000" : "#3d1a08"; ctx.lineWidth = 5; ctx.lineCap = "round";
      for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(-40 + i * 16, -30); ctx.lineTo(-10 + i * 16, 30); ctx.stroke(); }
      ctx.fillStyle = "rgba(255,200,150,0.25)"; elipse(ctx, -8, -12, 18, 7, -0.2); ctx.fill();
    } else {
      ctx.strokeStyle = "rgba(255,235,235,0.85)"; ctx.lineWidth = 3; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(-24, -10); ctx.bezierCurveTo(-8, -2, 4, -20, 22, -8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-18, 10); ctx.bezierCurveTo(-4, 4, 10, 18, 24, 8); ctx.stroke();
      ctx.fillStyle = "#fff1ee"; elipse(ctx, 24, 12, 9, 7); ctx.fill();
    }
    ctx.restore();
  };

  D.champi = (ctx, e) => {
    if (e === "cortado" || e === "cocinado") {
      const cocido = e === "cocinado";
      [[-16, -8, 0.3], [14, -10, -0.4], [0, 12, 0.1], [20, 12, 0.6], [-18, 14, -0.5]].forEach(([x, y, a]) => {
        ctx.save(); ctx.translate(x, y); ctx.rotate(a);
        ctx.fillStyle = cocido ? "#b5774a" : "#f4e6d3"; ctx.strokeStyle = cocido ? "#7a4524" : "#b48a66"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, -2, 13, Math.PI, 0); ctx.lineTo(5, 0); ctx.lineTo(5, 10); ctx.lineTo(-5, 10); ctx.lineTo(-5, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = cocido ? "#6a3a1d" : "#9b7351"; ctx.beginPath(); ctx.arc(0, -2, 10, Math.PI, 0); ctx.stroke();
        ctx.restore();
      });
      return;
    }
    sombra(ctx, 3, 28, 34, 9);
    ctx.fillStyle = "#f3e4cf"; ctx.strokeStyle = "#b8916c"; ctx.lineWidth = 2.5;
    rr(ctx, -12, -4, 24, 30, 9); ctx.fill(); ctx.stroke();
    const g = ctx.createLinearGradient(0, -34, 0, 4);
    g.addColorStop(0, "#d9b48e"); g.addColorStop(1, "#a97a52");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(-36, 2); ctx.bezierCurveTo(-36, -38, 36, -38, 36, 2); ctx.quadraticCurveTo(0, 10, -36, 2); ctx.fill();
    ctx.strokeStyle = "#86603e"; ctx.stroke();
    brillo(ctx, -12, -18, 10, 5, 0.4);
  };

  D.cebolla = (ctx, e) => {
    if (e === "asado") return asado(ctx, () => D.cebolla(ctx, "crudo"));
    if (e === "cortado" || e === "cocinado") {
      const cocido = e === "cocinado";
      [[-14, -8, 15], [14, -6, 13], [0, 12, 14], [-18, 14, 10], [18, 14, 10]].forEach(([x, y, r]) => {
        ctx.strokeStyle = cocido ? "#c98a3a" : "#b25aa0"; ctx.lineWidth = 4; circulo(ctx, x, y, r); ctx.stroke();
        ctx.strokeStyle = cocido ? "#e2b062" : "#e3b7da"; ctx.lineWidth = 3; circulo(ctx, x, y, r - 5); ctx.stroke();
      });
      return;
    }
    sombra(ctx, 3, 30, 34, 9);
    bola(ctx, 0, 2, 32, "#d58ac9", "#8c3c86", "#6f2d6b");
    ctx.strokeStyle = "rgba(255,235,250,0.6)"; ctx.lineWidth = 2.5;
    for (const r of [8, 15, 22]) { circulo(ctx, 0, 2, r); ctx.stroke(); }
    ctx.fillStyle = "#f6e6f2"; circulo(ctx, 0, 2, 4); ctx.fill();
  };

  D.zanahoria = (ctx, e) => {
    if (e === "cortado" || e === "hervido") {     // hervida: más clara y brillante
      const [c1, c2, b, c] = e === "hervido" ? ["#ffc98a", "#f39a4a", "#d97a30", "#ffdcae"] : ["#ffb15a", "#e8731c", "#c95f12", "#ffc278"];
      [[-16, -10], [12, -12], [-4, 10], [18, 12], [-20, 14]].forEach(([x, y]) => {
        sombra(ctx, x + 2, y + 6, 13, 5, 0.18);
        bola(ctx, x, y, 12, c1, c2, b);
        ctx.fillStyle = c; circulo(ctx, x, y, 6); ctx.fill();
        if (e === "hervido") brillo(ctx, x - 4, y - 4, 4, 2, 0.6);
      });
      return;
    }
    if (e === "batido") return salsa(ctx, "#e8731c", "#ffb766");     // la crema
    sombra(ctx, 4, 26, 38, 8);
    ctx.save(); ctx.rotate(-0.7);
    const g = ctx.createLinearGradient(-10, 0, 10, 0);
    g.addColorStop(0, "#ffa448"); g.addColorStop(1, "#e06a12");
    ctx.fillStyle = g; ctx.strokeStyle = "#c2580c"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(-13, -22); ctx.quadraticCurveTo(0, -28, 13, -22); ctx.lineTo(2, 38); ctx.quadraticCurveTo(0, 41, -2, 38); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "#c2580c"; ctx.lineWidth = 2;
    for (const y of [-6, 8, 22]) { ctx.beginPath(); ctx.moveTo(-8 + y * 0.15, y); ctx.lineTo(-2, y + 2); ctx.stroke(); }
    ctx.fillStyle = "#4fa83a";
    for (const a of [-0.5, 0, 0.5]) { ctx.save(); ctx.translate(0, -24); ctx.rotate(a); ctx.beginPath(); ctx.ellipse(0, -12, 5, 13, 0, 0, TAU); ctx.fill(); ctx.restore(); }
    ctx.restore();
  };

  D.pimiento = (ctx, e) => {
    if (e === "asado") return asado(ctx, () => D.pimiento(ctx, "crudo"));
    if (e === "cortado") {
      [[-14, -4, 0.4], [10, -12, -0.3], [4, 12, 1.1], [-16, 16, 1.8], [20, 8, 0.8]].forEach(([x, y, a]) => {
        ctx.save(); ctx.translate(x, y); ctx.rotate(a);
        ctx.strokeStyle = "#d99a0c"; ctx.lineWidth = 9; ctx.lineCap = "round";
        ctx.beginPath(); ctx.arc(0, 8, 16, -2.4, -0.7); ctx.stroke();
        ctx.strokeStyle = "#ffd23e"; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 8, 16, -2.4, -0.7); ctx.stroke();
        ctx.restore();
      });
      return;
    }
    sombra(ctx, 3, 30, 34, 9);
    const g = ctx.createRadialGradient(-10, -8, 4, 0, 4, 38);
    g.addColorStop(0, "#ffe170"); g.addColorStop(1, "#e9a10a");
    ctx.fillStyle = g; ctx.strokeStyle = "#c88a06"; ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-28, -14); ctx.bezierCurveTo(-34, 10, -24, 30, -12, 30); ctx.quadraticCurveTo(-6, 26, 0, 31); ctx.quadraticCurveTo(6, 26, 12, 30);
    ctx.bezierCurveTo(24, 30, 34, 10, 28, -14); ctx.quadraticCurveTo(0, -24, -28, -14); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "rgba(200,130,0,0.6)"; ctx.beginPath(); ctx.moveTo(-6, -14); ctx.quadraticCurveTo(-10, 10, -6, 28); ctx.moveTo(8, -14); ctx.quadraticCurveTo(12, 10, 8, 28); ctx.stroke();
    brillo(ctx, -16, -2, 5, 11, 0.45);
    ctx.fillStyle = "#3f8f2f"; rr(ctx, -4, -32, 8, 16, 3); ctx.fill();
    ctx.fillStyle = "#58a83c"; elipse(ctx, 0, -17, 13, 5); ctx.fill();
  };

  D.huevo = (ctx, e) => {
    if (e === "batido") {
      sombra(ctx, 2, 18, 36, 10, 0.2);
      ctx.fillStyle = "#eef4fa"; elipse(ctx, 0, 6, 36, 28); ctx.fill(); ctx.strokeStyle = "#c5d3e0"; ctx.lineWidth = 2.5; ctx.stroke();
      const g = ctx.createRadialGradient(-6, 0, 2, 0, 6, 28);
      g.addColorStop(0, "#ffe680"); g.addColorStop(1, "#f6be2c");
      ctx.fillStyle = g; elipse(ctx, 0, 6, 28, 21); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.6)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 6, 12, 0.3, 4); ctx.stroke();
      return;
    }
    if (e === "cocinado" || e === "quemado") {
      const q = e === "quemado";
      sombra(ctx, 2, 16, 38, 10);
      const g = ctx.createRadialGradient(-8, -6, 4, 0, 0, 36);
      g.addColorStop(0, q ? "#5a4130" : "#ffe27a"); g.addColorStop(1, q ? "#2b1d14" : "#f0b42c");
      ctx.fillStyle = g; elipse(ctx, 0, 2, 36, 28); ctx.fill();
      ctx.strokeStyle = q ? "#1a110b" : "#c98612"; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.fillStyle = q ? "rgba(0,0,0,0.4)" : "rgba(200,120,20,0.45)";
      for (let i = 0; i < 7; i++) { elipse(ctx, Math.cos(i * 2.4) * 20, 2 + Math.sin(i * 2.4) * 14, 4, 3); ctx.fill(); }
      if (!q) brillo(ctx, -12, -8, 10, 4, 0.35);
      return;
    }
    sombra(ctx, 3, 30, 28, 8);
    const g = ctx.createRadialGradient(-8, -12, 3, 0, 0, 36);
    g.addColorStop(0, "#fffaf2"); g.addColorStop(1, "#e7cfae");
    ctx.fillStyle = g; ctx.strokeStyle = "#c9ad88"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(0, -34); ctx.bezierCurveTo(22, -34, 28, 2, 26, 12); ctx.bezierCurveTo(24, 30, -24, 30, -26, 12); ctx.bezierCurveTo(-28, 2, -22, -34, 0, -34); ctx.fill(); ctx.stroke();
    brillo(ctx, -9, -14, 6, 10, 0.6);
  };

  D.pasta = (ctx, e) => {
    if (e === "hervido") {
      sombra(ctx, 2, 18, 36, 10, 0.18);
      ctx.lineCap = "round";
      for (let i = 0; i < 14; i++) {
        const y0 = -18 + i * 3, a = hash(i) * 6;
        ctx.strokeStyle = i % 3 ? "#f6d77c" : "#eec25a"; ctx.lineWidth = 4;
        ctx.beginPath();
        for (let x = -30; x <= 30; x += 6) ctx.lineTo(x, y0 + Math.sin(x * 0.18 + a) * 6 + (Math.abs(x) > 22 ? 4 : 0));
        ctx.stroke();
      }
      return;
    }
    sombra(ctx, 3, 26, 36, 9);
    ctx.lineCap = "round";
    for (let i = 0; i < 9; i++) {
      ctx.strokeStyle = i % 2 ? "#f2c24e" : "#e8b03a"; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.ellipse(0, 0, 30 - i * 2.4, 22 - i * 1.6, hash(i) * 3, 0.2 + hash(i + 3), 5.6 + hash(i + 5)); ctx.stroke();
    }
    ctx.fillStyle = "rgba(255,240,200,0.4)"; elipse(ctx, -8, -8, 10, 4, -0.4); ctx.fill();
  };

  D.pan = (ctx, e) => {
    if (e === "tostado") {                       // dos rebanadas tostadas
      [[-12, -6, -0.2], [12, 6, 0.15]].forEach(([x, y, a]) => {
        ctx.save(); ctx.translate(x, y); ctx.rotate(a);
        sombra(ctx, 2, 22, 30, 8, 0.2);
        ctx.fillStyle = "#9a5a22"; rr(ctx, -26, -24, 52, 46, 14); ctx.fill();
        const g = ctx.createRadialGradient(-6, -8, 4, 0, 0, 30);
        g.addColorStop(0, "#f4c27a"); g.addColorStop(1, "#d68f3e");
        ctx.fillStyle = g; rr(ctx, -21, -19, 42, 36, 10); ctx.fill();
        ctx.strokeStyle = "rgba(150,80,30,0.35)"; ctx.lineWidth = 2;
        for (const k of [-8, 2, 12]) { ctx.beginPath(); ctx.moveTo(-14, k - 6); ctx.lineTo(14, k - 10); ctx.stroke(); }
        ctx.restore();
      });
      return;
    }
    sombra(ctx, 3, 26, 38, 10);
    ctx.fillStyle = "#c27a33"; elipse(ctx, 0, 10, 36, 20); ctx.fill();
    const g = ctx.createRadialGradient(-10, -14, 4, 0, 0, 40);
    g.addColorStop(0, "#f2b766"); g.addColorStop(1, "#c8792e");
    ctx.fillStyle = g; ctx.strokeStyle = "#a35f20"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(0, 4, 36, 28, 0, Math.PI, 0); ctx.lineTo(36, 8); ctx.quadraticCurveTo(0, 18, -36, 8); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#fff4d8";
    for (let i = 0; i < 9; i++) { const x = -22 + hash(i) * 44, y = -16 + hash(i + 9) * 20; elipse(ctx, x, y, 2.6, 1.5, hash(i + 2) * 3); ctx.fill(); }
    brillo(ctx, -14, -12, 10, 4, 0.3);
  };

  D.harina = (ctx, e) => {
    if (e === "estirado") {                       // la masa estirada, fina, con harina por encima
      sombra(ctx, 3, 18, 42, 10);
      const g = ctx.createRadialGradient(-10, -8, 4, 0, 0, 42);
      g.addColorStop(0, "#fffaf0"); g.addColorStop(1, "#efdcb8");
      ctx.fillStyle = g; ctx.strokeStyle = "#d8c09a"; ctx.lineWidth = 2.5;
      elipse(ctx, 0, 0, 40, 32); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.8)"; for (let i = 0; i < 10; i++) { circulo(ctx, -26 + hash(i) * 52, -20 + hash(i + 5) * 40, 1.6); ctx.fill(); }
      return;
    }
    if (e === "hervido") {                        // tallarines: cintas anchas
      sombra(ctx, 2, 18, 38, 9);
      ctx.lineCap = "round";
      for (let i = 0; i < 9; i++) {
        ctx.strokeStyle = i % 2 ? "#f4d78a" : "#ecc86c"; ctx.lineWidth = 6;
        ctx.beginPath(); const y0 = -20 + i * 5;
        ctx.moveTo(-30, y0); ctx.bezierCurveTo(-10, y0 - 14 + hash(i) * 10, 10, y0 + 14 - hash(i + 3) * 10, 30, y0 + 2); ctx.stroke();
      }
      return;
    }
    if (e === "cocinado") {                       // un crep: fino, dorado y con tostaditos
      sombra(ctx, 3, 18, 40, 10);
      const g = ctx.createRadialGradient(-8, -8, 4, 0, 0, 40);
      g.addColorStop(0, "#fbe2a6"); g.addColorStop(1, "#e3a85a");
      ctx.fillStyle = g; ctx.strokeStyle = "#c98a3e"; ctx.lineWidth = 2.5;
      elipse(ctx, 0, 0, 38, 30); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "rgba(170,100,40,0.35)";
      for (let i = 0; i < 9; i++) { elipse(ctx, -24 + hash(i) * 48, -18 + hash(i + 4) * 36, 3 + hash(i + 8) * 3, 2, hash(i) * 3); ctx.fill(); }
      brillo(ctx, -12, -10, 9, 4, 0.35);
      return;
    }
    if (e === "batido") {
      sombra(ctx, 3, 22, 36, 10);
      const g = ctx.createRadialGradient(-10, -10, 4, 0, 2, 36);
      g.addColorStop(0, "#fffaf0"); g.addColorStop(1, "#ead6b4");
      ctx.fillStyle = g; ctx.strokeStyle = "#cdb38c"; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(-32, 10); ctx.bezierCurveTo(-36, -18, -10, -30, 4, -26); ctx.bezierCurveTo(28, -24, 38, -6, 32, 12); ctx.bezierCurveTo(24, 26, -26, 28, -32, 10); ctx.fill(); ctx.stroke();
      brillo(ctx, -10, -12, 10, 5, 0.6);
      ctx.fillStyle = "rgba(200,170,120,0.35)"; elipse(ctx, 10, 4, 8, 4); ctx.fill();
      return;
    }
    sombra(ctx, 3, 30, 34, 9);
    ctx.fillStyle = "#f3ead9"; ctx.strokeStyle = "#c8b392"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(-26, -20); ctx.quadraticCurveTo(-30, 14, -24, 30); ctx.lineTo(24, 30); ctx.quadraticCurveTo(30, 14, 26, -20); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#e6d7bd"; ctx.beginPath(); ctx.moveTo(-26, -20); ctx.lineTo(-18, -32); ctx.lineTo(-6, -24); ctx.lineTo(6, -33); ctx.lineTo(16, -24); ctx.lineTo(26, -20); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#fff"; elipse(ctx, 0, -24, 16, 5); ctx.fill();
    // espiga
    ctx.strokeStyle = "#d39a3c"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(0, 22); ctx.lineTo(0, -6); ctx.stroke();
    ctx.fillStyle = "#e4ad4c";
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { elipse(ctx, s * 5, 14 - i * 6, 4, 2.4, s * 0.6); ctx.fill(); }
  };

  D.pizza = (ctx, e, partes = []) => {
    const horneada = e === "horneado", quemada = e === "quemado";
    sombra(ctx, 3, 26, 42, 11);
    ctx.fillStyle = quemada ? "#3a2518" : horneada ? "#e0a24e" : "#f2deb5"; circulo(ctx, 0, 0, 40); ctx.fill();
    ctx.strokeStyle = quemada ? "#1d120a" : horneada ? "#b6742a" : "#d8bd8c"; ctx.lineWidth = 3; ctx.stroke();
    if (partes.includes("tomate")) { ctx.fillStyle = quemada ? "#4a1c12" : horneada ? "#d6402a" : "#e85a3f"; circulo(ctx, 0, 0, 33); ctx.fill(); }
    if (partes.includes("queso")) {
      ctx.fillStyle = quemada ? "#5a4a2a" : horneada ? "#ffd86a" : "#fff6cf";
      for (let i = 0; i < 9; i++) { const a = i * 0.7, r = i === 0 ? 0 : 18 + hash(i) * 8; ctx.beginPath(); ctx.ellipse(Math.cos(a) * r, Math.sin(a) * r, horneada ? 11 : 8, horneada ? 9 : 6, a, 0, TAU); ctx.fill(); }
    }
    const tops = { champi: "#c9a383", pimiento: "#f7c321", cebolla: "#b45aa5" };
    let k = 0;
    for (const p of partes) {
      if (!tops[p]) continue;
      for (let i = 0; i < 4; i++, k++) {
        const a = k * 1.9 + 0.4, r = 12 + (k % 3) * 8, x = Math.cos(a) * r, y = Math.sin(a) * r;
        ctx.fillStyle = quemada ? "#2a1a10" : tops[p];
        if (p === "champi") { ctx.beginPath(); ctx.arc(x, y, 6, Math.PI, 0); ctx.lineTo(x + 2, y + 4); ctx.lineTo(x - 2, y + 4); ctx.fill(); }
        else if (p === "pimiento") { ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y + 5, 7, -2.6, -0.6); ctx.stroke(); }
        else { ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 2.5; circulo(ctx, x, y, 5); ctx.stroke(); }
      }
    }
    if (horneada) {
      ctx.fillStyle = "#4a9a3a";
      for (let i = 0; i < 3; i++) { const a = i * 2.1 + 1; ctx.beginPath(); ctx.ellipse(Math.cos(a) * 22, Math.sin(a) * 22, 6, 3.5, a, 0, TAU); ctx.fill(); }
      brillo(ctx, -14, -16, 12, 4, 0.25);
    }
  };

  // Lo quemado: el dibujo de siempre, oscurecido, con humo.
  function quemado(ctx, a, t) {
    ctx.save();
    if (a.ing === "carne" || a.ing === "pizza" || a.ing === "huevo") D[a.ing](ctx, "quemado", a.partes);
    else if (D[a.ing]) {
      ctx.filter = "brightness(0.32) saturate(0.5)";
      D[a.ing](ctx, a.antes || "cortado", a.partes || []);
    }
    ctx.restore();
  }

  // Si hay imagen para algo (TCSprites, assets/), se dibuja la imagen en vez del dibujo por código.
  function sprite(ctx, ruta, x, y, lado) {
    const S = raiz.TCSprites, img = S && S.imagen(ruta);
    if (!img) return false;
    const k = lado / Math.max(img.width, img.height);
    ctx.drawImage(img, x - (img.width * k) / 2, y - (img.height * k) / 2, img.width * k, img.height * k);
    return true;
  }
  const hay = (ruta) => !!(raiz.TCSprites && raiz.TCSprites.imagen(ruta));

  // Tamaño de los sprites respecto a la caja de los dibujos por código (92 px por unidad para la
  // comida, 100 para los platos y los utensilios): sus imágenes llevan margen para la sombra.
  const LADO = { comida: 92 * 1.2, receta: 100 * 1.12, utensilio: 100 * 1.55, plato: 2 * 1.18 };

  // La pizza por capas (masa, salsa, queso y toppings), crudas u horneadas, según lo que lleve.
  // Sirve para la del horno a medio montar, la horneada y la que va en el plato.
  const TOPPINGS = ["champi", "pimiento", "cebolla"];
  function pizzaCapas(ctx, a, x, y, lado) {
    const e = a.estado === "crudo" ? "crudo" : "horneado";
    if (!hay(`ingredients/prepared/pizza-masa-${e}.png`)) return false;
    const partes = a.partes || ["harina", "tomate", "queso"];
    ctx.save();
    if (a.estado === "quemado") ctx.filter = "brightness(0.32) saturate(0.5)";
    sprite(ctx, `ingredients/prepared/pizza-masa-${e}.png`, x, y, lado);
    if (partes.includes("tomate")) sprite(ctx, `ingredients/prepared/pizza-salsa-${e}.png`, x, y, lado);
    if (partes.includes("queso")) sprite(ctx, `ingredients/prepared/pizza-queso-${e}.png`, x, y, lado);
    for (const t of TOPPINGS) if (partes.includes(t)) sprite(ctx, `ingredients/prepared/pizza-${t}-${e}.png`, x, y, lado);
    ctx.restore();
    return true;
  }

  // Un alimento con su sprite (o el de su estado anterior, oscurecido, si se ha quemado y no hay
  // uno propio). false si no hay sprite: entonces se dibuja por código.
  function comidaSprite(ctx, a, x, y, s) {
    const S = raiz.TCSprites;
    if (!S) return false;
    const lado = LADO.comida * s;
    if (a.ing === "pizza") return pizzaCapas(ctx, a, x, y, lado);
    if (sprite(ctx, S.rutaComida(a), x, y, lado)) return true;
    if (a.estado === "quemado" && a.antes && hay(S.rutaComida({ ing: a.ing, estado: a.antes }))) {
      ctx.save(); ctx.filter = "brightness(0.32) saturate(0.5)";
      sprite(ctx, S.rutaComida({ ing: a.ing, estado: a.antes }), x, y, lado);
      ctx.restore();
      return true;
    }
    return false;
  }

  // ---------------------------------------------------------------- caché de dibujos
  //
  // Los alimentos y los platos llevan degradados y muchas formas: dibujarlos en cada fotograma
  // cuesta, sobre todo en pantallas 4K. Se dibujan una vez en un lienzo aparte (a la escala de la
  // pantalla, redondeada) y luego se copian. Como mucho CACHE_MAX lienzos (los menos usados se tiran).
  const CACHE = new Map(), CACHE_MAX = 120;
  let usarCache = typeof document !== "undefined";
  function cacheado(ctx, clave, x, y, s, lado, dibujar) {
    const m = ctx.getTransform(), k = Math.hypot(m.a, m.b) * s;
    const kq = Math.max(0.1, Math.round(k * 20) / 20), id = clave + "@" + kq;
    let c = CACHE.get(id);
    if (c) { CACHE.delete(id); CACHE.set(id, c); }
    else {
      const px = Math.max(2, Math.ceil(lado * kq));
      c = document.createElement("canvas"); c.width = c.height = px;
      const g = c.getContext("2d");
      g.setTransform(kq, 0, 0, kq, px / 2, px / 2);
      dibujar(g);
      if (CACHE.size >= CACHE_MAX) CACHE.delete(CACHE.keys().next().value);
      CACHE.set(id, c);
    }
    ctx.drawImage(c, x - (lado * s) / 2, y - (lado * s) / 2, lado * s, lado * s);
  }

  function comida(ctx, a, x, y, s = 1, t = 0) {
    if (!a) return;
    if (comidaSprite(ctx, a, x, y, s)) return;
    if (usarCache) return cacheado(ctx, `c:${a.ing}.${a.estado}.${(a.partes || []).join("+")}.${a.antes || ""}`, x, y, s, 124, (g) => comidaDirecta(g, a, 0, 0, 1));
    comidaDirecta(ctx, a, x, y, s);
  }

  function comidaDirecta(ctx, a, x, y, s = 1, t = 0) {
    ctx.save();
    ctx.translate(x, y); ctx.scale(s, s);
    if (a.estado === "quemado") quemado(ctx, a, t);
    else if (D[a.ing]) D[a.ing](ctx, a.estado, a.partes || []);
    ctx.restore();
  }

  // Un asado de la brasa: el dibujo crudo, más oscuro y con marcas.
  function asado(ctx, dibujar) {
    ctx.save(); ctx.filter = "brightness(0.78) saturate(1.15) sepia(0.25)"; dibujar(); ctx.restore();
    ctx.strokeStyle = "rgba(40,20,10,0.55)"; ctx.lineWidth = 4; ctx.lineCap = "round";
    for (const k of [-14, 2, 18]) { ctx.beginPath(); ctx.moveTo(k - 14, -16); ctx.lineTo(k + 4, 18); ctx.stroke(); }
  }

  // Los ingredientes de los locales
  D.patata = (ctx, e) => {
    if (e === "cortado" || e === "frito") {       // bastones (crudos, pálidos; fritos, dorados)
      const [c1, c2, b] = e === "frito" ? ["#ffd66b", "#e9a52c", "#c9861c"] : ["#f8edc8", "#e8d39c", "#cdb47a"];
      for (let i = 0; i < 9; i++) {
        const x = -26 + (i % 5) * 13 + hash(i) * 4, y = -8 + Math.floor(i / 5) * 14 + hash(i + 2) * 4, a = -0.4 + hash(i + 4) * 0.8;
        ctx.save(); ctx.translate(x, y); ctx.rotate(a);
        sombra(ctx, 1, 16, 6, 3, 0.15);
        const g = ctx.createLinearGradient(-4, 0, 4, 0); g.addColorStop(0, c1); g.addColorStop(1, c2);
        ctx.fillStyle = g; ctx.strokeStyle = b; ctx.lineWidth = 1.5; rr(ctx, -4, -18, 8, 34, 3); ctx.fill(); ctx.stroke();
        ctx.restore();
      }
      return;
    }
    if (e === "asado") {                          // media patata asada con su piel
      sombra(ctx, 3, 22, 34, 9);
      ctx.fillStyle = "#8a5a2e"; elipse(ctx, 0, 4, 32, 24); ctx.fill();
      const g = ctx.createRadialGradient(-6, -4, 3, 0, 2, 26);
      g.addColorStop(0, "#fff0b8"); g.addColorStop(1, "#e9c06a");
      ctx.fillStyle = g; elipse(ctx, 0, 1, 26, 19); ctx.fill();
      ctx.strokeStyle = "rgba(120,60,20,0.5)"; ctx.lineWidth = 3; for (const k of [-10, 2, 14]) { ctx.beginPath(); ctx.moveTo(k - 6, -12); ctx.lineTo(k + 2, 14); ctx.stroke(); }
      ctx.fillStyle = "#fff6d8"; elipse(ctx, 4, -2, 7, 4); ctx.fill();
      return;
    }
    sombra(ctx, 3, 26, 36, 9);
    bola(ctx, 0, 2, 32, "#e8c48a", "#b98a4e", "#9a6e3a");
    ctx.save(); ctx.scale(1, 0.78); ctx.restore();
    ctx.fillStyle = "rgba(120,80,40,0.5)"; for (let i = 0; i < 6; i++) { circulo(ctx, -18 + hash(i) * 36, -16 + hash(i + 3) * 34, 2.2); ctx.fill(); }
    brillo(ctx, -10, -10, 8, 4, 0.35);
  };

  D.fresa = (ctx, e) => {
    if (e === "batido") return vaso(ctx, "#ff8fa6", "#f2577a");
    sombra(ctx, 3, 28, 30, 8);
    const g = ctx.createRadialGradient(-8, -6, 3, 0, 4, 34);
    g.addColorStop(0, "#ff6b7d"); g.addColorStop(1, "#c8213b");
    ctx.fillStyle = g; ctx.strokeStyle = "#a81a31"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(0, 32); ctx.bezierCurveTo(-34, 10, -30, -24, 0, -22); ctx.bezierCurveTo(30, -24, 34, 10, 0, 32); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#ffe59a"; for (let i = 0; i < 12; i++) { elipse(ctx, -16 + hash(i) * 32, -12 + hash(i + 6) * 34, 1.6, 2.4, hash(i) * 3); ctx.fill(); }
    ctx.fillStyle = "#4fa83a";
    for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.55; ctx.save(); ctx.translate(0, -22); ctx.rotate(a + Math.PI / 2); elipse(ctx, 0, -9, 5, 11); ctx.fill(); ctx.restore(); }
    brillo(ctx, -10, -8, 6, 3, 0.45);
  };

  D.platano = (ctx, e) => {
    if (e === "cortado") {
      [[-16, -8], [10, -12], [-4, 10], [18, 10]].forEach(([x, y]) => {
        sombra(ctx, x + 2, y + 6, 12, 5, 0.18);
        bola(ctx, x, y, 11, "#fff8d8", "#f1df9a", "#d9c27a");
        ctx.fillStyle = "rgba(160,120,60,0.45)"; circulo(ctx, x, y, 2.5); ctx.fill();
      });
      return;
    }
    sombra(ctx, 2, 24, 38, 8);
    ctx.save(); ctx.rotate(-0.3);
    const g = ctx.createLinearGradient(0, -20, 0, 20); g.addColorStop(0, "#ffe46a"); g.addColorStop(1, "#e8b81e");
    ctx.fillStyle = g; ctx.strokeStyle = "#c79a12"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(-36, -6); ctx.quadraticCurveTo(0, 30, 36, -10); ctx.quadraticCurveTo(0, 14, -36, -6); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#6b4a22"; rr(ctx, 33, -16, 7, 9, 2); ctx.fill(); circulo(ctx, -36, -6, 3); ctx.fill();
    ctx.restore();
  };

  D.salchicha = (ctx, e) => {
    const asada = e === "asado";
    sombra(ctx, 2, 18, 40, 8);
    ctx.save(); ctx.rotate(-0.2);
    const g = ctx.createLinearGradient(0, -12, 0, 12);
    g.addColorStop(0, asada ? "#c8653a" : "#f29a8a"); g.addColorStop(1, asada ? "#8a3a1a" : "#d76d62");
    ctx.fillStyle = g; ctx.strokeStyle = asada ? "#6a2a10" : "#b8574e"; ctx.lineWidth = 2.5;
    rr(ctx, -38, -11, 76, 22, 11); ctx.fill(); ctx.stroke();
    if (asada) { ctx.strokeStyle = "rgba(60,20,5,0.6)"; ctx.lineWidth = 3; for (const x of [-20, -4, 12, 26]) { ctx.beginPath(); ctx.moveTo(x - 4, -9); ctx.lineTo(x + 4, 9); ctx.stroke(); } }
    brillo(ctx, -14, -5, 12, 3, 0.35);
    ctx.restore();
  };

  D.chuleta = (ctx, e) => {
    const asada = e === "asado";
    sombra(ctx, 3, 26, 42, 10);
    ctx.save();
    ctx.beginPath(); ctx.moveTo(-36, -8); ctx.bezierCurveTo(-36, -30, 10, -34, 30, -16); ctx.bezierCurveTo(44, -2, 30, 26, 4, 26); ctx.bezierCurveTo(-26, 28, -36, 12, -36, -8); ctx.closePath();
    const g = ctx.createLinearGradient(0, -30, 0, 28);
    if (asada) { g.addColorStop(0, "#a0582c"); g.addColorStop(1, "#6a3416"); } else { g.addColorStop(0, "#e0505e"); g.addColorStop(1, "#a8283a"); }
    ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = asada ? "#4a220c" : "#8a1f2e"; ctx.lineWidth = 3; ctx.stroke();
    // la grasa de un lado y el hueso
    ctx.strokeStyle = asada ? "#e9c08a" : "#fff0e6"; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-30, -18); ctx.bezierCurveTo(-10, -32, 18, -30, 30, -16); ctx.stroke();
    ctx.fillStyle = "#fbf3e4"; rr(ctx, -6, -6, 8, 26, 4); ctx.fill(); rr(ctx, -12, 8, 24, 7, 3); ctx.fill();
    if (asada) { ctx.strokeStyle = "rgba(40,15,5,0.6)"; ctx.lineWidth = 4; for (const k of [-20, 0, 20]) { ctx.beginPath(); ctx.moveTo(k - 10, -18); ctx.lineTo(k + 6, 20); ctx.stroke(); } }
    ctx.restore();
  };

  D.pescado = (ctx, e) => {
    const asado_ = e === "asado";
    sombra(ctx, 2, 20, 44, 9);
    ctx.save(); ctx.rotate(-0.12);
    const g = ctx.createLinearGradient(0, -18, 0, 18);
    if (asado_) { g.addColorStop(0, "#e2a65a"); g.addColorStop(1, "#a8692c"); } else { g.addColorStop(0, "#c9dbe6"); g.addColorStop(1, "#7c9cb0"); }
    ctx.fillStyle = g; ctx.strokeStyle = asado_ ? "#7a4a1c" : "#5e7e92"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(-30, 0); ctx.bezierCurveTo(-14, -20, 20, -18, 32, 0); ctx.bezierCurveTo(20, 18, -14, 20, -30, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-28, 0); ctx.lineTo(-44, -14); ctx.lineTo(-40, 0); ctx.lineTo(-44, 14); ctx.closePath(); ctx.fill(); ctx.stroke();   // cola
    ctx.fillStyle = "#fff"; circulo(ctx, 20, -4, 4); ctx.fill(); ctx.fillStyle = "#223"; circulo(ctx, 21, -4, 2); ctx.fill();
    if (asado_) { ctx.strokeStyle = "rgba(60,30,10,0.55)"; ctx.lineWidth = 3.5; for (const k of [-14, -2, 10]) { ctx.beginPath(); ctx.moveTo(k - 5, -12); ctx.lineTo(k + 5, 12); ctx.stroke(); } }
    else { ctx.strokeStyle = "rgba(255,255,255,0.5)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-20, 2); ctx.quadraticCurveTo(4, -6, 24, 2); ctx.stroke(); }
    ctx.restore();
  };

  // Un vaso de batido con su pajita.
  function vaso(ctx, c1, c2) {
    sombra(ctx, 2, 30, 24, 7, 0.2);
    ctx.fillStyle = "rgba(230,240,248,0.85)"; ctx.strokeStyle = "#c9d6e0"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(-20, -28); ctx.lineTo(20, -28); ctx.lineTo(15, 30); ctx.lineTo(-15, 30); ctx.closePath(); ctx.fill(); ctx.stroke();
    const g = ctx.createLinearGradient(0, -20, 0, 30); g.addColorStop(0, c1); g.addColorStop(1, c2);
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-18, -16); ctx.lineTo(18, -16); ctx.lineTo(14, 27); ctx.lineTo(-14, 27); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#fff6f8"; elipse(ctx, 0, -18, 19, 6); ctx.fill();
    ctx.strokeStyle = "#5bb0e8"; ctx.lineWidth = 4; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(6, -14); ctx.lineTo(14, -40); ctx.lineTo(22, -42); ctx.stroke();
  }

  // ---------------------------------------------------------------- platos y recetas

  function vajilla(ctx, r, cuenco = false, sucio = false) {
    // (con sprite: el plato de cerámica, centrado en (0, 0) como el dibujo)
    if (sprite(ctx, sucio && hay("dishes/plato-sucio.png") ? "dishes/plato-sucio.png" : "dishes/plato-vacio.png", 0, 2, r * LADO.plato * 1.02)) return;
    sombra(ctx, 3, r * 0.28, r * 1.05, r * 0.32, 0.25);
    ctx.fillStyle = "#ffffff"; circulo(ctx, 0, 0, r); ctx.fill();
    ctx.strokeStyle = "#dfe6ec"; ctx.lineWidth = 3; ctx.stroke();
    const g = ctx.createRadialGradient(-r * 0.2, -r * 0.25, r * 0.1, 0, 0, r * 0.78);
    g.addColorStop(0, "#ffffff"); g.addColorStop(1, cuenco ? "#e7eef3" : "#f1f4f7");
    ctx.fillStyle = g; circulo(ctx, 0, 0, r * 0.74); ctx.fill();
    ctx.strokeStyle = "#e6ebf0"; ctx.lineWidth = 2; ctx.stroke();
  }

  // Cada receta terminada, bien montada (para pedidos y platos completos).
  const RECETA = {
    ensalada(ctx, extras = []) {
      vajilla(ctx, 46, true);
      D.lechuga(ctx, "cortado");
      ctx.save(); ctx.scale(0.75, 0.75); ctx.translate(2, -2); D.tomate(ctx, "cortado"); ctx.restore();
      for (const e of extras) { ctx.save(); ctx.scale(0.5, 0.5); ctx.translate(20, 22); D[e](ctx, "cortado"); ctx.restore(); }
    },
    hamburguesa(ctx, extras = []) {
      vajilla(ctx, 46);
      sombra(ctx, 0, 22, 38, 8, 0.25);
      ctx.fillStyle = "#c7843f"; rr(ctx, -32, 10, 64, 14, 7); ctx.fill();                 // pan de abajo
      ctx.fillStyle = "#6fc04a";                                                         // lechuga
      ctx.beginPath(); for (let i = 0; i <= 12; i++) { const x = -36 + i * 6; ctx.lineTo(x, 8 + (i % 2) * 6); } ctx.lineTo(36, 4); ctx.lineTo(-36, 4); ctx.fill();
      if (extras.includes("tomate")) { ctx.fillStyle = "#e5402e"; rr(ctx, -30, 0, 60, 8, 4); ctx.fill(); }
      ctx.fillStyle = "#6e3a1c"; rr(ctx, -33, -8, 66, 14, 7); ctx.fill();                // carne
      ctx.fillStyle = "#ffc93a";                                                         // queso
      ctx.beginPath(); ctx.moveTo(-30, -10); ctx.lineTo(30, -10); ctx.lineTo(26, -2); ctx.lineTo(16, 6); ctx.lineTo(10, -2); ctx.lineTo(-22, -2); ctx.lineTo(-26, 4); ctx.closePath(); ctx.fill();
      if (extras.includes("cebolla")) { ctx.strokeStyle = "#b45aa5"; ctx.lineWidth = 2.5; for (const x of [-12, 8]) { circulo(ctx, x, -11, 6); ctx.stroke(); } }
      const g = ctx.createRadialGradient(-10, -30, 4, 0, -16, 40);
      g.addColorStop(0, "#f6bd6c"); g.addColorStop(1, "#c57a30");
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, -12, 34, 24, 0, Math.PI, 0); ctx.closePath(); ctx.fill();   // pan de arriba
      ctx.fillStyle = "#fff4d8"; for (let i = 0; i < 7; i++) { elipse(ctx, -18 + hash(i) * 36, -30 + hash(i + 7) * 14, 2.4, 1.4, hash(i) * 3); ctx.fill(); }
    },
    pizza(ctx, extras = []) {
      vajilla(ctx, 48);
      ctx.save(); ctx.scale(1.02, 1.02); D.pizza(ctx, "horneado", ["harina", "tomate", "queso", ...extras]); ctx.restore();
    },
    pasta(ctx, extras = []) {
      vajilla(ctx, 46, true);
      ctx.save(); ctx.scale(1.05, 1.05); D.pasta(ctx, "hervido"); ctx.restore();
      const g = ctx.createRadialGradient(-4, -4, 2, 0, 0, 20);
      g.addColorStop(0, "#ff7a5c"); g.addColorStop(1, "#d93725");
      ctx.fillStyle = g; ctx.beginPath(); for (let i = 0; i <= 16; i++) { const a = (i / 16) * TAU, r = 18 + Math.sin(a * 5) * 3; ctx.lineTo(Math.cos(a) * r, -2 + Math.sin(a) * r * 0.8); } ctx.fill();
      if (extras.includes("queso")) { ctx.fillStyle = "#fff3b8"; for (let i = 0; i < 8; i++) { rr(ctx, -10 + hash(i) * 20, -10 + hash(i + 3) * 14, 5, 2.5, 1); ctx.fill(); } }
      if (extras.includes("champi")) { ctx.save(); ctx.scale(0.45, 0.45); ctx.translate(40, 30); D.champi(ctx, "cocinado"); ctx.restore(); }
      ctx.fillStyle = "#4a9a3a"; elipse(ctx, 6, -8, 6, 3.5, 0.6); ctx.fill();
    },
    tortilla(ctx, extras = []) {
      vajilla(ctx, 46);
      ctx.save(); ctx.scale(0.95, 0.95); D.huevo(ctx, "cocinado"); ctx.restore();
      if (extras.includes("champi")) { ctx.save(); ctx.scale(0.4, 0.4); ctx.translate(-30, 50); D.champi(ctx, "cocinado"); ctx.restore(); }
      if (extras.includes("cebolla")) { ctx.save(); ctx.scale(0.4, 0.4); ctx.translate(36, 46); D.cebolla(ctx, "cocinado"); ctx.restore(); }
      if (extras.includes("pan")) { ctx.save(); ctx.scale(0.42, 0.42); ctx.translate(70, -50); D.pan(ctx); ctx.restore(); }
      ctx.fillStyle = "#4a9a3a"; for (const [x, y] of [[-8, -6], [6, 4]]) { elipse(ctx, x, y, 4, 2.5, 0.7); ctx.fill(); }
    },
  };

  // Las recetas nuevas (merendero)
  RECETA.bocadillo = (ctx, extras = []) => {
    vajilla(ctx, 46);
    ctx.save(); ctx.rotate(-0.25);
    sombra(ctx, 0, 14, 44, 10, 0.25);
    ctx.fillStyle = "#c8792e"; rr(ctx, -42, -2, 84, 18, 9); ctx.fill();                       // pan de abajo
    if (extras.includes("lechuga")) { ctx.fillStyle = "#6fc04a"; ctx.beginPath(); for (let i = 0; i <= 14; i++) ctx.lineTo(-40 + i * 5.7, -4 + (i % 2) * 5); ctx.lineTo(40, -8); ctx.lineTo(-40, -8); ctx.fill(); }
    ctx.fillStyle = "#e5402e"; for (const x of [-24, 0, 24]) { elipse(ctx, x, -6, 11, 5); ctx.fill(); }   // tomate
    ctx.fillStyle = "#ffc93a"; rr(ctx, -36, -12, 72, 7, 3); ctx.fill();                       // queso
    if (extras.includes("pimiento")) { ctx.fillStyle = "#f7bd1b"; for (const x of [-14, 14]) { rr(ctx, x - 7, -16, 14, 5, 2); ctx.fill(); } }
    const g = ctx.createLinearGradient(0, -30, 0, -8);
    g.addColorStop(0, "#f2b766"); g.addColorStop(1, "#c57a30");
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, -12, 42, 16, 0, Math.PI, 0); ctx.closePath(); ctx.fill();   // pan de arriba
    ctx.strokeStyle = "rgba(255,240,210,0.7)"; ctx.lineWidth = 2.5;
    for (const x of [-22, 0, 22]) { ctx.beginPath(); ctx.moveTo(x - 6, -22); ctx.lineTo(x + 6, -16); ctx.stroke(); }
    ctx.restore();
  };
  RECETA.crep = (ctx, extras = []) => {
    vajilla(ctx, 46);
    ctx.save(); ctx.scale(0.9, 0.9);
    sombra(ctx, 2, 16, 40, 10, 0.22);
    // doblado en abanico (un cuarto de círculo con el borde redondeado)
    const g = ctx.createRadialGradient(-20, 20, 6, -20, 20, 70);
    g.addColorStop(0, "#fbe2a6"); g.addColorStop(1, "#e0a04f");
    ctx.fillStyle = g; ctx.strokeStyle = "#c98a3e"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(-30, 26); ctx.arc(-30, 26, 64, -Math.PI / 2, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "rgba(170,100,40,0.3)"; for (let i = 0; i < 6; i++) { elipse(ctx, -16 + hash(i) * 40, -18 + hash(i + 3) * 36, 3, 2); ctx.fill(); }
    ctx.restore();
    if (extras.includes("queso")) { ctx.fillStyle = "#fff3b8"; for (let i = 0; i < 8; i++) { rr(ctx, -6 + hash(i) * 24, -16 + hash(i + 3) * 22, 6, 2.5, 1); ctx.fill(); } }
    if (extras.includes("champi")) { ctx.save(); ctx.scale(0.4, 0.4); ctx.translate(70, 50); D.champi(ctx, "cocinado"); ctx.restore(); }
  };
  RECETA.crema = (ctx, extras = []) => {
    vajilla(ctx, 46, true);
    const g = ctx.createRadialGradient(-8, -8, 4, 0, 0, 34);
    g.addColorStop(0, "#ffb766"); g.addColorStop(1, "#e8731c");
    ctx.fillStyle = g; circulo(ctx, 0, 0, 32); ctx.fill();
    ctx.strokeStyle = "rgba(255,240,220,0.8)"; ctx.lineWidth = 3;                              // el chorrito de nata
    ctx.beginPath(); for (let i = 0; i < 40; i++) { const a = i * 0.35, r = 3 + i * 0.45; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.85); } ctx.stroke();
    if (extras.includes("queso")) { ctx.fillStyle = "#fff3b8"; for (let i = 0; i < 7; i++) { rr(ctx, -14 + hash(i) * 26, -16 + hash(i + 5) * 26, 5, 2.5, 1); ctx.fill(); } }
    if (extras.includes("pan")) { ctx.fillStyle = "#d9974a"; for (let i = 0; i < 5; i++) { rr(ctx, -18 + hash(i + 2) * 34, -14 + hash(i + 7) * 28, 7, 7, 2); ctx.fill(); } }
    ctx.fillStyle = "#4a9a3a"; elipse(ctx, 10, -10, 5, 3, 0.6); ctx.fill();
  };

  // Las recetas de los locales
  const encima = (ctx, f, x, y, s) => { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); f(); ctx.restore(); };
  RECETA.tostadas = (ctx, extras = []) => {
    vajilla(ctx, 46);
    encima(ctx, () => D.pan(ctx, "tostado"), 0, 0, 0.95);
    ctx.fillStyle = "rgba(214,52,32,0.85)"; for (const [x, y, a] of [[-12, -6, -0.2], [12, 6, 0.15]]) { ctx.save(); ctx.translate(x, y); ctx.rotate(a); rr(ctx, -16, -14, 32, 26, 8); ctx.fill(); ctx.restore(); }
    if (extras.includes("queso")) { ctx.fillStyle = "#fff3b8"; for (let i = 0; i < 8; i++) { rr(ctx, -18 + hash(i) * 34, -16 + hash(i + 3) * 30, 6, 2.5, 1); ctx.fill(); } }
  };
  RECETA.patatas = (ctx) => {
    sombra(ctx, 0, 30, 40, 10, 0.22);
    ctx.fillStyle = "#e04848"; ctx.beginPath(); ctx.moveTo(-28, -6); ctx.lineTo(28, -6); ctx.lineTo(20, 34); ctx.lineTo(-20, 34); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#fff"; for (const x of [-14, 0, 14]) { ctx.beginPath(); ctx.moveTo(x - 4, -6); ctx.lineTo(x + 4, -6); ctx.lineTo(x + 3, 34); ctx.lineTo(x - 3, 34); ctx.closePath(); ctx.fill(); }
    ctx.lineCap = "round";
    for (let i = 0; i < 11; i++) { const x = -22 + i * 4.4, h = 26 + hash(i) * 16; ctx.strokeStyle = i % 2 ? "#ffd66b" : "#f2b838"; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(x, -2); ctx.lineTo(x + (hash(i + 3) - 0.5) * 10, -2 - h); ctx.stroke(); }
  };
  RECETA.batido = (ctx, extras = []) => {
    sombra(ctx, 0, 30, 34, 8, 0.2);
    ctx.fillStyle = "#f3f3f0"; elipse(ctx, 0, 30, 32, 9); ctx.fill();
    ctx.save(); ctx.scale(1.05, 1.05); vaso(ctx, "#ff8fa6", "#f2577a"); ctx.restore();
    if (extras.includes("platano")) { ctx.save(); ctx.translate(-22, -22); ctx.scale(0.5, 0.5); bola(ctx, 0, 0, 11, "#fff8d8", "#f1df9a", "#d9c27a"); ctx.restore(); }
    ctx.fillStyle = "#e8213b"; circulo(ctx, -6, -26, 6); ctx.fill();
  };
  RECETA.perrito = (ctx, extras = []) => {
    vajilla(ctx, 46);
    ctx.save(); ctx.rotate(-0.2);
    sombra(ctx, 0, 14, 44, 10, 0.25);
    ctx.fillStyle = "#e2a25a"; rr(ctx, -42, -14, 84, 30, 15); ctx.fill();
    ctx.fillStyle = "#f6c983"; rr(ctx, -38, -10, 76, 12, 6); ctx.fill();
    encima(ctx, () => D.salchicha(ctx, "asado"), 0, -4, 0.95);
    ctx.strokeStyle = "#ffcf2e"; ctx.lineWidth = 3; ctx.lineCap = "round";
    ctx.beginPath(); for (let i = 0; i <= 12; i++) ctx.lineTo(-30 + i * 5, -8 + (i % 2) * 5); ctx.stroke();
    if (extras.includes("cebolla")) { ctx.strokeStyle = "#b45aa5"; ctx.lineWidth = 2.5; for (const x of [-16, 12]) { circulo(ctx, x, -14, 5); ctx.stroke(); } }
    if (extras.includes("pimiento")) { ctx.fillStyle = "#f7bd1b"; for (const x of [-4, 22]) { rr(ctx, x - 5, -18, 10, 5, 2); ctx.fill(); } }
    ctx.restore();
  };
  RECETA.tallarines = (ctx, extras = []) => {
    vajilla(ctx, 46, true);
    encima(ctx, () => D.harina(ctx, "hervido"), 0, 0, 1.05);
    const g = ctx.createRadialGradient(-4, -4, 2, 0, 0, 20);
    g.addColorStop(0, "#ff7a5c"); g.addColorStop(1, "#d93725");
    ctx.fillStyle = g; ctx.beginPath(); for (let i = 0; i <= 16; i++) { const a = (i / 16) * TAU, r = 16 + Math.sin(a * 5) * 3; ctx.lineTo(Math.cos(a) * r, -2 + Math.sin(a) * r * 0.8); } ctx.fill();
    if (extras.includes("queso")) { ctx.fillStyle = "#fff3b8"; for (let i = 0; i < 8; i++) { rr(ctx, -10 + hash(i) * 20, -10 + hash(i + 3) * 14, 5, 2.5, 1); ctx.fill(); } }
    if (extras.includes("champi")) encima(ctx, () => D.champi(ctx, "cocinado"), 18, 14, 0.45);
    ctx.fillStyle = "#4a9a3a"; elipse(ctx, 6, -8, 6, 3.5, 0.6); ctx.fill();
  };
  RECETA.chuleton = (ctx, extras = []) => {
    vajilla(ctx, 48);
    encima(ctx, () => D.chuleta(ctx, "asado"), -6, -4, 0.85);
    encima(ctx, () => D.patata(ctx, "asado"), 24, 20, 0.5);
    if (extras.includes("pimiento")) encima(ctx, () => D.pimiento(ctx, "asado"), -26, 22, 0.42);
  };
  RECETA.pescado = (ctx, extras = []) => {
    vajilla(ctx, 48);
    encima(ctx, () => D.pescado(ctx, "asado"), 0, -2, 0.9);
    ctx.fillStyle = "#fff27a"; ctx.strokeStyle = "#e8c51e"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(26, 18, 10, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    if (extras.includes("lechuga")) encima(ctx, () => D.lechuga(ctx, "cortado"), -24, 20, 0.4);
    if (extras.includes("patata")) encima(ctx, () => D.patata(ctx, "asado"), 4, 24, 0.4);
  };
  RECETA.escalivada = (ctx, extras = []) => {
    vajilla(ctx, 46);
    encima(ctx, () => D.pimiento(ctx, "asado"), -14, -4, 0.62);
    encima(ctx, () => D.cebolla(ctx, "asado"), 16, 6, 0.55);
    if (extras.includes("tomate")) encima(ctx, () => D.tomate(ctx, "cortado"), 0, 22, 0.38);
    ctx.fillStyle = "rgba(120,160,40,0.7)"; for (let i = 0; i < 5; i++) { circulo(ctx, -20 + hash(i) * 40, -16 + hash(i + 2) * 32, 1.8); ctx.fill(); }
  };

  // Dónde van los extras sobre cada plato (unidades de 100 px) y su tamaño.
  const EXTRAS = {
    tostadas: [[0.3, 0.2]], perrito: [[0.34, 0.22], [-0.34, 0.22]], batido: [[-0.3, -0.2]],
    tallarines: [[0.22, 0.16], [-0.2, 0.18]], chuleton: [[-0.3, 0.22]], pescado: [[-0.3, 0.2], [0.3, 0.2]], escalivada: [[0.0, 0.3]],
    bocadillo: [[0.34, 0.22], [-0.34, 0.22]],
    crep: [[0.3, 0.18], [-0.28, 0.2]],
    crema: [[0.3, 0.2], [-0.3, 0.2]],
    ensalada: [[0.22, 0.12], [-0.2, 0.16], [0.02, -0.2]],
    hamburguesa: [[0.36, 0.2], [-0.36, 0.22]],
    pasta: [[0.22, 0.16], [-0.2, 0.18]],
    tortilla: [[0.3, 0.2], [-0.3, 0.2], [0.0, -0.32]],
  };

  function recetaSprite(ctx, id, x, y, s, extras) {
    if (id === "pizza") {      // el plato y, encima, la pizza horneada con sus toppings
      if (!hay("dishes/plato-vacio.png") || !hay("ingredients/prepared/pizza-masa-horneado.png")) return sprite(ctx, "dishes/pizza.png", x, y, LADO.receta * s);
      sprite(ctx, "dishes/plato-vacio.png", x, y, LADO.receta * s);
      pizzaCapas(ctx, { ing: "pizza", estado: "horneado", partes: ["harina", "tomate", "queso", ...extras] }, x, y - 4 * s, LADO.receta * s * 0.82);
      return true;
    }
    if (!sprite(ctx, `dishes/${id}.png`, x, y, LADO.receta * s)) return false;
    // los extras que lleva de verdad, con sus sprites de ingrediente preparado
    const pos = EXTRAS[id] || [];
    const R_ = R.RECETAS[id];
    extras.forEach((ing, k) => {
      const q = R_ && R_.extras.find(([i]) => i === ing);
      const p = pos[k % Math.max(1, pos.length)];
      if (q && p) comidaSprite(ctx, { ing, estado: q[1] }, x + p[0] * 100 * s, y + p[1] * 100 * s, 0.42 * s);
    });
    return true;
  }

  function receta(ctx, id, x, y, s = 1, extras = []) {
    if (recetaSprite(ctx, id, x, y, s, extras)) return;
    if (usarCache) return cacheado(ctx, `r:${id}.${extras.join("+")}`, x, y, s, 136, (g) => recetaDirecta(g, id, 0, 0, 1, extras));
    recetaDirecta(ctx, id, x, y, s, extras);
  }

  function recetaDirecta(ctx, id, x, y, s = 1, extras = []) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    if (RECETA[id]) RECETA[id](ctx, extras);
    else { vajilla(ctx, 46); const r = R.RECETAS[id]; if (r) r.requiere.forEach(([ing, e], k) => comidaDirecta(ctx, { ing, estado: e }, (k - (r.requiere.length - 1) / 2) * 30, 0, 0.6)); }
    ctx.restore();
  }

  // Un plato del emplatado: si ya es una receta, bien montada; si no, lo que lleve, repartido.
  function plato(ctx, contenido, x, y, s = 1, recetas) {
    const r = R.recetaDe(contenido, recetas);
    if (r) {
      const def = R.RECETAS[r.id];
      const extras = contenido.filter((a) => def.extras.some(([i, e]) => i === a.ing && e === a.estado)).map((a) => a.ing);
      const pizza = contenido.find((a) => a.ing === "pizza");
      if (pizza) extras.push(...(pizza.partes || []).filter((p) => ["champi", "pimiento", "cebolla"].includes(p)));
      return receta(ctx, r.id, x, y, s, extras);
    }
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    vajilla(ctx, 48);
    const n = contenido.length;
    contenido.forEach((a, k) => {
      const ang = (k / Math.max(1, n)) * TAU - Math.PI / 2, d = n > 1 ? 18 : 0;
      comida(ctx, a, Math.cos(ang) * d, Math.sin(ang) * d * 0.8, n > 1 ? 0.55 : 0.75);
    });
    ctx.restore();
  }

  // ---------------------------------------------------------------- utensilios

  const U = {
    cuchillo(ctx) {
      ctx.fillStyle = "#2f3440"; rr(ctx, -40, -7, 34, 14, 6); ctx.fill();
      ctx.fillStyle = "#c7ced6"; for (const x of [-32, -22, -12]) { circulo(ctx, x, 0, 2); ctx.fill(); }
      const g = ctx.createLinearGradient(0, -12, 0, 10);
      g.addColorStop(0, "#f4f7fa"); g.addColorStop(1, "#a9b4c0");
      ctx.fillStyle = g; ctx.strokeStyle = "#7d8996"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-6, -9); ctx.lineTo(30, -12); ctx.quadraticCurveTo(46, -10, 44, 2); ctx.lineTo(-6, 8); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255,0.8)"; ctx.beginPath(); ctx.moveTo(0, -5); ctx.lineTo(34, -8); ctx.stroke();
    },
    batidor(ctx) {
      ctx.fillStyle = "#3f7d5c"; rr(ctx, -44, -6, 32, 12, 6); ctx.fill();
      ctx.strokeStyle = "#9aa6b2"; ctx.lineWidth = 3;
      for (const k of [-1, -0.4, 0.4, 1]) { ctx.beginPath(); ctx.moveTo(-12, 0); ctx.bezierCurveTo(8, k * 22, 40, k * 16, 42, 0); ctx.stroke(); }
      ctx.strokeStyle = "#c9d2db"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(42, 0); ctx.stroke();
    },
    espatula(ctx) {
      ctx.fillStyle = "#e07b39"; rr(ctx, -46, -6, 40, 12, 6); ctx.fill();
      ctx.fillStyle = "#8b95a1"; rr(ctx, -8, -3, 14, 6, 2); ctx.fill();
      const g = ctx.createLinearGradient(0, -16, 0, 16);
      g.addColorStop(0, "#eef2f6"); g.addColorStop(1, "#a7b2bf");
      ctx.fillStyle = g; ctx.strokeStyle = "#7d8996"; ctx.lineWidth = 2;
      rr(ctx, 6, -16, 38, 32, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#7d8996"; for (const y of [-8, 0, 8]) { rr(ctx, 14, y - 1.5, 24, 3, 1.5); ctx.fill(); }
    },
    cuchara(ctx) {
      ctx.fillStyle = "#c58b4e"; rr(ctx, -46, -5, 52, 10, 5); ctx.fill();
      ctx.fillStyle = "#a86f35"; rr(ctx, -46, -5, 52, 4, 2); ctx.fill();
      const g = ctx.createRadialGradient(20, -4, 2, 22, 0, 20);
      g.addColorStop(0, "#e2b178"); g.addColorStop(1, "#b0763c");
      ctx.fillStyle = g; elipse(ctx, 24, 0, 20, 14); ctx.fill();
      ctx.strokeStyle = "#8f5a26"; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = "rgba(0,0,0,0.15)"; elipse(ctx, 26, 2, 12, 8); ctx.fill();
    },
    molinillo(ctx) {
      ctx.save(); ctx.rotate(Math.PI / 2);
      const g = ctx.createLinearGradient(-16, 0, 16, 0);
      g.addColorStop(0, "#b06a35"); g.addColorStop(0.5, "#d9965a"); g.addColorStop(1, "#8a4f22");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(-14, 34); ctx.lineTo(14, 34); ctx.quadraticCurveTo(20, 10, 10, -4); ctx.quadraticCurveTo(18, -18, 12, -26); ctx.lineTo(-12, -26); ctx.quadraticCurveTo(-18, -18, -10, -4); ctx.quadraticCurveTo(-20, 10, -14, 34); ctx.fill();
      ctx.fillStyle = "#6e3c18"; rr(ctx, -16, 30, 32, 8, 3); ctx.fill();
      ctx.fillStyle = "#c97f43"; elipse(ctx, 0, -28, 12, 6); ctx.fill();
      ctx.fillStyle = "#555c66"; circulo(ctx, 0, -38, 5); ctx.fill(); rr(ctx, -2, -38, 4, 10, 2); ctx.fill();
      ctx.restore();
    },
    esponja(ctx) {
      ctx.fillStyle = "#3b8f5a"; rr(ctx, -36, 4, 72, 14, 5); ctx.fill();
      ctx.fillStyle = "#ffd447"; ctx.strokeStyle = "#d9a81e"; ctx.lineWidth = 2;
      rr(ctx, -36, -18, 72, 26, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#e8b52c"; for (let i = 0; i < 8; i++) { circulo(ctx, -26 + hash(i) * 52, -12 + hash(i + 4) * 16, 2 + hash(i + 8) * 2.5); ctx.fill(); }
      ctx.fillStyle = "rgba(255,255,255,0.85)"; for (const [x, y, r] of [[30, -24, 6], [40, -14, 4], [22, -32, 3]]) { circulo(ctx, x, y, r); ctx.fill(); }
    },
  };

  function utensilio(ctx, id, x, y, s = 1, angulo = -0.6) {
    if (hay(`tools/${id}.png`)) {   // el sprite ya está en diagonal (como el ángulo -0,6): se gira lo que falte
      ctx.save(); ctx.translate(x, y); ctx.rotate(angulo + 0.6);
      sprite(ctx, `tools/${id}.png`, 0, 0, LADO.utensilio * s);
      ctx.restore();
      return;
    }
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    sombra(ctx, 4, 22, 40, 8, 0.2);
    ctx.rotate(angulo);
    U[id](ctx);
    ctx.restore();
  }

  raiz.TCDibujo = { hay, pizzaCapas, cache: { usar: (si) => { usarCache = si; }, tam: () => CACHE.size, vaciar: () => CACHE.clear() }, sprite, rr, circulo, elipse, sombra, bola, brillo, hash, comida, receta, plato, vajilla, utensilio, TAU };
})(typeof self !== "undefined" ? self : this);
