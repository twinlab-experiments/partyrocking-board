// Tiny Chefs: parámetros del juego y distribución de la escena.
// Unidades: px del escenario lógico (1920 × 1080, y hacia abajo) y segundos.
// Funciona en el navegador (window.TCConfig) y en Node.
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica();
  else raiz.TCConfig = fabrica();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  // ---------------------------------------------------------------- estaciones
  //
  // accion:
  //   toques    se avanza con toques (cortar: 4 toques)
  //   mantener  se avanza manteniendo pulsado (batir: 3 s)
  //   coccion   avanza sola; luego, si el nivel lo permite, se quema
  //   montaje   se juntan varias cosas (la pizza en el horno) y luego se cuece
  //   platos    los platos donde se monta cada receta
  //   fregar    los platos sucios vuelven a la pila (toques o mantener)
  //   dejar     una encimera para dejar cosas
  //   tirar     la papelera
  const estaciones = {
    tabla:     { nombre: "Tabla de cortar", accion: "toques", toques: 4, huecos: 1, utensilio: "cuchillo" },
    bol:       { nombre: "Bol", accion: "mantener", segundos: 3, huecos: 1, utensilio: "batidor" },
    sarten:    { nombre: "Sartén", accion: "coccion", segundos: 7, quemar: 8, toque: 0.6, huecos: 1, utensilio: "espatula" },
    olla:      { nombre: "Olla", accion: "coccion", segundos: 8, quemar: 10, remover: 2.5, huecos: 1, utensilio: "cuchara" },
    horno:     { nombre: "Horno", accion: "montaje", segundos: 8, quemar: 9, arranque: 3, huecos: 1 },   // arranque: s para añadir extras (o un toque para hornear ya)
    parrilla:  { nombre: "Parrilla", accion: "coccion", segundos: 7, quemar: 8, voltear: 0.5, huecos: 2, utensilio: "espatula" },
    emplatado: { nombre: "Emplatado", accion: "platos", huecos: 2, sazonar: 1, utensilio: "molinillo" },
    fregadero: { nombre: "Fregadero", accion: "fregar", toques: 5, segundos: 1.6, utensilio: "esponja" },
    encimera:  { nombre: "Encimera", accion: "dejar", huecos: 3 },
    papelera:  { nombre: "Papelera", accion: "tirar" },
    // las de los locales (locales.js)
    tostadora: { nombre: "Tostadora", accion: "coccion", segundos: 4, quemar: 5, huecos: 2 },
    freidora:  { nombre: "Freidora", accion: "coccion", segundos: 6, quemar: 6, toque: 0.6, huecos: 2, utensilio: "espatula" },   // toque: sacudir la cesta
    batidora:  { nombre: "Batidora", accion: "mantener", segundos: 3, huecos: 1, utensilio: "batidor" },
    amasar:    { nombre: "Mesa de amasar", accion: "toques", toques: 6, huecos: 1 },
    // punto: segundos, desde que está hecha, en los que la carne está «al punto» (más puntos)
    brasa:     { nombre: "Brasa", accion: "coccion", segundos: 9, quemar: 8, voltear: 0.5, punto: 2.5, huecos: 2, utensilio: "espatula" },
  };

  // Utensilios: hacen lo mismo que tocar o mantener pulsada su estación (y, en el futuro, las
  // piezas físicas con forma de utensilio). `como`: si cuenta como toques o como mantener.
  const utensilios = {
    cuchillo:  { nombre: "Cuchillo", estaciones: ["tabla"], como: "toques" },
    batidor:   { nombre: "Batidor", estaciones: ["bol", "batidora"], como: "mantener" },
    espatula:  { nombre: "Espátula", estaciones: ["sarten", "parrilla", "freidora", "brasa"], como: "toques" },
    cuchara:   { nombre: "Cuchara", estaciones: ["olla"], como: "mantener" },
    molinillo: { nombre: "Molinillo", estaciones: ["emplatado"], como: "mantener" },
    esponja:   { nombre: "Esponja", estaciones: ["fregadero"], como: "mantener" },
  };

  // ---------------------------------------------------------------- distribución (1920 × 1080)
  //
  // Izquierda: la despensa. Centro: la cocina en tres filas. Abajo: los utensilios y la papelera.
  // Derecha: el comedor con sus mesas.
  //
  // La cocina tiene 6 CASILLAS donde cada local (locales.js) pone sus estaciones: dos grandes
  // arriba (G1, G2) y cuatro normales (N1…N4). El fregadero, la encimera, el emplatado y la
  // papelera están siempre en el mismo sitio. Cada estación tiene su `clase` (la casilla que le
  // cabe) y sus huecos relativos a la casilla (`formas`); `colocar(distribucion)` da sus
  // rectángulos en el escenario.
  const casillas = {
    G1: { x: 344, y: 96, w: 277, h: 262, clase: "grande" },
    G2: { x: 653, y: 96, w: 277, h: 262, clase: "grande" },
    N1: { x: 350, y: 406, w: 292, h: 206, clase: "normal" },
    N2: { x: 680, y: 406, w: 292, h: 206, clase: "normal" },
    N3: { x: 350, y: 652, w: 292, h: 206, clase: "normal" },
    N4: { x: 680, y: 652, w: 292, h: 206, clase: "normal" },
  };
  const formas = {
    horno:     { clase: "grande", huecos: [[138, 202]] },
    parrilla:  { clase: "grande", huecos: [[78, 150], [198, 150]] },
    tabla:     { clase: "normal", huecos: [[146, 92]], variantes: { 2: [[86, 92], [206, 92]] } },
    bol:       { clase: "normal", huecos: [[146, 92]] },
    sarten:    { clase: "normal", huecos: [[138, 98]] },
    olla:      { clase: "normal", huecos: [[138, 98]] },
    tostadora: { clase: "grande", huecos: [[92, 186], [186, 186]] },
    freidora:  { clase: "grande", huecos: [[90, 176], [188, 176]] },
    amasar:    { clase: "grande", huecos: [[138, 176]] },
    brasa:     { clase: "grande", huecos: [[80, 168], [198, 168]] },
    batidora:  { clase: "normal", huecos: [[146, 88]] },
  };
  // La distribución de siempre (la del restaurante; los locales tienen la suya).
  const distribucion = { G1: "horno", G2: "parrilla", N1: "tabla", N2: "bol", N3: "sarten", N4: "olla" };
  const fijas = {
    fregadero: { x: 962, y: 128, w: 198, h: 230, huecos: [[1061, 250]] },
    encimera:  { x: 1006, y: 408, w: 300, h: 202, huecos: [[1076, 500], [1156, 500], [1236, 500]] },
    emplatado: { x: 1006, y: 650, w: 316, h: 212, huecos: [[1092, 752], [1236, 752]], variantes: { 3: [[1062, 752], [1164, 752], [1266, 752]] } },
    papelera:  { x: 1206, y: 902, w: 122, h: 150, huecos: [[1267, 977]] },
  };
  // Las zonas de las estaciones con una distribución {casilla: estación} (null: sin estación).
  // Un local puede traer sus propias casillas (de cualquier tamaño) y, para las estaciones que no
  // van en una casilla de su clase, su propia forma (`formasPropias`: dónde van sus huecos). Esas
  // zonas llevan `propia: true` (su sprite se hace a su medida: stations/<local>/<estación>.png).
  function colocar(dist = distribucion, casillasPropias = {}, formasPropias = {}) {
    const est = {}, todas = { ...casillas, ...casillasPropias };
    for (const [c, id] of Object.entries(dist)) {
      if (!id) continue;
      const k = todas[c], normal = formas[id] && formas[id].clase === k.clase;
      const f = normal ? formas[id] : formasPropias[id] || formas[id];
      const mover = (hs) => hs.map(([dx, dy]) => [k.x + dx, k.y + dy]);
      est[id] = { id, x: k.x, y: k.y, w: k.w, h: k.h, casilla: c, huecos: mover(f.huecos), propia: !normal };
      if (f.variantes) est[id].variantes = Object.fromEntries(Object.entries(f.variantes).map(([n, hs]) => [n, mover(hs)]));
    }
    for (const [id, z] of Object.entries(fijas)) est[id] = { id, ...z };
    return est;
  }

  const zonas = {
    ancho: 1920, alto: 1080,
    despensa: { x: 16, y: 150, w: 300, h: 800, columnas: 2, filas: 6 },
    cocina: { x: 330, y: 92, w: 1010, h: 988 },
    comedor: { x: 1360, y: 0, w: 560, h: 1080 },
    estaciones: colocar(distribucion),
    casillas,
    platosLimpios: { x: 1170, y: 196 },       // la pila de platos limpios, junto al fregadero
    utensilios: { x: 360, y: 902, w: 836, h: 150, orden: ["cuchillo", "batidor", "espatula", "cuchara", "molinillo", "esponja"] },
    // (variantes: dónde van los huecos si una estación tiene más de los normales; ver `ampliar`)
    // Mesas del comedor (centro de la mesa). El bocadillo del pedido va encima.
    mesas: [[1640, 272], [1640, 508], [1640, 744], [1640, 980]],
  };

  return {
    paso: 1 / 60,               // la partida avanza a pasos fijos
    estaciones,
    utensilios,
    zonas,
    casillas, formas, distribucion, colocar,

    platos: 4,                  // platos limpios al empezar
    comer: 5,                   // segundos que tardan en comer
    irse: 1.2,                  // segundos que tardan en levantarse e irse
    puntos: { extra: 5, sazonado: 5, propina: 15, punto: 10 },   // propina: con toda la paciencia (proporcional); punto: la carne de la brasa al punto
    // Racha: platos servidos seguidos sin que nadie se vaya sin comer. Desde el 3.º, +5 por plato
    // (como mucho +20).
    racha: { desde: 3, paso: 5, max: 20 },
    // Estrellas según cuántos cocinan: los umbrales de cada nivel están pensados para dos.
    jugadores: { 1: 0.75, 2: 1, 3: 1, 4: 1 },
    // Con 3 o 4 jugadores la cocina se amplía para que no se esperen unos a otros: más huecos en
    // algunas estaciones (un nivel puede dar los suyos con `huecos`) y un plato limpio más.
    ampliar: { desde: 3, huecos: { tabla: 2, emplatado: 3 }, platos: 1 },
  };
});
