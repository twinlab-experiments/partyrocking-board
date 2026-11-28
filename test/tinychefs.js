// Pruebas de Tiny Chefs sin navegador: recetas (datos), estaciones y transformaciones, varias
// manos a la vez sin duplicar nada, platos y fregadero, comensales y paciencia, puntos,
// estrellas y modos. Y unos cocineros de prueba que juegan cada nivel solo con las operaciones
// semánticas (coger, soltar, tocar, mantener): uno solo saca ★★ y dos a la vez, ★★★.
//   npm test
const assert = require("assert");
const R = "../games/tinychefs/js/";
const C = require(R + "config.js");
const Recetas = require(R + "recetas.js");
const Cocina = require(R + "cocina.js");
const Comensales = require(R + "comensales.js");
const Partida = require(R + "partida.js");
const NIVELES = require(R + "niveles.js");
const Cocinero = require(R + "cocinero.js");
const Editor = require(R + "editor-nivel.js");
const Locales = require(R + "locales.js");
const GestorNiveles = require("../public/lib/gestor-niveles.js");

let pruebas = 0;
function prueba(nombre, fn) { fn(); pruebas++; console.log("  ✓ " + nombre); }

const TODO = { estaciones: Object.keys(C.estaciones), quemar: true };
const cocina = (nivel = TODO) => { const k = new Cocina(C); k.cargar(nivel); return k; };
const pasar = (k, s) => { for (let t = 0; t < s * 60; t++) k.actualizar(1 / 60); };
const E = (est, i) => ({ tipo: "estacion", est, i });

// Lleva un ingrediente de la despensa a una estación (con la mano `q`).
function llevar(k, ing, est, i, q = "a") {
  assert.ok(k.coger(q, { tipo: "despensa", ing }), `coger ${ing}`);
  return k.soltar(q, E(est, i));
}
function mover(k, desde, i, a, j, q = "a") {
  assert.ok(k.coger(q, { tipo: "hueco", est: desde, i }), `coger de ${desde}`);
  return k.soltar(q, E(a, j));
}
function cortar(k, i = 0) { for (let n = 0; n < C.estaciones.tabla.toques; n++) k.tocar("tabla", i); }
function batir(k, s = C.estaciones.bol.segundos + 0.1) { k.empezarAccion("b", "bol", 0); pasar(k, s); k.terminarAccion("b"); }

console.log("Tiny Chefs:");

// ---------------------------------------------------------------- datos

prueba("las recetas se pueden preparar con lo que hay (datos sin errores)", () => {
  assert.deepStrictEqual(Recetas.validar(), []);
  const n = Recetas.despensa().length;
  assert.ok(n >= 12 && n <= 24, `entre 12 y 24 ingredientes (${n})`);
  assert.deepStrictEqual(Object.keys(Recetas.RECETAS).sort(), ["batido", "bocadillo", "chuleton", "crema", "crep", "ensalada", "escalivada", "hamburguesa", "pasta", "patatas", "perrito", "pescado", "pizza", "tallarines", "tortilla", "tostadas"]);
  assert.deepStrictEqual(Recetas.camino("huevo", "cocinado"), ["bol", "sarten"]);
  assert.deepStrictEqual(Recetas.estacionesDe("pizza").sort(), ["bol", "emplatado", "horno", "tabla"]);
});

prueba("recetas del merendero: crema (tabla, olla y bol), crep (masa a la sartén) y bocadillo sin confundirse con la hamburguesa", () => {
  const T = (ing, estado) => ({ ing, estado });
  assert.deepStrictEqual(Recetas.camino("zanahoria", "batido"), ["tabla", "olla", "bol"]);
  assert.deepStrictEqual(Recetas.camino("harina", "cocinado"), ["bol", "sarten"]);
  assert.strictEqual(Recetas.transformacion(T("harina", "batido"), "horno"), null, "la masa en el horno sigue siendo para la pizza (montaje)");
  assert.strictEqual(Recetas.nombre(T("zanahoria", "batido")), "Crema de zanahoria");
  assert.deepStrictEqual(Recetas.recetaDe([T("zanahoria", "batido"), T("pan", "crudo")]), { id: "crema", extras: 1 });
  assert.deepStrictEqual(Recetas.recetaDe([T("harina", "cocinado"), T("queso", "crudo"), T("champi", "cocinado")]), { id: "crep", extras: 2 });
  assert.deepStrictEqual(Recetas.recetaDe([T("pan", "crudo"), T("queso", "crudo"), T("tomate", "cortado"), T("lechuga", "cortado")]), { id: "bocadillo", extras: 1 });
  const burger = [T("pan", "crudo"), T("queso", "crudo"), T("tomate", "cortado"), T("lechuga", "cortado"), T("carne", "asado")];
  assert.strictEqual(Recetas.recetaDe(burger).id, "hamburguesa", "con carne asada es una hamburguesa");
  assert.ok(Recetas.cabeEnPlato([T("pan", "crudo"), T("queso", "crudo")], T("tomate", "cortado"), ["bocadillo"]));
  assert.ok(!Recetas.cabeEnPlato([T("pan", "crudo")], T("carne", "asado"), ["bocadillo", "crep", "crema"]), "en el merendero no hay hamburguesas");
});

