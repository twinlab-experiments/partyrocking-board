// Circle & Snap: los fondos de los destinos, 1920 × 1080 (ver arte.js). Dibujos propios en estilo
// de dibujos animados cálido: colores planos con degradados de luz suaves, contornos del tono de
// cada color, sombras difuminadas bajo los muebles y un grano suave de pintura (en la fábrica). Con
// menos contraste que los objetos que hay que encontrar. Lo que se mueve (el cielo de la ventana, el
// reloj, las aspas del molino, el sol, las nubes, la hierba) lo dibuja el juego encima.
(function (raiz) {
  "use strict";
  const A = typeof module === "object" && module.exports ? require("./arte.js") : raiz.CSArte;
  const { e, c, b, p, r, l } = A.f;
  const L = A.lineal, RA = A.radial, T = A.tono;
  const fondo = (id, formas, notas) => A.figura("fondos/" + id, [0, 0, 1920, 1080], formas, { escala: 1, opaca: true, notas });
  // una sombra suave y difuminada (bajo un mueble, un árbol, una roca)
  const sombra = (x, y, rx, ry, a = 0.22, d = 14) => e(x, y, rx, ry, "#5a3a22", { alfa: a, difuso: d });
  const sombraR = (x, y, w, h, a = 0.18, d = 16) => r(x, y, w, h, 10, "#5a3a22", { alfa: a, difuso: d });

  // ================================================================ the kitchen
  {
    const F = [];
    // pared: luz cálida que entra por la ventana (más clara arriba a la derecha)
    F.push(r(0, 0, 1920, 900, 0, L(0, 0, 0, 900, [[0, "#fbe9c4"], [0.6, "#f6ddae"], [1, "#efcf9c"]])));
    for (let x = 24; x < 1920; x += 96) F.push(r(x, 0, 44, 880, 0, "#fff3d8", { alfa: 0.35 }));
    F.push(e(1200, 260, 520, 360, RA(1200, 260, 520, [[0, "#fff8e4"], [1, "#fff8e4"]]), { alfa: 0.35, difuso: 60 }));
    // zócalo de azulejos detrás de la encimera
    F.push(r(436, 452, 874, 176, 0, "#f3f0e6"));
    for (let i = 0; i < 18; i++) for (let j = 0; j < 4; j++) F.push(r(440 + i * 48 + (j % 2) * 24, 456 + j * 43, 44, 39, 5, (i + j) % 3 ? "#e7f2ee" : "#d6ebe4"));
    // suelo de madera con tablas y luz
    F.push(r(0, 880, 1920, 200, 0, L(0, 880, 0, 1080, [[0, "#d8a777"], [1, "#c48d5e"]])));
    for (let j = 0; j < 4; j++) {
      F.push(l([0, 880 + j * 52, 1920, 880 + j * 52], "#b47c4e", 3, { alfa: 0.7 }));
      for (let i = 0; i < 9; i++) { const x = ((i * 233 + j * 117) % 1920); F.push(l([x, 882 + j * 52, x, 930 + j * 52], "#b47c4e", 3, { alfa: 0.6 })); }
    }
    F.push(e(1180, 1000, 360, 60, "#fff1c8", { alfa: 0.25, difuso: 30 }));          // sol en el suelo
    F.push(r(0, 868, 1920, 18, 0, "#f1d3a2", { borde: "#c79a62", bw: 3 }));            // rodapié
    // armarios de arriba (con sombra en la pared)
    F.push(sombraR(470, 64, 576, 200));
    F.push(r(462, 52, 576, 200, 14, L(0, 52, 0, 252, [[0, "#b4e1d5"], [1, "#9bd0c2"]]), { borde: "#5c8f84", bw: 6 }));
    for (const x of [462, 654, 846]) {
      F.push(r(x + 14, 66, 164, 172, 10, L(0, 66, 0, 238, [[0, "#c6ebe1"], [1, "#acdacd"]]), { borde: "#5c8f84", bw: 4 }));
      F.push(r(x + 30, 82, 132, 140, 8, "#ffffff", { alfa: 0.18 }));
      F.push(c(x + 156, 152, 8, "#f2d16b", { borde: "#8a6a20", bw: 3 }));
    }
    // utensilios colgados bajo los armarios
    for (const [x, col] of [[520, "#e8573f"], [560, "#f2b84b"], [600, "#5fb8a6"]]) {
      F.push(l([x, 252, x, 290], "#8a8f96", 3));
      F.push(c(x, 300, 14, col, { borde: "#000000", bw: 3 }));
    }
    // estante abierto con tarros
    F.push(sombraR(470, 444, 576, 22, 0.25, 8));
    F.push(r(462, 430, 576, 20, 5, L(0, 430, 0, 450, [[0, "#d09462"], [1, "#a96d3e"]]), { borde: "#7a4a24", bw: 4 }));
    F.push(p([490, 450, 520, 450, 500, 490], "#a46b3c"), p([980, 450, 1010, 450, 1000, 490], "#a46b3c"));
    // ventana con cortinas de flores (el cielo lo pinta el juego)
    F.push(sombraR(1046, 116, 330, 300, 0.2, 14));
    F.push(r(1040, 108, 320, 292, 16, "#ffffff", { borde: "#c9a77a", bw: 6 }));
    F.push(r(1058, 126, 284, 256, 8, "#bfe6ff"));
    for (const lado of [-1, 1]) {
      const x0 = lado < 0 ? 1030 : 1370, k = lado;
      F.push(b([x0, 96, x0 - 70 * k, 100, x0 - 64 * k, 220, x0 - 82 * k, 336, x0 - 30 * k, 304, x0 - 4 * k, 200], L(0, 96, 0, 336, [[0, "#f7a2a2"], [1, "#e57f80"]]), { borde: "#b3565a", bw: 4 }));
      for (const [dx, dy] of [[-22, 140], [-46, 200], [-30, 270], [-50, 130]]) F.push(c(x0 + dx * k, dy, 6, "#ffffff", { alfa: 0.7 }));
      F.push(r(x0 - 70 * k - (k > 0 ? 0 : 0), 214, 70, 12, 6, "#f2d16b"));
    }
    F.push(r(1020, 86, 360, 18, 9, "#c08552", { borde: "#7a4a24", bw: 3 }));
    F.push(r(1028, 396, 344, 20, 6, "#ffffff", { borde: "#c9a77a", bw: 4 }));
    // estantito de la planta y un dibujo infantil enmarcado (flor y sol)
    F.push(r(1380, 430, 130, 16, 5, "#c08552", { borde: "#7a4a24", bw: 4 }));
    // (el dibujo, en la pared libre de la izquierda: una flor, un sol y una casita)
    F.push(sombraR(156, 206, 160, 190, 0.18, 10));
    F.push(r(150, 200, 160, 190, 8, "#ffffff", { borde: "#c08552", bw: 8 }));
    F.push(l([200, 370, 200, 310], "#5cb94a", 6), c(200, 300, 20, "#ff8fb1"), c(200, 300, 8, "#ffd34d"), c(280, 236, 16, "#ffd34d"));
    F.push(r(236, 316, 52, 50, 2, "#7fb8ff"), p([230, 318, 262, 290, 294, 318], "#e8573f"), r(256, 340, 14, 26, 2, "#a8643a"));
    F.push(l([166, 372, 296, 372], "#5cb94a", 6));
    // encimera y armarios de abajo
    F.push(r(450, 646, 846, 236, 10, L(0, 646, 0, 882, [[0, "#a6d8cb"], [1, "#8cc4b6"]]), { borde: "#5c8f84", bw: 6 }));
    for (const x of [466, 676, 886, 1086]) {
      F.push(r(x, 670, 190, 192, 10, L(0, 670, 0, 862, [[0, "#c0e6dc"], [1, "#a3d4c8"]]), { borde: "#5c8f84", bw: 4 }));
      F.push(r(x + 18, 690, 154, 152, 8, "#ffffff", { alfa: 0.14 }));
      F.push(r(x + 80, 690, 30, 8, 4, "#f2d16b", { borde: "#8a6a20", bw: 2 }));
    }
    F.push(r(436, 626, 874, 26, 8, L(0, 626, 0, 652, [[0, "#fbf6ec"], [1, "#e3d9c8"]]), { borde: "#9a8f80", bw: 5 }));
    F.push(r(436, 652, 874, 10, 0, "#5a3a22", { alfa: 0.15, difuso: 4 }));
    // cocina (fogones y horno)
    F.push(r(1300, 646, 230, 236, 10, L(0, 646, 0, 882, [[0, "#f1f3f6"], [1, "#d5dae1"]]), { borde: "#7c8794", bw: 6 }));
    F.push(r(1326, 720, 178, 120, 12, L(0, 720, 0, 840, [[0, "#4b5566"], [1, "#2f3744"]]), { borde: "#7c8794", bw: 5 }));
    F.push(r(1340, 732, 150, 34, 8, "#ffffff", { alfa: 0.12 }));
    F.push(r(1370, 700, 90, 10, 5, "#9aa4b1"));
    for (const x of [1340, 1390, 1440, 1490]) F.push(c(x, 680, 10, "#c9ced6", { borde: "#7c8794", bw: 3 }));
    F.push(r(1292, 626, 246, 26, 8, "#d6dbe2", { borde: "#7c8794", bw: 5 }));
    // nevera (la puerta es un prop: debajo, el interior iluminado)
    F.push(sombraR(1574, 186, 312, 714, 0.22, 20));
    F.push(r(1560, 170, 312, 714, 30, "#bfe3f2", { borde: "#5d8aa0", bw: 6 }));
    F.push(r(1578, 190, 276, 676, 20, L(0, 190, 0, 866, [[0, "#ffffff"], [1, "#e2f2fa"]])));
    for (const y of [330, 480, 630, 780]) F.push(r(1590, y, 252, 10, 4, "#cfe6f2"));
    F.push(c(1716, 210, 14, "#fff6c8"));
    F.push(r(1640, 260, 60, 70, 8, "#ffcf3a", { borde: "#a67a12", bw: 3 }), r(1720, 410, 70, 70, 10, "#7fd0ff", { borde: "#4d8bb0", bw: 3 }));
    F.push(c(1620, 560, 30, "#ff8f6b", { borde: "#b4502e", bw: 3 }), r(1680, 700, 110, 60, 12, "#b6e07a", { borde: "#6a9a3a", bw: 3 }));
    // alfombra redonda y la mesa con mantel de cuadros (al frente)
    F.push(e(1060, 1040, 520, 48, "#f2b84b", { borde: "#c98a2a", bw: 4 }));
    F.push(e(1060, 1040, 440, 34, "#f7cd73"));
    F.push(sombra(1060, 1010, 520, 30, 0.25, 18));
    F.push(r(648, 876, 34, 200, 8, L(648, 0, 682, 0, [[0, "#b87445"], [1, "#94572e"]]), { borde: "#6a3a1e", bw: 5 }), r(1436, 876, 34, 200, 8, L(1436, 0, 1470, 0, [[0, "#b87445"], [1, "#94572e"]]), { borde: "#6a3a1e", bw: 5 }));
    F.push(r(596, 846, 928, 60, 12, "#ffffff", { borde: "#b3565a", bw: 5 }));
    for (let x = 610; x < 1510; x += 60) F.push(r(x, 850, 30, 52, 0, "#f6b0b0"));
    F.push(r(596, 862, 928, 12, 0, "#f6b0b0", { alfa: 0.55 }));
    F.push(r(596, 900, 928, 10, 0, "#5a3a22", { alfa: 0.2, difuso: 6 }));
    // la lámpara del techo
    F.push(l([960, 0, 960, 40], "#8a7a6a", 4), p([920, 40, 1000, 40, 1020, 76, 900, 76], "#f2d16b", { borde: "#b8963a", bw: 4 }));
    F.push(e(960, 78, 18, 8, "#fff6c8"));
    fondo("kitchen", F, "cocina cálida: pared con luz de ventana, azulejos, armarios verde agua, estante, ventana con cortinas de flores, dibujo enmarcado, horno, nevera con imanes, mesa con mantel de cuadros, alfombra y lámpara");
  }

  // ================================================================ the farm
  {
    const F = [];
    F.push(r(0, 0, 1920, 640, 0, L(0, 0, 0, 640, [[0, "#7fcdf2"], [0.55, "#b4e3f8"], [1, "#e3f6fc"]])));
    // colinas lejanas (con bruma: más claras cuanto más lejos)
    F.push(b([-40, 640, 220, 486, 520, 450, 860, 512, 1100, 566, 1100, 700, -40, 700], "#c4e6a6"));
    F.push(b([700, 640, 1000, 486, 1400, 450, 1760, 480, 1980, 520, 1980, 700, 700, 700], "#b2dd8e"));
    for (const [x, y] of [[300, 520], [900, 520], [1560, 500]]) F.push(e(x, y, 60, 10, "#a2d27e", { alfa: 0.7 }));
    // árboles redondos con luz
    for (const [x, y, k] of [[180, 520, 1], [262, 546, 0.8], [1160, 540, 0.9]]) {
      F.push(sombra(x + 10, y + 70 * k, 60 * k, 12 * k, 0.2, 8));
      F.push(r(x - 10 * k, y, 20 * k, 72 * k, 6, "#8a5a3a", { borde: "#5a3420", bw: 3 }));
      F.push(c(x, y - 20 * k, 54 * k, L(0, y - 74 * k, 0, y + 34 * k, [[0, "#86cf62"], [1, "#5aa845"]]), { borde: "#4a8a3a", bw: 4 }));
      F.push(c(x - 20 * k, y - 38 * k, 20 * k, "#a8e07e", { alfa: 0.8 }));
      for (const [dx, dy] of [[14, -30], [-6, 0], [24, 4]]) F.push(c(x + dx * k, y + dy * k, 5 * k, "#e8463c"));
    }
    // granero con tablas, tejado y pajar
    F.push(sombraR(1340, 600, 360, 40, 0.25, 14));
    F.push(r(1330, 300, 340, 320, 8, L(1330, 0, 1670, 0, [[0, "#e45a4a"], [1, "#c23f34"]]), { borde: "#7a2a22", bw: 6 }));
    for (let x = 1350; x < 1670; x += 34) if (x < 1404 || x > 1590) F.push(l([x, 304, x, 616], "#b0382e", 3, { alfa: 0.7 }));
    F.push(p([1310, 310, 1500, 170, 1690, 310], "#8a3a30", { borde: "#5a221c", bw: 6 }));
    F.push(p([1340, 300, 1500, 196, 1660, 300], L(0, 196, 0, 300, [[0, "#ea6a58"], [1, "#d9493c"]])));
    F.push(l([1310, 310, 1500, 170, 1690, 310], "#ffffff", 8));
    F.push(r(1462, 220, 76, 60, 6, "#ffd98a", { borde: "#7a2a22", bw: 4 }));
    for (let i = 0; i < 5; i++) F.push(l([1468 + i * 15, 278, 1474 + i * 15, 250], "#e8b84a", 4));
    F.push(l([1462, 250, 1538, 250], "#ffffff", 5), l([1500, 220, 1500, 280], "#ffffff", 5));
    F.push(r(1412, 378, 176, 242, 6, "#5a221c"));
    F.push(r(1406, 372, 188, 10, 4, "#ffffff"));
    // molino (las aspas giran: las pinta el juego)
    F.push(sombra(400, 640, 70, 12, 0.2, 8));
    F.push(p([372, 330, 428, 330, 446, 640, 354, 640], L(354, 0, 446, 0, [[0, "#f6f1e6"], [1, "#d8d0c0"]]), { borde: "#8a8070", bw: 5 }));
    F.push(l([372, 420, 436, 520], "#b8ae9c", 4), l([428, 420, 364, 520], "#b8ae9c", 4), l([366, 520, 440, 520], "#b8ae9c", 4));
    F.push(c(400, 330, 16, "#8a8070"));
    // prado
    F.push(b([-40, 600, 400, 580, 900, 600, 1400, 610, 1980, 590, 1980, 1100, -40, 1100], L(0, 590, 0, 1080, [[0, "#9ad873"], [1, "#78c255"]])));
    F.push(b([-40, 790, 500, 760, 1100, 790, 1980, 770, 1980, 1100, -40, 1100], L(0, 770, 0, 1080, [[0, "#86cc60"], [1, "#6ab84a"]])));
    for (let i = 0; i < 90; i++) {
      const x = (i * 271) % 1900 + 10, y = 650 + ((i * 137) % 420);
      F.push(l([x, y, x + 6, y - 14], "#5ea83f", 4), l([x + 8, y, x + 16, y - 12], "#5ea83f", 4));
    }
    for (let i = 0; i < 26; i++) {
      const x = (i * 389) % 1800 + 60, y = 700 + ((i * 211) % 360), col = ["#ffffff", "#ffd166", "#ff9ec4", "#c3a3ff"][i % 4];
      for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; F.push(c(x + Math.cos(a) * 6, y + Math.sin(a) * 6, 5, col)); }
      F.push(c(x, y, 3.5, "#f29b1d"));
    }
    // valla (con sombra)
    F.push(r(470, 640, 1460, 14, 0, "#4a7a2a", { alfa: 0.25, difuso: 6 }));
    for (let x = 480; x < 1920; x += 120) F.push(r(x, 556, 22, 96, 6, L(x, 0, x + 22, 0, [[0, "#d9a46e"], [1, "#b47c48"]]), { borde: "#7a4a24", bw: 4 }));
    F.push(r(470, 580, 1460, 16, 6, "#e0ad78", { borde: "#7a4a24", bw: 3 }), r(470, 620, 1460, 16, 6, "#e0ad78", { borde: "#7a4a24", bw: 3 }));
    // estanque (con orilla, juncos y nenúfares) y charco de barro
    F.push(e(1720, 904, 210, 84, "#8a6a40", { alfa: 0.35 }));
    F.push(e(1720, 900, 196, 74, L(0, 826, 0, 974, [[0, "#8fd6f2"], [1, "#4fa9d6"]]), { borde: "#3f8fba", bw: 6 }));
    F.push(e(1680, 880, 90, 14, "#d6f2fc", { alfa: 0.7 }));
    for (const [x, y] of [[1590, 930], [1840, 920]]) { F.push(e(x, y, 26, 10, "#5cb94a", { borde: "#3f8a35", bw: 3 })); F.push(c(x + 6, y - 6, 6, "#ff9ec4")); }
    for (const [x, y] of [[1540, 862], [1560, 852], [1890, 872]]) F.push(l([x, y, x + 4, y - 60], "#4a8a3a", 6), e(x + 4, y - 62, 6, 14, "#8a5a3a"));
    F.push(e(1215, 956, 150, 32, L(0, 924, 0, 988, [[0, "#b07a45"], [1, "#8c5c30"]])));
    F.push(e(1180, 948, 56, 8, "#c89a6a", { alfa: 0.8 }));
    // camino de tierra
    F.push(b([300, 1100, 380, 900, 470, 800, 520, 700, 560, 650, 600, 650, 590, 720, 560, 820, 520, 960, 500, 1100], L(0, 650, 0, 1080, [[0, "#f0dcae"], [1, "#e2c58c"]]), { alfa: 0.95 }));
    fondo("farm", F, "granja soleada: cielo en degradado, colinas con bruma, árboles con manzanas, granero rojo con pajar, molino, valla, prado con flores, estanque con nenúfares, barro y camino");

    const aspas = [];
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2, ca = Math.cos(a), sa = Math.sin(a);
      const pt = (x, y) => [x * ca - y * sa, x * sa + y * ca];
      aspas.push(p([...pt(10, -8), ...pt(116, -26), ...pt(118, 8), ...pt(10, 8)], "#f6f1e6", { borde: "#8a8070", bw: 4 }));
      for (let k = 1; k < 4; k++) aspas.push(l([...pt(10 + k * 27, -10 - k * 4), ...pt(10 + k * 27, 8)], "#c9bfae", 2));
    }
    A.figura("props/farm-aspas", "auto", [...aspas, c(0, 0, 14, "#c94a3a", { borde: "#7a2a22", bw: 4 })], { escala: 1, notas: "aspas del molino" });
    A.figura("props/farm-puerta", "auto", [
      r(0, 0, 168, 196, 4, L(0, 0, 168, 0, [[0, "#f4efe4"], [1, "#ddd5c4"]]), { borde: "#7a2a22", bw: 5 }),
      l([4, 4, 164, 192], "#c23f34", 8), l([164, 4, 4, 192], "#c23f34", 8),
      r(0, 0, 168, 196, 4, null, { borde: "#7a2a22", bw: 5 }),
    ], { escala: 1, notas: "puerta del granero" });
  }

  // ================================================================ the safari
  {
    const F = [];
    F.push(r(0, 0, 1920, 640, 0, L(0, 0, 0, 640, [[0, "#ffc98a"], [0.5, "#ffdcaa"], [1, "#fff0cf"]])));
    F.push(e(1520, 200, 520, 300, RA(1520, 200, 520, [[0, "#fff4d6"], [1, "#fff4d6"]]), { alfa: 0.4, difuso: 60 }));
    // montañas lejanas con bruma
    F.push(b([-40, 620, 160, 476, 360, 446, 560, 524, 760, 566, 760, 680, -40, 680], "#efc095"));
    F.push(b([1100, 620, 1300, 446, 1500, 406, 1700, 456, 1980, 526, 1980, 680, 1100, 680], "#e9b383"));
    F.push(p([1460, 426, 1500, 406, 1540, 422, 1500, 440], "#f8d7b0"));
    // sabana en capas
    F.push(b([-40, 600, 500, 590, 1000, 610, 1500, 600, 1980, 590, 1980, 1100, -40, 1100], L(0, 590, 0, 1080, [[0, "#ecca72"], [1, "#dcb25a"]])));
    F.push(b([-40, 810, 600, 786, 1200, 816, 1980, 796, 1980, 1100, -40, 1100], L(0, 790, 0, 1080, [[0, "#e2bb60"], [1, "#d1a64e"]])));
    for (let i = 0; i < 100; i++) {
      const x = (i * 233) % 1900 + 10, y = 630 + ((i * 149) % 440);
      F.push(l([x, y, x - 6, y - 20], "#c49b42", 4), l([x + 6, y, x + 8, y - 24], "#c49b42", 4), l([x + 12, y, x + 20, y - 18], "#c49b42", 4));
    }
    for (let i = 0; i < 14; i++) { const x = (i * 571) % 1800 + 60, y = 660 + ((i * 263) % 380); F.push(e(x, y, 10, 6, "#c9a07a", { borde: "#9a7450", bw: 2 })); }
    // acacia grande (las ramas para el mono y el loro), con su sombra
    F.push(sombra(820, 716, 230, 26, 0.28, 16));
    F.push(b([780, 710, 790, 560, 800, 430, 790, 340, 820, 340, 832, 450, 836, 580, 850, 710], L(780, 0, 850, 0, [[0, "#9a6a46"], [1, "#6e4428"]]), { borde: "#5a3420", bw: 5 }));
    F.push(l([800, 400, 700, 320, 650, 300], "#7e5232", 16, { suave: true }), l([826, 380, 920, 330, 980, 318], "#7e5232", 16, { suave: true }));
    F.push(b([520, 300, 600, 230, 760, 196, 900, 200, 1040, 236, 1090, 290, 1000, 320, 820, 312, 640, 322], L(0, 196, 0, 322, [[0, "#7fbd5f"], [1, "#5a9a40"]]), { borde: "#4a7a3a", bw: 6 }));
    F.push(b([600, 270, 700, 226, 840, 214, 960, 230, 900, 256, 760, 252], "#94cf70", { alfa: 0.8 }));
    for (let i = 0; i < 10; i++) F.push(c(560 + i * 54, 312 + (i % 2) * 6, 14, "#5a9a40"));
    // árbol pequeño a la derecha
    F.push(l([1860, 760, 1866, 560], "#7e5232", 18));
    F.push(b([1760, 570, 1820, 520, 1920, 516, 1980, 560, 1940, 590, 1820, 592], L(0, 516, 0, 592, [[0, "#7fbd5f"], [1, "#5a9a40"]]), { borde: "#4a7a3a", bw: 5 }));
    // roca del león (con capas) y charca de la rana
    F.push(sombra(660, 800, 160, 18, 0.25, 10));
    F.push(b([520, 800, 540, 730, 590, 700, 700, 696, 770, 720, 790, 800], L(0, 696, 0, 800, [[0, "#d9ad80"], [1, "#b48658"]]), { borde: "#8a6440", bw: 5 }));
    F.push(b([560, 740, 610, 714, 680, 712, 650, 730], "#e8c49c", { alfa: 0.9 }));
    F.push(l([600, 760, 700, 752], "#a07a50", 3, { alfa: 0.7 }));
    F.push(e(545, 942, 118, 30, "#a08050", { alfa: 0.35 }));
    F.push(e(545, 938, 105, 24, L(0, 914, 0, 962, [[0, "#9fd8ec"], [1, "#5aaad0"]]), { borde: "#3f8fba", bw: 5 }));
    F.push(e(525, 932, 40, 6, "#e2f5fc", { alfa: 0.8 }));
    // arbustos con luz
    for (const [x, y, k] of [[1560, 780, 1], [460, 640, 0.8], [1280, 640, 0.7]]) {
      F.push(sombra(x, y, 70 * k, 10 * k, 0.22, 8));
      F.push(c(x - 30 * k, y - 20 * k, 34 * k, "#8bbf5a", { borde: "#5f8f3a", bw: 4 }), c(x + 22 * k, y - 26 * k, 38 * k, "#9ccc66", { borde: "#5f8f3a", bw: 4 }), c(x, y - 46 * k, 30 * k, "#b0d97a"));
      F.push(c(x - 4 * k, y - 56 * k, 10 * k, "#d4f0a0", { alfa: 0.7 }));
    }
    fondo("safari", F, "safari al atardecer: cielo cálido con resplandor, montañas con bruma, sabana en capas, acacia grande con sombra, árbol pequeño, roca, charca y arbustos");
  }
})(typeof self !== "undefined" ? self : this);
