// Tiny Chefs: los locales (datos). Cada nivel pasa en un local, y el escenario cambia al subir de
// nivel: cocina casera → hamburguesería → pizzería → braserí, y al final el restaurante completo.
//
// Cada local dice qué estación va en cada casilla de la cocina (config.js: G1 y G2 grandes, N1…N4
// normales; null = una decoración del local) y cómo se ve (`tema`: colores del suelo, la pared, el
// comedor y la despensa; el dibujo por código y los sprites de assets/ los usan).
//
//   TCLocales.LOCALES[id]
//   TCLocales.de(nivel)                  → el local de un nivel (el restaurante si no dice nada)
//   TCLocales.zonas(C, id)               → las zonas del escenario con las estaciones de ese local
//   TCLocales.estaciones(id)             → las estaciones que tiene (con las fijas)
//   TCLocales.para(estaciones)           → el primer local donde caben esas estaciones (o null)
//   TCLocales.validar(C)                 → errores en los datos (las pruebas lo comprueban)
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica();
  else raiz.TCLocales = fabrica();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const FIJAS = ["fregadero", "encimera", "emplatado", "papelera"];

  const LOCALES = {
    casera: {
      nombre: "Cocina casera", icono: "🏠",
      distribucion: { G1: "tostadora", G2: null, N1: "tabla", N2: "bol", N3: "sarten", N4: "olla" },
      decor: { G2: "alacena" },
      tema: {
        suelo: ["#eef3f6", "#d9e6ee"], pared: ["#f7f4ee", "#e8eef2"], liston: "#7fa7c9", toldo: ["#5b8fc4", "#ffffff"],
        comedor: ["#e9c49a", "#dcb183"], mesa: ["#f3f1ea", "#c9d6e2"], despensa: ["#e2b98a", "#b98a58"], acento: "#5b8fc4",
      },
    },
    hamburgueseria: {
      nombre: "Hamburguesería", icono: "🍔",
      distribucion: { G1: "freidora", G2: "parrilla", N1: "tabla", N2: "batidora", N3: null, N4: null },
      decor: { N3: "refrescos", N4: "barra" },
      tema: {
        suelo: ["#f6f6f6", "#c9ced6"], pared: ["#fbe9e4", "#f2d2ca"], liston: "#d93a3a", toldo: ["#d93a3a", "#ffffff"],
        comedor: ["#f4f1ee", "#d9d2cc"], mesa: ["#e04848", "#b52f2f"], despensa: ["#c7ccd2", "#8f979f"], acento: "#d93a3a",
      },
    },
    pizzeria: {
      nombre: "Pizzería", icono: "🍕",
      distribucion: { G1: "horno", G2: "amasar", N1: "tabla", N2: "bol", N3: "sarten", N4: "olla" },
      decor: {},
      tema: {
        suelo: ["#e7b48c", "#d79e74"], pared: ["#e9cfb4", "#d9b48f"], liston: "#9c5a32", toldo: ["#3f9a4a", "#ffffff", "#d9443a"],
        comedor: ["#c88a55", "#b97a46"], mesa: ["#f5efe4", "#d9443a"], despensa: ["#c98a52", "#8e5a2e"], acento: "#3f9a4a",
      },
    },
    braseria: {
      nombre: "Braserí", icono: "🔥",
      distribucion: { G1: "brasa", G2: null, N1: "tabla", N2: "bol", N3: "sarten", N4: "olla" },
      decor: { G2: "lenera" },
      tema: {
        suelo: ["#8d8a86", "#7a7773"], pared: ["#b9a58e", "#a08b74"], liston: "#5a3a24", toldo: ["#6b3a22", "#c99a5a"],
        comedor: ["#8a5a36", "#7a4c2c"], mesa: ["#9a6a40", "#6e4526"], despensa: ["#8a5a36", "#5a3a24"], acento: "#c9662f",
      },
    },
    restaurante: {
      nombre: "Restaurante", icono: "🍽️",
      distribucion: { G1: "horno", G2: "parrilla", N1: "tabla", N2: "bol", N3: "sarten", N4: "olla" },
      decor: {},
      tema: null,     // el de siempre (los colores y sprites originales)
    },
  };

  const de = (nivel) => (nivel && LOCALES[nivel.local] ? nivel.local : "restaurante");

  function estaciones(id) {
    const L = LOCALES[id] || LOCALES.restaurante;
    return [...Object.values(L.distribucion).filter(Boolean), ...FIJAS];
  }

  function zonas(C, id) {
    const L = LOCALES[id] || LOCALES.restaurante;
    const decor = Object.entries(L.decor || {}).map(([c, d]) => ({ id: d, casilla: c, ...C.zonas.casillas[c] }));
    return { ...C.zonas, estaciones: C.colocar(L.distribucion), decor, local: id in LOCALES ? id : "restaurante" };
  }

  // (en el orden de LOCALES, con el restaurante, que lo tiene casi todo, el primero)
  function para(lista) {
    const orden = ["restaurante", ...Object.keys(LOCALES).filter((k) => k !== "restaurante")];
    return orden.find((id) => lista.every((e) => estaciones(id).includes(e))) || null;
  }

  function validar(C) {
    const errores = [];
    for (const [id, L] of Object.entries(LOCALES)) {
      for (const [c, est] of Object.entries(L.distribucion)) {
        if (!C.casillas[c]) { errores.push(`${id}: no hay casilla ${c}`); continue; }
        if (!est) { if (!(L.decor || {})[c]) errores.push(`${id}: la casilla ${c} no tiene ni estación ni decoración`); continue; }
        if (!C.estaciones[est] || !C.formas[est]) errores.push(`${id}: no existe la estación ${est}`);
        else if (C.formas[est].clase !== C.casillas[c].clase) errores.push(`${id}: ${est} (${C.formas[est].clase}) no cabe en ${c} (${C.casillas[c].clase})`);
      }
      if (Object.keys(L.distribucion).length !== Object.keys(C.casillas).length) errores.push(`${id}: faltan casillas`);
    }
    return errores;
  }

  return { LOCALES, FIJAS, de, estaciones, zonas, para, validar };
});