prueba("cada nivel tiene las estaciones e ingredientes de sus recetas, y mesas, tiempo y estrellas razonables", () => {
  assert.strictEqual(NIVELES.filter((n) => !n.libre).length, 13);
  assert.deepStrictEqual(Locales.validar(C), []);
  // tres niveles por local, en orden, y el restaurante completo al final
  const locales = NIVELES.filter((n) => !n.libre).map((n) => n.local);
  assert.deepStrictEqual(locales, ["casera", "casera", "casera", "hamburgueseria", "hamburgueseria", "hamburgueseria", "pizzeria", "pizzeria", "pizzeria", "braseria", "braseria", "braseria", "restaurante"]);
  for (const n of NIVELES) {
    // sus estaciones están en su local, y sus ingredientes caben en la despensa (12 casillas)
    for (const e of n.estaciones) assert.ok(Locales.estaciones(n.local).includes(e), `${n.id}: ${e} no está en el local ${n.local}`);
    assert.ok(n.ingredientes.length <= 12, `${n.id}: más de 12 ingredientes`);
    for (const r of n.recetas) {
      for (const e of Recetas.estacionesDe(r)) assert.ok(n.estaciones.includes(e), `${n.id}: ${r} necesita ${e}`);
      for (const i of Recetas.ingredientesDe(r)) assert.ok(n.ingredientes.includes(i), `${n.id}: ${r} necesita ${i}`);
    }
    assert.ok(n.mesas >= 3 && n.mesas <= 4, n.id);
    if (n.libre) continue;
    assert.ok(n.duracion ? n.duracion >= 180 && n.duracion <= 300 : n.objetivo > 0, `${n.id}: entre 3 y 5 minutos, o un objetivo`);
    assert.ok(n.estrellas.length === 3 && n.estrellas[0] < n.estrellas[1] && n.estrellas[1] < n.estrellas[2], n.id);
  }
});

prueba("platos: solo lo que es de alguna receta, sin repetir; la receta sale con sus extras", () => {
  const T = (ing, estado) => ({ ing, estado });
  assert.ok(Recetas.cabeEnPlato([], T("lechuga", "cortado")));
  assert.ok(!Recetas.cabeEnPlato([], T("lechuga", "crudo")), "lechuga sin cortar, no");
  assert.ok(!Recetas.cabeEnPlato([T("lechuga", "cortado")], T("lechuga", "cortado")), "sin repetir");
  assert.ok(!Recetas.cabeEnPlato([T("lechuga", "cortado")], T("huevo", "cocinado"), ["ensalada"]));
  assert.ok(!Recetas.cabeEnPlato([], T("carne", "quemado")));
  assert.strictEqual(Recetas.recetaDe([T("lechuga", "cortado")]), null, "a la ensalada le falta el tomate");
  assert.deepStrictEqual(Recetas.recetaDe([T("lechuga", "cortado"), T("tomate", "cortado"), T("zanahoria", "cortado")]), { id: "ensalada", extras: 1 });
  const pizza = { ing: "pizza", estado: "horneado", partes: ["harina", "tomate", "queso", "champi"] };
  assert.deepStrictEqual(Recetas.recetaDe([pizza]), { id: "pizza", extras: 1 }, "los extras de la pizza van en el montaje");
});

// ---------------------------------------------------------------- estaciones

prueba("ensalada: cortar con 4 toques, al plato y lista", () => {
  const k = cocina();
  assert.ok(llevar(k, "lechuga", "tabla").ok);
  assert.strictEqual(k.estadoHueco("tabla", 0), "cargada");
  k.tocar("tabla"); k.tocar("tabla"); k.tocar("tabla");
  assert.strictEqual(k.estadoHueco("tabla", 0), "procesando");
  assert.strictEqual(k.item("tabla", 0).estado, "crudo");
  k.tocar("tabla");
  assert.strictEqual(k.estadoHueco("tabla", 0), "lista");
  assert.strictEqual(k.item("tabla", 0).estado, "cortado");
  const platos = [];
  k.on("plato", (e) => platos.push(e));
  assert.ok(mover(k, "tabla", 0, "emplatado", 0).ok);
  assert.ok(llevar(k, "tomate", "tabla").ok);
  cortar(k);
  assert.ok(mover(k, "tabla", 0, "emplatado", 0).ok);
  assert.deepStrictEqual(platos[1].receta, { id: "ensalada", extras: 0 });
  assert.strictEqual(k.item("emplatado", 0).contenido.length, 2);
});

prueba("lo que no se hace en una estación, no entra (y vuelve a su sitio)", () => {
  const k = cocina();
  assert.strictEqual(llevar(k, "tomate", "parrilla").ok, false, "tomate a la parrilla, no");
  assert.strictEqual(llevar(k, "pan", "tabla").ok, false, "el pan no se corta");
  assert.ok(llevar(k, "carne", "parrilla").ok);
  assert.strictEqual(mover(k, "parrilla", 0, "tabla", 0).ok, false);
  assert.ok(k.item("parrilla", 0), "la carne sigue en la parrilla");
  assert.strictEqual(k.agarres.size, 0);
  assert.strictEqual(llevar(k, "carne", "emplatado").ok, false, "carne cruda al plato, no");
});

prueba("parrilla: se para a mitad hasta darle la vuelta; luego se asa y, si se deja, se quema", () => {
  const k = cocina();
  const sucesos = [];
  for (const s of ["voltear", "transformado", "aviso", "quemado"]) k.on(s, () => sucesos.push(s));
  llevar(k, "carne", "parrilla", 1);
  pasar(k, C.estaciones.parrilla.segundos);
  assert.strictEqual(k.estadoHueco("parrilla", 1), "bloqueada");
  assert.strictEqual(k.progreso("parrilla", 1), C.estaciones.parrilla.voltear);
  k.tocar("parrilla", 1);
  pasar(k, C.estaciones.parrilla.segundos * 0.5 + 0.1);
  assert.strictEqual(k.item("parrilla", 1).estado, "asado");
  pasar(k, C.estaciones.parrilla.quemar + 0.1);
  assert.strictEqual(k.item("parrilla", 1).estado, "quemado");
  assert.deepStrictEqual(sucesos, ["voltear", "transformado", "aviso", "quemado"]);
  assert.strictEqual(mover(k, "parrilla", 1, "emplatado", 0).ok, false, "lo quemado no va al plato");
  assert.ok(mover(k, "parrilla", 1, "papelera").ok, "a la papelera");
  assert.strictEqual(k.item("parrilla", 1), null);
});

