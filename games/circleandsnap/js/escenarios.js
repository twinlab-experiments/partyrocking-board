// Circle & Snap: los destinos (escenarios), sus objetos y dónde pueden ir (sin DOM).
//
// Un destino es solo datos: añadir uno es añadir aquí su entrada, su fondo y sus figuras en
// arte-*.js y sus frases (vocabulario.js las construye solas para cada palabra).
//
//   destino = { id, nombre, fondo, musica, objetivos: [palabra ×6], distractores: [palabra],
//               sitios: [{x, y, tipo, escala?}], props: [...] }
//   OBJETOS[palabra] = { fig, ancho, alto, forma {x, y, rx, ry} (la silueta para el círculo,
//               alrededor del apoyo), sitios: tipos de sitio donde puede ir, anim, mov? }
//
// Cada objeto se apoya en su punto (x, y) del sitio: la base de su figura (abajo, centrada).
// Los sitios de cada tipo están separados para que dos objetos no se toquen. En cada partida los
// objetos se reparten al azar entre sus sitios compatibles: no basta con aprenderse dónde están.
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica();
  else raiz.CSEscenarios = fabrica();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  // forma: la elipse que hay que rodear, relativa al apoyo, en px a escala 1
  const elip = (ancho, alto, k = 0.92, oy = 0) => ({ x: 0, y: -alto / 2 + oy, rx: (ancho / 2) * k, ry: (alto / 2) * k });

  const OBJETOS = {
    // ---- cocina (fruta, comida y cacharros: se balancean, botan, brillan)
    apple: { ancho: 128, alto: 140, sitios: ["estante", "encimera", "mesa"], anim: "comida" },
    banana: { ancho: 190, alto: 104, sitios: ["estante", "encimera", "mesa"], anim: "comida" },
    milk: { ancho: 118, alto: 200, sitios: ["encimera", "mesa"], anim: "comida" },
    bread: { ancho: 220, alto: 124, sitios: ["encimera", "mesa"], anim: "comida" },
    cheese: { ancho: 176, alto: 116, sitios: ["estante", "encimera", "mesa"], anim: "comida" },
    spoon: { ancho: 210, alto: 70, sitios: ["encimera", "mesa"], anim: "comida" },
    cup: { ancho: 140, alto: 110, sitios: ["estante", "encimera", "mesa"], anim: "comida" },
    carrot: { ancho: 200, alto: 80, sitios: ["estante", "encimera", "mesa"], anim: "comida" },
    egg: { ancho: 84, alto: 110, sitios: ["estante", "encimera", "mesa"], anim: "comida" },
    // ---- granja (pasean, comen, miran)
    cow: { ancho: 320, alto: 240, sitios: ["prado"], anim: "cuadrupedo", mov: { rango: 70, vel: 26 } },
    pig: { ancho: 230, alto: 160, sitios: ["prado", "barro"], anim: "cuadrupedo", mov: { rango: 80, vel: 30 } },
    sheep: { ancho: 230, alto: 180, sitios: ["prado"], anim: "cuadrupedo", mov: { rango: 70, vel: 24 } },
    horse: { ancho: 300, alto: 290, sitios: ["prado"], anim: "cuadrupedo", mov: { rango: 70, vel: 30 } },
    chicken: { ancho: 120, alto: 130, sitios: ["corral", "prado"], anim: "ave", mov: { rango: 90, vel: 40 } },
    duck: { ancho: 140, alto: 120, sitios: ["agua"], anim: "nadar", mov: { rango: 110, vel: 30 } },
    cat: { ancho: 150, alto: 130, sitios: ["corral", "prado"], anim: "cuadrupedo", mov: { rango: 50, vel: 22 } },
    dog: { ancho: 170, alto: 150, sitios: ["corral", "prado"], anim: "cuadrupedo", mov: { rango: 70, vel: 32 } },
    // ---- safari (respiran, pasean, se asoman, vuelan)
    lion: { ancho: 280, alto: 220, sitios: ["sabana", "roca"], anim: "cuadrupedo", mov: { rango: 50, vel: 22 } },
    elephant: { ancho: 380, alto: 310, sitios: ["sabana"], anim: "cuadrupedo", mov: { rango: 50, vel: 18 } },
    giraffe: { ancho: 250, alto: 430, sitios: ["alto"], anim: "cuadrupedo", mov: { rango: 50, vel: 18 } },
    zebra: { ancho: 280, alto: 230, sitios: ["sabana"], anim: "cuadrupedo", mov: { rango: 70, vel: 28 } },
    monkey: { ancho: 150, alto: 200, sitios: ["rama"], anim: "colgar" },
    butterfly: { ancho: 120, alto: 100, sitios: ["aire"], anim: "volar", mov: { rx: 150, ry: 70, vel: 0.5 } },
    parrot: { ancho: 110, alto: 150, sitios: ["rama"], anim: "posado" },
    frog: { ancho: 110, alto: 80, sitios: ["charca", "sabana"], anim: "rana" },
  };
  for (const [id, o] of Object.entries(OBJETOS)) { o.id = id; o.fig = "objetos/" + id; o.forma = o.forma || elip(o.ancho, o.alto); }

  const DESTINOS = [
    {
      id: "kitchen", nombre: "The Kitchen", nombreEs: "La cocina", fondo: "fondos/kitchen", musica: "kitchen", color: "#f2b84b",
      objetivos: ["apple", "banana", "milk", "bread", "cheese", "spoon"],
      distractores: ["cup", "carrot", "egg"],
      sitios: [
        { x: 575, y: 430, tipo: "estante" }, { x: 760, y: 430, tipo: "estante" }, { x: 945, y: 430, tipo: "estante" },
        { x: 570, y: 640, tipo: "encimera" }, { x: 790, y: 640, tipo: "encimera" }, { x: 1010, y: 640, tipo: "encimera" }, { x: 1210, y: 640, tipo: "encimera" },
        { x: 720, y: 862, tipo: "mesa" }, { x: 940, y: 862, tipo: "mesa" }, { x: 1160, y: 862, tipo: "mesa" }, { x: 1380, y: 862, tipo: "mesa" },
      ],
      // Lo que se puede tocar en el escenario (no se fotografía): reacciona y suena.
      props: [
        { id: "nevera", tipo: "puerta", fig: "props/kitchen-puerta", x: 1572, y: 178, ancho: 296, alto: 702, sonido: "puerta" },
        { id: "olla", tipo: "vapor", fig: "props/kitchen-olla", x: 1395, y: 640, ancho: 190, alto: 130, sonido: "burbujas" },
        { id: "reloj", tipo: "reloj", x: 1460, y: 116, r: 50, sonido: "tictac" },
        { id: "ventana", tipo: "cielo", x: 1000, y: 120, ancho: 300, alto: 270 },
        { id: "planta", tipo: "planta", fig: "props/kitchen-planta", x: 1440, y: 430, ancho: 120, alto: 150, sonido: "hojas" },
      ],
    },
    {
      id: "farm", nombre: "The Farm", nombreEs: "La granja", fondo: "fondos/farm", musica: "farm", color: "#7cc35a",
      objetivos: ["cow", "pig", "sheep", "horse", "chicken", "duck"],
      distractores: ["cat", "dog"],
      sitios: [
        { x: 760, y: 700, tipo: "prado", escala: 0.78 }, { x: 1060, y: 690, tipo: "prado", escala: 0.78 },
        { x: 640, y: 1000, tipo: "prado" }, { x: 960, y: 1000, tipo: "prado" },
        { x: 1340, y: 700, tipo: "corral", escala: 0.85 }, { x: 1600, y: 690, tipo: "corral", escala: 0.85 },
        { x: 1215, y: 950, tipo: "barro" },
        { x: 1720, y: 885, tipo: "agua", escala: 0.9 },
      ],
      props: [
        { id: "molino", tipo: "molino", x: 400, y: 330, r: 120, sonido: "viento" },
        { id: "granero", tipo: "puerta", fig: "props/farm-puerta", x: 1416, y: 382, ancho: 168, alto: 196, sonido: "puerta" },
        { id: "sol", tipo: "sol", x: 1750, y: 120, r: 70, sonido: "brillo" },
        { id: "nubes", tipo: "nubes" },
      ],
    },
    {
      id: "safari", nombre: "The Safari", nombreEs: "El safari", fondo: "fondos/safari", musica: "safari", color: "#f28c3b",
      objetivos: ["lion", "elephant", "giraffe", "zebra", "monkey", "butterfly"],
      distractores: ["parrot", "frog"],
      sitios: [
        { x: 1190, y: 655, tipo: "sabana", escala: 0.8 }, { x: 820, y: 1000, tipo: "sabana" }, { x: 1170, y: 940, tipo: "sabana", escala: 0.9 },
        { x: 1775, y: 720, tipo: "alto", escala: 0.86 }, { x: 1520, y: 930, tipo: "sabana", escala: 0.85 },
        { x: 640, y: 705, tipo: "roca", escala: 0.75 },
        { x: 670, y: 520, tipo: "rama" }, { x: 940, y: 520, tipo: "rama" },
        { x: 1250, y: 330, tipo: "aire" },
        { x: 545, y: 925, tipo: "charca", escala: 0.9 },
      ],
      props: [
        { id: "sol", tipo: "sol", x: 1520, y: 170, r: 95, sonido: "brillo" },
        { id: "hierba", tipo: "hierba" },
        { id: "nubes", tipo: "nubes" },
      ],
    },
  ];

  const destino = (id) => DESTINOS.find((d) => d.id === id) || null;

  return { OBJETOS, DESTINOS, destino };
});
