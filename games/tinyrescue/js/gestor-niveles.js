// Tiny Rescue: gestor de niveles. Es el de la plataforma (public/lib/gestor-niveles.js) con la
// clave de Tiny Rescue. Los niveles hechos con el editor (nivel.mio) van después de los de la
// aventura: siempre están abiertos y no cuentan para saber por dónde se empieza.
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica(require("../../../public/lib/gestor-niveles.js"));
  else raiz.TRGestorNiveles = fabrica(raiz.MesaGestorNiveles);
})(typeof self !== "undefined" ? self : this, function (Base) {
  "use strict";
  return class GestorNiveles extends Base {
    constructor(niveles, almacen) { super(niveles, almacen, "tinyrescue.progreso"); }
  };
});