prueba("sin quemar (nivel tranquilo o modo libre) la comida espera lista todo lo que haga falta", () => {
  const k = cocina({ ...TODO, quemar: false });
  llevar(k, "pasta", "olla");
  pasar(k, C.estaciones.olla.segundos + 60);
  assert.strictEqual(k.item("olla", 0).estado, "hervido");
});

prueba("bol: batir manteniendo pulsado (dos manos, el doble de rápido); olla: remover acelera", () => {
  const k = cocina();
  llevar(k, "huevo", "bol");
  k.empezarAccion("x", "bol", 0); k.empezarAccion("y", "bol", 0);
  pasar(k, C.estaciones.bol.segundos / 2 + 0.05);
  assert.strictEqual(k.item("bol", 0).estado, "batido");
  k.terminarAccion("x"); k.terminarAccion("y");
  llevar(k, "pasta", "olla");
  k.empezarAccion("z", "olla", 0);
  pasar(k, C.estaciones.olla.segundos / C.estaciones.olla.remover + 0.05);
  assert.strictEqual(k.item("olla", 0).estado, "hervido");
  assert.strictEqual(k.empezarAccion("z", "tabla", 0), false, "la tabla no se mantiene: se toca");
});

prueba("tortilla y pasta: bol → sartén (tocar saltea) y olla + salsa", () => {
  const k = cocina();
  llevar(k, "huevo", "bol"); batir(k);
  assert.ok(mover(k, "bol", 0, "sarten").ok);
  const t0 = k.progreso("sarten", 0);
  k.tocar("sarten");
  assert.ok(k.progreso("sarten", 0) > t0, "saltear adelanta");
  pasar(k, C.estaciones.sarten.segundos);
  assert.strictEqual(k.item("sarten", 0).estado, "cocinado");
  assert.ok(mover(k, "sarten", 0, "emplatado", 0).ok);
  assert.strictEqual(Recetas.recetaDe(k.item("emplatado", 0).contenido).id, "tortilla");
  llevar(k, "pasta", "olla"); pasar(k, C.estaciones.olla.segundos + 0.1);
  llevar(k, "tomate", "tabla"); cortar(k); mover(k, "tabla", 0, "bol"); batir(k);
  assert.ok(mover(k, "olla", 0, "emplatado", 1).ok);
  assert.ok(mover(k, "bol", 0, "emplatado", 1).ok);
  assert.strictEqual(Recetas.recetaDe(k.item("emplatado", 1).contenido).id, "pasta");
});

prueba("pizza: masa, salsa y queso se montan en el horno (con extras) y se hornea", () => {
  const k = cocina();
  llevar(k, "harina", "bol"); batir(k);
  assert.ok(mover(k, "bol", 0, "horno").ok);
  assert.strictEqual(k.estadoHueco("horno", 0), "cargada");
  assert.strictEqual(llevar(k, "lechuga", "horno").ok, false, "la lechuga no va en la pizza");
  llevar(k, "champi", "tabla"); cortar(k); assert.ok(mover(k, "tabla", 0, "horno").ok);
  llevar(k, "tomate", "tabla"); cortar(k); mover(k, "tabla", 0, "bol"); batir(k); assert.ok(mover(k, "bol", 0, "horno").ok);
  assert.strictEqual(k.item("horno", 0), null, "aún falta el queso");
  assert.ok(llevar(k, "queso", "horno").ok);
  assert.strictEqual(k.item("horno", 0).ing, "pizza");
  assert.strictEqual(k.montaje.length, 0);
  // unos segundos para añadir extras antes de hornear (sin repetir, y nada que no sea un extra)
  pasar(k, C.estaciones.horno.arranque / 2);
  assert.strictEqual(k.progreso("horno", 0), 0, "aún no hornea");
  llevar(k, "pimiento", "tabla"); cortar(k);
  assert.ok(mover(k, "tabla", 0, "horno").ok, "pimiento de última hora");
  llevar(k, "champi", "tabla"); cortar(k);
  assert.strictEqual(mover(k, "tabla", 0, "horno").ok, false, "el champiñón ya lo lleva");
  assert.strictEqual(llevar(k, "queso", "horno").ok, false);
  // un toque la mete ya en el horno
  assert.ok(k.tocar("horno").ok);
  assert.strictEqual(k.item("horno", 0).espera, 0);
  llevar(k, "cebolla", "tabla", 0);
  pasar(k, C.estaciones.horno.segundos + 0.1);
  assert.strictEqual(k.item("horno", 0).estado, "horneado");
  assert.ok(mover(k, "horno", 0, "emplatado", 0).ok);
  assert.deepStrictEqual(Recetas.recetaDe(k.item("emplatado", 0).contenido), { id: "pizza", extras: 2 });
  // sin tocar, empieza sola al acabar la espera
  const k2 = cocina();
  k2.montaje = [{ ing: "harina", estado: "batido" }, { ing: "tomate", estado: "batido" }];
  llevar(k2, "queso", "horno");
  pasar(k2, C.estaciones.horno.arranque + 1);
  assert.ok(k2.progreso("horno", 0) > 0);
});

prueba("lo montado en el horno a medias se puede tirar (y solo a la papelera)", () => {
  const k = cocina();
  llevar(k, "harina", "bol"); batir(k); mover(k, "bol", 0, "horno");
  assert.strictEqual(k.montaje.length, 1);
  assert.ok(k.coger("a", { tipo: "montaje", est: "horno" }));
  assert.strictEqual(k.coger("b", { tipo: "montaje", est: "horno" }), null, "ya lo lleva a");
  assert.strictEqual(llevar(k, "queso", "horno", 0, "c").ok, false, "mientras se lleva, no se añade nada");
  assert.strictEqual(k.soltar("a", E("encimera")).ok, false);
  assert.strictEqual(k.montaje.length, 1, "vuelve al horno");
  k.coger("a", { tipo: "montaje", est: "horno" });
  assert.ok(k.soltar("a", E("papelera")).ok);
  assert.strictEqual(k.montaje.length, 0);
  assert.ok(llevar(k, "queso", "horno").ok, "el horno vuelve a estar libre");
});

