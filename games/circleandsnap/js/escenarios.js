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
  if (typeof module === "object" && module.exports) module.exports = fabrica(require("./ilustrado.js"));
  else raiz.CSEscenarios = fabrica(raiz.CSIlustrado);
})(typeof self !== "undefined" ? self : this, function (IL) {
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

  // ------------------------------------------------------------------ perfiles
  //
  // Cada destino tiene dos perfiles COHERENTES (fondo + sitios + props + figuras):
  //   «clasico»   el dibujo por código (arte-*.js), sus sitios y sus props de siempre;
  //   «ilustrado» el arte de producción importado por la fábrica (ilustrado.js): su fondo, los
  //               sitios y los props calibrados sobre esa ilustración y las figuras ilustradas, con
  //               la silueta (forma) que mide cada dibujo.
  // El juego elige «ilustrado» solo si están TODOS sus sprites (fondo, figuras y capas); si falta
  // uno, o con ?sprites=0, juega el clásico entero. Nunca se mezcla el fondo de uno con los sitios
  // o los toques del otro. El fondo ilustrado se guarda como fondos/<destino>.webp: el clásico se
  // pinta siempre por código.
  const ilustradoDe = (id) => (IL && IL.dato(id)) || null;

  // Figuras de cada palabra en el perfil ilustrado: el dibujo entero y, si hay, una pose.
  // anim: la animación ligera de un dibujo entero (sin el rig de piezas del clásico).
  const FIGURAS_ILUSTRADAS = {
    apple: {}, banana: {}, milk: {}, bread: {}, cheese: {}, spoon: {}, cup: {}, carrot: {}, egg: {},
    cow: { pose: true }, pig: { pose: true }, sheep: { pose: true }, horse: { pose: true },
    chicken: { pose: true }, duck: { pose: true }, cat: { pose: true }, dog: { pose: true },
    lion: { pose: true }, elephant: { pose: true }, giraffe: { pose: true }, zebra: { pose: true },
    monkey: { pose: true, anim: "sentado" }, butterfly: { pose: true }, parrot: { pose: true }, frog: { pose: true },
  };

  // Sitios y props de cada perfil ilustrado, medidos sobre su fondo (1672 × 941 → 1920 × 1080:
  // × 1,1483). Los props: x, y = su punto de dibujo; zona [x0, y0, x1, y1] o r = dónde se tocan
  // (siempre sobre algo que se ve: no quedan zonas de toque invisibles del perfil clásico).
  // Revisión: tools/fabrica-sprites/juegos/circleandsnap/superponer.* (revision/superposicion-*.jpg).
  const PERFILES = {
    kitchen: {
      // la nevera a la izquierda, el fregadero y la isla en el centro, el fogón y las baldas a la derecha
      sitios: [
        { x: 1522, y: 279, tipo: "estante", escala: 0.62 }, { x: 1624, y: 279, tipo: "estante", escala: 0.62 },
        { x: 560, y: 432, tipo: "estante", escala: 0.7 }, { x: 1422, y: 442, tipo: "estante", escala: 0.7 },
        { x: 715, y: 498, tipo: "encimera", escala: 0.82 }, { x: 895, y: 498, tipo: "encimera", escala: 0.82 },
        { x: 1075, y: 498, tipo: "encimera", escala: 0.82 }, { x: 1255, y: 498, tipo: "encimera", escala: 0.82 },
        { x: 600, y: 790, tipo: "mesa" }, { x: 830, y: 790, tipo: "mesa" }, { x: 1060, y: 790, tipo: "mesa" },
        { x: 1290, y: 790, tipo: "mesa" },
      ],
      props: [
        // (la puerta de arriba de la nevera se abre con su placa: el congelador vacío, sin objetivos)
        { id: "nevera", tipo: "placa", fig: "ilustrado/props/kitchen-nevera-abierta", zona: [140, 146, 330, 560], sonido: "puerta" },
        { id: "olla", tipo: "olla", fig: "ilustrado/props/kitchen-olla", vapor: "ilustrado/props/kitchen-vapor", x: 1712, y: 466, zona: [1636, 356, 1788, 470], sonido: "burbujas" },
        { id: "planta", tipo: "colgante", fig: "ilustrado/props/kitchen-hojas", x: 1668, y: 208, zona: [1525, 55, 1705, 215], sonido: "hojas" },
        { id: "ventana", tipo: "ventana", zona: [802, 136, 1186, 350] },
      ],
    },
    farm: {
      // el granero y la cerca a la izquierda, el molino y la charca a la derecha
      sitios: [
        { x: 760, y: 640, tipo: "prado", escala: 0.72 }, { x: 980, y: 560, tipo: "prado", escala: 0.68 },
        { x: 1290, y: 560, tipo: "prado", escala: 0.72 },
        { x: 690, y: 920, tipo: "prado", escala: 0.95 }, { x: 1110, y: 960, tipo: "prado" },
        { x: 1500, y: 840, tipo: "prado", escala: 0.9 },
        { x: 520, y: 420, tipo: "corral", escala: 0.66 }, { x: 640, y: 398, tipo: "corral", escala: 0.62 },
        { x: 1790, y: 472, tipo: "agua", escala: 0.72 },
      ],
      // (la charca es más pequeña que la del clásico: el pato nada menos lejos)
      objetos: { duck: { mov: { rango: 55, vel: 22 } } },
      props: [
        { id: "molino", tipo: "aspas", fig: "ilustrado/props/farm-aspas", x: 1643, y: 88, r: 95, sonido: "viento" },
        { id: "granero", tipo: "pintado", zona: [276, 228, 444, 346], sonido: "puerta" },
        { id: "sol", tipo: "brillo", x: 1275, y: 76, r: 62, sonido: "brillo" },
        { id: "nubes", tipo: "nubes", fig: "ilustrado/props/farm-nube" },
        { id: "hierba", tipo: "matas", fig: "ilustrado/props/farm-hierba", matas: [[520, 1080], [905, 1084], [1300, 1082]] },
        { id: "charca", tipo: "pintado", zona: [1640, 400, 1920, 500], sonido: "burbujas" },
      ],
    },
    safari: {
      // acacias a los lados, la charca a la derecha, rocas abajo
      sitios: [
        { x: 1150, y: 600, tipo: "sabana", escala: 0.7 }, { x: 790, y: 650, tipo: "sabana", escala: 0.8 },
        { x: 900, y: 940, tipo: "sabana" }, { x: 1290, y: 880, tipo: "sabana", escala: 0.92 },
        { x: 1660, y: 820, tipo: "alto", escala: 0.86 },
        { x: 236, y: 448, tipo: "rama", escala: 0.7 }, { x: 1705, y: 440, tipo: "rama", escala: 0.72 },
        { x: 1330, y: 380, tipo: "aire" },
        { x: 1478, y: 596, tipo: "charca", escala: 0.85 },
      ],
      props: [
        { id: "arbol", tipo: "hojas", fig: "ilustrado/props/safari-hojas", x: 300, y: 130, zona: [70, 150, 200, 400], sonido: "hojas" },
        { id: "sol", tipo: "brillo", x: 1303, y: 80, r: 62, sonido: "brillo" },
        { id: "charca", tipo: "ondas", fig: "ilustrado/props/safari-ondas", x: 1730, y: 520, zona: [1560, 470, 1920, 570], sonido: "burbujas" },
      ],
    },
  };

  // El destino en un perfil: su fondo, sitios, props y las figuras (con su silueta) de ese perfil.
  function destino(id, perfil = "clasico") {
    const d = DESTINOS.find((x) => x.id === id);
    if (!d) return null;
    if (perfil !== "ilustrado" || !PERFILES[id]) return { ...d, perfil: "clasico", fondoCodigo: true, figuras: null };
    const P = PERFILES[id];
    const figuras = {};
    for (const palabra of [...d.objetivos, ...d.distractores]) {
      const base = OBJETOS[palabra], fi = FIGURAS_ILUSTRADAS[palabra] || {};
      const fig = "ilustrado/objetos/" + palabra, m = ilustradoDe(fig);
      const [ancho, alto] = m ? m.visible : [base.ancho, base.alto];
      // la silueta para el círculo: la del dibujo ilustrado (no se agranda ninguna tolerancia)
      figuras[palabra] = { ...base, ...((P.objetos || {})[palabra] || {}), fig, pose: fi.pose ? fig + "-pose" : null,
        animIlustrada: fi.anim || base.anim, ancho, alto, forma: elip(ancho, alto) };
    }
    return { ...d, perfil: "ilustrado", fondoCodigo: false, sitios: P.sitios, props: P.props, figuras };
  }

  // Los sprites que necesita el perfil ilustrado de un destino (si falta uno, se juega el clásico).
  function requeridos(id) {
    const d = destino(id, "ilustrado");
    if (!d || d.perfil !== "ilustrado") return null;
    const r = [d.fondo, ...Object.values(d.figuras).map((f) => f.fig)];
    for (const pr of d.props) for (const k of ["fig", "vapor"]) if (pr[k]) r.push(pr[k]);
    return [...new Set(r)];
  }

  // Qué perfil se puede jugar: «ilustrado» si hay(sprite) dice que están todos sus sprites.
  function perfilPosible(id, hay) {
    const r = requeridos(id);
    return r && hay && r.every((s) => hay(s)) ? "ilustrado" : "clasico";
  }

  return { OBJETOS, DESTINOS, PERFILES, FIGURAS_ILUSTRADAS, destino, requeridos, perfilPosible };
});
