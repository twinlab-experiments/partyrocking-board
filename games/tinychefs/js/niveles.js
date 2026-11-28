// Tiny Chefs: los niveles (datos). Cada nivel activa solo las estaciones y los ingredientes que
// necesita: se aprende una cosa nueva cada vez.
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
    {
      id: "primera-ensalada", nombre: "Mi primera ensalada",
      pista: "Arrastra la lechuga y el tomate a la tabla, córtalos con 4 toques y llévalos al plato.",
      recetas: ["ensalada"], ingredientes: ["lechuga", "tomate", "zanahoria"],
      estaciones: ["tabla", ...BASE],
      mesas: 3, llegadas: { primera: 1.5, cada: [12, 16] }, paciencia: 100, platosMesa: 1,
      abandonan: false, quemar: false, objetivo: 4, platos: 4, semilla: 11, guia: true,
      estrellas: [90, 120, 145],
    },
    {
      id: "hamburgueseria", nombre: "Hamburguesería",
      pista: "La carne, a la parrilla. ¡Dale la vuelta a mitad! Pan, queso y lechuga al plato.",
      recetas: ["hamburguesa", "ensalada"], pesos: { hamburguesa: 3, ensalada: 1 },
      ingredientes: ["pan", "carne", "queso", "lechuga", "tomate", "cebolla"],
      estaciones: ["tabla", "parrilla", ...BASE],
      mesas: 3, llegadas: { primera: 2, cada: [14, 20] }, paciencia: 80, platosMesa: 1,
      abandonan: true, quemar: true, duracion: 180, platos: 5, semilla: 21, guia: true,
      estrellas: [170, 340, 560],
    },
    {
      id: "pizzeria", nombre: "Pizzería",
      pista: "Bate la harina para hacer la masa y tritura el tomate para la salsa. Al horno con queso.",
      recetas: ["pizza", "ensalada"], pesos: { pizza: 3, ensalada: 1 },
      ingredientes: ["harina", "tomate", "queso", "champi", "pimiento", "lechuga"],
      estaciones: ["tabla", "bol", "horno", "fregadero", ...BASE],
      mesas: 3, llegadas: { primera: 2, cada: [14, 20] }, paciencia: 85, platosMesa: 1,
      abandonan: true, quemar: true, duracion: 210, platos: 3, semilla: 31,
      estrellas: [140, 280, 465],
    },
    {
      id: "pasta", nombre: "Pasta italiana",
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
      id: "desayuno", nombre: "Desayuno divertido",
      pista: "Bate los huevos en el bol y cuájalos en la sartén. ¡Toca la sartén para saltear!",
      recetas: ["tortilla", "ensalada"], pesos: { tortilla: 3, ensalada: 1 },
      ingredientes: ["huevo", "champi", "cebolla", "pan", "lechuga", "tomate"],
      estaciones: ["tabla", "bol", "sarten", "fregadero", ...BASE],
      mesas: 4, llegadas: { primera: 2, cada: [11, 16] }, paciencia: 80, platosMesa: 2,
      abandonan: true, quemar: true, duracion: 210, platos: 4, semilla: 51,
      horaPunta: { desde: 100, dura: 35, prisa: 2 },
      estrellas: [200, 400, 670],
    },
    {
      id: "completo", nombre: "Restaurante completo",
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
      id: "libre", nombre: "Cocina libre", libre: true, abierto: true,
      pista: "Sin prisas: nada se quema y nadie se va. ¡Inventa tus platos!",
      recetas: ["ensalada", "hamburguesa", "pizza", "pasta", "tortilla"],
      ingredientes: ["tomate", "lechuga", "queso", "carne", "champi", "cebolla", "zanahoria", "pimiento", "huevo", "pasta", "pan", "harina"],
      estaciones: ["tabla", "bol", "horno", "parrilla", "sarten", "olla", "fregadero", ...BASE],
      mesas: 4, llegadas: { primera: 3, cada: [14, 22] }, paciencia: 120, platosMesa: 1,
      abandonan: false, quemar: false, platos: 6, semilla: 71,
    },
  ];

  return NIVELES;
});
