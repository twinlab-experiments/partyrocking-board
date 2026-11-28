// Tiny Chefs: editor de niveles, la parte sin DOM (se prueba en Node). Un nivel de Tiny Chefs no
// se dibuja: se elige qué recetas se piden y cómo es el servicio, y de ahí sale todo lo demás (las
// estaciones abiertas y la despensa). Las estrellas las propone un cocinero de prueba que juega el
// nivel (cocinero.js).
//
//   const n = TCEditorNivel.nuevo()
//   TCEditorNivel.receta(n, "pizza", true)  · mesas(n, 4) · duracion(n, 240) · …
//   TCEditorNivel.completar(n)              → estaciones e ingredientes según las recetas
//   TCEditorNivel.revisar(n)                → avisos ([] si está bien)
//   TCEditorNivel.calcularEstrellas(n, Clases)
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica(require("./recetas.js"), require("./cocinero.js"), require("./locales.js"));
  else raiz.TCEditorNivel = fabrica(raiz.TCRecetas, raiz.TCCocinero, raiz.TCLocales);
})(typeof self !== "undefined" ? self : this, function (R, Cocinero, L) {
  "use strict";

  const BASE = ["emplatado", "encimera", "papelera"];
  const DURACIONES = [null, 120, 180, 240, 300];          // null: sin reloj, hasta servir `objetivo` platos
  const RITMOS = { tranquilo: [16, 22], normal: [12, 17], rapido: [9, 13] };
  const LIMITES = { paciencia: [40, 150], objetivo: [2, 12], platos: [2, 8] };
  const OPCIONES = ["quemar", "abandonan", "fregadero", "horaPunta", "guia"];

  const lim = (v, [a, b]) => Math.max(a, Math.min(b, v));

  function nuevo() {
    const n = {
      id: "mio-" + Date.now().toString(36), nombre: "Mi restaurante", mio: true,
      recetas: ["ensalada"], mesas: 3, duracion: 180, objetivo: 5, paciencia: 80, ritmo: "normal",
      platosMesa: 1, platos: 4, quemar: true, abandonan: true, fregadero: true, horaPunta: false, guia: false,
      semilla: 1 + Math.floor(Math.random() * 9999), estrellas: null,
    };
    return completar(n);
  }

  // Lo que se deduce de las recetas y las opciones: el local (el primero donde caben sus
  // estaciones), las estaciones, la despensa, las llegadas y la hora punta.
  function completar(n) {
    const est = new Set(BASE), ing = new Set();
    for (const r of n.recetas) {
      for (const e of R.estacionesDe(r)) est.add(e);
      for (const i of R.ingredientesDe(r)) ing.add(i);
    }
    if (n.fregadero) est.add("fregadero"); else est.delete("fregadero");
    n.local = L ? L.para([...est]) : "restaurante";
    // los extras, si se pueden preparar en ese local y caben en la despensa (12 casillas)
    const hay = n.local && L ? new Set(L.estaciones(n.local)) : new Set();
    for (const r of n.recetas) {
      const extras = [...R.RECETAS[r].extras, ...(R.plan(r).some((c) => c.montaje) ? R.montajeDe("horno").extras : [])];
      for (const [i, e] of extras) {
        const c = R.camino(i, e);
        if (!c || !c.every((x) => hay.has(x)) || (!ing.has(i) && ing.size >= 12)) continue;
        ing.add(i); c.forEach((x) => est.add(x));
      }
    }
    n.estaciones = [...est];
    n.ingredientes = R.despensa().filter((i) => ing.has(i)).slice(0, 12);     // en el orden de la despensa
    n.llegadas = { primera: 2, cada: [...(RITMOS[n.ritmo] || RITMOS.normal)] };
    if (n.horaPunta && n.duracion) n.horaPunta = { desde: Math.round(n.duracion / 2), dura: Math.round(n.duracion / 6), prisa: 2 };
    else if (n.horaPunta && !n.duracion) n.horaPunta = false;
    return n;
  }

  // ---------------------------------------------------------------- cambios (devuelven el nivel)

  const cambio = (n, f) => { f(); n.estrellas = null; return completar(n); };   // cambiar algo invalida las estrellas

  const receta = (n, id, si) => cambio(n, () => {
    const s = new Set(n.recetas);
    if (si) s.add(id); else if (s.size > 1) s.delete(id);                          // al menos una
    n.recetas = Object.keys(R.RECETAS).filter((r) => s.has(r));
  });
  const mesas = (n, v) => cambio(n, () => { n.mesas = v >= 4 ? 4 : 3; });
  const duracion = (n, v) => cambio(n, () => { n.duracion = DURACIONES.includes(v) ? v : 180; });
  const objetivo = (n, d) => cambio(n, () => { n.objetivo = lim(n.objetivo + d, LIMITES.objetivo); });
  const paciencia = (n, d) => cambio(n, () => { n.paciencia = lim(n.paciencia + d, LIMITES.paciencia); });
  const ritmo = (n, v) => cambio(n, () => { n.ritmo = RITMOS[v] ? v : "normal"; });
  const platosMesa = (n, v) => cambio(n, () => { n.platosMesa = v >= 2 ? 2 : 1; });
  const platos = (n, d) => cambio(n, () => { n.platos = lim(n.platos + d, LIMITES.platos); });
  const opcion = (n, nombre, si) => cambio(n, () => { if (OPCIONES.includes(nombre)) n[nombre] = !!si; });
  const nombre = (n, texto) => { n.nombre = String(texto || "").trim().slice(0, 28) || "Mi restaurante"; return n; };

  // ---------------------------------------------------------------- comprobar y estrellas

  function revisar(n) {
    const avisos = [];
    if (!n.recetas.length) avisos.push("Elige al menos una receta");
    if (!n.local) avisos.push("Estas recetas no caben en un mismo local: quita alguna");
    if (!n.estrellas) avisos.push("Faltan las estrellas: tócalas para calcularlas");
    if (n.duracion && n.duracion < 150 && n.recetas.some((r) => R.plan(r).some((c) => c.montaje))) avisos.push("Con tan poco tiempo, la pizza es difícil");
    if (n.platosMesa > 1 && n.mesas < 4 && n.paciencia < 60) avisos.push("Dos platos por mesa con poca paciencia: casi nadie esperará");
    return avisos;
  }

  // Juega el nivel con un cocinero de prueba y propone las estrellas.
  // Clases = {Cocina, Comensales, Partida, GestorNiveles}
  function calcularEstrellas(n, Clases, config) {
    if (!completar(n).local) return null;
    const r = Cocinero.simular({ ...completar(n), estrellas: [1, 2, 3] }, 1, Clases, config);
    n.estrellas = Cocinero.estrellasSugeridas(r.puntos || 0);
    n.prueba = { puntos: r.puntos || 0, servidos: r.servidos || 0 };
    return n.estrellas;
  }

  // El nivel listo para guardar en «Mis niveles» o, con paraFichero, para copiarlo en niveles.js
  // (sin `mio` ni lo que solo usa el editor). `ritmo` y `fregadero` se guardan para poder editarlo.
  function exportar(n, { paraFichero = false } = {}) {
    const { prueba, ...resto } = completar(JSON.parse(JSON.stringify(n)));
    if (!resto.horaPunta) delete resto.horaPunta;
    if (resto.duracion) delete resto.objetivo; else delete resto.duracion;
    if (paraFichero) { delete resto.mio; delete resto.ritmo; delete resto.fregadero; }
    return resto;
  }

  return { nuevo, completar, receta, mesas, duracion, objetivo, paciencia, ritmo, platosMesa, platos, opcion, nombre, revisar, calcularEstrellas, exportar, DURACIONES, RITMOS, OPCIONES };
});