prueba("varias manos: un alimento no lo cogen dos, un hueco no lo ocupan dos y nada se duplica", () => {
  const k = cocina();
  llevar(k, "lechuga", "tabla");
  assert.ok(k.coger("A", { tipo: "hueco", est: "tabla", i: 0 }));
  assert.strictEqual(k.coger("B", { tipo: "hueco", est: "tabla", i: 0 }), null, "ya lo lleva A");
  assert.strictEqual(k.tocar("tabla", 0).ok, false, "mientras se lleva, no se corta");
  k.cancelar("A");
  assert.ok(k.item("tabla", 0) && !k.item("tabla", 0).agarrado, "cancelar lo deja donde estaba");
  // dos manos sueltan a la vez en el único hueco de la tabla: entra uno, el otro vuelve
  mover(k, "tabla", 0, "encimera", 0);
  k.coger("A", { tipo: "despensa", ing: "tomate" });
  k.coger("B", { tipo: "hueco", est: "encimera", i: 0 });
  assert.ok(k.soltar("A", E("tabla")).ok);
  assert.strictEqual(k.soltar("B", E("tabla")).ok, false);
  const inv = k.inventario();
  assert.deepStrictEqual(inv.items.map((a) => a.ing).sort(), ["lechuga", "tomate"]);
  assert.strictEqual(k.item("encimera", 0).ing, "lechuga", "la lechuga volvió a la encimera");
  // una mano corta mientras otra mueve platos
  k.coger("C", { tipo: "plato", i: 1 });
  cortar(k);
  assert.strictEqual(k.item("tabla", 0).estado, "cortado");
  assert.strictEqual(k.coger("D", { tipo: "plato", i: 1 }), null, "el plato lo lleva C");
  k.cancelar("C");
  // coger otra cosa suelta lo anterior
  k.coger("E", { tipo: "hueco", est: "tabla", i: 0 });
  k.coger("E", { tipo: "despensa", ing: "pan" });
  assert.ok(!k.item("tabla", 0).agarrado);
});

prueba("platos: se sirven, vuelven sucios, se friegan y vuelven a la pila; la papelera vacía un plato", () => {
  const k = cocina({ ...TODO, platos: 2 });
  assert.strictEqual(k.pila, 0, "los dos platos están en el emplatado");
  k.servir = () => ({ ok: true });
  assert.strictEqual(k.coger("a", { tipo: "plato", i: 0 }) && k.soltar("a", { tipo: "mesa", mesa: 0 }).ok, false, "un plato vacío no se sirve");
  llevar(k, "lechuga", "tabla"); cortar(k); mover(k, "tabla", 0, "emplatado", 0);
  k.coger("a", { tipo: "plato", i: 0 });
  assert.ok(k.soltar("a", { tipo: "mesa", mesa: 0 }).ok);
  assert.strictEqual(k.item("emplatado", 0), null, "no quedan platos limpios");
  assert.strictEqual(k.estadoHueco("emplatado", 0), "bloqueada");
  k.platoSucio();
  assert.strictEqual(k.sucios, 1);
  for (let n = 0; n < C.estaciones.fregadero.toques; n++) k.tocar("fregadero");
  assert.strictEqual(k.sucios, 0);
  assert.ok(k.item("emplatado", 0), "el plato fregado vuelve al emplatado");
  // papelera
  llevar(k, "tomate", "tabla"); cortar(k); mover(k, "tabla", 0, "emplatado", 1);
  k.coger("a", { tipo: "plato", i: 1 });
  assert.ok(k.soltar("a", E("papelera")).ok);
  assert.strictEqual(k.item("emplatado", 1).contenido.length, 0, "el plato se queda, vacío");
  // sin fregadero en el nivel, los platos vuelven limpios solos
  const k2 = cocina({ estaciones: ["tabla", "emplatado"], platos: 2 });
  k2.platoSucio();
  assert.strictEqual(k2.pila, 1);
});

prueba("molinillo: sazonar un plato con algo; el cuchillo corta como un toque", () => {
  const k = cocina();
  llevar(k, "lechuga", "tabla");
  for (let n = 0; n < 4; n++) assert.ok(k.utensilio("u", "cuchillo", "tabla", 0).ok);
  assert.strictEqual(k.item("tabla", 0).estado, "cortado");
  assert.strictEqual(k.utensilio("u", "cuchillo", "bol", 0).ok, false);
  mover(k, "tabla", 0, "emplatado", 1);
  k.utensilio("m", "molinillo", "emplatado", 1);
  pasar(k, C.estaciones.emplatado.sazonar + 0.05);
  k.terminarAccion("m");
  assert.strictEqual(k.item("emplatado", 1).sazonado, 1);
  assert.strictEqual(k.item("emplatado", 0).sazonado, 0, "solo el plato de debajo");
});

// ---------------------------------------------------------------- comedor y partida

function montar(niveles = NIVELES, i = 0) {
  const k = new Cocina(C), cm = new Comensales(C);
  const p = new Partida(k, cm, new GestorNiveles(niveles, undefined, "tinychefs.progreso"), C);
  p.cargarNivel(i);
  return { k, cm, p };
}
const correr = (p, s) => { for (let t = 0; t < s * 60 && p.estado === "jugando"; t++) p.actualizar(1 / 60); };

