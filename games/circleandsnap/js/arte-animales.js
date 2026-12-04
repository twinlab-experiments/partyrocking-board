// Circle & Snap: arte de los animales de la granja y del safari (ver arte.js). Dibujos propios.
//
// Los de cuatro patas van por partes para que anden y miren: «objetos/<id>» (el cuerpo, con la
// cola), «objetos/<id>-cabeza» (gira en el cuello) y «objetos/<id>-pata» (gira en la cadera; la
// misma para las cuatro, las de detrás más oscuras). CSArte.RIGS[<id>] dice dónde va cada parte y
// dónde están los ojos (para parpadear). Todos miran a la derecha; el juego los voltea.
// Las aves, el mono, la mariposa y la rana son una pieza (se balancean, picotean, aletean, saltan).
(function (raiz) {
  "use strict";
  const A = typeof module === "object" && module.exports ? require("./arte.js") : raiz.CSArte;
  const { e, c, b, p, r, l } = A.f;
  const T = A.tono;
  const O = "#3a302a";           // contorno
  const fig = (id, formas, notas) => A.figura("objetos/" + id, "auto", formas, { escala: 2, notas });

  // Una pata: de la cadera (0, 0) hacia abajo, con su pezuña o su pie.
  function pata(id, largo, grosor, color, pie, extra = []) {
    A.figura("objetos/" + id + "-pata", "auto", [
      r(-grosor / 2, -grosor * 0.6, grosor, largo + grosor * 0.6 - 2, grosor / 2, color, { borde: O, bw: 4 }),
      ...extra,
      r(-grosor / 2 - 2, largo - 14, grosor + 4, 16, 6, pie, { borde: O, bw: 4 }),
    ], { escala: 2, notas: "pata de " + id });
  }
  // rig: cabeza [x, y] (cuello, en el cuerpo), patas [[x, detrás?]], largo de pata, ojos [[x, y, r]]
  // en la cabeza, piel (color de los párpados), apoyo de la cadera (y).
  function rig(id, d) { A.RIGS[id] = { tipo: "cuadrupedo", ...d }; }

  // ---------------------------------------------------------------- cow
  {
    const L = 74, piel = "#ffffff";
    pata("cow", L, 26, piel, "#4a3a30");
    fig("cow", [
      l([-138, -170, -152, -120, -150, -90], "#ffffff", 10, { suave: true }),
      l([-138, -170, -152, -120, -150, -90], O, 3, { suave: true, alfa: 0.6 }),
      e(-150, -86, 9, 13, "#2f2a28"),
      e(-25, -140, 122, 62, piel, { borde: O, bw: 5 }),
      b([-110, -160, -84, -184, -52, -176, -60, -146, -96, -136], "#2f2a28"),
      b([0, -150, 30, -168, 56, -150, 40, -118, 6, -124], "#2f2a28"),
      b([-60, -110, -30, -116, -20, -94, -52, -90], "#2f2a28"),
      e(-30, -80, 24, 12, "#ffb3c1", { borde: O, bw: 3 }),
    ], "vaca blanca con manchas negras");
    A.figura("objetos/cow-cabeza", "auto", [
      b([8, -70, -12, -86, -22, -72, 2, -62], "#ffffff", { borde: O, bw: 4 }),
      b([8, -70, -6, -80, -14, -72, 2, -66], "#ffb3c1"),
      p([22, -84, 18, -104, 30, -86], "#f3e3b5", { borde: O, bw: 3 }),
      p([54, -86, 62, -106, 64, -84], "#f3e3b5", { borde: O, bw: 3 }),
      e(40, -46, 38, 42, "#ffffff", { borde: O, bw: 5 }),
      b([20, -72, 40, -84, 48, -66, 30, -56], "#2f2a28"),
      e(60, -10, 34, 25, "#ffb3c1", { borde: O, bw: 5 }),
      e(50, -10, 4, 6, "#a24a5a"), e(70, -8, 4, 6, "#a24a5a"),
      a2(60, -8),
      c(54, -46, 7, "#2f2a28"), c(56, -48, 2.5, "#ffffff"),
    ], { escala: 2, notas: "cabeza de vaca" });
    rig("cow", { cabeza: [78, -168], patas: [[-102, 0], [-78, 1], [40, 0], [64, 1]], largo: L, cadera: -L, ojos: [[54, -46, 8]], piel });
  }
  // (una sonrisa pequeña en el morro)
  function a2(x, y) { return A.f.a(x, y + 6, 10, 30, 150, "#a24a5a", 3); }

  // ---------------------------------------------------------------- pig
  {
    const L = 40, piel = "#ffaabb";
    pata("pig", L, 24, piel, "#c96a7e");
    fig("pig", [
      l([-118, -100, -136, -110, -134, -126, -122, -122, -126, -108], T(piel, -0.15), 6, { suave: true }),
      e(-22, -88, 98, 52, piel, { borde: O, bw: 5 }),
      e(-40, -110, 40, 14, "#ffffff", { alfa: 0.35, rot: -8 }),
      e(-20, -46, 60, 10, T(piel, -0.08), { alfa: 0.8 }),
    ], "cerdito rosa");
    A.figura("objetos/pig-cabeza", "auto", [
      p([-8, -36, 2, -64, 22, -40], piel, { borde: O, bw: 4 }),
      p([24, -42, 40, -66, 48, -38], piel, { borde: O, bw: 4 }),
      e(22, -8, 42, 38, piel, { borde: O, bw: 5 }),
      e(60, 0, 18, 22, "#ff8fa3", { borde: O, bw: 4 }),
      e(56, -6, 3, 6, "#a24a5a"), e(64, 6, 3, 6, "#a24a5a"),
      c(30, -20, 6.5, "#2f2a28"), c(32, -22, 2.3, "#ffffff"),
      e(36, 10, 9, 5, "#ff8fa3", { alfa: 0.7 }),
      A.f.a(36, 14, 10, 20, 120, "#a24a5a", 3),
    ], { escala: 2, notas: "cabeza de cerdito" });
    rig("pig", { cabeza: [56, -100], patas: [[-74, 0], [-56, 1], [24, 0], [42, 1]], largo: L, cadera: -L, ojos: [[30, -20, 7]], piel });
  }

  // ---------------------------------------------------------------- sheep
  {
    const L = 48, lana = "#f8f5ef", gris = "#4a4440";
    pata("sheep", L, 16, gris, "#2f2a28");
    const rizos = [];
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      rizos.push(c(-16 + Math.cos(a) * 82, -104 + Math.sin(a) * 46, 27, lana, { borde: "#9a948c", bw: 4 }));
    }
    fig("sheep", [
      ...rizos,
      e(-16, -104, 86, 50, lana),
      c(-50, -118, 16, "#ffffff", { alfa: 0.7 }), c(6, -126, 14, "#ffffff", { alfa: 0.7 }), c(-20, -90, 12, "#ffffff", { alfa: 0.6 }),
    ], "oveja de lana blanca");
    A.figura("objetos/sheep-cabeza", "auto", [
      e(-6, -22, 22, 9, gris, { rot: -25, borde: O, bw: 3 }),
      e(26, -8, 26, 34, gris, { rot: 20, borde: O, bw: 4 }),
      c(10, -40, 15, lana, { borde: "#9a948c", bw: 3 }), c(30, -44, 14, lana, { borde: "#9a948c", bw: 3 }),
      e(48, -12, 12, 8, gris, { rot: -30 }),
      c(32, -14, 7, "#ffffff"), c(34, -14, 4, "#2f2a28"),
      A.f.a(36, 10, 9, 30, 140, "#2f2a28", 3),
    ], { escala: 2, notas: "cabeza de oveja" });
    rig("sheep", { cabeza: [56, -124], patas: [[-60, 0], [-42, 1], [20, 0], [38, 1]], largo: L, cadera: -L, ojos: [[32, -14, 7]], piel: gris });
  }

  // ---------------------------------------------------------------- horse
  {
    const L = 112, piel = "#b06d3e", crin = "#5a3420";
    pata("horse", L, 22, piel, "#3a2a20", [r(-12, L - 30, 24, 16, 4, "#f4ead8")]);
    fig("horse", [
      b([-136, -196, -156, -150, -160, -96, -148, -100, -144, -150, -126, -190], crin, { borde: O, bw: 4 }),
      e(-30, -162, 112, 54, piel, { borde: O, bw: 5 }),
      e(-50, -190, 50, 14, "#ffffff", { alfa: 0.18, rot: -5 }),
    ], "caballo marrón");
    A.figura("objetos/horse-cabeza", "auto", [
      b([-24, 10, 0, -50, 30, -96, 62, -100, 52, -40, 34, 10], piel, { borde: O, bw: 5 }),
      b([-30, 4, -14, -54, 18, -104, 34, -116, 20, -70, -2, -16], crin, { borde: O, bw: 4 }),
      p([40, -110, 42, -134, 56, -112], piel, { borde: O, bw: 4 }),
      e(66, -84, 42, 24, piel, { rot: 35, borde: O, bw: 5 }),
      e(90, -58, 19, 17, T(piel, -0.25), { borde: O, bw: 4 }),
      e(94, -60, 3, 5, "#2f2a28"),
      b([44, -104, 56, -100, 52, -88, 42, -92], "#f4ead8"),
      c(62, -90, 7, "#2f2a28"), c(64, -92, 2.5, "#ffffff"),
    ], { escala: 2, notas: "cabeza y cuello de caballo con crin" });
    rig("horse", { cabeza: [52, -190], patas: [[-106, 0], [-86, 1], [32, 0], [52, 1]], largo: L, cadera: -L, ojos: [[62, -90, 8]], piel });
  }

  // ---------------------------------------------------------------- cat
  {
    const L = 36, piel = "#f2a65a", raya = "#d17f34";
    pata("cat", L, 13, piel, "#ffffff");
    fig("cat", [
      l([-62, -68, -84, -90, -86, -116, -76, -128], piel, 11, { suave: true }),
      l([-62, -68, -84, -90, -86, -116, -76, -128], O, 2, { suave: true, alfa: 0.5 }),
      e(-18, -62, 54, 28, piel, { borde: O, bw: 4 }),
      l([-40, -86, -36, -66], raya, 5), l([-20, -88, -18, -68], raya, 5), l([0, -86, 0, -68], raya, 5),
      e(6, -44, 20, 9, "#ffffff", { alfa: 0.9 }),
    ], "gato naranja");
    A.figura("objetos/cat-cabeza", "auto", [
      p([0, -26, 4, -54, 20, -34], piel, { borde: O, bw: 3 }),
      p([24, -34, 38, -54, 40, -26], piel, { borde: O, bw: 3 }),
      p([6, -32, 8, -46, 16, -36], "#ff9fb0"),
      e(20, -12, 30, 25, piel, { borde: O, bw: 4 }),
      l([10, -34, 12, -24], raya, 4), l([22, -36, 22, -26], raya, 4),
      e(30, -2, 13, 9, "#ffffff"),
      p([28, -8, 36, -8, 32, -3], "#ff7f9a"),
      l([36, -2, 58, -6], O, 1.5), l([36, 1, 58, 4], O, 1.5),
      e(16, -14, 4, 6, "#2f2a28"), e(34, -14, 4, 6, "#2f2a28"),
    ], { escala: 2, notas: "cabeza de gato" });
    rig("cat", { cabeza: [26, -72], patas: [[-52, 0], [-40, 1], [8, 0], [20, 1]], largo: L, cadera: -L, ojos: [[16, -14, 6], [34, -14, 6]], piel });
  }

  // ---------------------------------------------------------------- dog
  {
    const L = 44, piel = "#c48a52", oscuro = "#6e4526";
    pata("dog", L, 16, piel, "#f4ead8");
    fig("dog", [
      l([-72, -92, -92, -118, -96, -136], piel, 10, { suave: true }),
      e(-18, -80, 64, 32, piel, { borde: O, bw: 4 }),
      b([-50, -108, -20, -112, -14, -92, -44, -88], oscuro),
      e(24, -66, 20, 16, "#f4ead8"),
      r(18, -110, 12, 40, 6, "#e8463c", { borde: O, bw: 2 }),
    ], "perro marrón con collar rojo");
    A.figura("objetos/dog-cabeza", "auto", [
      e(18, -18, 30, 28, piel, { borde: O, bw: 4 }),
      e(42, -6, 22, 15, "#f4ead8", { borde: O, bw: 3 }),
      c(62, -10, 6, "#2f2a28"),
      b([0, -38, -14, -18, -12, 12, 4, 8, 8, -24], oscuro, { borde: O, bw: 3 }),
      c(26, -24, 5.5, "#2f2a28"), c(27, -26, 2, "#ffffff"),
      A.f.a(46, 0, 8, 30, 150, O, 2.5),
    ], { escala: 2, notas: "cabeza de perro con oreja caída" });
    rig("dog", { cabeza: [36, -94], patas: [[-62, 0], [-46, 1], [14, 0], [28, 1]], largo: L, cadera: -L, ojos: [[26, -24, 6]], piel });
  }

  // ---------------------------------------------------------------- lion
  {
    const L = 64, piel = "#e8b04a", melena = "#b8642a";
    pata("lion", L, 26, piel, "#f6d48a");
    fig("lion", [
      l([-124, -136, -150, -110, -158, -80], piel, 10, { suave: true }),
      e(-160, -76, 10, 14, melena, { borde: O, bw: 3 }),
      e(-30, -120, 102, 48, piel, { borde: O, bw: 5 }),
      e(-10, -84, 60, 10, "#f6d48a", { alfa: 0.9 }),
    ], "león con melena");
    const pelo = [];
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; pelo.push(c(28 + Math.cos(a) * 50, -18 + Math.sin(a) * 50, 24, melena, { borde: O, bw: 4 })); }
    A.figura("objetos/lion-cabeza", "auto", [
      ...pelo,
      c(28, -18, 52, melena),
      c(6, -50, 10, piel, { borde: O, bw: 3 }), c(52, -50, 10, piel, { borde: O, bw: 3 }),
      e(30, -16, 36, 34, piel, { borde: O, bw: 4 }),
      e(36, 4, 20, 14, "#fbe3a8"),
      p([28, -6, 44, -6, 36, 4], "#5a3420"),
      A.f.a(36, 6, 8, 20, 160, O, 2.5),
      c(18, -24, 5.5, "#2f2a28"), c(46, -24, 5.5, "#2f2a28"), c(19, -26, 2, "#ffffff"), c(47, -26, 2, "#ffffff"),
    ], { escala: 2, notas: "cabeza de león" });
    rig("lion", { cabeza: [52, -140], patas: [[-100, 0], [-80, 1], [28, 0], [48, 1]], largo: L, cadera: -L, ojos: [[18, -24, 6], [46, -24, 6]], piel });
  }

  // ---------------------------------------------------------------- elephant
  {
    const L = 100, piel = "#a7b0bc";
    pata("elephant", L, 46, piel, piel, [e(-12, L - 6, 6, 4, "#ffffff"), e(0, L - 6, 6, 4, "#ffffff"), e(12, L - 6, 6, 4, "#ffffff")]);
    fig("elephant", [
      l([-176, -210, -190, -170, -188, -130], piel, 8, { suave: true }),
      e(-190, -126, 6, 10, "#4a4440"),
      e(-40, -190, 142, 90, piel, { borde: O, bw: 5 }),
      e(-70, -240, 70, 22, "#ffffff", { alfa: 0.18, rot: -6 }),
    ], "elefante gris");
    A.figura("objetos/elephant-cabeza", "auto", [
      e(40, -10, 62, 64, piel, { borde: O, bw: 5 }),
      b([70, -10, 100, 20, 106, 80, 122, 116, 106, 124, 86, 92, 72, 44, 48, 24], piel, { borde: O, bw: 5 }),
      l([84, 50, 94, 52], T(piel, -0.2), 3), l([92, 76, 102, 76], T(piel, -0.2), 3), l([100, 100, 110, 98], T(piel, -0.2), 3),
      p([56, 30, 76, 44, 52, 40], "#fffaf0", { borde: O, bw: 3 }),
      b([0, -60, 30, -50, 34, 0, 10, 40, -24, 30, -36, -20], T(piel, -0.08), { borde: O, bw: 5 }),
      b([-4, -40, 18, -34, 18, 0, 2, 22, -18, 16, -22, -18], "#f2b6c0", { alfa: 0.8 }),
      c(66, -24, 7, "#2f2a28"), c(68, -26, 2.5, "#ffffff"),
    ], { escala: 2, notas: "cabeza de elefante con trompa y oreja" });
    rig("elephant", { cabeza: [80, -210], patas: [[-140, 0], [-112, 1], [30, 0], [60, 1]], largo: L, cadera: -L, ojos: [[66, -24, 8]], piel });
  }

  // ---------------------------------------------------------------- giraffe
  {
    const L = 150, piel = "#f2c45a", mancha = "#b8742e";
    pata("giraffe", L, 20, piel, "#4a3420");
    fig("giraffe", [
      l([-104, -214, -118, -180, -118, -140], piel, 7, { suave: true }),
      e(-118, -136, 7, 12, "#5a3420"),
      e(-20, -205, 92, 52, piel, { borde: O, bw: 5 }),
      b([-80, -228, -56, -238, -48, -214, -72, -206], mancha), b([-30, -230, -2, -238, 4, -214, -24, -206], mancha),
      b([20, -224, 46, -230, 50, -206, 26, -200], mancha), b([-56, -188, -30, -192, -26, -172, -50, -170], mancha),
      b([-2, -188, 24, -190, 26, -172, 0, -170], mancha), b([-96, -192, -82, -196, -80, -178, -94, -178], mancha),
    ], "jirafa con manchas");
    A.figura("objetos/giraffe-cabeza", "auto", [
      b([-16, 20, -4, -100, 6, -170, 30, -176, 30, -100, 26, 12], piel, { borde: O, bw: 5 }),
      l([-10, 10, 2, -90, 12, -160], mancha, 6, { suave: true }),
      b([6, -40, 18, -44, 20, -28, 8, -26], mancha), b([4, -90, 18, -94, 20, -76, 6, -74], mancha), b([12, -136, 24, -138, 24, -124, 14, -122], mancha),
      l([22, -196, 20, -222], "#5a3420", 5), l([38, -198, 40, -222], "#5a3420", 5),
      c(20, -224, 6, "#5a3420"), c(40, -224, 6, "#5a3420"),
      e(4, -190, 14, 6, piel, { rot: -20, borde: O, bw: 3 }),
      e(42, -182, 34, 20, piel, { rot: 22, borde: O, bw: 5 }),
      e(66, -168, 14, 12, "#f8dc96"),
      e(68, -170, 2.5, 4, "#5a3420"),
      c(38, -188, 6, "#2f2a28"), c(40, -190, 2, "#ffffff"),
    ], { escala: 2, notas: "cuello y cabeza de jirafa" });
    rig("giraffe", { cabeza: [44, -226], patas: [[-80, 0], [-62, 1], [30, 0], [48, 1]], largo: L, cadera: -L, ojos: [[38, -188, 7]], piel });
  }

  // ---------------------------------------------------------------- zebra
  {
    const L = 92, piel = "#ffffff", raya = "#2f2a28";
    pata("zebra", L, 20, piel, raya, [r(-10, 16, 20, 7, 2, raya), r(-10, 40, 20, 7, 2, raya)]);
    const rayas = [];
    for (const x of [-100, -70, -40, -10, 20]) {
      const dx = (x + 25) / 100, h = 46 * Math.sqrt(Math.max(0, 1 - dx * dx)) * 0.82;
      rayas.push(b([x - 6, -140 - h, x + 8, -140 - h + 4, x + 4, -140, x + 8, -140 + h - 4, x - 4, -140 + h, x - 2, -140], raya));
    }
    fig("zebra", [
      l([-120, -160, -138, -120, -136, -90], piel, 7, { suave: true }),
      e(-136, -86, 7, 12, raya),
      e(-25, -140, 100, 46, piel, { borde: O, bw: 5 }),
      ...rayas,
    ], "cebra de rayas");
    A.figura("objetos/zebra-cabeza", "auto", [
      b([-22, 10, 0, -46, 26, -88, 56, -92, 48, -36, 30, 10], piel, { borde: O, bw: 5 }),
      b([-26, 4, -12, -48, 14, -96, 28, -106, 18, -64, -2, -14], raya, { borde: O, bw: 3 }),
      l([2, -18, 30, -30], raya, 6), l([12, -46, 40, -58], raya, 6), l([24, -72, 48, -80], raya, 6),
      p([34, -100, 36, -122, 48, -102], piel, { borde: O, bw: 4 }),
      e(60, -74, 38, 22, piel, { rot: 35, borde: O, bw: 5 }),
      l([50, -92, 70, -82], raya, 5), l([44, -80, 62, -68], raya, 5),
      e(84, -50, 17, 15, raya),
      c(56, -82, 6, "#2f2a28"), c(58, -84, 2, "#ffffff"),
    ], { escala: 2, notas: "cabeza de cebra" });
    rig("zebra", { cabeza: [50, -166], patas: [[-96, 0], [-76, 1], [24, 0], [44, 1]], largo: L, cadera: -L, ojos: [[56, -82, 7]], piel });
  }

  // ---------------------------------------------------------------- chicken (una pieza)
  fig("chicken", [
    l([-6, -30, -10, -4], "#f29b1d", 6), l([12, -30, 14, -4], "#f29b1d", 6),
    l([-22, -2, -10, -4, 0, 0], "#f29b1d", 5), l([2, -2, 14, -4, 26, 0], "#f29b1d", 5),
    b([-50, -76, -74, -104, -62, -112, -40, -88], "#ffffff", { borde: O, bw: 4 }),
    b([-46, -70, -70, -88, -64, -98, -40, -84], "#f0ece4", { borde: O, bw: 3 }),
    e(-4, -58, 46, 36, "#ffffff", { borde: O, bw: 5 }),
    b([-30, -66, -4, -76, 14, -58, -10, -46], "#ece6dc", { borde: O, bw: 3 }),
    c(28, -96, 22, "#ffffff", { borde: O, bw: 5 }),
    b([18, -116, 22, -128, 30, -120, 36, -130, 42, -116, 32, -112], "#e8463c", { borde: O, bw: 3 }),
    p([46, -98, 62, -92, 46, -86], "#f7b733", { borde: O, bw: 3 }),
    e(44, -78, 5, 8, "#e8463c"),
    c(34, -100, 4.5, "#2f2a28"), c(35, -102, 1.6, "#ffffff"),
  ], "gallina blanca");
  A.RIGS.chicken = { tipo: "ave", ojos: [[34, -100, 5]], piel: "#ffffff" };

  // ---------------------------------------------------------------- duck (flota)
  fig("duck", [
    b([-60, -40, -74, -66, -56, -60, -40, -54], "#ffd84a", { borde: O, bw: 4 }),
    e(-10, -38, 56, 34, "#ffd84a", { borde: O, bw: 5 }),
    b([-36, -46, -8, -58, 14, -42, -14, -30], "#f5c432", { borde: O, bw: 3 }),
    c(34, -78, 26, "#ffd84a", { borde: O, bw: 5 }),
    b([52, -78, 80, -76, 82, -66, 56, -64], "#f29b1d", { borde: O, bw: 3 }),
    c(40, -84, 5, "#2f2a28"), c(41, -86, 1.8, "#ffffff"),
    e(24, -68, 7, 4, "#ffb070", { alfa: 0.7 }),
  ], "patito amarillo");
  A.RIGS.duck = { tipo: "ave", ojos: [[40, -84, 6]], piel: "#ffd84a" };

  // ---------------------------------------------------------------- monkey (colgado de una mano)
  {
    const piel = "#8a5a3a", cara = "#efcb9e";
    fig("monkey", [
      l([-14, -40, -40, -44, -54, -66, -44, -84, -30, -76], piel, 8, { suave: true }),
      l([12, -96, 14, -150, 8, -194], piel, 16, { suave: true }),
      c(8, -196, 11, cara, { borde: O, bw: 3 }),
      l([-20, -90, -40, -70, -52, -48], piel, 15, { suave: true }),
      c(-52, -46, 9, cara, { borde: O, bw: 3 }),
      l([-12, -40, -18, -14, -14, -4], piel, 15, { suave: true }), l([12, -40, 18, -14, 14, -4], piel, 15, { suave: true }),
      e(-16, -4, 11, 6, cara), e(16, -4, 11, 6, cara),
      e(0, -66, 30, 38, piel, { borde: O, bw: 4 }),
      e(0, -60, 18, 24, cara),
      c(-38, -122, 13, piel, { borde: O, bw: 3 }), c(38, -122, 13, piel, { borde: O, bw: 3 }),
      c(-38, -122, 7, cara), c(38, -122, 7, cara),
      c(0, -124, 36, piel, { borde: O, bw: 4 }),
      b([-24, -126, -12, -140, 0, -130, 12, -140, 24, -126, 22, -104, 0, -96, -22, -104], cara),
      c(-10, -124, 4.5, "#2f2a28"), c(10, -124, 4.5, "#2f2a28"),
      A.f.a(0, -116, 11, 25, 155, O, 3),
    ], "mono colgado de una mano");
    A.RIGS.monkey = { tipo: "colgar", agarre: [8, -196], ojos: [[-10, -124, 5], [10, -124, 5]], piel: cara };
  }

  // ---------------------------------------------------------------- butterfly (de frente)
  fig("butterfly", [
    b([-4, -54, -40, -96, -60, -86, -52, -54, -10, -48], "#ff8fd8", { borde: O, bw: 4 }),
    b([4, -54, 40, -96, 60, -86, 52, -54, 10, -48], "#ff8fd8", { borde: O, bw: 4 }),
    b([-4, -46, -46, -40, -44, -12, -18, -16], "#c38bff", { borde: O, bw: 4 }),
    b([4, -46, 46, -40, 44, -12, 18, -16], "#c38bff", { borde: O, bw: 4 }),
    c(-36, -78, 9, "#ffd166"), c(36, -78, 9, "#ffd166"), c(-30, -30, 6, "#ffffff"), c(30, -30, 6, "#ffffff"),
    e(0, -42, 6, 26, "#4a3426"),
    l([-2, -66, -12, -90], "#4a3426", 3, { suave: true }), l([2, -66, 12, -90], "#4a3426", 3, { suave: true }),
    c(-12, -92, 4, "#4a3426"), c(12, -92, 4, "#4a3426"),
  ], "mariposa rosa y lila");
  A.RIGS.butterfly = { tipo: "volar" };

  // ---------------------------------------------------------------- parrot (posado en una ramita)
  fig("parrot", [
    r(-54, -30, 108, 12, 6, "#8a5a3a", { borde: O, bw: 3 }),
    b([-6, -60, 6, -60, 14, -10, 0, 0, -14, -10], "#3f8ee8", { borde: O, bw: 3 }),
    e(0, -84, 28, 46, "#e8463c", { borde: O, bw: 5 }),
    b([-24, -100, -4, -96, 6, -60, -10, -46, -28, -66], "#3f8ee8", { borde: O, bw: 3 }),
    b([-22, -70, -6, -66, -4, -52, -18, -52], "#ffd166"),
    c(4, -130, 24, "#e8463c", { borde: O, bw: 5 }),
    e(12, -132, 12, 10, "#ffffff"),
    b([22, -138, 40, -134, 40, -116, 30, -110, 26, -124], "#ffd166", { borde: O, bw: 3 }),
    c(12, -134, 4, "#2f2a28"),
    l([-6, -36, -8, -24], "#5a5a5a", 4), l([8, -36, 10, -24], "#5a5a5a", 4),
  ], "loro rojo en una rama");
  A.RIGS.parrot = { tipo: "posado", ojos: [[12, -134, 5]], piel: "#ffffff" };

  // ---------------------------------------------------------------- frog
  fig("frog", [
    e(-36, -14, 24, 16, "#58ad3c", { borde: O, bw: 4 }), e(36, -14, 24, 16, "#58ad3c", { borde: O, bw: 4 }),
    e(0, -30, 46, 30, "#6cc04a", { borde: O, bw: 5 }),
    e(0, -22, 30, 16, "#c9ec8c"),
    c(-22, -60, 16, "#6cc04a", { borde: O, bw: 4 }), c(22, -60, 16, "#6cc04a", { borde: O, bw: 4 }),
    c(-22, -60, 10, "#ffffff"), c(22, -60, 10, "#ffffff"), c(-20, -60, 5, "#2f2a28"), c(20, -60, 5, "#2f2a28"),
    A.f.a(0, -46, 20, 30, 150, O, 3),
    e(-16, -4, 12, 5, "#58ad3c", { borde: O, bw: 3 }), e(16, -4, 12, 5, "#58ad3c", { borde: O, bw: 3 }),
  ], "rana verde");
  A.RIGS.frog = { tipo: "rana", ojos: [[-20, -60, 10], [20, -60, 10]], piel: "#6cc04a" };
})(typeof self !== "undefined" ? self : this);
