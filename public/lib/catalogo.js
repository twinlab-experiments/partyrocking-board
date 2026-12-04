// Catálogo de piezas físicas que la mesa sabe reconocer.
//
// Cada pieza tiene en la base tres patas conductoras que forman un triángulo
// escaleno (tres lados distintos). La pantalla ve tres toques a la vez:
//   - el TAMAÑO del triángulo (sus tres lados, en mm) dice QUÉ pieza es;
//   - su FORMA, al no ser simétrico, dice hacia DÓNDE mira (el frente es la
//     pata opuesta al lado más corto).
//
// Reglas para añadir una pieza (las comprueba MesaPiezas.validarCatalogo en npm test):
//   - lados entre 15 y 45 mm (más cerca de ~12 mm la pantalla junta dos toques en uno);
//   - cada lado al menos 3 mm distinto de los otros dos (si no, no se sabe el frente);
//   - con cualquier otra pieza, algún lado debe diferir al menos 2 × tolerancia (4 mm),
//     o se confundirían.
//
// Funciona en el navegador (window.MesaCatalogo) y en Node (require).
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica();
  else raiz.MesaCatalogo = fabrica();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  return [
    { id: "ficha-roja",     nombre: "Ficha roja",     color: "#ef4444", lados: [16, 22, 28] },
    { id: "ficha-azul",     nombre: "Ficha azul",     color: "#3b82f6", lados: [16, 27, 34] },
    { id: "ficha-verde",    nombre: "Ficha verde",    color: "#22c55e", lados: [21, 26, 36] },
    { id: "ficha-amarilla", nombre: "Ficha amarilla", color: "#eab308", lados: [21, 31, 40] },
    { id: "comodin",        nombre: "Comodín",        color: "#a855f7", lados: [26, 32, 44] },
    // Naves de Starship Arena (evolución a tres patas, por validar con piezas reales): el tipo dice
    // la clase de nave y el triángulo, su orientación completa.
    { id: "nave-interceptor", nombre: "Interceptor",  color: "#39d6ff", lados: [17, 30, 42] },
    { id: "nave-tanque",      nombre: "Tanque espacial", color: "#ffad54", lados: [24, 36, 45] },
  ];
});
