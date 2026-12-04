// Starship Arena: las misiones del modo cooperativo (datos; sin DOM).
//
// Cada misión es una lista de oleadas. Cada oleada dice qué sale:
//   meteoritos: [grandes, medianos, pequeños]   (los grandes se parten en dos medianos, y estos en dos pequeños)
//   drones: n, dispara: si los drones disparan
//   intervalo: s entre una salida y la siguiente
//   energia: n recogibles sueltos · recarga: si aparece una estación de recarga · agujero: si aparece un agujero negro
// Una oleada se supera cuando ha salido todo y no queda nada. Se gana al superar la última con el
// núcleo entero; se pierde si el núcleo se queda sin energía.
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica();
  else raiz.SANiveles = fabrica();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  return [
    {
      id: "primer-vuelo", nombre: "Primer vuelo", icono: "☄️",
      pista: "Pon tu nave y muévela: dispara sola",
      oleadas: [
        { meteoritos: [0, 4, 4], intervalo: 2.0, energia: 2 },
        { meteoritos: [2, 3, 3], intervalo: 1.9, energia: 2, recarga: true },
      ],
    },
    {
      id: "lluvia", nombre: "Lluvia de meteoritos", icono: "🌠",
      pista: "Los grandes se parten en trozos",
      oleadas: [
        { meteoritos: [2, 3, 3], intervalo: 1.8, energia: 2 },
        { meteoritos: [3, 3, 4], intervalo: 1.6, energia: 2, recarga: true },
        { meteoritos: [4, 2, 6], intervalo: 1.4, energia: 3 },
      ],
    },
    {
      id: "drones", nombre: "Drones curiosos", icono: "🛸",
      pista: "Los drones te siguen: ¡esquívalos!",
      oleadas: [
        { meteoritos: [1, 2, 2], drones: 2, intervalo: 2.0, energia: 2 },
        { meteoritos: [2, 2, 2], drones: 3, intervalo: 1.8, energia: 2, recarga: true },
        { meteoritos: [2, 3, 3], drones: 4, intervalo: 1.6, energia: 3 },
      ],
    },
    {
      id: "agujero-negro", nombre: "El agujero negro", icono: "🌀",
      pista: "No te acerques al agujero negro",
      oleadas: [
        { meteoritos: [2, 3, 2], drones: 2, intervalo: 1.8, energia: 2, agujero: true },
        { meteoritos: [3, 2, 4], drones: 3, intervalo: 1.6, energia: 3, recarga: true },
        { meteoritos: [2, 4, 4], drones: 3, dispara: true, intervalo: 1.6, energia: 3, agujero: true },
      ],
    },
    {
      id: "gran-oleada", nombre: "La gran oleada", icono: "🚀",
      pista: "¡Proteged el núcleo juntos!",
      oleadas: [
        { meteoritos: [2, 3, 3], drones: 3, dispara: true, intervalo: 1.6, energia: 2 },
        { meteoritos: [3, 3, 3], drones: 3, dispara: true, intervalo: 1.5, energia: 3, recarga: true },
        { meteoritos: [3, 3, 4], drones: 4, dispara: true, intervalo: 1.4, energia: 3, agujero: true },
        { meteoritos: [4, 3, 4], drones: 5, dispara: true, intervalo: 1.3, energia: 4, recarga: true },
      ],
    },
  ];
});
