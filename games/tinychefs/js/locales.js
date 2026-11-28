// Tiny Chefs: los locales (datos). Cada nivel pasa en un local, y el escenario cambia al subir de
// nivel: cocina casera → hamburguesería → pizzería → braserí, y al final el restaurante completo.
//
// Cada local dice qué estación va en cada casilla de la cocina (config.js: G1 y G2 grandes, N1…N4
// normales; null = una decoración del local) y cómo se ve (`tema`: colores del suelo, la pared, el
// comedor y la despensa; el dibujo por código y los sprites de assets/ los usan).
//
// Desde la V2.3 un local puede tener su propia forma de cocina: `casillas` propias (rectángulos de
// cualquier tamaño en la zona de las seis de siempre), `formas` (dónde van los huecos de las
// estaciones que no van en una casilla de su clase) y `huecos` (cuántos tiene cada estación). El
// fregadero, la encimera, el emplatado y la papelera no se mueven nunca.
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
      // línea de plancha: la parrilla larga al fondo, la freidora alta a un lado
      casillas: { PL: { x: 344, y: 96, w: 628, h: 262, clase: "propia" }, FR: { x: 350, y: 406, w: 292, h: 452, clase: "propia" } },
      distribucion: { PL: "parrilla", FR: "freidora", N2: "tabla", N4: "batidora" },
      formas: { parrilla: { huecos: [[134, 150], [314, 150], [494, 150]] }, freidora: { huecos: [[146, 176], [146, 336]] } },
      huecos: { parrilla: 3 },
      decor: {},
      tema: {
        suelo: ["#f6f6f6", "#c9ced6"], pared: ["#fbe9e4", "#f2d2ca"], liston: "#d93a3a", toldo: ["#d93a3a", "#ffffff"],
        comedor: ["#f4f1ee", "#d9d2cc"], mesa: ["#e04848", "#b52f2f"], despensa: ["#c7ccd2", "#8f979f"], acento: "#d93a3a",
      },
    },
    pizzeria: {
      nombre: "Pizzería", icono: "🍕",
      // el horno grande al fondo, a lo ancho; debajo, tabla, bol, mesa de amasar y olla
      casillas: { HG: { x: 344, y: 96, w: 628, h: 262, clase: "propia" } },
      distribucion: { HG: "horno", N1: "tabla", N2: "bol", N3: "amasar", N4: "olla" },
      formas: { horno: { huecos: [[314, 202]] }, amasar: { huecos: [[146, 108]] } },
      decor: {},
      tema: {
        suelo: ["#e7b48c", "#d79e74"], pared: ["#e9cfb4", "#d9b48f"], liston: "#9c5a32", toldo: ["#3f9a4a", "#ffffff", "#d9443a"],
        comedor: ["#c88a55", "#b97a46"], mesa: ["#f5efe4", "#d9443a"], despensa: ["#c98a52", "#8e5a2e"], acento: "#3f9a4a",
      },
    },
    braseria: {
      nombre: "Braserí", icono: "🔥",
      // la brasa en el centro, a lo ancho; delante, tabla y olla; detrás, bol y la bodega
      casillas: {
        A: { x: 350, y: 96, w: 292, h: 206, clase: "normal" }, B: { x: 680, y: 96, w: 292, h: 206, clase: "normal" },
        BR: { x: 344, y: 336, w: 628, h: 290, clase: "propia" },
        C: { x: 350, y: 652, w: 292, h: 206, clase: "normal" }, D: { x: 680, y: 652, w: 292, h: 206, clase: "normal" },
      },
      distribucion: { A: "tabla", B: "olla", BR: "brasa", C: "bol", D: null },
      formas: { brasa: { huecos: [[134, 176], [314, 176], [494, 176]] } },
      huecos: { brasa: 3 },
      decor: { D: "lenera" },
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
    const local = id in LOCALES ? id : "restaurante", L = LOCALES[local];
    const casillas = { ...C.zonas.casillas, ...(L.casillas || {}) };
    const est = C.colocar(L.distribucion, L.casillas, L.formas);
    // las que no van en una casilla de su clase tienen su sprite a su medida
    for (const z of Object.values(est)) if (z.propia) z.sprite = `stations/${local}/${z.id}.png`;
    const decor = Object.entries(L.decor || {}).map(([c, d]) => ({ id: d, casilla: c, ...casillas[c] }));
    return { ...C.zonas, estaciones: est, decor, local };
  }

  const huecos = (id) => ({ ...((LOCALES[id] || {}).huecos || {}) });

  // (en el orden de LOCALES, con el restaurante, que lo tiene casi todo, el primero)
  function para(lista) {
    const orden = ["restaurante", ...Object.keys(LOCALES).filter((k) => k !== "restaurante")];
    return orden.find((id) => lista.every((e) => estaciones(id).includes(e))) || null;
  }

  // La zona de las casillas: entre la despensa y el fregadero, la encimera y el emplatado, y por
  // encima de la barra de utensilios.
  const AREA = { x: 330, y: 80, w: 652, h: 800 };
  const solapan = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  const dentro = (r, x, y) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;

  function validar(C) {
    const errores = [];
    for (const [id, L] of Object.entries(LOCALES)) {
      const casillas = { ...C.casillas, ...(L.casillas || {}) };
      for (const [c, est] of Object.entries(L.distribucion)) {
        const k = casillas[c];
        if (!k) { errores.push(`${id}: no hay casilla ${c}`); continue; }
        if (!est) { if (!(L.decor || {})[c]) errores.push(`${id}: la casilla ${c} no tiene ni estación ni decoración`); continue; }
        if (!C.estaciones[est] || !C.formas[est]) { errores.push(`${id}: no existe la estación ${est}`); continue; }
        if (C.formas[est].clase !== k.clase && !(L.formas || {})[est]) errores.push(`${id}: ${est} (${C.formas[est].clase}) no cabe en ${c} (${k.clase}) sin una forma propia`);
      }
      // cada casilla usada, dentro de la zona de la cocina y sin pisarse con otra ni con las fijas
      const usadas = Object.keys(L.distribucion).map((c) => ({ c, ...casillas[c] })).filter((k) => k.w);
      for (const k of usadas) {
        if (k.x < AREA.x || k.y < AREA.y || k.x + k.w > AREA.x + AREA.w || k.y + k.h > AREA.y + AREA.h) errores.push(`${id}: la casilla ${k.c} se sale de la cocina`);
        for (const o of usadas) if (o.c > k.c && solapan(k, o)) errores.push(`${id}: las casillas ${k.c} y ${o.c} se pisan`);
      }
      // los huecos, dentro de su estación, y tantos como la estación tiene
      const z = zonas(C, id).estaciones;
      for (const e of Object.values(L.distribucion).filter(Boolean)) {
        if (!z[e]) continue;
        for (const [x, y] of z[e].huecos) if (!dentro(z[e], x, y)) errores.push(`${id}: un hueco de ${e} cae fuera`);
        const n = (L.huecos || {})[e] ?? C.estaciones[e].huecos;
        if (n && z[e].huecos.length < n) errores.push(`${id}: ${e} tiene ${n} huecos y su forma, ${z[e].huecos.length}`);
      }
    }
    return errores;
  }

  return { LOCALES, FIJAS, AREA, de, estaciones, zonas, huecos, para, validar };
});
