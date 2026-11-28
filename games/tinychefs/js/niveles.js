// Tiny Chefs: los niveles (datos). Tres por local (cocina casera, hamburguesería, pizzería y
// braserí) y, al final, el restaurante completo. Cada nivel activa solo las estaciones y los
// ingredientes que necesita: se aprende una cosa nueva cada vez.
//
//   id, nombre, pista        nombre corto y una frase para empezar
//   recetas, pesos           lo que piden los comensales (pesos: cuánto se pide cada una)
//   ingredientes             la despensa del nivel
//   estaciones               las estaciones abiertas (las demás se ven tapadas)
//   mesas                    3 o 4
//   llegadas                 {primera, cada: [min, max]} segundos hasta el primer comensal y entre comensales
//   paciencia                segundos que esperan (×1,5 si piden dos platos)
//   platosMesa               1 o 2 platos por mesa como mucho
//   abandonan, quemar        si se van al acabarse la paciencia / si la comida se quema
//   duracion                 segundos (sin duración: termina al servir `objetivo` platos)
//   estrellas                puntos para ★, ★★ y ★★★
//   platos                   platos limpios al empezar
//   semilla                  el azar del nivel (siempre llegan los mismos comensales)
//   guia                     una mano enseña el siguiente paso (primeros niveles)
//   local                    dónde se cocina (locales.js): casera, hamburgueseria, pizzeria, braseria
//                            o restaurante; cada local tiene sus estaciones y su aspecto
//   horaPunta                {desde, dura, prisa}: a los `desde` s, durante `dura` s, llegan `prisa` veces más deprisa
//
// `npm test` comprueba que cada nivel tiene todo lo que hacen falta sus recetas y que un
// cocinero de prueba (que hace una cosa cada vez) consigue las tres estrellas.
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica();
  else raiz.TCNiveles = fabrica();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const BASE = ["emplatado", "encimera", "papelera"];

  const NIVELES = [
    // ---------------------------------------------------------------- 🏠 cocina casera
    {
      id: "primera-ensalada", nombre: "Mi primera ensalada", local: "casera",
      pista: "Arrastra la lechuga y el tomate a la tabla, córtalos con 4 toques y llévalos al plato.",
      recetas: ["ensalada"], ingredientes: ["lechuga", "tomate", "zanahoria"],
      estaciones: ["tabla", ...BASE],
      mesas: 3, llegadas: { primera: 1.5, cada: [12, 16] }, paciencia: 100, platosMesa: 1,
      abandonan: false, quemar: false, objetivo: 4, platos: 4, semilla: 11, guia: true,
      estrellas: [90, 120, 145],
    },
    {
      id: "desayuno", nombre: "Desayuno divertido", local: "casera",
      pista: "Bate los huevos y cuájalos en la sartén (¡tócala para saltear!). El pan, a la tostadora.",
      recetas: ["tortilla", "tostadas", "ensalada"], pesos: { tortilla: 3, tostadas: 2, ensalada: 1 },
      ingredientes: ["huevo", "champi", "cebolla", "pan", "lechuga", "tomate", "queso"],
      estaciones: ["tabla", "bol", "sarten", "tostadora", "fregadero", ...BASE],
      mesas: 4, llegadas: { primera: 2, cada: [11, 16] }, paciencia: 85, platosMesa: 2,
      abandonan: true, quemar: true, duracion: 210, platos: 4, semilla: 51, guia: true,
      horaPunta: { desde: 100, dura: 35, prisa: 2 },
      estrellas: [200, 400, 670],
    },
    {
      id: "merendero", nombre: "Merendero", local: "casera",
      pista: "Crema: corta la zanahoria, hiérvela y tritúrala en el bol. La masa, a la sartén: ¡un crep!",
      recetas: ["bocadillo", "crep", "crema"], pesos: { bocadillo: 2, crep: 2, crema: 2 },
      ingredientes: ["pan", "queso", "tomate", "lechuga", "pimiento", "harina", "champi", "zanahoria"],
      estaciones: ["tabla", "bol", "sarten", "olla", "fregadero", ...BASE],
      mesas: 4, llegadas: { primera: 2, cada: [12, 17] }, paciencia: 95, platosMesa: 2,
      abandonan: true, quemar: true, duracion: 270, platos: 5, semilla: 81,
      horaPunta: { desde: 140, dura: 45, prisa: 2 },
      estrellas: [425, 850, 1420],
    },
    // ---------------------------------------------------------------- 🍔 hamburguesería
    {
      id: "hamburgueseria", nombre: "Hamburguesería", local: "hamburgueseria",
      pista: "La carne, a la parrilla. ¡Dale la vuelta a mitad! Pan, queso y lechuga al plato.",
      recetas: ["hamburguesa", "ensalada"], pesos: { hamburguesa: 3, ensalada: 1 },
      ingredientes: ["pan", "carne", "queso", "lechuga", "tomate", "cebolla"],
      estaciones: ["tabla", "parrilla", ...BASE],
      mesas: 3, llegadas: { primera: 2, cada: [14, 20] }, paciencia: 80, platosMesa: 1,
      abandonan: true, quemar: true, duracion: 180, platos: 5, semilla: 21, guia: true,
      estrellas: [170, 340, 560],
    },
    {
      id: "patatas", nombre: "Hamburguesas y patatas", local: "hamburgueseria",
      pista: "Corta las patatas y échalas a la freidora. ¡Sácalas antes de que se quemen!",
      recetas: ["hamburguesa", "patatas", "ensalada"], pesos: { hamburguesa: 3, patatas: 3, ensalada: 1 },
      ingredientes: ["pan", "carne", "queso", "lechuga", "tomate", "cebolla", "patata"],
      estaciones: ["tabla", "parrilla", "freidora", "fregadero", ...BASE],
      mesas: 4, llegadas: { primera: 2, cada: [13, 18] }, paciencia: 85, platosMesa: 2,
      abandonan: true, quemar: true, duracion: 210, platos: 4, semilla: 91,
      horaPunta: { desde: 110, dura: 40, prisa: 2 },
      estrellas: [235, 465, 775],
    },
    {
      id: "diner", nombre: "Diner americano", local: "hamburgueseria",
      pista: "Batidos: la fresa, a la batidora (mantén pulsado). Las salchichas, a la parrilla.",
      recetas: ["hamburguesa", "perrito", "patatas", "batido"], pesos: { hamburguesa: 2, perrito: 2, patatas: 2, batido: 2 },
      ingredientes: ["pan", "carne", "queso", "lechuga", "tomate", "cebolla", "patata", "salchicha", "fresa", "platano", "pimiento"],
      estaciones: ["tabla", "parrilla", "freidora", "batidora", "fregadero", ...BASE],
      mesas: 4, llegadas: { primera: 2, cada: [12, 17] }, paciencia: 90, platosMesa: 2,
      abandonan: true, quemar: true, duracion: 270, platos: 5, semilla: 101,
      horaPunta: { desde: 140, dura: 45, prisa: 2 },
      estrellas: [295, 590, 980],
    },
    // ---------------------------------------------------------------- 🍕 pizzería
    {
      id: "pizzeria", nombre: "Pizzería", local: "pizzeria",
      pista: "Bate la harina para hacer la masa y tritura el tomate para la salsa. Al horno con queso.",
      recetas: ["pizza", "ensalada"], pesos: { pizza: 3, ensalada: 1 },
      ingredientes: ["harina", "tomate", "queso", "champi", "pimiento", "lechuga"],
      estaciones: ["tabla", "bol", "horno", "fregadero", ...BASE],
      mesas: 3, llegadas: { primera: 2, cada: [14, 20] }, paciencia: 85, platosMesa: 1,
      abandonan: true, quemar: true, duracion: 210, platos: 3, semilla: 31,
      estrellas: [140, 280, 465],
    },
    {
      id: "pasta", nombre: "Pasta italiana", local: "pizzeria",
      pista: "La pasta, a la olla (mantén pulsado para remover). La salsa, en el bol.",
      recetas: ["pasta", "pizza"], pesos: { pasta: 3, pizza: 1 },
      ingredientes: ["pasta", "tomate", "queso", "harina", "champi", "pimiento"],
      estaciones: ["tabla", "bol", "olla", "horno", "sarten", "fregadero", ...BASE],
      mesas: 4, llegadas: { primera: 2, cada: [13, 18] }, paciencia: 90, platosMesa: 1,
      abandonan: true, quemar: true, duracion: 240, platos: 4, semilla: 41,
      horaPunta: { desde: 120, dura: 40, prisa: 2 },
      estrellas: [235, 470, 780],
    },
    {
      id: "noche-italiana", nombre: "Noche italiana", local: "pizzeria",
      pista: "Tallarines frescos: la masa, a la mesa de amasar (toques) y luego a la olla. ¡Con salsa!",
      recetas: ["tallarines", "pizza", "pasta", "ensalada"], pesos: { tallarines: 3, pizza: 2, pasta: 2, ensalada: 1 },
      ingredientes: ["harina", "tomate", "queso", "champi", "pimiento", "cebolla", "lechuga", "pasta"],
      estaciones: ["tabla", "bol", "horno", "amasar", "olla", "sarten", "fregadero", ...BASE],
      mesas: 4, llegadas: { primera: 2, cada: [12, 17] }, paciencia: 100, platosMesa: 2,
      abandonan: true, quemar: true, duracion: 270, platos: 5, semilla: 111,
      horaPunta: { desde: 140, dura: 45, prisa: 2 },
      estrellas: [250, 500, 835],
    },
    // ---------------------------------------------------------------- 🔥 braserí
    {
      id: "braseria", nombre: "Braserí", local: "braseria",
      pista: "A la brasa: dale la vuelta y sácalo enseguida, ¡al punto vale más! Patatas y verduras, también.",
      recetas: ["chuleton", "escalivada", "ensalada"], pesos: { chuleton: 3, escalivada: 2, ensalada: 1 },
      ingredientes: ["chuleta", "patata", "pimiento", "cebolla", "lechuga", "tomate", "zanahoria"],
      estaciones: ["tabla", "brasa", "fregadero", ...BASE],
      mesas: 4, llegadas: { primera: 2, cada: [13, 18] }, paciencia: 95, platosMesa: 1,
      abandonan: true, quemar: true, duracion: 240, platos: 4, semilla: 121,
      estrellas: [180, 365, 605],
    },
    {
      id: "pescado-del-dia", nombre: "Pescado del día", local: "braseria",
      pista: "El pescado, a la brasa: vuelta y fuera. De primero, crema de zanahoria (tabla, olla y bol).",
      recetas: ["pescado", "crema", "ensalada"], pesos: { pescado: 3, crema: 2, ensalada: 1 },
      ingredientes: ["pescado", "patata", "lechuga", "tomate", "zanahoria", "queso", "pan"],
      estaciones: ["tabla", "bol", "olla", "brasa", "fregadero", ...BASE],
      mesas: 4, llegadas: { primera: 2, cada: [12, 17] }, paciencia: 95, platosMesa: 2,
      abandonan: true, quemar: true, duracion: 240, platos: 4, semilla: 141,
      horaPunta: { desde: 120, dura: 40, prisa: 2 },
      estrellas: [370, 745, 1240],
    },
    {
      id: "mar-y-montana", nombre: "Mar y montaña", local: "braseria",
      pista: "Pescado y chuletón a la brasa, y crema de zanahoria de primero. ¡Repartíos la brasa!",
      recetas: ["pescado", "chuleton", "crema", "escalivada"], pesos: { pescado: 2, chuleton: 2, crema: 2, escalivada: 1 },
      ingredientes: ["pescado", "chuleta", "patata", "pimiento", "cebolla", "lechuga", "zanahoria", "queso", "pan", "tomate"],
      estaciones: ["tabla", "bol", "olla", "brasa", "fregadero", ...BASE],
      mesas: 4, llegadas: { primera: 2, cada: [12, 17] }, paciencia: 100, platosMesa: 2,
      abandonan: true, quemar: true, duracion: 300, platos: 5, semilla: 131,
      horaPunta: { desde: 150, dura: 50, prisa: 2 },
      estrellas: [415, 830, 1380],
    },
    // ---------------------------------------------------------------- 🍽️ el final
    {
      id: "completo", nombre: "Restaurante completo", local: "restaurante",
      pista: "¡Todo abierto! Repartíos el trabajo: uno corta, otro cocina y otro sirve.",
      recetas: ["ensalada", "hamburguesa", "pizza", "pasta", "tortilla"],
      ingredientes: ["tomate", "lechuga", "queso", "carne", "champi", "cebolla", "zanahoria", "pimiento", "huevo", "pasta", "pan", "harina"],
      estaciones: ["tabla", "bol", "horno", "parrilla", "sarten", "olla", "fregadero", ...BASE],
      mesas: 4, llegadas: { primera: 2, cada: [12, 17] }, paciencia: 100, platosMesa: 2,
      abandonan: true, quemar: true, duracion: 300, platos: 5, semilla: 61,
      horaPunta: { desde: 150, dura: 50, prisa: 2 },
      estrellas: [330, 660, 1100],
    },
    {
      id: "libre", nombre: "Cocina libre", libre: true, abierto: true, local: "restaurante",
      pista: "Sin prisas: nada se quema y nadie se va. ¡Inventa tus platos!",
      recetas: ["ensalada", "hamburguesa", "pizza", "pasta", "tortilla", "bocadillo", "crep", "crema"],
      ingredientes: ["tomate", "lechuga", "queso", "carne", "champi", "cebolla", "zanahoria", "pimiento", "huevo", "pasta", "pan", "harina"],
      estaciones: ["tabla", "bol", "horno", "parrilla", "sarten", "olla", "fregadero", ...BASE],
      mesas: 4, llegadas: { primera: 3, cada: [14, 22] }, paciencia: 120, platosMesa: 1,
      abandonan: false, quemar: false, platos: 6, semilla: 71,
    },
  ];

  return NIVELES;
});
