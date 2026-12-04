// Circle & Snap: los fondos de los destinos, 1920 × 1080 (ver arte.js). Dibujos propios: colores
// cálidos y planos, con menos contraste que los objetos que hay que encontrar. Lo que se mueve (el
// cielo de la ventana, el reloj, las aspas del molino, el sol, la hierba) lo dibuja el juego encima.
(function (raiz) {
  "use strict";
  const A = typeof module === "object" && module.exports ? require("./arte.js") : raiz.CSArte;
  const { e, c, b, p, r, l } = A.f;
  const fondo = (id, formas, notas) => A.figura("fondos/" + id, [0, 0, 1920, 1080], formas, { escala: 1, opaca: true, notas });

  // ---------------------------------------------------------------- the kitchen
  {
    const F = [];
    // pared con rayas suaves y suelo de baldosas
    F.push(r(0, 0, 1920, 900, 0, "#f7e3b5"));
    for (let x = 0; x < 1920; x += 96) F.push(r(x, 0, 48, 900, 0, "#f9e9c6"));
    F.push(r(0, 880, 1920, 200, 0, "#d9a679"));
    for (let i = 0; i < 24; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2) F.push(r(i * 80, 880 + j * 66, 80, 66, 0, "#c99267"));
    F.push(r(0, 872, 1920, 14, 0, "#e7c08c"));
    // armarios de arriba
    F.push(r(462, 52, 576, 200, 14, "#a6d8cb", { borde: "#5c8f84", bw: 6 }));
    for (const x of [462, 654, 846]) {
      F.push(r(x + 14, 66, 164, 172, 8, "#b8e2d7", { borde: "#5c8f84", bw: 4 }));
      F.push(c(x + 156, 152, 8, "#f2d16b", { borde: "#8a6a20", bw: 3 }));
    }
    // estante abierto
    F.push(r(462, 430, 576, 20, 5, "#c08552", { borde: "#7a4a24", bw: 4 }));
    F.push(p([490, 450, 520, 450, 500, 490], "#a46b3c"), p([980, 450, 1010, 450, 1000, 490], "#a46b3c"));
    // ventana con cortinas (el cielo lo pinta el juego)
    F.push(r(1040, 108, 320, 292, 16, "#ffffff", { borde: "#c9a77a", bw: 6 }));
    F.push(r(1058, 126, 284, 256, 8, "#bfe6ff"));
    F.push(b([1030, 96, 1100, 100, 1094, 220, 1112, 330, 1060, 300, 1034, 200], "#f28c8c", { borde: "#b3565a", bw: 4 }));
    F.push(b([1370, 96, 1300, 100, 1306, 220, 1288, 330, 1340, 300, 1366, 200], "#f28c8c", { borde: "#b3565a", bw: 4 }));
    F.push(r(1020, 86, 360, 18, 9, "#c08552", { borde: "#7a4a24", bw: 3 }));
    F.push(r(1028, 396, 344, 20, 6, "#ffffff", { borde: "#c9a77a", bw: 4 }));
    // estantito de la planta
    F.push(r(1380, 430, 130, 16, 5, "#c08552", { borde: "#7a4a24", bw: 4 }));
    // encimera y armarios de abajo
    F.push(r(450, 646, 846, 236, 10, "#a6d8cb", { borde: "#5c8f84", bw: 6 }));
    for (const x of [466, 676, 886, 1086]) {
      F.push(r(x, 670, 190, 192, 8, "#b8e2d7", { borde: "#5c8f84", bw: 4 }));
      F.push(r(x + 80, 690, 30, 8, 4, "#f2d16b", { borde: "#8a6a20", bw: 2 }));
    }
    F.push(r(436, 626, 874, 26, 8, "#efe7da", { borde: "#9a8f80", bw: 5 }));
    // cocina (fogones y horno)
    F.push(r(1300, 646, 230, 236, 10, "#e6e9ee", { borde: "#7c8794", bw: 6 }));
    F.push(r(1326, 720, 178, 120, 12, "#3b4350", { borde: "#7c8794", bw: 5 }));
    F.push(r(1340, 732, 150, 50, 8, "#5b6575", { alfa: 1 }));
    for (const x of [1340, 1390, 1440, 1490]) F.push(c(x, 680, 10, "#c9ced6", { borde: "#7c8794", bw: 3 }));
    F.push(r(1292, 626, 246, 26, 8, "#d6dbe2", { borde: "#7c8794", bw: 5 }));
    // nevera (la puerta es un prop: debajo, el interior iluminado)
    F.push(r(1560, 170, 312, 714, 30, "#bfe3f2", { borde: "#5d8aa0", bw: 6 }));
    F.push(r(1578, 190, 276, 676, 20, "#f4fbff"));
    for (const y of [330, 480, 630, 780]) F.push(r(1590, y, 252, 10, 4, "#cfe6f2"));
    F.push(c(1716, 210, 14, "#fff6c8"));
    F.push(r(1640, 260, 60, 70, 8, "#ffcf3a", { borde: "#a67a12", bw: 3 }), r(1720, 410, 70, 70, 10, "#7fd0ff", { borde: "#4d8bb0", bw: 3 }));
    // mesa con mantel de cuadros (al frente)
    F.push(r(648, 876, 34, 200, 8, "#a8643a", { borde: "#6a3a1e", bw: 5 }), r(1436, 876, 34, 200, 8, "#a8643a", { borde: "#6a3a1e", bw: 5 }));
    F.push(r(596, 846, 928, 60, 12, "#ffffff", { borde: "#b3565a", bw: 5 }));
    for (let x = 610; x < 1510; x += 60) F.push(r(x, 850, 30, 52, 0, "#f6b0b0"));
    F.push(r(596, 862, 928, 10, 0, "#f6b0b0", { alfa: 0.6 }));
    // alfombra
    F.push(e(1300, 1040, 330, 32, "#f2b84b", { alfa: 0.5 }));
    fondo("kitchen", F, "cocina: armarios verde agua, ventana con cortinas, encimera, horno, nevera y mesa con mantel");
  }

  // ---------------------------------------------------------------- the farm
  {
    const F = [];
    F.push(r(0, 0, 1920, 640, 0, "#aee3f7"));
    F.push(r(0, 380, 1920, 260, 0, "#c8edfa"));
    // colinas lejanas
    F.push(b([-40, 640, 200, 470, 520, 430, 860, 500, 1100, 560, 1100, 700, -40, 700], "#b4de92"));
    F.push(b([700, 640, 1000, 470, 1400, 440, 1760, 470, 1980, 520, 1980, 700, 700, 700], "#a5d684"));
    // árboles redondos
    for (const [x, y, k] of [[180, 520, 1], [260, 540, 0.8], [1160, 540, 0.9]]) {
      F.push(r(x - 10 * k, y, 20 * k, 70 * k, 6, "#8a5a3a"));
      F.push(c(x, y - 20 * k, 52 * k, "#6fbf55", { borde: "#4a8a3a", bw: 4 }));
      F.push(c(x - 20 * k, y - 34 * k, 18 * k, "#8fd46a", { alfa: 0.8 }));
    }
    // granero
    F.push(r(1330, 300, 340, 320, 8, "#d9493c", { borde: "#7a2a22", bw: 6 }));
    F.push(p([1310, 310, 1500, 170, 1690, 310], "#8a3a30", { borde: "#5a221c", bw: 6 }));
    F.push(p([1340, 300, 1500, 196, 1660, 300], "#d9493c"));
    F.push(r(1462, 220, 76, 60, 6, "#ffffff", { borde: "#7a2a22", bw: 4 }));
    F.push(l([1462, 250, 1538, 250], "#7a2a22", 4), l([1500, 220, 1500, 280], "#7a2a22", 4));
    F.push(r(1412, 378, 176, 242, 6, "#6a2a22"));
    for (let x = 1340; x < 1670; x += 40) if (x < 1404 || x > 1590) F.push(l([x, 304, x, 616], "#c23f34", 3));
    // molino (las aspas giran: las pinta el juego)
    F.push(p([372, 330, 428, 330, 446, 640, 354, 640], "#e8e2d6", { borde: "#8a8070", bw: 5 }));
    F.push(l([372, 420, 436, 520], "#b8ae9c", 4), l([428, 420, 364, 520], "#b8ae9c", 4));
    F.push(c(400, 330, 16, "#8a8070"));
    // prado
    F.push(b([-40, 600, 400, 580, 900, 600, 1400, 610, 1980, 590, 1980, 1100, -40, 1100], "#8fd46a"));
    F.push(b([-40, 760, 500, 740, 1100, 770, 1980, 750, 1980, 1100, -40, 1100], "#84cc5f"));
    for (let i = 0; i < 70; i++) {
      const x = (i * 271) % 1900 + 10, y = 640 + ((i * 137) % 420);
      F.push(l([x, y, x + 6, y - 14], "#6fb84d", 4), l([x + 8, y, x + 16, y - 12], "#6fb84d", 4));
    }
    for (let i = 0; i < 18; i++) {
      const x = (i * 389) % 1800 + 60, y = 700 + ((i * 211) % 360);
      F.push(c(x, y, 7, i % 2 ? "#ffffff" : "#ffd166"), c(x, y, 3, "#f29b1d"));
    }
    // valla
    for (let x = 480; x < 1920; x += 120) F.push(r(x, 560, 22, 92, 5, "#c9935e", { borde: "#7a4a24", bw: 4 }));
    F.push(r(470, 580, 1460, 16, 6, "#d9a46e", { borde: "#7a4a24", bw: 3 }), r(470, 620, 1460, 16, 6, "#d9a46e", { borde: "#7a4a24", bw: 3 }));
    // estanque y charco de barro
    F.push(e(1720, 900, 196, 74, "#6cc3e8", { borde: "#4d9fc4", bw: 6 }));
    F.push(e(1680, 886, 80, 14, "#a9e1f6", { alfa: 0.8 }));
    for (const [x, y] of [[1540, 860], [1560, 850], [1890, 870]]) F.push(l([x, y, x + 4, y - 60], "#4a8a3a", 6), e(x + 4, y - 62, 6, 14, "#8a5a3a"));
    F.push(e(1215, 956, 150, 32, "#a0703f"));
    F.push(e(1180, 948, 56, 8, "#b8875a", { alfa: 0.8 }));
    // camino
    F.push(b([300, 1100, 380, 900, 470, 800, 520, 700, 560, 650, 600, 650, 590, 720, 560, 820, 520, 960, 500, 1100], "#e8cf9a", { alfa: 0.9 }));
    fondo("farm", F, "granja: cielo, colinas, granero rojo, molino, valla, estanque y prado con flores");

    // las aspas del molino (giran sobre su centro)
    const aspas = [];
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2, ca = Math.cos(a), sa = Math.sin(a);
      const pt = (x, y) => [x * ca - y * sa, x * sa + y * ca];
      aspas.push(p([...pt(10, -8), ...pt(116, -26), ...pt(118, 8), ...pt(10, 8)], "#f6f1e6", { borde: "#8a8070", bw: 4 }));
    }
    A.figura("props/farm-aspas", "auto", [...aspas, c(0, 0, 14, "#c94a3a", { borde: "#7a2a22", bw: 4 })], { escala: 1, notas: "aspas del molino" });
    A.figura("props/farm-puerta", "auto", [
      r(0, 0, 168, 196, 4, "#e8e2d6", { borde: "#7a2a22", bw: 5 }),
      l([4, 4, 164, 192], "#c23f34", 8), l([164, 4, 4, 192], "#c23f34", 8),
      r(0, 0, 168, 196, 4, null, { borde: "#7a2a22", bw: 5 }),
    ], { escala: 1, notas: "puerta del granero" });
  }

  // ---------------------------------------------------------------- the safari
  {
    const F = [];
    F.push(r(0, 0, 1920, 620, 0, "#ffd9a0"));
    F.push(r(0, 300, 1920, 320, 0, "#ffe6bc"));
    // montañas lejanas
    F.push(b([-40, 620, 160, 470, 360, 440, 560, 520, 760, 560, 760, 680, -40, 680], "#eab07a"));
    F.push(b([1100, 620, 1300, 440, 1500, 400, 1700, 450, 1980, 520, 1980, 680, 1100, 680], "#e3a66b"));
    F.push(p([1460, 420, 1520, 400, 1560, 430], "#f2c08e"));
    // sabana
    F.push(b([-40, 600, 500, 590, 1000, 610, 1500, 600, 1980, 590, 1980, 1100, -40, 1100], "#e8c46a"));
    F.push(b([-40, 800, 600, 780, 1200, 810, 1980, 790, 1980, 1100, -40, 1100], "#dfb75c"));
    for (let i = 0; i < 80; i++) {
      const x = (i * 233) % 1900 + 10, y = 630 + ((i * 149) % 440);
      F.push(l([x, y, x - 6, y - 20], "#c9a548", 4), l([x + 6, y, x + 8, y - 24], "#c9a548", 4), l([x + 12, y, x + 20, y - 18], "#c9a548", 4));
    }
    // acacia grande (las ramas para el mono y el loro)
    F.push(b([780, 710, 790, 560, 800, 430, 790, 340, 820, 340, 832, 450, 836, 580, 850, 710], "#8a5a3a", { borde: "#5a3420", bw: 5 }));
    F.push(l([800, 400, 700, 320, 650, 300], "#8a5a3a", 16, { suave: true }), l([826, 380, 920, 330, 980, 318], "#8a5a3a", 16, { suave: true }));
    F.push(b([520, 300, 600, 230, 760, 196, 900, 200, 1040, 236, 1090, 290, 1000, 320, 820, 312, 640, 322], "#6aa84f", { borde: "#4a7a3a", bw: 6 }));
    F.push(b([600, 270, 700, 226, 840, 214, 960, 230, 900, 256, 760, 252], "#7fbd5f", { alfa: 0.9 }));
    // árbol pequeño a la derecha
    F.push(l([1860, 760, 1866, 560], "#8a5a3a", 18));
    F.push(b([1760, 570, 1820, 520, 1920, 516, 1980, 560, 1940, 590, 1820, 592], "#6aa84f", { borde: "#4a7a3a", bw: 5 }));
    // roca del león y charca de la rana
    F.push(b([520, 800, 540, 730, 590, 700, 700, 696, 770, 720, 790, 800], "#c79a6b", { borde: "#8a6440", bw: 5 }));
    F.push(b([560, 740, 610, 714, 680, 712, 650, 730], "#dbb48a", { alfa: 0.9 }));
    F.push(e(545, 938, 105, 24, "#7cc6e0", { borde: "#4d9fc4", bw: 5 }));
    // arbustos
    for (const [x, y, k] of [[1560, 780, 1], [460, 640, 0.8], [1280, 640, 0.7]]) {
      F.push(c(x - 30 * k, y - 20 * k, 34 * k, "#8bbf5a", { borde: "#5f8f3a", bw: 4 }), c(x + 22 * k, y - 26 * k, 38 * k, "#9ccc66", { borde: "#5f8f3a", bw: 4 }), c(x, y - 46 * k, 30 * k, "#a9d673"));
    }
    fondo("safari", F, "safari: cielo cálido, montañas, sabana, acacia, roca, charca y arbustos");
  }
})(typeof self !== "undefined" ? self : this);