prueba("locales: cada uno pone sus estaciones en las casillas; el nivel solo abre las de su local", () => {
  // las zonas: el restaurante, como siempre; la hamburguesería, con la freidora donde estaba el horno
  const r = Locales.zonas(C, "restaurante").estaciones, h = Locales.zonas(C, "hamburgueseria").estaciones;
  assert.deepStrictEqual([r.horno.x, r.horno.y], [C.casillas.G1.x, C.casillas.G1.y]);
  assert.ok(!h.horno && h.freidora && h.freidora.casilla === "FR");
  assert.deepStrictEqual([h.fregadero.x, h.fregadero.y, h.emplatado.huecos], [r.fregadero.x, r.fregadero.y, r.emplatado.huecos], "las fijas, en el mismo sitio");
  assert.deepStrictEqual(Locales.zonas(C, "braseria").decor.map((d) => d.id), ["lenera"]);
  // V2.3: cada local con su forma de cocina; las estaciones en casillas propias, con su sprite a medida
  assert.deepStrictEqual([h.parrilla.w, h.parrilla.huecos.length, h.parrilla.sprite], [628, 3, "stations/hamburgueseria/parrilla.png"]);
  assert.strictEqual(h.tabla.sprite, undefined, "la tabla va en una casilla normal: su sprite de siempre");
  const b = Locales.zonas(C, "braseria").estaciones;
  assert.ok(b.brasa.y > b.tabla.y && b.brasa.y < b.bol.y, "la brasa, en el centro");
  assert.strictEqual(new Cocina(C).cargar({ local: "braseria", estaciones: ["brasa", "emplatado"] }) || true, true);
  const kb = new Cocina(C); kb.cargar({ local: "braseria", estaciones: ["brasa", "emplatado"], ingredientes: ["chuleta"] });
  assert.strictEqual(kb.huecos.brasa.length, 3, "la brasa del braserí tiene tres huecos");
  // sin sitio en su local, una estación no se abre (p. ej. un nivel del editor que mezcla locales)
  const k = new Cocina(C);
  k.cargar({ local: "casera", estaciones: ["tabla", "parrilla", "tostadora", "emplatado"], ingredientes: ["pan"] });
  assert.ok(k.activa("tostadora") && k.activa("tabla") && !k.activa("parrilla"));
  assert.strictEqual(Locales.para(["freidora", "horno"]), null, "la freidora y el horno no están en el mismo local");
});

prueba("estaciones de los locales: tostadora y freidora cuecen solas, la batidora se mantiene, la mesa de amasar va a toques", () => {
  const k = new Cocina(C);
  k.cargar({ local: "hamburgueseria", estaciones: ["tabla", "freidora", "batidora", "emplatado", "papelera"], ingredientes: ["patata", "fresa"], quemar: true });
  const poner = (ing, est) => { k.coger("m", { tipo: "despensa", ing }); return k.soltar("m", { tipo: "estacion", est }).ok; };
  assert.ok(poner("patata", "tabla"));
  for (let n = 0; n < C.estaciones.tabla.toques; n++) k.tocar("tabla", 0);
  k.coger("m", { tipo: "hueco", est: "tabla", i: 0 });
  assert.ok(k.soltar("m", { tipo: "estacion", est: "freidora" }).ok);
  for (let t = 0; t < C.estaciones.freidora.segundos * 60 + 2; t++) k.actualizar(1 / 60);
  assert.strictEqual(k.item("freidora", 0).estado, "frito");
  for (let t = 0; t < C.estaciones.freidora.quemar * 60 + 2; t++) k.actualizar(1 / 60);
  assert.strictEqual(k.item("freidora", 0).estado, "quemado", "si se deja, se quema");
  assert.ok(poner("fresa", "batidora"));
  for (let t = 0; t < 60; t++) k.actualizar(1 / 60);
  assert.strictEqual(k.item("batidora", 0).progreso, 0, "la batidora no bate sola");
  k.empezarAccion("m", "batidora", 0);
  for (let t = 0; t < C.estaciones.batidora.segundos * 60 + 2; t++) k.actualizar(1 / 60);
  assert.strictEqual(k.item("batidora", 0).estado, "batido");
  const k2 = new Cocina(C);
  k2.cargar({ local: "pizzeria", estaciones: ["amasar", "emplatado"], ingredientes: ["harina"] });
  k2._poner("amasar", 0, { ing: "harina", estado: "batido" }, "estirado");
  for (let n = 0; n < C.estaciones.amasar.toques; n++) k2.tocar("amasar", 0);
  assert.strictEqual(k2.item("amasar", 0).estado, "estirado");
});

prueba("brasa: se le da la vuelta y, si se saca enseguida, está «al punto» y el plato vale más", () => {
  const nivel = NIVELES.find((n) => n.id === "braseria");
  const servir = (espera) => {
    const { k, p, cm } = montar([{ ...nivel, llegadas: { primera: 0.1, cada: [99, 99] } }]);
    correr(p, 0.5);
    const mesa = cm.mesas.find((m) => m.estado !== "libre");
    mesa.pedido = [{ receta: "chuleton", servido: false }]; mesa.estado = "esperando";
    for (const ing of ["chuleta", "patata"]) {
      k.coger("m", { tipo: "despensa", ing }); assert.ok(k.soltar("m", { tipo: "estacion", est: "brasa" }).ok);
    }
    const ok = () => [0, 1].every((i) => k.item("brasa", i).hecho === "brasa");
    for (let t = 0; t < 60 * 30 && !ok(); t++) { p.actualizar(1 / 60); [0, 1].forEach((i) => { if (k.item("brasa", i).bloqueado) k.tocar("brasa", i); }); }
    assert.ok(ok(), "se asan (con su vuelta)");
    correr(p, espera);
    for (const i of [0, 1]) { k.coger("m", { tipo: "hueco", est: "brasa", i }); assert.ok(k.soltar("m", { tipo: "estacion", est: "emplatado", i: 0 }).ok); }
    const antes = p.puntos;
    k.coger("m", { tipo: "plato", i: 0 });
    assert.ok(k.soltar("m", { tipo: "mesa", mesa: mesa.i }).ok);
    return p.puntos - antes;
  };
  const alPunto = servir(0.5), pasado = servir(C.estaciones.brasa.punto + 1);
  assert.ok(alPunto - pasado >= C.puntos.punto - 1, `al punto ${alPunto}, pasado ${pasado}`);
});

