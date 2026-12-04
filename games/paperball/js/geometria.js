// Paper Ball Physics: la geometría de los trazos es una pieza común (public/lib/geometria.js,
// MesaGeometria). Este fichero la deja con su nombre de siempre (PBGeometria) para Node.
(function (raiz) {
  if (typeof module === "object" && module.exports) module.exports = require("../../../public/lib/geometria.js");
  else raiz.PBGeometria = raiz.MesaGeometria;
})(typeof self !== "undefined" ? self : this);
