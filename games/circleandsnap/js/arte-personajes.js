// Circle & Snap: los guías PROVISIONALES (ver arte.js). Dos cachorros originales de orejas caídas,
// dibujados para este juego: no imitan a ningún personaje existente. Ocupan los huecos de los guías
// (bluey, bingo: sus papeles en config.js) mientras no haya recursos autorizados en
// assets/privados/ (personajes.js).
//
// Van por capas para animarlos: cuerpo (con las piernas), cabeza (sin ojos ni boca: la cara la
// dibuja el juego, para parpadear, hablar y poner caras), oreja (cuelga; la izquierda es el espejo),
// brazo (cuelga del hombro; idem) y cola. CSArte.RIGS["cachorro-a"] dice dónde va cada una.
(function (raiz) {
  "use strict";
  const A = typeof module === "object" && module.exports ? require("./arte.js") : raiz.CSArte;
  const { e, c, b, p, r, l } = A.f;
  const O = "#3d2c24";

  function cachorro(id, d) {
    const fig = (parte, formas) => A.figura(`personajes/${id}/${parte}`, "auto", formas, { escala: 2, notas: `${d.notas}: ${parte}` });
    // cuerpo: apoyo entre los pies (0, 0)
    fig("cuerpo", [
      r(-44, -58, 32, 58, 15, d.pelo, { borde: O, bw: 5 }),
      r(12, -58, 32, 58, 15, d.pelo, { borde: O, bw: 5 }),
      e(-30, -4, 24, 12, d.pies, { borde: O, bw: 4 }),
      e(30, -4, 24, 12, d.pies, { borde: O, bw: 4 }),
      b([-44, -156, 0, -166, 44, -156, 60, -104, 52, -58, 0, -44, -52, -58, -60, -104], d.pelo, { borde: O, bw: 5 }),
      e(0, -98, 30, 40, d.barriga),
      ...(d.manchasCuerpo || []),
      ...d.prenda,
    ]);
    // cabeza: articula en el cuello (0, 0); la cara (ojos, boca) va encima
    fig("cabeza", [
      b([-84, -86, -70, -150, -30, -176, 30, -176, 70, -150, 84, -86, 66, -34, 30, -12, -30, -12, -66, -34], d.pelo, { borde: O, bw: 5 }),
      ...(d.manchasCara || []),
      e(0, -46, 46, 32, d.hocico, { borde: O, bw: 4 }),
      e(0, -66, 15, 11, "#2c2220"),
      e(-4, -70, 5, 3, "#ffffff", { alfa: 0.7 }),
      ...(d.adorno || []),
    ]);
    // oreja derecha: cuelga de (0, 0); el juego la refleja para la izquierda
    fig("oreja", [
      b([-10, -6, 18, -10, 36, 30, 34, 82, 16, 100, -4, 88, -14, 40], d.oreja, { borde: O, bw: 5 }),
      b([2, 6, 16, 4, 24, 40, 20, 76, 8, 80, 0, 40], d.orejaDentro, { alfa: 0.55 }),
    ]);
    // brazo derecho: cuelga del hombro (0, 0)
    fig("brazo", [
      r(-13, -10, 26, 78, 13, d.pelo, { borde: O, bw: 5 }),
      c(0, 70, 16, d.manos, { borde: O, bw: 4 }),
    ]);
    // cola: sale de (0, 0) hacia arriba y atrás
    fig("cola", [
      l([0, 0, -26, -24, -36, -62], O, 20, { suave: true }),
      l([0, 0, -26, -24, -36, -62], d.cola, 12, { suave: true }),
      c(-36, -64, 9, d.colaPunta || d.cola),
    ]);
    A.RIGS[id] = {
      tipo: "personaje",
      cabeza: [0, -150],                                 // cuello, en el cuerpo
      orejas: [[66, -142], [-66, -142]],                 // en la cabeza
      brazos: [[52, -138], [-52, -138]],                 // hombros, en el cuerpo
      cola: [-36, -70],
      ojos: [[-32, -102], [32, -102]], radioOjo: 13,     // en la cabeza
      boca: [0, -38], cejas: -128, mejillas: [[-52, -50], [52, -50]],
      piel: d.pelo, colorOjo: "#2c2220", mejilla: d.mejilla,
    };
  }

  // A: crema con orejas y una mancha de chocolate, pañuelo verde (el hueco de «bluey»).
  cachorro("cachorro-a", {
    notas: "cachorro provisional A (crema y chocolate, pañuelo verde)",
    pelo: "#f6ead6", barriga: "#fffaf1", pies: "#8b5a3c", manos: "#fffaf1", hocico: "#fffaf1",
    oreja: "#8b5a3c", orejaDentro: "#c48e6a", cola: "#f6ead6", colaPunta: "#8b5a3c", mejilla: "#ff9eae",
    manchasCara: [b([12, -150, 44, -164, 70, -140, 66, -100, 40, -92, 20, -112], "#c9946a", { alfa: 0.9 })],
    manchasCuerpo: [b([-40, -140, -16, -150, -14, -120, -36, -112], "#c9946a", { alfa: 0.8 })],
    prenda: [
      // pañuelo al cuello: una banda y su pico hacia abajo
      p([-46, -162, 46, -162, 40, -144, 0, -104, -40, -144], "#3fb37f", { borde: O, bw: 4 }),
      c(-20, -150, 4, "#ffffff", { alfa: 0.9 }), c(20, -150, 4, "#ffffff", { alfa: 0.9 }), c(0, -128, 4, "#ffffff", { alfa: 0.9 }),
    ],
  });

  // B: blanco con lunares negros y lazo amarillo (el hueco de «bingo»).
  cachorro("cachorro-b", {
    notas: "cachorro provisional B (blanco con lunares, lazo amarillo)",
    pelo: "#fbfbf8", barriga: "#ffffff", pies: "#3b3b44", manos: "#ffffff", hocico: "#ffffff",
    oreja: "#3b3b44", orejaDentro: "#7a7a88", cola: "#fbfbf8", colaPunta: "#3b3b44", mejilla: "#ffa3c4",
    manchasCara: [c(-50, -128, 10, "#3b3b44"), c(54, -112, 8, "#3b3b44"), c(-26, -160, 7, "#3b3b44"), c(40, -150, 6, "#3b3b44")],
    manchasCuerpo: [c(-34, -128, 8, "#3b3b44"), c(38, -90, 9, "#3b3b44"), c(-40, -76, 6, "#3b3b44"), c(30, -140, 6, "#3b3b44")],
    prenda: [r(-46, -160, 92, 14, 7, "#ff8fb1", { borde: O, bw: 4 })],
    adorno: [
      b([0, -168, -36, -196, -44, -170, -34, -150], "#ffd23f", { borde: O, bw: 4 }),
      b([0, -168, 36, -196, 44, -170, 34, -150], "#ffd23f", { borde: O, bw: 4 }),
      c(0, -168, 11, "#ffbf1f", { borde: O, bw: 4 }),
    ],
  });
})(typeof self !== "undefined" ? self : this);