prueba("diario: apunta cada partida terminada (servidos, esperas, quemados, rechazos) y la resume por nivel", () => {
  const Diario = require(R + "diario.js");
  const almacen = Diario.memoria();
  const nivel = { ...NIVELES.find((n) => n.id === "hamburgueseria"), llegadas: { primera: 0.2, cada: [99, 99] }, duracion: 30 };
  const k = new Cocina(C), cm = new Comensales(C);
  const p = new Partida(k, cm, new GestorNiveles([nivel], undefined, "x"), C);
  const d = new Diario(almacen);
  d.seguir({ cocina: k, comensales: cm, partida: p });
  p.cargarNivel(0);
  correr(p, 1);
  const mesa = cm.mesas.find((m) => m.estado !== "libre");
  mesa.pedido = [{ receta: "ensalada", servido: false }];
  for (const ing of ["lechuga", "tomate"]) {
    k.coger("m", { tipo: "despensa", ing }); k.soltar("m", { tipo: "estacion", est: "tabla" });
    for (let n = 0; n < 4; n++) k.tocar("tabla", 0);
    k.coger("m", { tipo: "hueco", est: "tabla", i: 0 }); k.soltar("m", { tipo: "estacion", est: "emplatado", i: 0 });
  }
  k.coger("m", { tipo: "despensa", ing: "carne" }); k.soltar("m", { tipo: "estacion", est: "emplatado", i: 1 });   // carne cruda al plato: no
  correr(p, 2);
  k.coger("m", { tipo: "plato", i: 0 }); assert.ok(k.soltar("m", { tipo: "mesa", mesa: mesa.i }).ok);
  correr(p, 40);
  const [f] = d.fichas();
  assert.ok(f, "la partida terminada queda apuntada");
  assert.strictEqual(f.nivel, "hamburgueseria"); assert.strictEqual(f.local, "hamburgueseria");
  assert.deepStrictEqual(f.servidosPor, { ensalada: 1 });
  assert.ok(f.esperas.length === 1 && f.esperas[0] >= 2, "la espera: desde que llegaron");
  assert.ok(Object.values(f.rechazos).reduce((a, b) => a + b, 0) >= 1, "el plato que no pega");
  const [r] = Diario.resumen(d.fichas());
  assert.strictEqual(r.partidas, 1); assert.strictEqual(r.servidos, 100);
  assert.match(Diario.csv(d.fichas()).split(String.fromCharCode(10))[1], /^.+;hamburgueseria;hamburgueseria;/);
  // las partidas que no se acaban no cuentan
  p.cargarNivel(0); correr(p, 3); p.cargarNivel(0);
  assert.strictEqual(d.fichas().length, 1);
});

prueba("comensales: llegan, piden con dibujos, se les acaba la paciencia y se van (si el nivel lo dice)", () => {
  const nivel = { ...NIVELES[1], llegadas: { primera: 0.5, cada: [1, 1] }, paciencia: 10, duracion: 100 };
  const { cm, p } = montar([nivel]);
  const sucesos = [];
  cm.on("llegan", () => sucesos.push("llegan"));
  cm.on("seVan", ({ contentos }) => sucesos.push(contentos ? "contentos" : "se cansan"));
  correr(p, 4);
  assert.strictEqual(cm.mesas.filter((m) => m.estado === "esperando").length, 3, "las tres mesas ocupadas");
  for (const m of cm.mesas) for (const q of m.pedido) assert.ok(nivel.recetas.includes(q.receta));
  correr(p, 12);
  assert.ok(sucesos.includes("se cansan"));
  assert.ok(p.perdidos >= 1);
  // modo libre: la paciencia no baja y nadie se va
  const libre = montar([{ ...NIVELES.find((n) => n.libre), llegadas: { primera: 0.5, cada: [1, 1] }, paciencia: 5 }]);
  correr(libre.p, 30);
  assert.ok(libre.cm.mesas.every((m) => m.estado === "esperando" && libre.cm.paciencia(m) === 1));
  assert.strictEqual(libre.p.tiempo, null);
  assert.strictEqual(libre.k.quemar, false);
});

prueba("el mismo nivel trae siempre los mismos comensales (semilla)", () => {
  const pedidos = () => { const { cm, p } = montar(NIVELES, 5); correr(p, 40); return JSON.stringify(cm.mesas.map((m) => m.pedido)); };
  assert.strictEqual(pedidos(), pedidos());
});

prueba("servir: el plato correcto suma puntos (con propina) y los comensales comen y dejan platos sucios", () => {
  const nivel = { ...NIVELES[0], llegadas: { primera: 0.2, cada: [50, 50] } };
  const { k, cm, p } = montar([nivel]);
  correr(p, 1.5);
  const m = cm.mesas.find((x) => x.estado === "esperando");
  llevar(k, "lechuga", "tabla"); cortar(k); mover(k, "tabla", 0, "emplatado", 0);
  // a medio hacer no se sirve: el plato vuelve
  k.coger("a", { tipo: "plato", i: 0 });
  assert.strictEqual(k.soltar("a", { tipo: "mesa", mesa: m.i }).ok, false);
  assert.ok(k.item("emplatado", 0).contenido.length === 1, "el plato sigue en el emplatado");
  llevar(k, "tomate", "tabla"); cortar(k); mover(k, "tabla", 0, "emplatado", 0);
  llevar(k, "zanahoria", "tabla"); cortar(k); mover(k, "tabla", 0, "emplatado", 0);
  // a otra mesa sin nadie, no
  const vacia = cm.mesas.find((x) => x.estado === "libre");
  k.coger("a", { tipo: "plato", i: 0 });
  assert.strictEqual(k.soltar("a", { tipo: "mesa", mesa: vacia.i }).ok, false);
  k.coger("a", { tipo: "plato", i: 0 });
  const r = k.soltar("a", { tipo: "mesa", mesa: m.i });
  assert.ok(r.ok);
  assert.ok(r.puntos >= 20 + C.puntos.extra + 10, `receta + extra + propina (${r.puntos})`);
  assert.strictEqual(p.servidos, 1);
  assert.strictEqual(m.estado, "comiendo");
  const pila = k.pila;
  correr(p, C.comer + 0.1);
  assert.strictEqual(m.estado, "marchando");
  assert.strictEqual(k.pila, pila + 1, "sin fregadero, el plato vuelve limpio a la pila");
});

