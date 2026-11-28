// Tiny Rescue: previsualización del recorrido. Sin DOM.
//
// Simula un tini "fantasma" desde la casa con las piezas que hay puestas (y, si se pasa, una
// pieza que se está arrastrando) y devuelve por dónde iría. Como el mundo no tiene nada al azar
// ni que dependa del momento, el recorrido es exactamente el que harán los tinis de verdad.
//
//   TRPrevision.simularTodas(mundo, nivel, config, segundos) → un resultado por casa:
//     { puntos: [{x, y}], final: "meta"|"mareo"|"agua"|"fuera"|"atascado"|"sigue", x, y, bayas: [índices], color }
//   TRPrevision.simular(...) → el de la primera casa
//   TRPrevision.conArrastre(mundo, piezas, arrastres, nivel, config, segundos) → igual, contando
//     con las piezas que se están arrastrando (TRArrastre.activos)
//
// `segundos` limita lo que se enseña: en los primeros niveles, el camino entero; en los
// difíciles, solo hasta el siguiente obstáculo (para que haya que pensar).
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica(require("./config.js"), require("./criaturas.js"));
  else raiz.TRPrevision = fabrica(raiz.TRConfig, raiz.TRCriaturas);
})(typeof self !== "undefined" ? self : this, function (C, Criaturas) {
  "use strict";

  // Un fantasma por casa, todos a la vez (salen con el mismo intervalo que los de verdad), porque
  // unos pueden abrir puertas a otros. Las puertas se dejan como estaban al terminar.
  //   simularTodas(...) → un resultado por casa;  simular(...) → el de la primera casa
  function simularTodas(mundo, nivel, config = C, segundos = 30) {
    const casas = nivel.casas || [nivel.casa];
    const intervalo = nivel.intervalo || config.partida.intervalo;
    const abiertas = new Set(mundo.abiertas);
    const dt = 1 / 30, radio = config.partida.radioBaya, medio = config.tini.alto / 2;
    const fs = casas.map((c, i) => {
      const k = Criaturas.crear(i, c.x, c.y, c.dir || 1, c.color || null);
      const f = { k, sale: i * intervalo, puntos: [{ x: k.x, y: k.y - medio }], final: "sigue", giros: 0, bayas: new Set(), color: c.color || null };
      f.emitir = (s) => {
        if (s === "giro") f.giros++;
        else if (s !== "subir" && s !== "charco") f.giros = 0;
        if (s === "meta") f.final = "meta";
        if (s === "chapuzon") f.final = "agua";
        if (s === "perdido" && f.final === "sigue") f.final = "mareo";
      };
      return f;
    });
    try {
      for (let t = 0; t < segundos + intervalo * casas.length && fs.some((f) => f.final === "sigue"); t += dt) {
        for (const f of fs) {
          if (f.final !== "sigue" || t < f.sale || t - f.sale > segundos) continue;
          const k = f.k;
          Criaturas.actualizar(k, mundo, dt, f.emitir, config);
          if (k.estado === "fuera") { f.final = "fuera"; continue; }
          if (k.estado === "mareado" && f.final === "sigue") f.final = "mareo";
          if (f.giros >= 3) { f.final = "atascado"; continue; }
          const c = { x: k.x, y: k.y - medio };
          (nivel.bayas || []).forEach((b, i) => { if (Math.hypot(b.x - c.x, b.y - c.y) <= radio) f.bayas.add(i); });
          const u = f.puntos[f.puntos.length - 1];
          if (Math.hypot(c.x - u.x, c.y - u.y) >= 14) f.puntos.push(c);
        }
      }
    } finally { mundo.abiertas = abiertas; }
    return fs.map((f) => {
      const fin = f.puntos[f.puntos.length - 1];
      return { puntos: f.puntos, final: f.final, x: fin.x, y: fin.y, bayas: [...f.bayas], color: f.color };
    });
  }

  const simular = (mundo, nivel, config = C, segundos = 30) => simularTodas(mundo, nivel, config, segundos)[0];

  // Mientras se arrastra: las piezas que se mueven salen de su sitio y, si caben donde está el
  // dedo, se prueban ahí (también las nuevas). Al acabar, el mundo vuelve a tener `piezas`.
  //   arrastres: [{origen (id de la pieza, o null si es nueva), id, valida, quitar, fantasma}]
  function conArrastre(mundo, piezas, arrastres, nivel, config = C, segundos = 30) {
    if (!arrastres.length) return simularTodas(mundo, nivel, config, segundos);
    const quitadas = new Set(), extra = [];
    for (const a of arrastres) {
      if (a.origen) quitadas.add(a.origen);
      if (a.valida && !a.quitar) extra.push({ ...a.fantasma, id: a.origen || "fantasma-" + a.id });
    }
    mundo.ponerPiezas(piezas.filter((p) => !quitadas.has(p.id)).concat(extra));
    try { return simularTodas(mundo, nivel, config, segundos); } finally { mundo.ponerPiezas(piezas); }
  }

  return { simular, simularTodas, conArrastre };
});
