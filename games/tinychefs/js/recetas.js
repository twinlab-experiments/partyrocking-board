// Tiny Chefs: ingredientes, transformaciones y recetas (Ingredient Registry + Recipe Engine).
// Todo son datos: para añadir una receta basta con añadir sus transformaciones y su entrada en
// RECETAS (y, si hace falta, un ingrediente nuevo con su dibujo en render-comida.js).
//
// Un alimento es {ing, estado} (y la pizza, además, sus `partes`). Estados:
//   crudo · cortado · batido (mezclado) · cocinado · hervido · horneado · asado · quemado
//
// Transformación: [ingrediente, desde, estación, hasta]. Cortar en la tabla, batir en el bol,
// cocinar en la sartén, hervir en la olla, asar en la parrilla, hornear en el horno.
//
// Montaje: varias cosas que se juntan en una estación (la pizza: masa + tomate + queso en el
// horno) y se convierten en un alimento nuevo, que luego se cuece allí mismo.
//
// Receta: lo que tiene que haber en el plato (`requiere`) y lo que se puede añadir para ganar
// más puntos (`extras`). En un plato no se puede poner nada que no sea de ninguna receta.
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica();
  else raiz.TCRecetas = fabrica();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const ESTADOS = ["crudo", "cortado", "batido", "cocinado", "hervido", "horneado", "asado", "tostado", "frito", "estirado", "quemado"];

  // color: el de la casilla de la despensa y las partículas.
  const INGREDIENTES = {
    tomate:    { nombre: "Tomate", color: "#e8412f" },
    lechuga:   { nombre: "Lechuga", color: "#76c043" },
    queso:     { nombre: "Queso", color: "#ffc93a" },
    carne:     { nombre: "Carne", color: "#d6455a" },
    champi:    { nombre: "Champiñón", color: "#c9a383" },
    cebolla:   { nombre: "Cebolla", color: "#a74d97" },
    zanahoria: { nombre: "Zanahoria", color: "#f2862a" },
    pimiento:  { nombre: "Pimiento", color: "#f7bd1b" },
    huevo:     { nombre: "Huevo", color: "#f1dcc0" },
    pasta:     { nombre: "Pasta", color: "#f3c95c" },
    pan:       { nombre: "Pan", color: "#d9974a" },
    harina:    { nombre: "Harina", color: "#efe4d2" },
    patata:    { nombre: "Patata", color: "#d9b26a" },
    fresa:     { nombre: "Fresa", color: "#e8434f" },
    platano:   { nombre: "Plátano", color: "#f5d64a" },
    salchicha: { nombre: "Salchicha", color: "#d9785a" },
    chuleta:   { nombre: "Chuleta", color: "#b8323f" },
    pescado:   { nombre: "Pescado", color: "#9fb8c8" },
    pizza:     { nombre: "Pizza", color: "#f0b54a", despensa: false },   // sale del montaje en el horno
  };

  // Nombres de lo que sale de cada transformación (si no, "<Ingrediente> <estado>").
  const NOMBRES = {
    "tomate.batido": "Salsa de tomate", "huevo.batido": "Huevo batido", "huevo.cocinado": "Tortilla",
    "harina.batido": "Masa", "carne.asado": "Hamburguesa asada", "pasta.hervido": "Pasta hervida",
    "champi.cocinado": "Champiñones salteados", "cebolla.cocinado": "Cebolla pochada",
    "pizza.crudo": "Pizza sin hornear", "pizza.horneado": "Pizza",
    "zanahoria.hervido": "Zanahoria hervida", "zanahoria.batido": "Crema de zanahoria", "harina.cocinado": "Crep",
    "pan.tostado": "Tostada", "patata.frito": "Patatas fritas", "patata.asado": "Patata asada", "fresa.batido": "Batido de fresa",
    "salchicha.asado": "Salchicha asada", "harina.estirado": "Masa estirada", "harina.hervido": "Tallarines",
    "chuleta.asado": "Chuletón", "pescado.asado": "Pescado a la brasa", "pimiento.asado": "Pimiento asado", "cebolla.asado": "Cebolla asada",
  };

  const TRANSFORMACIONES = [
    ["tomate", "crudo", "tabla", "cortado"],
    ["lechuga", "crudo", "tabla", "cortado"],
    ["cebolla", "crudo", "tabla", "cortado"],
    ["zanahoria", "crudo", "tabla", "cortado"],
    ["pimiento", "crudo", "tabla", "cortado"],
    ["champi", "crudo", "tabla", "cortado"],
    ["tomate", "cortado", "bol", "batido"],        // salsa de tomate
    ["huevo", "crudo", "bol", "batido"],
    ["harina", "crudo", "bol", "batido"],          // masa
    ["huevo", "batido", "sarten", "cocinado"],     // tortilla
    ["champi", "cortado", "sarten", "cocinado"],
    ["cebolla", "cortado", "sarten", "cocinado"],
    ["pasta", "crudo", "olla", "hervido"],
    ["carne", "crudo", "parrilla", "asado"],
    ["pizza", "crudo", "horno", "horneado"],
    ["zanahoria", "cortado", "olla", "hervido"],   // para la crema: cortar, hervir y triturar
    ["zanahoria", "hervido", "bol", "batido"],
    ["harina", "batido", "sarten", "cocinado"],    // la masa, en la sartén: un crep
    // casera: la tostadora
    ["pan", "crudo", "tostadora", "tostado"],
    // hamburguesería: freidora y batidora
    ["patata", "crudo", "tabla", "cortado"],
    ["patata", "cortado", "freidora", "frito"],
    ["fresa", "crudo", "batidora", "batido"],
    ["platano", "crudo", "tabla", "cortado"],
    ["salchicha", "crudo", "parrilla", "asado"],
    // pizzería: la masa estirada en la mesa de amasar, y a la olla: tallarines frescos
    ["harina", "batido", "amasar", "estirado"],
    ["harina", "estirado", "olla", "hervido"],
    // braserí: la brasa
    ["chuleta", "crudo", "brasa", "asado"],
    ["pescado", "crudo", "brasa", "asado"],
    ["patata", "crudo", "brasa", "asado"],
    ["pimiento", "crudo", "brasa", "asado"],
    ["cebolla", "crudo", "brasa", "asado"],
  ];

  const MONTAJES = [
    {
      estacion: "horno", produce: "pizza",
      requiere: [["harina", "batido"], ["tomate", "batido"], ["queso", "crudo"]],
      extras: [["champi", "cortado"], ["pimiento", "cortado"], ["cebolla", "cortado"]],
    },
  ];

  // puntos: por servirla; cada extra suma además C.puntos.extra.
  const RECETAS = {
    ensalada: {
      nombre: "Ensalada", puntos: 20,
      requiere: [["lechuga", "cortado"], ["tomate", "cortado"]],
      extras: [["zanahoria", "cortado"], ["cebolla", "cortado"], ["pimiento", "cortado"]],
    },
    hamburguesa: {
      nombre: "Hamburguesa", puntos: 35,
      requiere: [["pan", "crudo"], ["carne", "asado"], ["queso", "crudo"], ["lechuga", "cortado"]],
      extras: [["tomate", "cortado"], ["cebolla", "cortado"]],
    },
    pizza: {
      nombre: "Pizza", puntos: 35,
      requiere: [["pizza", "horneado"]],
      extras: [],                                  // los de la pizza van en el montaje
    },
    pasta: {
      nombre: "Pasta con tomate", puntos: 30,
      requiere: [["pasta", "hervido"], ["tomate", "batido"]],
      extras: [["queso", "crudo"], ["champi", "cocinado"]],
    },
    tortilla: {
      nombre: "Tortilla", puntos: 25,
      requiere: [["huevo", "cocinado"]],
      extras: [["champi", "cocinado"], ["cebolla", "cocinado"], ["pan", "crudo"]],
    },
    bocadillo: {
      nombre: "Bocadillo", puntos: 25,
      requiere: [["pan", "crudo"], ["queso", "crudo"], ["tomate", "cortado"]],
      extras: [["lechuga", "cortado"], ["pimiento", "cortado"]],
    },
    crep: {
      nombre: "Crep", puntos: 30,
      requiere: [["harina", "cocinado"]],
      extras: [["queso", "crudo"], ["champi", "cocinado"]],
    },
    crema: {
      nombre: "Crema de zanahoria", puntos: 40,       // tres estaciones: tabla, olla y bol
      requiere: [["zanahoria", "batido"]],
      extras: [["queso", "crudo"], ["pan", "crudo"]],
    },
    tostadas: {
      nombre: "Tostadas con tomate", puntos: 25,
      requiere: [["pan", "tostado"], ["tomate", "batido"]],
      extras: [["queso", "crudo"]],
    },
    patatas: {
      nombre: "Patatas fritas", puntos: 25,
      requiere: [["patata", "frito"]],
      extras: [],
    },
    batido: {
      nombre: "Batido de fresa", puntos: 25,
      requiere: [["fresa", "batido"]],
      extras: [["platano", "cortado"]],
    },
    perrito: {
      nombre: "Perrito caliente", puntos: 30,
      requiere: [["pan", "crudo"], ["salchicha", "asado"]],
      extras: [["cebolla", "cortado"], ["pimiento", "cortado"]],
    },
    tallarines: {
      nombre: "Tallarines frescos", puntos: 45,         // bol, mesa de amasar, olla, y la salsa
      requiere: [["harina", "hervido"], ["tomate", "batido"]],
      extras: [["queso", "crudo"], ["champi", "cocinado"]],
    },
    chuleton: {
      nombre: "Chuletón con patatas", puntos: 45,
      requiere: [["chuleta", "asado"], ["patata", "asado"]],
      extras: [["pimiento", "asado"]],
    },
    pescado: {
      nombre: "Pescado a la brasa", puntos: 35,
      requiere: [["pescado", "asado"]],
      extras: [["lechuga", "cortado"], ["patata", "asado"]],
    },
    escalivada: {
      nombre: "Escalivada", puntos: 30,
      requiere: [["pimiento", "asado"], ["cebolla", "asado"]],
      extras: [["tomate", "cortado"]],
    },
  };

  // ---------------------------------------------------------------- consultas

  const es = (a, [ing, estado]) => a.ing === ing && a.estado === estado;

  function nombre(a) {
    if (!a) return "";
    if (NOMBRES[a.ing + "." + a.estado]) return NOMBRES[a.ing + "." + a.estado];
    const n = INGREDIENTES[a.ing] ? INGREDIENTES[a.ing].nombre : a.ing;
    return a.estado === "crudo" ? n : `${n} ${a.estado}`;
  }

  // ¿En qué se convierte este alimento en esta estación? (null si ahí no se hace nada con él)
  function transformacion(a, estacion) {
    if (!a || a.estado === "quemado") return null;
    const t = TRANSFORMACIONES.find(([ing, desde, est]) => ing === a.ing && desde === a.estado && est === estacion);
    return t ? t[3] : null;
  }

  function montajeDe(estacion) { return MONTAJES.find((m) => m.estacion === estacion) || null; }

  // ¿Se puede añadir `a` a lo que ya hay montado en la estación? (sin repetir ingrediente)
  function cabeEnMontaje(estacion, contenido, a) {
    const m = montajeDe(estacion);
    if (!m || !a || contenido.some((b) => b.ing === a.ing)) return false;
    return [...m.requiere, ...m.extras].some((r) => es(a, r));
  }

  // Si el montaje está completo, el alimento que sale (con sus partes, para dibujarlo y puntuar).
  function completarMontaje(estacion, contenido) {
    const m = montajeDe(estacion);
    if (!m || !m.requiere.every((r) => contenido.some((a) => es(a, r)))) return null;
    return { ing: m.produce, estado: "crudo", partes: contenido.map((a) => a.ing) };
  }

  const permitidos = (r) => [...r.requiere, ...r.extras];

  // ¿Se puede poner `a` en un plato que ya tiene `contenido`? Solo si con eso el plato sigue
  // pudiendo ser alguna de las `recetas` (ids) y no repite ingrediente.
  function cabeEnPlato(contenido, a, recetas = Object.keys(RECETAS)) {
    if (!a || a.estado === "quemado" || contenido.some((b) => b.ing === a.ing)) return false;
    const todo = [...contenido, a];
    return recetas.some((id) => todo.every((b) => permitidos(RECETAS[id]).some((r) => es(b, r))));
  }

  // La receta que forma el plato (o null), con los extras que lleva.
  function recetaDe(contenido, recetas = Object.keys(RECETAS)) {
    if (!contenido || !contenido.length) return null;
    for (const id of recetas) {
      const r = RECETAS[id];
      if (!r.requiere.every((q) => contenido.some((a) => es(a, q)))) continue;
      if (!contenido.every((a) => permitidos(r).some((q) => es(a, q)))) continue;
      // extras: los del plato y, en la pizza, los del montaje
      let extras = contenido.filter((a) => r.extras.some((q) => es(a, q))).length;
      for (const a of contenido) {
        const m = a.partes && MONTAJES.find((mm) => mm.produce === a.ing);
        if (m) extras += a.partes.filter((ing) => m.extras.some(([e]) => e === ing)).length;
      }
      return { id, extras };
    }
    return null;
  }

  // ---------------------------------------------------------------- plan (pistas y pruebas)
  //
  // Los pasos para preparar un componente {ing, estado} desde la despensa: la lista de
  // estaciones por las que tiene que pasar. null si no se puede.
  function camino(ing, estado) {
    if (INGREDIENTES[ing] && INGREDIENTES[ing].despensa !== false) {
      // búsqueda en anchura sobre las transformaciones
      const cola = [{ estado: "crudo", pasos: [] }], vistos = new Set(["crudo"]);
      while (cola.length) {
        const n = cola.shift();
        if (n.estado === estado) return n.pasos;
        for (const [i, desde, est, hasta] of TRANSFORMACIONES) {
          if (i !== ing || desde !== n.estado || vistos.has(hasta)) continue;
          vistos.add(hasta);
          cola.push({ estado: hasta, pasos: [...n.pasos, est] });
        }
      }
      return null;
    }
    return null;
  }

  // Plan de una receta: [{ing, estado, pasos: [estaciones…]} | {montaje, estacion, partes: [...], pasos}]
  function plan(idReceta) {
    const r = RECETAS[idReceta];
    return r.requiere.map(([ing, estado]) => {
      const m = MONTAJES.find((mm) => mm.produce === ing);
      if (m) {
        const partes = m.requiere.map(([i, e]) => ({ ing: i, estado: e, pasos: camino(i, e) }));
        const resto = camino(ing, estado);   // null: no está en la despensa; se calcula desde "crudo"
        const tras = TRANSFORMACIONES.filter(([i]) => i === ing).map(([, , est]) => est);
        return { ing, estado, montaje: true, estacion: m.estacion, partes, pasos: resto || [...new Set(tras)] };
      }
      return { ing, estado, pasos: camino(ing, estado) };
    });
  }

  // Estaciones que hacen falta para una receta (para comprobar los niveles).
  function estacionesDe(idReceta) {
    const s = new Set(["emplatado"]);
    for (const p of plan(idReceta)) {
      for (const e of p.pasos || []) s.add(e);
      if (p.montaje) { s.add(p.estacion); for (const q of p.partes) for (const e of q.pasos || []) s.add(e); }
    }
    return [...s];
  }

  // Ingredientes de la despensa que hacen falta para una receta.
  function ingredientesDe(idReceta) {
    const s = new Set();
    for (const p of plan(idReceta)) {
      if (p.montaje) for (const q of p.partes) s.add(q.ing);
      else s.add(p.ing);
    }
    return [...s];
  }

  // Errores en los datos (las pruebas lo comprueban): cada receta se puede preparar.
  function validar() {
    const errores = [];
    for (const [id, r] of Object.entries(RECETAS)) {
      for (const p of plan(id)) {
        if (p.montaje) { for (const q of p.partes) if (!q.pasos) errores.push(`${id}: no se puede preparar ${q.ing} ${q.estado}`); }
        else if (!p.pasos) errores.push(`${id}: no se puede preparar ${p.ing} ${p.estado}`);
      }
      for (const [ing, estado] of r.extras) {
        if (!INGREDIENTES[ing]) errores.push(`${id}: el extra ${ing} no existe`);
        else if (!camino(ing, estado)) errores.push(`${id}: no se puede preparar el extra ${ing} ${estado}`);
      }
    }
    for (const [ing, desde, , hasta] of TRANSFORMACIONES) {
      if (!INGREDIENTES[ing]) errores.push(`transformación de ${ing}, que no existe`);
      if (!ESTADOS.includes(desde) || !ESTADOS.includes(hasta)) errores.push(`estado desconocido en ${ing}`);
    }
    return errores;
  }

  const despensa = () => Object.keys(INGREDIENTES).filter((i) => INGREDIENTES[i].despensa !== false);

  return {
    ESTADOS, INGREDIENTES, NOMBRES, TRANSFORMACIONES, MONTAJES, RECETAS,
    nombre, transformacion, montajeDe, cabeEnMontaje, completarMontaje, cabeEnPlato, recetaDe,
    camino, plan, estacionesDe, ingredientesDe, validar, despensa,
  };
});