prueba("partida: el reloj acaba la ronda con estrellas por puntos; el primer nivel acaba con el objetivo", () => {
  const { p } = montar(NIVELES, 1);
  const fin = [];
  p.on("fin", (r) => fin.push(r));
  correr(p, NIVELES[1].duracion + 5);
  assert.strictEqual(p.estado, "terminado");
  assert.deepStrictEqual([fin[0].ok, fin[0].estrellas, fin[0].puntos], [false, 0, 0], "sin hacer nada, nada");
  p.reiniciar();
  assert.strictEqual(p.estado, "jugando");
  assert.strictEqual(p.tiempo, NIVELES[1].duracion);
  p.alternar();
  correr(p, 5);
  assert.strictEqual(p.tiempo, NIVELES[1].duracion, "en pausa no corre el reloj");
  const primero = montar(NIVELES, 0);
  assert.strictEqual(primero.p.tiempo, null, "el primero no tiene reloj");
});

prueba("racha: desde el tercer plato seguido, puntos de más; se rompe si alguien se va sin comer", () => {
  const { p, cm } = montar(NIVELES, 1);
  assert.deepStrictEqual([1, 2, 3, 4, 5, 8].map((n) => p.extraRacha(n)), [0, 0, 5, 10, 15, 20]);
  const sucesos = [];
  p.on("puntos", (e) => sucesos.push(e.racha + ":" + e.extraRacha));
  p.on("racha", (e) => sucesos.push("rota"));
  const plato = { contenido: [], sazonado: 0 };
  for (let n = 0; n < 3; n++) {
    const m = cm.mesas[n % cm.mesas.length];
    Object.assign(m, { estado: "esperando", pedido: [{ receta: "ensalada", servido: false }], max: 50, paciencia: 50 });
    p._servir(plato, { id: "ensalada", extras: 0 }, m.i);
  }
  assert.deepStrictEqual(sucesos, ["1:0", "2:0", "3:5"]);
  cm._emitir("seVan", { mesa: cm.mesas[0], contentos: false, platos: 0 });
  assert.strictEqual(p.racha, 0);
  assert.strictEqual(sucesos.at(-1), "rota");
  assert.strictEqual(p.mejorRacha, 3);
});

prueba("hora punta: durante un rato llegan comensales el doble de deprisa", () => {
  const nivel = NIVELES.find((n) => n.horaPunta);
  const { p, cm } = montar(NIVELES, NIVELES.indexOf(nivel));
  const sucesos = [];
  p.on("horaPunta", (e) => sucesos.push(e.empieza));
  correr(p, nivel.horaPunta.desde - 1);
  assert.strictEqual(cm.prisa, 1);
  correr(p, 2);
  assert.strictEqual(cm.prisa, nivel.horaPunta.prisa);
  correr(p, nivel.horaPunta.dura);
  assert.strictEqual(cm.prisa, 1);
  assert.deepStrictEqual(sucesos, [true, false]);
  // en la cocina libre, no hay hora punta
  const libre = montar([{ ...NIVELES.find((n) => n.libre), horaPunta: { desde: 1, dura: 5 } }]);
  correr(libre.p, 3);
  assert.strictEqual(libre.cm.prisa, 1);
});

prueba("estrellas según cuántos cocinan: con uno solo, umbrales más bajos", () => {
  const { p } = montar(NIVELES, 1);
  assert.deepStrictEqual(p.umbrales, NIVELES[1].estrellas, "pensados para dos");
  p.jugadores = 1;
  assert.ok(p.umbrales.every((u, i) => u < NIVELES[1].estrellas[i] && u % 5 === 0));
  assert.strictEqual(p.estrellasDe(p.umbrales[2]), 3);
  p.jugadores = 4;
  assert.deepStrictEqual(p.umbrales, NIVELES[1].estrellas);
});

prueba("con 3 o 4 jugadores la cocina se amplía: dos tablas, tres platos y uno más limpio", () => {
  const { k, p } = montar(NIVELES, 5);
  assert.strictEqual(k.huecos.tabla.length, 1);
  assert.strictEqual(k.huecos.emplatado.filter(Boolean).length, 2);
  p.jugadores = 3; p.reiniciar();
  assert.strictEqual(k.huecos.tabla.length, 2);
  assert.strictEqual(k.huecos.emplatado.filter(Boolean).length, 3);
  assert.strictEqual(k.pila + 3, NIVELES[5].platos + 1);
  // dos manos cortan a la vez, cada una en su tabla
  llevar(k, "lechuga", "tabla", 0, "a"); llevar(k, "tomate", "tabla", 1, "b");
  for (let n = 0; n < 4; n++) { k.tocar("tabla", 0); k.tocar("tabla", 1); }
  assert.deepStrictEqual([k.item("tabla", 0).estado, k.item("tabla", 1).estado], ["cortado", "cortado"]);
  // un nivel puede dar sus propios huecos
  const k2 = cocina({ ...TODO, huecos: { bol: 2 } });
  assert.strictEqual(k2.huecos.bol.length, 2);
  // las zonas tienen sitio para los huecos de más
  for (const [est, n] of Object.entries(C.ampliar.huecos)) assert.strictEqual(C.zonas.estaciones[est].variantes[n].length, n);
});

