// Paper Ball Physics: niveles del modo duelo (datos, sin lógica).
//
// En el duelo, la pantalla se parte en dos: cada jugador tiene su mitad, orientada hacia su
// lado de la mesa, con el mismo nivel. Gana la ronda quien mete antes la bola.
// Por eso estos niveles son bajos: mundo de 1920 × 540 (PBNivelesDuelo.mundo). La franja de
// arriba (y < 90) queda libre para los botones de cada jugador, que van junto a la raya del
// centro de la mesa.
//
// El formato es el mismo que el de niveles.js, y npm test los comprueba igual.
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica(require("./geometria.js"));
  else raiz.PBNivelesDuelo = fabrica(raiz.PBGeometria);
})(typeof self !== "undefined" ? self : this, function (G) {
  "use strict";

  const P = (lista) => lista.map(([x, y]) => ({ x, y }));
  const linea = (a, b, n = 12) => Array.from({ length: n + 1 }, (_, i) => ({ x: a[0] + ((b[0] - a[0]) * i) / n, y: a[1] + ((b[1] - a[1]) * i) / n }));
  const caja = (x, y, w, h) => { const r = G.rect(x, y, w, h); return r.concat([r[0]]).flatMap((p, i, ps) => (i ? linea([ps[i - 1].x, ps[i - 1].y], [p.x, p.y], 4).slice(1) : [p])); };
  const circulo = (x, y, r, n = 20) => Array.from({ length: n + 1 }, (_, i) => ({ x: x + r * Math.cos((i / n) * 2 * Math.PI), y: y + r * Math.sin((i / n) * 2 * Math.PI) }));

  const niveles = [
    {
      id: "duelo-puente", nombre: "Puente rápido", pista: "¡Un puente!", color: "#fbf3df", mundo: 0,
      bola: { x: 80, y: 157 }, papelera: { x: 1340, y: 540 },
      solidos: [
        { puntos: P([[0, 170], [480, 300], [480, 540], [0, 540]]), color: "#a8d5a2" },
        { puntos: P([[760, 290], [1230, 320], [1230, 540], [760, 540]]), color: "#a8d5a2" },
        { puntos: P([[1560, 200], [1920, 200], [1920, 540], [1560, 540]]), color: "#d9c4a0" },
      ],
      decoracion: [{ tipo: "sol", x: 1750, y: 130, r: 40 }, { tipo: "hierba", x: 900, y: 298 }],
      soluciones: [[linea([460, 280], [790, 280])], [linea([400, 262], [820, 285])]],
    },
    {
      id: "duelo-clavalo", nombre: "En el aire", pista: "¡Clávalo!", color: "#1f2a44", mundo: 2,
      bola: { x: 70, y: 117 }, papelera: { x: 1350, y: 500 },
      solidos: [
        { puntos: P([[0, 130], [460, 280], [460, 350], [0, 350]]), color: "#3d5a80" },
        { puntos: P([[1210, 500], [1490, 500], [1470, 535], [1230, 535]]), color: "#e3e8f0", estilo: "nube" },
      ],
      decoracion: [{ tipo: "luna", x: 1700, y: 190, r: 45 }, { tipo: "estrellas", x: 960, y: 320, w: 1800, h: 380, n: 22 }],
      soluciones: [
        [linea([450, 268], [1210, 292]), { chincheta: { x: 500, y: 270 } }, { chincheta: { x: 1170, y: 291 } }],
        [linea([400, 245], [1200, 285]), { chincheta: { x: 1160, y: 283 } }],
      ],
    },
    {
      id: "duelo-empujon", nombre: "Empujón", pista: "¡Empújala!", color: "#eef4fb", mundo: 0,
      bola: { x: 620, y: 271 }, papelera: { x: 900, y: 540 },
      solidos: [
        { puntos: P([[0, 100], [320, 300], [760, 300], [760, 360], [0, 360]]), color: "#b9d4ef" },
        { puntos: P([[1060, 230], [1920, 230], [1920, 540], [1060, 540]]), color: "#d6c7ea" },
      ],
      decoracion: [{ tipo: "nube", x: 1450, y: 140, s: 0.8 }],
      soluciones: [[circulo(90, 100, 30)], [circulo(160, 110, 36)]],
    },
    {
      id: "duelo-trampolin", nombre: "¡Boing!", pista: "Al trampolín", color: "#f4f8fb", mundo: 1,
      bola: { x: 80, y: 157 }, papelera: { x: 1420, y: 540 },
      solidos: [
        { puntos: P([[0, 170], [450, 320], [450, 540], [0, 540]]), color: "#a8d5a2" },
        { puntos: P([[650, 380], [1200, 380], [1200, 540], [650, 540]]), color: "#a8d5a2" },
        { puntos: P([[1200, 270], [1260, 270], [1260, 540], [1200, 540]]), color: "#d6a99a" },
        { puntos: P([[1560, 100], [1920, 100], [1920, 540], [1560, 540]]), color: "#d6a99a" },
      ],
      elementos: [{ tipo: "muelle", x: 880, y: 380, ancho: 140, fuerza: 13 }],
      soluciones: [[linea([430, 305], [690, 372])], [linea([350, 275], [720, 372])]],
    },
    {
      id: "duelo-boton", nombre: "La puerta", pista: "Pulsa el botón", color: "#f6f4fb", mundo: 1,
      bola: { x: 70, y: 117 }, papelera: { x: 1400, y: 540 },
      solidos: [
        { puntos: P([[0, 130], [450, 290], [1230, 305], [1230, 540], [0, 540]]), color: "#b9d4ef" },
        { puntos: P([[560, 190], [760, 190], [760, 215], [560, 215]]), color: "#d9c4a0" },
        { puntos: P([[1560, 200], [1920, 200], [1920, 540], [1560, 540]]), color: "#d6c7ea" },
      ],
      elementos: [
        { tipo: "boton", x: 660, y: 190, ancho: 110, activa: "puerta" },
        { tipo: "compuerta", id: "puerta", puntos: P([[960, 110], [995, 110], [995, 302], [960, 302]]), mueve: { x: 0, y: 240 } },
      ],
      soluciones: [[caja(660, 120, 70, 70)], [circulo(660, 130, 35)]],
    },
  ];
  niveles.mundo = { ancho: 1920, alto: 540 };
  niveles.mundos = [
    { nombre: "El cuaderno", icono: "📓", papel: "cuaderno" },
    { nombre: "Las máquinas", icono: "⚙️", papel: "cuadricula" },
    { nombre: "La noche", icono: "🌙", papel: "noche" },
  ];
  return niveles;
});
