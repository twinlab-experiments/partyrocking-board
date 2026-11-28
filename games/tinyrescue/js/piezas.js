// Tiny Rescue: catálogo de piezas (Piece Registry). Datos y formas, sin DOM.
//
// Cada pieza colocada es {id, tipo, x, y, orient}: (x, y) es el CENTRO DE SU BASE (la línea
// donde se apoya) en coordenadas del mundo, y `orient` una de sus orientaciones.
//
// Cada tipo del catálogo define:
//   tipo, nombre, ancho, alto       tamaño (para dibujarla, cogerla y comprobar solapes);
//                                   arriba/abajo si su caja no va de la base hacia arriba
//   orientaciones                   las que admite; la primera es la de salida
//   forma(p)                        sus colisiones y zonas en el mundo:
//     superficies [{x1, y1, x2, y2, clase}]  por donde se anda (de un solo sentido: se pisan desde arriba)
//     paredes     [{x, y, w, h}]             lo que no se puede atravesar (hace dar la vuelta)
//     zonas       [{clase, x, y, w, h, …}]   zonas de efecto (escalera, viento, flecha, portal)
//     libres      [{x, y}]                   puntos que deben quedar fuera de la roca para poder colocarla
//
// Para añadir una pieza: añade su entrada aquí, su comportamiento en criaturas.js (si usa una
// zona o una clase de superficie nueva) y su dibujo en render-piezas.js.
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica();
  else raiz.TRPiezas = fabrica();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const rect = (x, y, w, h) => ({ x, y, w, h });
  const espejo = (o) => (o === "izq" ? -1 : 1);

  const CATALOGO = [
    {
      tipo: "puente", nombre: "Puente", ancho: 240, alto: 34, arriba: 16, abajo: 22, orientaciones: ["recto"],
      descripcion: "Para cruzar huecos.",
      forma: (p) => ({
        superficies: [{ x1: p.x - 120, y1: p.y, x2: p.x + 120, y2: p.y, clase: "puente" }],
        paredes: [], zonas: [],
        libres: [-90, -45, 0, 45, 90].map((dx) => ({ x: p.x + dx, y: p.y - 8 })),
      }),
    },
    {
      tipo: "rampa", nombre: "Rampa", ancho: 160, alto: 80, orientaciones: ["der", "izq"],
      descripcion: "Para subir o bajar un escalón grande.",
      forma: (p) => {
        const s = espejo(p.orient);
        return {
          // "der": sube hacia la derecha
          superficies: [s > 0
            ? { x1: p.x - 80, y1: p.y, x2: p.x + 80, y2: p.y - 80, clase: "rampa" }
            : { x1: p.x - 80, y1: p.y - 80, x2: p.x + 80, y2: p.y, clase: "rampa" }],
          paredes: [s > 0 ? rect(p.x + 68, p.y - 78, 12, 78) : rect(p.x - 80, p.y - 78, 12, 78)],
          zonas: [],
          libres: [[-50, 6], [0, 14], [40, 30], [62, 60]].map(([dx, dy]) => ({ x: p.x + s * dx, y: p.y - dy })),
        };
      },
    },
    {
      tipo: "escalera", nombre: "Escalera", ancho: 44, alto: 160, orientaciones: ["recta"],
      descripcion: "Para subir o bajar en vertical.",
      forma: (p) => ({
        superficies: [{ x1: p.x - 22, y1: p.y - 160, x2: p.x + 22, y2: p.y - 160, clase: "peldano", escalera: p.id }],
        paredes: [],
        // La zona sube un poco por encima del último peldaño: así la "ve" quien llega por arriba.
        zonas: [{ clase: "escalera", id: p.id, x: p.x - 22, y: p.y - 200, w: 44, h: 200, cx: p.x, abajo: p.y, arriba: p.y - 160 }],
        libres: [20, 60, 100, 140].flatMap((dy) => [{ x: p.x - 14, y: p.y - dy }, { x: p.x + 14, y: p.y - dy }]),
      }),
    },
    {
      tipo: "barrera", nombre: "Barrera", ancho: 60, alto: 80, orientaciones: ["recta"],
      descripcion: "Los tinis se dan la vuelta.",
      forma: (p) => ({
        superficies: [{ x1: p.x - 17, y1: p.y - 80, x2: p.x + 17, y2: p.y - 80, clase: "suelo" }],
        paredes: [rect(p.x - 17, p.y - 80, 34, 80)],
        zonas: [],
        libres: [10, 40, 70].map((dy) => ({ x: p.x, y: p.y - dy })),
      }),
    },
    {
      tipo: "trampolin", nombre: "Trampolín", ancho: 90, alto: 30, orientaciones: ["arriba", "der", "izq"],
      descripcion: "Salto hacia arriba o en diagonal.",
      forma: (p) => ({
        superficies: [{ x1: p.x - 45, y1: p.y - 12, x2: p.x + 45, y2: p.y - 12, clase: "trampolin", orient: p.orient }],
        paredes: [], zonas: [],
        libres: [-30, 0, 30].map((dx) => ({ x: p.x + dx, y: p.y - 6 })),
      }),
    },
    {
      tipo: "ventilador", nombre: "Ventilador", ancho: 110, alto: 60, orientaciones: ["arriba", "der", "izq"],
      descripcion: "Su aire eleva (o empuja) a los tinis.",
      forma: (p) => {
        if (p.orient === "arriba") {
          return {
            superficies: [{ x1: p.x - 55, y1: p.y - 12, x2: p.x + 55, y2: p.y - 12, clase: "suelo" }],
            paredes: [],
            zonas: [{ clase: "viento", dir: "arriba", x: p.x - 60, y: p.y - 12 - 400, w: 120, h: 400 }],
            libres: [-40, 0, 40].map((dx) => ({ x: p.x + dx, y: p.y - 6 })),
          };
        }
        const s = espejo(p.orient);
        return {
          superficies: [{ x1: p.x - 30, y1: p.y - 60, x2: p.x + 30, y2: p.y - 60, clase: "suelo" }],
          paredes: [rect(p.x - 30, p.y - 60, 60, 60)],
          zonas: [{ clase: "viento", dir: p.orient, x: s > 0 ? p.x + 30 : p.x - 30 - 300, y: p.y - 80, w: 300, h: 80 }],
          libres: [[-20, 10], [20, 10], [0, 45]].map(([dx, dy]) => ({ x: p.x + dx, y: p.y - dy })),
        };
      },
    },
    {
      tipo: "flecha", nombre: "Flecha", ancho: 50, alto: 70, orientaciones: ["der", "izq"],
      descripcion: "Les dice hacia dónde andar.",
      forma: (p) => ({
        superficies: [], paredes: [],
        zonas: [{ clase: "flecha", id: p.id, dir: espejo(p.orient), x: p.x - 18, y: p.y - 60, w: 36, h: 60 }],
        libres: [{ x: p.x, y: p.y - 10 }, { x: p.x, y: p.y - 50 }],
      }),
    },
    {
      tipo: "colchon", nombre: "Colchón", ancho: 120, alto: 28, orientaciones: ["recto"],
      descripcion: "Para caer desde muy alto sin marearse.",
      forma: (p) => ({
        superficies: [{ x1: p.x - 60, y1: p.y - 12, x2: p.x + 60, y2: p.y - 12, clase: "colchon" }],
        paredes: [], zonas: [],
        libres: [-40, 0, 40].map((dx) => ({ x: p.x + dx, y: p.y - 6 })),
      }),
    },
    {
      tipo: "globo", nombre: "Globos", ancho: 56, alto: 110, orientaciones: ["recto"],
      descripcion: "Cada tini que pasa coge un globo y sube flotando un buen trecho.",
      forma: (p) => ({
        superficies: [], paredes: [],
        zonas: [{ clase: "globo", id: p.id, x: p.x - 22, y: p.y - 70, w: 44, h: 70 }],
        libres: [{ x: p.x, y: p.y - 10 }, { x: p.x, y: p.y - 60 }],
      }),
    },
    {
      tipo: "portal", nombre: "Portal", ancho: 60, alto: 84, orientaciones: ["recto"],
      descripcion: "Se colocan de dos en dos: lo que entra por uno sale por el otro.",
      forma: (p) => ({
        superficies: [], paredes: [],
        zonas: [{ clase: "portal", id: p.id, x: p.x - 22, y: p.y - 70, w: 44, h: 70, cx: p.x, pie: p.y }],
        libres: [{ x: p.x, y: p.y - 10 }, { x: p.x, y: p.y - 60 }],
      }),
    },
  ];

  const porTipo = new Map(CATALOGO.map((d) => [d.tipo, d]));

  return {
    catalogo: CATALOGO,
    tipo: (t) => porTipo.get(t),
    // Caja que ocupa una pieza (para cogerla y para que no se monten unas sobre otras).
    caja(p) {
      const d = porTipo.get(p.tipo);
      const arriba = d.arriba ?? d.alto, abajo = d.abajo || 0;
      return { x: p.x - d.ancho / 2, y: p.y - arriba, w: d.ancho, h: arriba + abajo };
    },
    siguienteOrientacion(p) {
      const os = porTipo.get(p.tipo).orientaciones;
      return os[(os.indexOf(p.orient) + 1) % os.length];
    },
  };
});
