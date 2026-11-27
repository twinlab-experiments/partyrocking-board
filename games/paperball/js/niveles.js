// Paper Ball Physics: los niveles, como datos (sin lógica).
//
// Mundo de 1920 × 1080 (y hacia abajo). Cada nivel:
//   id, nombre, pista (texto muy corto), color (tono de su papel)
//   bola: {x, y}                 dónde empieza la bola (radio 28)
//   papelera: {x, y}             centro de la BASE de la papelera (mide 170 de ancho y 190 de alto)
//   solidos: [{puntos, color}]   escenario fijo: polígonos simples (pueden ser cóncavos)
//   objetos: [...]               cuerpos dinámicos del nivel:
//                                  {forma: "poligono", puntos, pivote?: {x, y}, densidad?, color}
//                                  {forma: "circulo", x, y, r, densidad?, color}
//   decoracion: [...]            solo se dibuja: {tipo: "sol"|"nube"|"hierba"|"flecha", …}
//   ayuda: [puntos]              trazo fantasma que enseña qué hacer (opcional)
//   soluciones: [[trazo, …], …]  formas de resolverlo; las usan las pruebas (npm test)
//                                para comprobar que el nivel tiene solución. Un trazo es una
//                                lista de puntos tal como los dibujaría el jugador.
//
// Para añadir un nivel: copia uno, cámbialo y añade al menos una solución. npm test dirá
// si se resuelve con ella y si NO se resuelve sin dibujar nada.
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica(require("./geometria.js"));
  else raiz.PBNiveles = fabrica(raiz.PBGeometria);
})(typeof self !== "undefined" ? self : this, function (G) {
  "use strict";

  const P = (lista) => lista.map(([x, y]) => ({ x, y }));
  const linea = (a, b, n = 12) => Array.from({ length: n + 1 }, (_, i) => ({ x: a[0] + ((b[0] - a[0]) * i) / n, y: a[1] + ((b[1] - a[1]) * i) / n }));
  const caja = (x, y, w, h) => { const r = G.rect(x, y, w, h); return r.concat([r[0]]).flatMap((p, i, ps) => (i ? linea([ps[i - 1].x, ps[i - 1].y], [p.x, p.y], 4).slice(1) : [p])); };
  const circulo = (x, y, r, n = 20) => Array.from({ length: n + 1 }, (_, i) => ({ x: x + r * Math.cos((i / n) * 2 * Math.PI), y: y + r * Math.sin((i / n) * 2 * Math.PI) }));
  // Un polígono girado `ang` radianes alrededor de `c` (para colocar objetos inclinados).
  const girar = (ps, ang, c) => ps.map((p) => G.rotar(p, ang, c));

  // ---------------------------------------------------------------- 1. El primer dibujo
  // La bola rueda por el acantilado y cae al hueco. Un puente entre el saliente y el otro lado
  // la recoge y la lleva rodando hasta la papelera.
  const nivel1 = {
    id: "primer-dibujo",
    nombre: "El primer dibujo",
    pista: "Dibuja un puente",
    color: "#fbf3df",
    bola: { x: 110, y: 384 },
    papelera: { x: 1480, y: 930 },
    solidos: [
      { puntos: P([[0, 400], [560, 470], [560, 1080], [0, 1080]]), color: "#a8d5a2" },
      { puntos: P([[560, 600], [612, 600], [612, 632], [560, 640]]), color: "#d9c4a0" },
      { puntos: P([[960, 610], [1380, 690], [1380, 1080], [960, 1080]]), color: "#a8d5a2" },
      { puntos: P([[1380, 930], [1590, 930], [1590, 1080], [1380, 1080]]), color: "#d9c4a0" },
      { puntos: P([[1590, 560], [1920, 540], [1920, 1080], [1590, 1080]]), color: "#a8d5a2" },
    ],
    decoracion: [
      { tipo: "sol", x: 1460, y: 280, r: 70 },
      { tipo: "nube", x: 430, y: 220, s: 1.1 },
      { tipo: "nube", x: 1150, y: 260, s: 0.8 },
      { tipo: "hierba", x: 80, y: 410 }, { tipo: "hierba", x: 300, y: 438 }, { tipo: "hierba", x: 1100, y: 636 },
      { tipo: "hierba", x: 1700, y: 553 },
    ],
    ayuda: linea([578, 585], [1000, 600], 8),
    soluciones: [
      [linea([578, 585], [1000, 600])],
      [linea([566, 470], [1000, 600])],
    ],
  };

  // ---------------------------------------------------------------- 2. El precipicio
  // La bola baja una cuesta larga y sale disparada por el precipicio: pasa por encima de la
  // papelera, cae al saliente y se va rodando fuera. Hay que ponerle una barrera.
  const nivel2 = {
    id: "precipicio",
    nombre: "El precipicio",
    pista: "¡Que no se caiga!",
    color: "#fdf0e6",
    bola: { x: 90, y: 291 },
    papelera: { x: 1530, y: 1075 },
    solidos: [
      { puntos: P([[0, 300], [1400, 620], [1400, 1080], [0, 1080]]), color: "#f3c9a5" },
      { puntos: P([[1660, 900], [1920, 900], [1920, 1080], [1660, 1080]]), color: "#f3c9a5" },
    ],
    decoracion: [
      { tipo: "sol", x: 300, y: 140, r: 60 },
      { tipo: "nube", x: 950, y: 270, s: 1 },
      { tipo: "nube", x: 1400, y: 330, s: 0.7 },
      { tipo: "flecha", x: 1870, y: 860 },
      { tipo: "hierba", x: 400, y: 391 }, { tipo: "hierba", x: 1100, y: 551 },
    ],
    soluciones: [
      [caja(1705, 748, 70, 300)],
      [P([[1680, 895], [1690, 560], [1780, 895], [1680, 895]])],
    ],
  };

  // ---------------------------------------------------------------- 3. El empujón
  // La bola está quieta en una repisa plana. Algo tiene que darle un empujón: una piedra que
  // ruede cuesta abajo, algo que caiga encima…
  const nivel3 = {
    id: "empujon",
    nombre: "El empujón",
    pista: "Dale un empujón",
    color: "#eef4fb",
    bola: { x: 650, y: 461 },
    papelera: { x: 1580, y: 1075 },
    solidos: [
      { puntos: P([[0, 180], [420, 490], [820, 490], [820, 560], [0, 560]]), color: "#b9d4ef" },
      { puntos: P([[700, 640], [1480, 860], [1480, 1080], [700, 1080]]), color: "#b9d4ef" },
      { puntos: P([[1690, 600], [1920, 600], [1920, 1080], [1690, 1080]]), color: "#d6c7ea" },
    ],
    decoracion: [
      { tipo: "nube", x: 330, y: 150, s: 1.2 },
      { tipo: "nube", x: 1250, y: 300, s: 0.9 },
      { tipo: "sol", x: 1640, y: 330, r: 55 },
    ],
    soluciones: [
      [circulo(110, 200, 36)],
      [caja(598, 330, 70, 70)],
    ],
  };

  // ---------------------------------------------------------------- 4. La palanca
  // La bola descansa en la cuchara de un balancín. Si algo pesado cae en el otro extremo,
  // sale volando: si cae sobre el bloque rueda a la papelera, y si va lejos la recoge el ala.
  // El brazo de la bola es largo (450) y el del peso corto (250): sale disparada más rápido.
  // La cuchara tiene pared a los dos lados para que la bola no se vaya rodando por la tabla, y
  // el hueco bajo el brazo corto deja girar la tabla unos 40°: la bola sale en diagonal.
  const pivote4 = { x: 640, y: 848 };
  const ang4 = -0.192;
  const tabla4 = girar(P([[-450, -48], [-434, -48], [-434, -9], [-368, -9], [-362, -28], [-354, -28], [-348, -9],
    [250, -9], [250, 9], [-450, 9]]).map((p) => ({ x: p.x + pivote4.x, y: p.y + pivote4.y })), ang4, pivote4);
  const bola4 = G.rotar({ x: pivote4.x - 400, y: pivote4.y - 38 }, ang4, pivote4);
  const nivel4 = {
    id: "palanca",
    nombre: "La palanca",
    pista: "¡Lánzala!",
    color: "#f7f3e3",
    bola: bola4,
    papelera: { x: 1280, y: 1075 },
    solidos: [
      { puntos: P([[0, 940], [760, 940], [760, 1080], [0, 1080]]), color: "#c9e4b4" },
      { puntos: P([[760, 1020], [960, 1020], [960, 1080], [760, 1080]]), color: "#d9c4a0" },
      { puntos: P([[560, 940], [640, 862], [720, 940]]), color: "#d9c4a0" },
      { puntos: P([[960, 840], [1160, 872], [1160, 1080], [960, 1080]]), color: "#c9e4b4" },
      // ala de cartulina: recoge los lanzamientos largos y los lleva a la papelera
      { puntos: P([[1405, 875], [1810, 220], [1840, 236], [1432, 890]]), color: "#f6b8b8" },
    ],
    objetos: [
      { forma: "poligono", puntos: tabla4, pivote: pivote4, densidad: 0.0006, color: "#e0b27a" },
    ],
    decoracion: [
      { tipo: "sol", x: 200, y: 170, r: 65 },
      { tipo: "nube", x: 430, y: 380, s: 1 },
      { tipo: "hierba", x: 120, y: 950 }, { tipo: "hierba", x: 1050, y: 950 },
    ],
    soluciones: [
      [caja(860, 450, 120, 120)],
      [circulo(870, 420, 65)],
    ],
  };

  // ---------------------------------------------------------------- 5. El gran desafío
  // Repisa, cuesta, un hoyo sin fondo, un muro y una nube en medio. Se puede tender un
  // puente largo hasta el muro, apoyarse en la nube, rellenar el hoyo…
  const nivel5 = {
    id: "gran-desafio",
    nombre: "El gran desafío",
    pista: "¡Tú decides cómo!",
    color: "#fbefe9",
    bola: { x: 80, y: 187 },
    papelera: { x: 1560, y: 1075 },
    solidos: [
      { puntos: P([[0, 200], [440, 290], [440, 330], [0, 330]]), color: "#f7d08a" },
      { puntos: P([[260, 560], [900, 740], [900, 1080], [260, 1080]]), color: "#b5d99c" },
      { puntos: P([[560, 440], [860, 470], [860, 500], [560, 470]]), color: "#e3e8f0", estilo: "nube" },
      { puntos: P([[1150, 520], [1310, 520], [1310, 1080], [1150, 1080]]), color: "#d6a99a" },
      { puntos: P([[1310, 860], [1470, 880], [1470, 1080], [1310, 1080]]), color: "#b5d99c" },
      { puntos: P([[1660, 560], [1920, 560], [1920, 1080], [1660, 1080]]), color: "#d6a99a" },
    ],
    decoracion: [
      { tipo: "sol", x: 1500, y: 300, r: 75 },
      { tipo: "nube", x: 620, y: 150, s: 1 },
      { tipo: "nube", x: 1300, y: 230, s: 0.8 },
      { tipo: "hierba", x: 600, y: 650 }, { tipo: "hierba", x: 1400, y: 868 },
    ],
    soluciones: [
      [linea([380, 268], [1300, 500])],
      [linea([840, 452], [1300, 505])],
    ],
  };

  return [nivel1, nivel2, nivel3, nivel4, nivel5];
});
