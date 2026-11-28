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
  assert.ok(n >= 12 && n <= 16, `entre 12 y 16 ingredientes (${n})`);
  assert.deepStrictEqual(Object.keys(Recetas.RECETAS).sort(), ["ensalada", "hamburguesa", "pasta", "pizza", "tortilla"]);
  assert.deepStrictEqual(Recetas.camino("huevo", "cocinado"), ["bol", "sarten"]);
  assert.deepStrictEqual(Recetas.estacionesDe("pizza").sort(), ["bol", "emplatado", "horno", "tabla"]);
});

prueba("cada nivel tiene las estaciones e ingredientes de sus recetas, y mesas, tiempo y estrellas razonables", () => {
  assert.strictEqual(NIVELES.filter((n) => !n.libre).length, 6);
  for (const n of NIVELES) {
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
  assert.strictEqual(llevar(k, "pimiento", "horno").ok, false, "ya está cerrada");
  pasar(k, C.estaciones.horno.segundos + 0.1);
  assert.strictEqual(k.item("horno", 0).estado, "horneado");
  assert.ok(mover(k, "horno", 0, "emplatado", 0).ok);
  assert.deepStrictEqual(Recetas.recetaDe(k.item("emplatado", 0).contenido), { id: "pizza", extras: 1 });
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
  correr(p, 200);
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

// ---------------------------------------------------------------- cocineros de prueba
//
// Cada cocinero hace una cosa cada vez: arrastrar (DRAG s), tocar (TOQUE s) o mantener, y espera
// a que se cueza lo suyo (sin aprovechar ese rato para otra cosa). Atiende primero a la mesa con
// menos paciencia. Varios cocineros a la vez se reparten los pedidos y los platos.

const DRAG = 1.1, TOQUE = 0.25;

function* esperar(s) { let t = 0; while (t < s) t += yield; }
function* hasta(cond, max = 60) { let t = 0; while (!cond() && t < max) t += yield; return cond(); }

function cocinero(p, nombre, compartido) {
  const k = p.cocina, cm = p.comensales;
  const q = (s) => nombre + s;

  function* arrastrar(origen, destino) {
    yield* esperar(DRAG);
    if (!k.coger(q("m"), origen)) return false;
    return k.soltar(q("m"), destino).ok;
  }

  function* hueco(est) {
    let i = -1;
    yield* hasta(() => (i = k.huecos[est].findIndex((x) => !x)) >= 0 && !(est === "horno" && k.montaje.length && compartido.horno !== nombre));
    return i;
  }

  // Lleva un componente desde la despensa por sus estaciones; devuelve dónde ha quedado.
  function* preparar(c) {
    let origen = { tipo: "despensa", ing: c.ing };
    for (const est of c.pasos) {
      let i = -1;
      for (let intento = 0; intento < 20; intento++) {
        i = yield* hueco(est);
        if (yield* arrastrar(origen, E(est, i))) break;
        i = -1;
      }
      if (i < 0) return null;
      const def = C.estaciones[est];
      const a = k.item(est, i);
      if (def.accion === "toques") for (let n = 0; n < def.toques; n++) { yield* esperar(TOQUE); k.tocar(est, i); }
      else if (def.accion === "mantener" || def.remover) {
        k.empezarAccion(q("h"), est, i);
        yield* hasta(() => a.hecho === est);
        k.terminarAccion(q("h"));
      } else {
        while (a.hecho !== est) {
          yield* hasta(() => a.hecho === est || a.bloqueado);
          if (a.bloqueado) { yield* esperar(TOQUE); k.tocar(est, i); }
        }
      }
      origen = { tipo: "hueco", est, i };
    }
    return origen;
  }

  function* plato() {
    let i = -1;
    yield* hasta(() => {
      i = k.huecos.emplatado.findIndex((pl, j) => pl && !pl.contenido.length && !compartido.platos.has(j));
      if (i >= 0) return true;
      if (k.sucios) { k.tocar("fregadero"); }        // (cuenta como el rato de fregar)
      return false;
    }, 120);
    if (i >= 0) compartido.platos.add(i);
    return i;
  }

  function* cocinar(receta) {
    const i = yield* plato();
    if (i < 0) return null;
    for (const c of Recetas.plan(receta)) {
      if (c.montaje) {
        yield* hasta(() => !k.item("horno", 0) && !k.montaje.length && !compartido.horno, 120);
        compartido.horno = nombre;
        for (const parte of c.partes) {
          const o = yield* preparar(parte);
          yield* arrastrar(o, E("horno"));
        }
        compartido.horno = null;
        const a = k.item("horno", 0);
        yield* hasta(() => a.hecho === "horno");
        yield* arrastrar({ tipo: "hueco", est: "horno", i: 0 }, E("emplatado", i));
      } else {
        const o = yield* preparar(c);
        yield* arrastrar(o, E("emplatado", i));
      }
    }
    return i;
  }

  function* trabajo() {
    for (;;) {
      const libres = cm.mesas.filter((m) => m.estado === "esperando" || m.estado === "llegando")
        .flatMap((m) => m.pedido.map((pd, j) => ({ m, pd, clave: m.i + "-" + j })).filter((x) => !x.pd.servido && !compartido.pedidos.has(x.clave)))
        .sort((a, b) => a.m.paciencia - b.m.paciencia);
      if (!libres.length) { yield* esperar(0.3); continue; }
      const { m, pd, clave } = libres[0];
      compartido.pedidos.add(clave);
      const i = yield* cocinar(pd.receta);
      if (i === null) { compartido.pedidos.delete(clave); continue; }
      // servir: a su mesa o, si se han ido, a otra que lo quiera
      const destino = cm.quiere(m.i, pd.receta) ? m.i : cm.mesas.findIndex((x) => cm.quiere(x.i, pd.receta));
      if (destino >= 0) yield* arrastrar({ tipo: "plato", i }, { tipo: "mesa", mesa: destino });
      if (k.item("emplatado", i) && k.item("emplatado", i).contenido.length) yield* arrastrar({ tipo: "plato", i }, E("papelera"));
      compartido.platos.delete(i);
      compartido.pedidos.delete(clave);
    }
  }
  return trabajo();
}

function jugarConCocineros(i, n) {
  const { p } = montar(NIVELES, i);
  const compartido = { platos: new Set(), pedidos: new Set(), horno: null };
  const cocineros = Array.from({ length: n }, (_, j) => cocinero(p, "c" + j, compartido));
  cocineros.forEach((c) => c.next());
  const dt = 1 / 60;
  for (let t = 0; t < 400 * 60 && p.estado === "jugando"; t++) {
    p.actualizar(dt);
    for (const c of cocineros) c.next(dt);
  }
  return p.resultado || { estrellas: 0, puntos: p.puntos };
}

const informe = [];
prueba("cada nivel: un cocinero solo consigue ★★ y dos cocineros a la vez, ★★★", () => {
  const r = NIVELES.map((n, i) => n.libre ? null : { n, uno: jugarConCocineros(i, 1), dos: jugarConCocineros(i, 2) }).filter(Boolean);
  for (const { n, uno, dos } of r) informe.push(`    ${n.id}: 1 cocinero ${uno.puntos} (${uno.estrellas}★) · 2 cocineros ${dos.puntos} (${dos.estrellas}★) · umbrales ${n.estrellas.join("/")}`);
  if (process.env.INFORME) console.log(informe.join("\n"));
  for (const { n, uno, dos } of r) {
    assert.ok(uno.estrellas >= 2, `${n.id}: un cocinero debería sacar ★★ (${uno.puntos})`);
    assert.strictEqual(dos.estrellas, 3, `${n.id}: dos cocineros deberían sacar ★★★ (${dos.puntos})`);
  }
});

console.log(`  ${pruebas} pruebas correctas`);
