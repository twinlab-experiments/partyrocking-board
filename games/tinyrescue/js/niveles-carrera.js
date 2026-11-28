// Tiny Rescue: niveles de la carrera para dos (modo carrera, carrera.html). Datos, sin lógica.
//
// La pantalla se parte en dos mitades, una para cada lado de la mesa, así que el mundo es más
// bajo: 1600 × 560 (y hacia abajo), sin franja para la barra (los marcadores van en el panel).
// Los dos jugadores tienen el mismo nivel y las mismas piezas; gana la ronda quien lleva antes
// `objetivo` tinis a casa. Mismo formato que niveles.js, sin bayas ni tutorial (es una carrera).
// El suelo va en múltiplos de 20 (la rejilla), para que las piezas encajen justo encima.
// Unos son versiones bajas de niveles de la campaña y otros, propios de la carrera (con globos,
// colchón, portales y ventilador). Todos tienen pocos tinis, para que las rondas sean cortas, y
// a veces una pieza de más para despistar.
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica();
  else raiz.TRNivelesCarrera = fabrica();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const ALTO = 560;
  const roca = (x1, x2, arriba, abajo = ALTO) => ({ x: x1, y: arriba, w: x2 - x1, h: abajo - arriba });
  const p = (tipo, x, y, orient) => ({ tipo, x, y, orient });

  const mundo = { ancho: 1600, alto: ALTO, rejilla: 20, franjaUI: 0 };

  const niveles = [
    {
      id: "c-puentecito", nombre: "El pequeño puente", paisaje: "pradera",
      casa: { x: 110, y: 440, dir: 1 }, meta: { x: 1450, y: 440 },
      terreno: [roca(0, 640, 440), roca(840, 1600, 440)],
      agua: 530, tinis: 4, objetivo: 3, piezas: { puente: 1, trampolin: 1 },
      decoracion: [{ tipo: "flor", x: 300, y: 440 }, { tipo: "arbusto", x: 560, y: 440 }, { tipo: "flor", x: 1000, y: 440 }, { tipo: "arbol", x: 1250, y: 440 }, { tipo: "flor", x: 1560, y: 440 }],
      soluciones: [[p("puente", 740, 440)]],
    },
    {
      id: "c-cuesta", nombre: "Cuesta arriba", paisaje: "pradera",
      casa: { x: 110, y: 460, dir: 1 }, meta: { x: 1460, y: 380 },
      terreno: [roca(0, 900, 460), roca(900, 1600, 380)],
      tinis: 4, objetivo: 3, piezas: { rampa: 1, barrera: 1 },
      decoracion: [{ tipo: "arbol", x: 300, y: 460 }, { tipo: "flor", x: 640, y: 460 }, { tipo: "seta", x: 1100, y: 380 }, { tipo: "flor", x: 1300, y: 380 }],
      soluciones: [[p("rampa", 820, 460, "der")]],
    },
    {
      id: "c-salto", nombre: "Salto divertido", paisaje: "pradera",
      casa: { x: 110, y: 460, dir: 1 }, meta: { x: 1450, y: 380 },
      terreno: [roca(0, 720, 460), roca(980, 1600, 380)],
      agua: 530, tinis: 4, objetivo: 3, piezas: { trampolin: 1, puente: 1 },
      decoracion: [{ tipo: "flor", x: 300, y: 460 }, { tipo: "arbusto", x: 1150, y: 380 }, { tipo: "flor", x: 1340, y: 380 }],
      soluciones: [[p("trampolin", 640, 460, "der")], [p("trampolin", 600, 460, "der")]],
    },
    {
      // Propio: el escalón de bajada mide 280 y marea. Un colchón abajo, o una rampa contra la pared
      // para que la caída sea más corta. La barrera despista.
      id: "c-caida", nombre: "Caída suave", paisaje: "montaña",
      casa: { x: 110, y: 200, dir: 1 }, meta: { x: 1440, y: 480 },
      terreno: [roca(0, 600, 200), roca(600, 1600, 480)],
      tinis: 4, objetivo: 3, piezas: { colchon: 1, rampa: 1, barrera: 1 },
      decoracion: [{ tipo: "arbol", x: 330, y: 200 }, { tipo: "flor", x: 520, y: 200 }, { tipo: "roca", x: 1000, y: 480 }, { tipo: "flor", x: 1250, y: 480 }],
      soluciones: [[p("colchon", 660, 480)], [p("rampa", 680, 480, "izq")], [p("rampa", 700, 480, "izq")]],
    },
    {
      id: "c-media-vuelta", nombre: "Media vuelta", paisaje: "tarde",
      casa: { x: 800, y: 460, dir: 1 }, meta: { x: 330, y: 460 },
      terreno: [roca(200, 1300, 460)],
      agua: 530, tinis: 4, objetivo: 3, piezas: { barrera: 1, flecha: 1 },
      decoracion: [{ tipo: "flor", x: 470, y: 460 }, { tipo: "arbusto", x: 900, y: 460 }],
      soluciones: [[p("barrera", 1280, 460)], [p("flecha", 1280, 460, "izq")], [p("barrera", 1100, 460)]],
    },
    {
      // Propio: el muro mide 180. La rampa (80) no llega; el globo (sube 260) sí, pegado al muro:
      // si se pone lejos, lo sueltan en el aire y caen demasiado.
      id: "c-globos", nombre: "Globos al viento", paisaje: "tarde",
      casa: { x: 110, y: 480, dir: 1 }, meta: { x: 1440, y: 300 },
      terreno: [roca(0, 960, 480), roca(960, 1600, 300)],
      tinis: 4, objetivo: 3, piezas: { globo: 1, rampa: 1 },
      decoracion: [{ tipo: "flor", x: 300, y: 480 }, { tipo: "arbusto", x: 600, y: 480 }, { tipo: "seta", x: 1150, y: 300 }, { tipo: "flor", x: 1560, y: 300 }],
      soluciones: [[p("globo", 880, 480)]],
    },
    {
      id: "c-charcos", nombre: "Charcos y erizos", paisaje: "pradera",
      casa: { x: 110, y: 460, dir: 1 }, meta: { x: 1480, y: 460 },
      terreno: [roca(0, 1600, 460)],
      elementos: [{ tipo: "charco", x1: 400, x2: 520, y: 460 }, { tipo: "erizo", x: 900, y: 460 }, { tipo: "charco", x1: 1150, x2: 1250, y: 460 }],
      tinis: 4, objetivo: 3, piezas: { puente: 1, rampa: 1, trampolin: 1 },
      decoracion: [{ tipo: "flor", x: 250, y: 460 }, { tipo: "arbol", x: 680, y: 460 }, { tipo: "flor", x: 1350, y: 460 }],
      soluciones: [[p("puente", 460, 460), p("rampa", 820, 460, "der"), p("trampolin", 1080, 460, "arriba")], [p("trampolin", 340, 460, "arriba"), p("rampa", 820, 460, "der"), p("puente", 1200, 460)]],
    },
    {
      // Propio: un muro altísimo en medio. Los portales llevan al otro lado (cuanto más lejos el
      // segundo, antes llegan). La barrera despista.
      id: "c-portales", nombre: "Atajo mágico", paisaje: "noche",
      casa: { x: 110, y: 460, dir: 1 }, meta: { x: 1460, y: 460 },
      terreno: [roca(0, 1600, 460), roca(760, 840, 120)],
      tinis: 4, objetivo: 3, piezas: { portal: 2, barrera: 1 },
      decoracion: [{ tipo: "seta", x: 320, y: 460 }, { tipo: "arbusto", x: 620, y: 460 }, { tipo: "flor", x: 1000, y: 460 }, { tipo: "seta", x: 1280, y: 460 }],
      soluciones: [[p("portal", 500, 460), p("portal", 1100, 460)], [p("portal", 700, 460), p("portal", 900, 460)]],
    },
    {
      id: "c-boton", nombre: "El botón", paisaje: "pradera",
      casa: { x: 640, y: 460, dir: 1 }, meta: { x: 1460, y: 460 },
      terreno: [roca(0, 1600, 460), roca(200, 420, 300, 380)],
      elementos: [{ tipo: "boton", id: "b1", x: 300, y: 300, abre: "p1" }, { tipo: "puerta", id: "p1", x: 1100, y: 460, alto: 170 }],
      tinis: 4, objetivo: 3, piezas: { escalera: 1, trampolin: 1, barrera: 1 },
      decoracion: [{ tipo: "flor", x: 520, y: 460 }, { tipo: "arbol", x: 900, y: 460 }, { tipo: "flor", x: 1350, y: 460 }],
      soluciones: [[p("escalera", 440, 460), p("trampolin", 800, 460, "arriba")], [p("escalera", 440, 460)]],
    },
    {
      // Propio: la repisa de la meta está a 260. La escalera (160) no llega; el ventilador hacia
      // arriba, al pie del muro, sí.
      id: "c-ventolera", nombre: "Ventolera", paisaje: "pradera",
      casa: { x: 110, y: 480, dir: 1 }, meta: { x: 1460, y: 220 },
      terreno: [roca(0, 1000, 480), roca(1000, 1600, 220)],
      tinis: 4, objetivo: 3, piezas: { ventilador: 1, escalera: 1 },
      decoracion: [{ tipo: "arbol", x: 330, y: 480 }, { tipo: "flor", x: 700, y: 480 }, { tipo: "flor", x: 1200, y: 220 }, { tipo: "arbusto", x: 1300, y: 220 }],
      soluciones: [[p("ventilador", 920, 480, "arriba")], [p("ventilador", 940, 480, "arriba")]],
    },
    {
      id: "c-cinta", nombre: "La cinta", paisaje: "montaña",
      casa: { x: 110, y: 440, dir: 1 }, meta: { x: 1530, y: 440 },
      terreno: [roca(0, 500, 440), roca(260, 460, 280, 360), roca(500, 1100, 460), roca(1250, 1600, 440)],
      elementos: [{ tipo: "cinta", id: "c1", x1: 500, x2: 1100, y: 440, velocidad: -150 }, { tipo: "boton", id: "b1", x: 370, y: 280, abre: "c1" }, { tipo: "charco", x1: 1370, x2: 1450, y: 440 }],
      agua: 530, tinis: 4, objetivo: 3, piezas: { escalera: 1, puente: 1, trampolin: 1, barrera: 1 },
      decoracion: [{ tipo: "seta", x: 60, y: 440 }, { tipo: "flor", x: 1500, y: 440 }],
      soluciones: [[p("escalera", 240, 440), p("puente", 1175, 440), p("trampolin", 1340, 440, "arriba")]],
    },
  ];

  return { mundo, niveles };
});
