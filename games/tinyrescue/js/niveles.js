// Tiny Rescue: los niveles, como datos (sin lógica). Mundo de 1600 × 1000, y hacia abajo.
//
// Cada nivel:
//   id, nombre, pista (texto corto), paisaje ("pradera" | "tarde" | "montaña" | "noche")
//   casa: {x, y, dir}     de dónde salen los tinis (y = el suelo; dir 1 = hacia la derecha)
//   meta: {x, y}          la casita de la estrella (y = el suelo)
//   terreno: [{x, y, w, h}]  rocas con hierba encima (y = la cara de arriba)
//   agua: y               (opcional) por debajo de esta altura hay agua
//   tinis, objetivo       cuántos salen y cuántos tienen que llegar
//   intervalo             (opcional) segundos entre tini y tini
//   piezas: {tipo: n}     el inventario del nivel
//   bayas: [{x, y}]       las coge el primer tini que pasa cerca; ★★★ = todos a salvo + todas las bayas
//   estrellas: {dos}      (opcional) cuántos tinis para ★★ (por defecto: todos)
//   tutorial: {tipo, x, y, tocar?}  (opcional) una mano enseña a arrastrar esa pieza ahí (y a tocarla para girarla)
//   prevision: s          (opcional) cuántos segundos del recorrido enseña la línea de puntos antes de ▶
//   decoracion: [...]     solo se dibuja: {tipo: "flor"|"arbusto"|"arbol"|"seta"|"roca", x, y, s?}
//   soluciones: [[{tipo, x, y, orient}], …]  formas de resolverlo; npm test comprueba que
//                         con cada una se llega al objetivo, que sin piezas no y que la PRIMERA
//                         consigue ★★★ (todas las bayas)
//
// La franja de arriba (y < 90) la tapa la barra: no pongas nada importante ahí.
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica();
  else raiz.TRNiveles = fabrica();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  // Una roca de x1 a x2 con la cara de arriba en `arriba` (hasta el fondo, o hasta `abajo`).
  const roca = (x1, x2, arriba, abajo = 1000) => ({ x: x1, y: arriba, w: x2 - x1, h: abajo - arriba });
  const p = (tipo, x, y, orient) => ({ tipo, x, y, orient });

  const niveles = [
    {
      id: "puentecito", nombre: "El pequeño puente", pista: "Arrastra el puente al hueco", paisaje: "pradera",
      casa: { x: 110, y: 600, dir: 1 }, meta: { x: 1450, y: 600 },
      terreno: [roca(0, 640, 600), roca(840, 1600, 600)],
      agua: 930, tinis: 5, objetivo: 3, piezas: { puente: 1 },
      bayas: [{ x: 380, y: 572 }, { x: 740, y: 572 }, { x: 1150, y: 572 }],
      tutorial: { tipo: "puente", x: 740, y: 600 }, prevision: 40,
      decoracion: [{ tipo: "flor", x: 300, y: 600 }, { tipo: "arbusto", x: 560, y: 600 }, { tipo: "flor", x: 1000, y: 600 }, { tipo: "arbol", x: 1250, y: 600 }, { tipo: "flor", x: 1560, y: 600 }],
      soluciones: [[p("puente", 740, 600)]],
    },
    {
      id: "cuesta", nombre: "Cuesta arriba", pista: "Una rampa para subir", paisaje: "pradera",
      casa: { x: 110, y: 700, dir: 1 }, meta: { x: 1460, y: 620 },
      terreno: [roca(0, 900, 700), roca(900, 1600, 620)],
      tinis: 6, objetivo: 4, piezas: { rampa: 1 },
      bayas: [{ x: 420, y: 672 }, { x: 820, y: 640 }, { x: 1200, y: 592 }],
      tutorial: { tipo: "rampa", x: 820, y: 700 }, prevision: 40,
      decoracion: [{ tipo: "arbol", x: 300, y: 700 }, { tipo: "flor", x: 640, y: 700 }, { tipo: "seta", x: 1100, y: 620 }, { tipo: "flor", x: 1300, y: 620 }],
      soluciones: [[p("rampa", 820, 700, "der")]],
    },
    {
      // ★★★: hay que darles la vuelta justo en el borde (la última baya está al final del camino).
      id: "media-vuelta", nombre: "Media vuelta", pista: "¡Que den la vuelta!", paisaje: "tarde",
      casa: { x: 800, y: 640, dir: 1 }, meta: { x: 330, y: 640 },
      terreno: [roca(200, 1300, 640)],
      agua: 930, tinis: 6, objetivo: 4, piezas: { barrera: 1, flecha: 1 },
      bayas: [{ x: 560, y: 612 }, { x: 1000, y: 612 }, { x: 1262, y: 612 }],
      prevision: 40,
      decoracion: [{ tipo: "flor", x: 470, y: 640 }, { tipo: "arbusto", x: 900, y: 640 }, { tipo: "roca", x: 1500, y: 930 }],
      soluciones: [[p("barrera", 1280, 640)], [p("flecha", 1280, 640, "izq")], [p("barrera", 1100, 640)]],
    },
    {
      // El puente no llega: hace falta el trampolín, y girado hacia el hueco (un toque).
      id: "salto", nombre: "Salto divertido", pista: "¡Boing! Toca el trampolín para girarlo", paisaje: "pradera",
      casa: { x: 110, y: 640, dir: 1 }, meta: { x: 1450, y: 560 },
      terreno: [roca(0, 720, 640), roca(980, 1600, 560)],
      agua: 930, tinis: 6, objetivo: 4, piezas: { trampolin: 1, puente: 1 },
      bayas: [{ x: 420, y: 612 }, { x: 820, y: 405 }, { x: 1250, y: 532 }],
      tutorial: { tipo: "trampolin", x: 640, y: 640, tocar: true, orient: "der" }, prevision: 25,
      decoracion: [{ tipo: "flor", x: 300, y: 640 }, { tipo: "arbusto", x: 1150, y: 560 }, { tipo: "flor", x: 1340, y: 560 }],
      soluciones: [[p("trampolin", 640, 640, "der")], [p("trampolin", 600, 640, "der")]],
    },
    {
      // ★★★: una escalera para la repisa de la baya, otra para el muro alto y la rampa para el escalón.
      id: "escalera", nombre: "La gran escalera", pista: "¿Y esa baya de ahí arriba?", paisaje: "montaña",
      casa: { x: 110, y: 760, dir: 1 }, meta: { x: 1460, y: 520 },
      terreno: [roca(0, 600, 760), roca(260, 400, 600, 680), roca(600, 1100, 600), roca(1100, 1600, 520)],
      tinis: 6, objetivo: 4, piezas: { escalera: 2, rampa: 1 },
      bayas: [{ x: 330, y: 572 }, { x: 850, y: 572 }, { x: 1300, y: 492 }],
      prevision: 25,
      decoracion: [{ tipo: "flor", x: 480, y: 760 }, { tipo: "seta", x: 760, y: 600 }, { tipo: "arbol", x: 1400, y: 520 }],
      soluciones: [[p("escalera", 240, 760), p("escalera", 578, 760), p("rampa", 1020, 600, "der")], [p("escalera", 578, 760), p("escalera", 1078, 600)]],
    },
    {
      // Para pasar la roca: escalera o trampolín (solo el salto coge la baya del aire). Para subir: el ventilador.
      id: "volando", nombre: "Volando", pista: "El aire los sube", paisaje: "montaña",
      casa: { x: 110, y: 760, dir: 1 }, meta: { x: 1460, y: 420 },
      terreno: [roca(0, 1000, 760), roca(600, 700, 640), roca(1000, 1600, 420)],
      tinis: 6, objetivo: 4, piezas: { ventilador: 1, trampolin: 1, escalera: 1 },
      bayas: [{ x: 590, y: 530 }, { x: 650, y: 612 }, { x: 1300, y: 392 }],
      prevision: 12,
      decoracion: [{ tipo: "arbusto", x: 350, y: 760 }, { tipo: "flor", x: 820, y: 760 }, { tipo: "arbol", x: 1250, y: 420 }],
      soluciones: [[p("trampolin", 540, 760, "arriba"), p("ventilador", 940, 760, "arriba")], [p("escalera", 578, 760), p("ventilador", 940, 760, "arriba")]],
    },
    {
      id: "camino", nombre: "Construye el camino", pista: "Varias piezas, pocas de cada", paisaje: "tarde",
      casa: { x: 100, y: 400, dir: 1 }, meta: { x: 1500, y: 480 },
      terreno: [roca(0, 500, 400), roca(700, 1100, 400), roca(820, 980, 240, 300), roca(1100, 1400, 560), roca(1400, 1600, 480)],
      agua: 930, tinis: 8, objetivo: 5, piezas: { puente: 1, rampa: 1, escalera: 1, barrera: 1 },
      bayas: [{ x: 900, y: 212 }, { x: 1250, y: 532 }, { x: 300, y: 372 }],
      prevision: 12,
      decoracion: [{ tipo: "flor", x: 200, y: 400 }, { tipo: "arbusto", x: 1050, y: 400 }, { tipo: "seta", x: 1180, y: 560 }],
      soluciones: [[p("puente", 600, 400), p("escalera", 800, 400), p("rampa", 1320, 560, "der")], [p("puente", 600, 400), p("rampa", 1320, 560, "der")]],
    },
    {
      // Dos caminos: por arriba (puente + trampolín) es más corto; por abajo (colchón +
      // ventilador) se cogen todas las bayas.
      id: "aventura", nombre: "La gran aventura", pista: "Hay más de un camino", paisaje: "noche",
      casa: { x: 90, y: 300, dir: 1 }, meta: { x: 1480, y: 320 },
      terreno: [roca(0, 420, 300, 380), roca(620, 1000, 300, 380), roca(0, 1300, 700), roca(1300, 1600, 320)],
      tinis: 10, objetivo: 7, piezas: { puente: 1, trampolin: 1, colchon: 1, ventilador: 1, flecha: 1, barrera: 1 },
      bayas: [{ x: 800, y: 672 }, { x: 1280, y: 480 }, { x: 1400, y: 292 }],
      prevision: 10,
      decoracion: [{ tipo: "flor", x: 250, y: 300 }, { tipo: "seta", x: 800, y: 300 }, { tipo: "arbusto", x: 300, y: 700 }, { tipo: "flor", x: 1000, y: 700 }],
      soluciones: [
        [p("colchon", 460, 700), p("ventilador", 1240, 700, "arriba")],
        [p("puente", 520, 300), p("trampolin", 960, 300, "der")],
      ],
    },
    {
      // La puerta no deja pasar. Su botón está en la repisa de atrás: hay que subir a pisarlo.
      id: "boton", nombre: "El botón", pista: "Pisa el botón para abrir", paisaje: "pradera",
      casa: { x: 640, y: 760, dir: 1 }, meta: { x: 1460, y: 760 },
      terreno: [roca(0, 1600, 760), roca(200, 420, 600, 680)],
      elementos: [{ tipo: "boton", id: "b1", x: 300, y: 600, abre: "p1" }, { tipo: "puerta", id: "p1", x: 1100, y: 760, alto: 170 }],
      tinis: 6, objetivo: 4, piezas: { escalera: 1, trampolin: 1, barrera: 1 },
      bayas: [{ x: 250, y: 572 }, { x: 848, y: 556 }, { x: 1280, y: 732 }],
      prevision: 25,
      decoracion: [{ tipo: "flor", x: 520, y: 760 }, { tipo: "arbol", x: 900, y: 760 }, { tipo: "flor", x: 1350, y: 760 }],
      soluciones: [[p("escalera", 440, 760), p("trampolin", 800, 760, "arriba")], [p("escalera", 440, 760)]],
    },
    {
      // Los rosas van a la casa rosa y los azules a la azul, y se cruzan: las piezas sirven a los dos.
      id: "colores", nombre: "Cada uno a su casa", pista: "Cada color a su casa", paisaje: "tarde",
      casas: [{ x: 100, y: 700, dir: 1, color: "rosa" }, { x: 1500, y: 620, dir: -1, color: "azul" }],
      metas: [{ x: 1340, y: 620, color: "rosa" }, { x: 300, y: 700, color: "azul" }],
      terreno: [roca(0, 600, 700), roca(800, 1100, 700), roca(1100, 1600, 620)],
      agua: 930, tinis: 8, objetivo: 6, piezas: { puente: 1, rampa: 1, trampolin: 1, flecha: 1 },
      bayas: [{ x: 700, y: 672 }, { x: 1020, y: 640 }, { x: 566, y: 496 }],
      prevision: 15,
      decoracion: [{ tipo: "flor", x: 450, y: 700 }, { tipo: "seta", x: 900, y: 700 }, { tipo: "arbusto", x: 1230, y: 620 }],
      soluciones: [[p("puente", 700, 700), p("rampa", 1020, 700, "der"), p("trampolin", 520, 700, "arriba")], [p("puente", 700, 700), p("rampa", 1020, 700, "der")]],
    },
    {
      // La puerta del centro corta el paso a los dos colores. El botón, en la repisa de los azules.
      id: "puertas-colores", nombre: "Abre paso", pista: "Unos abren la puerta a otros", paisaje: "noche",
      casas: [{ x: 100, y: 720, dir: 1, color: "rosa" }, { x: 1520, y: 720, dir: -1, color: "azul" }],
      metas: [{ x: 1190, y: 720, color: "rosa" }, { x: 260, y: 720, color: "azul" }],
      terreno: [roca(0, 900, 720), roca(1100, 1600, 720), roca(1300, 1480, 560, 640)],
      elementos: [{ tipo: "boton", id: "b1", x: 1400, y: 560, abre: "p1" }, { tipo: "puerta", id: "p1", x: 640, y: 720, alto: 170 }],
      agua: 930, tinis: 8, objetivo: 6, piezas: { escalera: 1, puente: 1, barrera: 1, colchon: 1 },
      bayas: [{ x: 1340, y: 532 }, { x: 1000, y: 692 }, { x: 450, y: 692 }],
      prevision: 12,
      decoracion: [{ tipo: "flor", x: 480, y: 720 }, { tipo: "seta", x: 1000, y: 720 }],
      soluciones: [[p("escalera", 1502, 720), p("puente", 1000, 720)]],
    },
    {
      // Tres obstáculos y tres piezas: cada una vale para más de uno, pero solo hay una de cada.
      id: "charcos", nombre: "Charcos y erizos", pista: "No les gusta mojarse", paisaje: "pradera",
      casa: { x: 110, y: 760, dir: 1 }, meta: { x: 1480, y: 760 },
      terreno: [roca(0, 1600, 760)],
      elementos: [{ tipo: "charco", x1: 400, x2: 520, y: 760 }, { tipo: "erizo", x: 900, y: 760 }, { tipo: "charco", x1: 1150, x2: 1250, y: 760 }],
      tinis: 6, objetivo: 4, piezas: { puente: 1, rampa: 1, trampolin: 1 },
      bayas: [{ x: 460, y: 732 }, { x: 905, y: 688 }, { x: 1126, y: 556 }],
      prevision: 15,
      decoracion: [{ tipo: "flor", x: 250, y: 760 }, { tipo: "arbol", x: 680, y: 760 }, { tipo: "flor", x: 1350, y: 760 }],
      soluciones: [[p("puente", 460, 760), p("rampa", 820, 760, "der"), p("trampolin", 1080, 760, "arriba")],
        [p("trampolin", 340, 760, "arriba"), p("rampa", 820, 760, "der"), p("puente", 1200, 760)]],
    },
    {
      // La cinta va en contra y los devuelve atrás. Su botón está en la repisa: al pisarlo, cambia de sentido.
      id: "cinta", nombre: "La cinta", pista: "¿Y si la cinta cambia de sentido?", paisaje: "montaña",
      casa: { x: 110, y: 700, dir: 1 }, meta: { x: 1530, y: 700 },
      terreno: [roca(0, 500, 700), roca(260, 460, 540, 620), roca(500, 1100, 720), roca(1250, 1600, 700)],
      elementos: [
        { tipo: "cinta", id: "c1", x1: 500, x2: 1100, y: 700, velocidad: -150 },
        { tipo: "boton", id: "b1", x: 370, y: 540, abre: "c1" },
        { tipo: "charco", x1: 1370, x2: 1450, y: 700 },
      ],
      agua: 930, tinis: 6, objetivo: 4, piezas: { escalera: 1, puente: 1, trampolin: 1, barrera: 1 },
      bayas: [{ x: 330, y: 512 }, { x: 1175, y: 672 }, { x: 1386, y: 496 }],
      prevision: 12,
      decoracion: [{ tipo: "seta", x: 60, y: 700 }, { tipo: "flor", x: 1500, y: 700 }],
      soluciones: [[p("escalera", 240, 700), p("puente", 1175, 700), p("trampolin", 1340, 700, "arriba")]],
    },
    {
      // El globo sube 260: desde el suelo no llega. Primero hay que subir al escalón (rampa o
      // escalera) y poner allí los globos, pegados a la pared.
      id: "globos", nombre: "Globos", pista: "¡Arriba con los globos!", paisaje: "pradera",
      casa: { x: 100, y: 800, dir: 1 }, meta: { x: 1460, y: 480 },
      terreno: [roca(0, 700, 800), roca(700, 820, 720), roca(820, 1600, 480)],
      tinis: 6, objetivo: 4, piezas: { globo: 1, rampa: 1, escalera: 1, trampolin: 1 },
      bayas: [{ x: 300, y: 772 }, { x: 790, y: 560 }, { x: 1086, y: 276 }],
      prevision: 15,
      decoracion: [{ tipo: "flor", x: 420, y: 800 }, { tipo: "arbol", x: 1100, y: 480 }, { tipo: "flor", x: 1300, y: 480 }],
      soluciones: [[p("rampa", 620, 800, "der"), p("globo", 780, 720), p("trampolin", 1040, 480, "arriba")],
        [p("escalera", 678, 800), p("globo", 780, 720)]],
    },
  ];

  return niveles;
});