prueba("gestor de niveles compartido: progreso por juego (clave propia) y Cocina libre siempre abierta", () => {
  const almacen = GestorNiveles.memoria();
  const g = new GestorNiveles(NIVELES, almacen, "tinychefs.progreso");
  const libre = NIVELES.findIndex((n) => n.libre);
  assert.ok(g.desbloqueado(0) && !g.desbloqueado(1) && g.desbloqueado(libre));
  g.completar(0, 2);
  assert.ok(g.desbloqueado(1));
  assert.strictEqual(g.inicial(), 1);
  assert.ok(JSON.parse(almacen.getItem("tinychefs.progreso")).estrellas["primera-ensalada"] === 2);
  assert.strictEqual(new GestorNiveles(NIVELES, almacen, "otro.progreso").estrellas(0), 0);
});

// ---------------------------------------------------------------- sprites (assets/)

prueba("sprites: manifest, tamaños, transparencia y licencias de cada imagen (tools/fabrica-sprites)", () => {
  const { validar } = require("../tools/fabrica-sprites/validar-assets.js");
  assert.deepStrictEqual(validar("tinychefs"), []);
});

// ---------------------------------------------------------------- editor de niveles

const CLASES = { Cocina, Comensales, Partida, GestorNiveles };

prueba("editor: las recetas deciden las estaciones y la despensa (con sus extras)", () => {
  const n = Editor.nuevo();
  assert.deepStrictEqual(n.recetas, ["ensalada"]);
  assert.ok(n.estaciones.includes("tabla") && !n.estaciones.includes("horno"));
  assert.ok(n.ingredientes.includes("zanahoria"), "los extras de la ensalada");
  Editor.receta(n, "pizza", true);
  assert.ok(["horno", "bol"].every((e) => n.estaciones.includes(e)));
  assert.ok(n.ingredientes.includes("harina") && n.ingredientes.includes("champi"));
  Editor.receta(n, "ensalada", false); Editor.receta(n, "pizza", false);
  assert.deepStrictEqual(n.recetas, ["pizza"], "siempre queda al menos una");
  Editor.opcion(n, "fregadero", false);
  assert.ok(!n.estaciones.includes("fregadero"));
  // todo nivel del editor cumple lo mismo que los de la aventura
  for (const r of n.recetas) for (const e of Recetas.estacionesDe(r)) assert.ok(n.estaciones.includes(e));
});

prueba("editor: límites, ritmo, sin reloj y hora punta", () => {
  const n = Editor.nuevo();
  for (let k = 0; k < 30; k++) Editor.paciencia(n, 10);
  assert.strictEqual(n.paciencia, 150);
  Editor.ritmo(n, "rapido");
  assert.deepStrictEqual(n.llegadas.cada, Editor.RITMOS.rapido);
  Editor.opcion(n, "horaPunta", true);
  assert.deepStrictEqual(n.horaPunta, { desde: 90, dura: 30, prisa: 2 });
  Editor.duracion(n, null);
  assert.strictEqual(n.horaPunta, false, "sin reloj no hay hora punta");
  const e = Editor.exportar(n, { paraFichero: true });
  assert.ok(!("duracion" in e) && e.objetivo === 5 && !("mio" in e) && !("horaPunta" in e));
  Editor.nombre(n, "   ");
  assert.strictEqual(n.nombre, "Mi restaurante");
});

prueba("editor: un cocinero de prueba juega el nivel y propone las estrellas (y se puede ganar)", () => {
  const n = Editor.nuevo();
  Editor.receta(n, "hamburguesa", true);
  assert.ok(Editor.revisar(n).some((a) => /estrellas/.test(a)));
  const e = Editor.calcularEstrellas(n, CLASES, C);
  assert.ok(e[0] < e[1] && e[1] < e[2] && e.every((u) => u % 5 === 0), e.join("/"));
  assert.deepStrictEqual(Editor.revisar(n), []);
  // con esas estrellas, el nivel se juega en una partida normal y un cocinero solo saca ★★★
  const { p } = montar([Editor.exportar(n)]);
  assert.strictEqual(Cocinero.jugar(p, 1).estrellas, 3);
  // cambiar algo borra las estrellas (hay que volver a calcularlas)
  Editor.mesas(n, 4);
  assert.strictEqual(n.estrellas, null);
  // Mis niveles: siempre abiertos, detrás de la aventura
  const g = new GestorNiveles([...NIVELES, Editor.exportar(n)], undefined, "x");
  assert.ok(g.desbloqueado(NIVELES.length));
  assert.strictEqual(g.inicial(), 0);
});

// ---------------------------------------------------------------- cocineros de prueba
// (games/tinychefs/js/cocinero.js: los usa también el editor de niveles para proponer estrellas)

function jugarConCocineros(i, n) {
  const { p } = montar(NIVELES, i);
  return Cocinero.jugar(p, n);
}

const informe = [];
prueba("cada nivel: ★★★ con un cocinero solo, con dos a la vez y con tres en la cocina ampliada", () => {
  const r = NIVELES.map((n, i) => n.libre ? null : { n, uno: jugarConCocineros(i, 1), dos: jugarConCocineros(i, 2), tres: jugarConCocineros(i, 3) }).filter(Boolean);
  for (const { n, uno, dos, tres } of r) informe.push(`    ${n.id}: 1 cocinero ${uno.puntos} (${uno.estrellas}★) · 2 cocineros ${dos.puntos} (${dos.estrellas}★) · 3 en la cocina ampliada ${tres.puntos} (${tres.estrellas}★) · umbrales ${n.estrellas.join("/")}`);
  if (process.env.INFORME) console.log(informe.join("\n"));
  for (const { n, uno, dos, tres } of r) {
    assert.strictEqual(tres.estrellas, 3, `${n.id}: tres cocineros deberían sacar ★★★ (${tres.puntos})`);
    assert.strictEqual(uno.estrellas, 3, `${n.id}: un cocinero solo debería sacar ★★★ (${uno.puntos})`);
    assert.strictEqual(dos.estrellas, 3, `${n.id}: dos cocineros deberían sacar ★★★ (${dos.puntos})`);
  }
});

console.log(`  ${pruebas} pruebas correctas`);
