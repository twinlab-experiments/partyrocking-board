// Pruebas de Tiny Rescue sin navegador: piezas, gestor de piezas (colocar, mover, girar, quitar,
// pérdida de contacto), comportamiento de los tinis y que cada nivel se resuelve con sus
// soluciones y NO sin piezas.
//   npm test
const assert = require("assert");
const R = "../games/tinyrescue/js/";
const C = require(R + "config.js");
const Piezas = require(R + "piezas.js");
const Mundo = require(R + "mundo.js");
const GestorPiezas = require(R + "gestor-piezas.js");
const GestorNiveles = require(R + "gestor-niveles.js");
const Partida = require(R + "partida.js");
const NIVELES = require(R + "niveles.js");
const Prevision = require(R + "prevision.js");

let pruebas = 0;
function prueba(nombre, fn) { fn(); pruebas++; console.log("  ✓ " + nombre); }

// Un nivel de pruebas: suelo largo, casa a la izquierda y meta lejos.
const LLANO = (extra = {}) => ({
  id: "llano", nombre: "llano", casa: { x: 100, y: 800, dir: 1 }, meta: { x: 1500, y: 800 },
  terreno: [{ x: 0, y: 800, w: 1600, h: 200 }], tinis: 1, objetivo: 1,
  piezas: { puente: 2, rampa: 2, escalera: 2, barrera: 2, trampolin: 2, ventilador: 2, flecha: 2, colchon: 2, globo: 2, portal: 2 },
  ...extra,
});

function montar(niveles) {
  const mundo = new Mundo(C), piezas = new GestorPiezas(mundo, C), partida = new Partida(mundo, piezas, new GestorNiveles(niveles), C);
  partida.cargarNivel(0);
  const sucesos = [];
  partida.on("tini", ({ suceso }) => sucesos.push(suceso));
  return { mundo, piezas, partida, sucesos };
}

function correr(partida, segundos, hasta = () => false) {
  partida.jugar();
  for (let i = 0; i < segundos * 60 && partida.estado === "jugando" && !hasta(); i++) partida.actualizar();
}

console.log("Tiny Rescue:");

// ---------------------------------------------------------------- catálogo y gestor de piezas

prueba("el catálogo tiene las 10 piezas, cada una con forma, tamaño y orientaciones", () => {
  assert.deepStrictEqual(Piezas.catalogo.map((d) => d.tipo), ["puente", "rampa", "escalera", "barrera", "trampolin", "ventilador", "flecha", "colchon", "globo", "portal"]);
  for (const d of Piezas.catalogo) {
    for (const o of d.orientaciones) {
      const f = d.forma({ id: "x", tipo: d.tipo, x: 800, y: 800, orient: o });
      assert.ok(Array.isArray(f.superficies) && Array.isArray(f.paredes) && Array.isArray(f.zonas) && f.libres.length, d.tipo);
    }
    assert.ok(d.ancho > 0 && d.alto > 0);
  }
});

prueba("colocar ajusta a la rejilla, respeta el inventario y no deja meter piezas en la roca ni encima de otras", () => {
  const { piezas } = montar([LLANO({ piezas: { barrera: 1, puente: 1 } })]);
  const r = piezas.colocar({ tipo: "barrera", x: 603, y: 797 });
  assert.ok(r.ok && r.pieza.x === 600 && r.pieza.y === 800);
  assert.strictEqual(piezas.colocar({ tipo: "barrera", x: 900, y: 800 }).motivo, "agotada");
  assert.strictEqual(piezas.valida("puente", 800, 900).motivo, "roca");
  assert.ok(["roca", "encima"].includes(piezas.valida("puente", 600, 790).motivo), "sobre la barrera no");
  assert.strictEqual(piezas.valida("barrera", 620, 800).motivo, "encima");
  assert.strictEqual(piezas.valida("puente", 800, 40).motivo, "fuera", "la franja de la barra no vale");
  assert.ok(piezas.valida("puente", 900, 800).ok);
});

prueba("mover, girar y quitar; una pieza que pierde el contacto se queda donde estaba", () => {
  const { piezas, mundo } = montar([LLANO()]);
  const { pieza } = piezas.colocar({ tipo: "rampa", x: 500, y: 800, orient: "der" });
  assert.ok(piezas.mover(pieza.id, 700, 800).ok && pieza.x === 700);
  assert.ok(piezas.rotar(pieza.id).ok && pieza.orient === "izq");
  assert.strictEqual(mundo.superficies.find((s) => s.pieza === pieza).y1, 720, "la superficie sube hacia la izquierda");
  piezas.sinContacto(pieza.id);
  assert.ok(pieza.sinContacto && piezas.pieza(pieza.id) && mundo.superficies.some((s) => s.pieza === pieza), "sigue en el mundo");
  piezas.mover(pieza.id, 720, 800);
  assert.ok(!pieza.sinContacto, "al volver a verla, vuelve a tener contacto");
  assert.ok(piezas.quitar(pieza.id) && !mundo.superficies.some((s) => s.pieza === pieza));
  assert.strictEqual(piezas.quedan("rampa"), 2);
  // Con un id externo (como el de una pieza física), colocar dos veces la misma es moverla.
  piezas.colocar({ tipo: "barrera", id: "fisica-7", x: 400, y: 800 });
  piezas.colocar({ tipo: "barrera", id: "fisica-7", x: 460, y: 800 });
  assert.strictEqual(piezas.piezas.filter((p) => p.id === "fisica-7").length, 1);
  assert.strictEqual(piezas.pieza("fisica-7").x, 460);
});

prueba("cooperativo: el inventario se reparte entre dos jugadores y cada pieza vuelve a su dueño", () => {
  const { piezas } = montar([LLANO({ piezas: { puente: 2, rampa: 1, escalera: 1, barrera: 3 } })]);
  piezas.repartir(true);
  const de = (j) => ["puente", "rampa", "escalera", "barrera"].map((t) => piezas.quedan(t, j));
  assert.deepStrictEqual([de("A"), de("B")], [[1, 1, 0, 2], [1, 0, 1, 1]], "lo impar se va alternando");
  const r = piezas.colocar({ tipo: "rampa", x: 600, y: 800, orient: "der", jugador: "B" });
  assert.strictEqual(r.motivo, "agotada", "B no tiene rampa");
  const { pieza } = piezas.colocar({ tipo: "barrera", x: 600, y: 800, jugador: "B" });
  assert.deepStrictEqual([piezas.quedan("barrera", "B"), piezas.quedan("barrera", "A"), piezas.quedan("barrera")], [0, 2, 2]);
  piezas.quitar(pieza.id);
  assert.strictEqual(piezas.quedan("barrera", "B"), 1);
  piezas.repartir(false);
  assert.deepStrictEqual(de("A"), [2, 1, 1, 3]);
});

// ---------------------------------------------------------------- tinis

prueba("un tini anda solo hasta la meta y la celebra", () => {
  const { partida, sucesos } = montar([LLANO()]);
  correr(partida, 30);
  assert.strictEqual(partida.estado, "terminado");
  assert.deepStrictEqual(partida.resultado, { ok: true, rescatados: 1, total: 1, objetivo: 1, estrellas: 3, bayas: 0, totalBayas: 0 });
  assert.ok(sucesos.includes("meta") && sucesos.includes("rescatado"));
});

prueba("barrera: media vuelta; flecha: cambia la dirección", () => {
  let m = montar([LLANO()]);
  m.piezas.colocar({ tipo: "barrera", x: 400, y: 800 });
  correr(m.partida, 6);
  assert.ok(m.sucesos.includes("giro") && m.partida.tinis[0].dir === -1);
  m = montar([LLANO({ casa: { x: 100, y: 800, dir: -1 } })]);
  m.piezas.colocar({ tipo: "flecha", x: 60, y: 800, orient: "der" });
  correr(m.partida, 30);
  assert.strictEqual(m.partida.resultado.rescatados, 1, "la flecha la manda hacia la meta");
});

prueba("rampa y escalera: suben; desde arriba, la escalera baja a un hueco", () => {
  let m = montar([LLANO({ terreno: [{ x: 0, y: 800, w: 900, h: 200 }, { x: 900, y: 720, w: 700, h: 280 }], meta: { x: 1500, y: 720 } })]);
  m.piezas.colocar({ tipo: "rampa", x: 820, y: 800, orient: "der" });
  correr(m.partida, 30);
  assert.strictEqual(m.partida.resultado.rescatados, 1);
  m = montar([LLANO({ terreno: [{ x: 0, y: 800, w: 900, h: 200 }, { x: 900, y: 640, w: 700, h: 360 }], meta: { x: 1500, y: 640 } })]);
  m.piezas.colocar({ tipo: "escalera", x: 878, y: 800 });
  correr(m.partida, 30);
  assert.ok(m.sucesos.includes("subir") && m.partida.resultado.rescatados === 1);
  // bajar: plataforma alta a la izquierda, suelo bajo a la derecha (160 más abajo)
  m = montar([LLANO({ casa: { x: 100, y: 640, dir: 1 }, terreno: [{ x: 0, y: 640, w: 700, h: 360 }, { x: 700, y: 800, w: 900, h: 200 }] })]);
  m.piezas.colocar({ tipo: "escalera", x: 722, y: 800 });
  correr(m.partida, 30);
  assert.ok(m.sucesos.includes("subir") && m.partida.resultado.rescatados === 1);
});

prueba("caer de muy alto marea (burbuja); con un colchón, no", () => {
  const alto = () => LLANO({ casa: { x: 100, y: 400, dir: 1 }, terreno: [{ x: 0, y: 400, w: 400, h: 80 }, { x: 0, y: 800, w: 1600, h: 200 }] });
  let m = montar([alto()]);
  correr(m.partida, 30);
  assert.ok(m.sucesos.includes("perdido") && m.partida.resultado.rescatados === 0);
  m = montar([alto()]);
  m.piezas.colocar({ tipo: "colchon", x: 440, y: 800 });
  correr(m.partida, 40);
  assert.ok(m.sucesos.includes("rebote") && m.partida.resultado.rescatados === 1);
});

prueba("trampolín: salta (hacia arriba o en diagonal); ventilador: sube o empuja", () => {
  let m = montar([LLANO()]);
  m.piezas.colocar({ tipo: "trampolin", x: 400, y: 800, orient: "arriba" });
  let alto = Infinity;
  correr(m.partida, 8, () => { const k = m.partida.tinis[0]; if (k) alto = Math.min(alto, k.y); return false; });
  assert.ok(m.sucesos.includes("salto") && alto < 640, `sube hasta y=${Math.round(alto)}`);
  m = montar([LLANO()]);
  m.piezas.colocar({ tipo: "ventilador", x: 400, y: 800, orient: "arriba" });
  alto = Infinity;
  correr(m.partida, 10, () => { const k = m.partida.tinis[0]; if (k) alto = Math.min(alto, k.y); return false; });
  assert.ok(alto < 500, `el aire lo sube hasta y=${Math.round(alto)}`);
  // ventilador lateral: empuja en su dirección (aquí, hacia la meta, aunque el tini iba al revés)
  m = montar([LLANO({ casa: { x: 600, y: 800, dir: -1 } })]);
  m.piezas.colocar({ tipo: "ventilador", x: 300, y: 800, orient: "der" });
  correr(m.partida, 40);
  assert.strictEqual(m.partida.resultado.rescatados, 1);
});

prueba("globo: suben flotando pegados a la pared y, arriba, se sueltan sobre la plataforma", () => {
  const nivel = LLANO({ terreno: [{ x: 0, y: 800, w: 900, h: 200 }, { x: 900, y: 560, w: 700, h: 440 }], meta: { x: 1500, y: 560 } });
  let m = montar([nivel]);
  correr(m.partida, 60);
  assert.strictEqual(m.partida.resultado.rescatados, 0, "sin globo, la pared de 240 no se pasa");
  m = montar([nivel]);
  m.piezas.colocar({ tipo: "globo", x: 840, y: 800 });
  correr(m.partida, 40);
  assert.ok(m.sucesos.includes("globo") && m.sucesos.includes("pop") && m.partida.resultado.rescatados === 1);
});

prueba("portal: lo que entra por uno sale por el otro (se emparejan de dos en dos)", () => {
  const nivel = LLANO({ terreno: [{ x: 0, y: 800, w: 700, h: 200 }, { x: 1000, y: 800, w: 600, h: 200 }], agua: 950 });
  const m = montar([nivel]);
  m.piezas.colocar({ tipo: "portal", x: 500, y: 800 });
  m.piezas.colocar({ tipo: "portal", x: 1100, y: 800 });
  correr(m.partida, 30);
  assert.ok(m.sucesos.includes("portal") && m.partida.resultado.rescatados === 1);
});

prueba("los tinis no se atascan entre ellos y la ronda acaba aunque se queden dando vueltas", () => {
  const nivel = LLANO({ tinis: 8, objetivo: 1, terreno: [{ x: 0, y: 800, w: 1600, h: 200 }], intervalo: 0.3 });
  let m = montar([nivel]);
  correr(m.partida, 60);
  assert.strictEqual(m.partida.resultado.rescatados, 8);
  m = montar([LLANO({ tinis: 3 })]);
  m.piezas.colocar({ tipo: "barrera", x: 400, y: 800 });
  correr(m.partida, 120);
  assert.strictEqual(m.partida.estado, "terminado");
  assert.strictEqual(m.partida.resultado.ok, false);
});

prueba("bayas: las coge el primer tini que pasa cerca, una sola vez", () => {
  const m = montar([LLANO({ tinis: 3, bayas: [{ x: 600, y: 780 }, { x: 900, y: 600 }] })]);
  const cogidas = [];
  m.partida.on("baya", ({ indice }) => cogidas.push(indice));
  correr(m.partida, 40);
  assert.deepStrictEqual(cogidas, [0], "la del suelo sí, la del aire no");
  assert.deepStrictEqual([m.partida.resultado.bayas, m.partida.resultado.totalBayas, m.partida.resultado.estrellas], [1, 2, 2]);
});

prueba("si solo dan vueltas sin salida, la ronda acaba enseguida", () => {
  const m = montar([LLANO({ tinis: 2, terreno: [{ x: 0, y: 800, w: 600, h: 200 }, { x: 600, y: 600, w: 1000, h: 400 }], meta: { x: 1500, y: 600 } })]);
  correr(m.partida, 120);
  assert.strictEqual(m.partida.estado, "terminado");
  assert.ok(m.partida.reloj < 22, `acaba a los ${m.partida.reloj.toFixed(1)} s`);
});

prueba("previsualización: enseña el camino y dónde acaba (meta, caída, agua o atasco)", () => {
  let m = montar([LLANO()]);
  assert.strictEqual(Prevision.simular(m.mundo, m.partida.nivel, C, 40).final, "meta");
  m.piezas.colocar({ tipo: "barrera", x: 600, y: 800 });
  const r = Prevision.simular(m.mundo, m.partida.nivel, C, 60);
  assert.strictEqual(r.final, "atascado");
  m = montar(NIVELES);
  m.partida.cargarNivel(0);
  let v = Prevision.simular(m.mundo, m.partida.nivel, C, 40);
  assert.ok(v.final === "agua" && v.x > 600 && v.x < 900, "se cae al agua por el hueco");
  m.piezas.colocar(NIVELES[0].soluciones[0][0]);
  v = Prevision.simular(m.mundo, m.partida.nivel, C, 40);
  assert.ok(v.final === "meta" && v.bayas.length === 3 && v.puntos.length > 20);
});

prueba("botón y puerta: la puerta corta el paso hasta que un tini pisa su botón; al reiniciar se cierra", () => {
  const nivel = LLANO({ casa: { x: 500, y: 800, dir: 1 }, elementos: [{ tipo: "boton", id: "b", x: 200, y: 800, abre: "p" }, { tipo: "puerta", id: "p", x: 1000, y: 800, alto: 160 }] });
  const m = montar([nivel]);
  correr(m.partida, 60);
  assert.ok(m.sucesos.includes("boton") && m.mundo.abiertas.has("p"), "vuelve, pisa el botón y la puerta se abre");
  assert.strictEqual(m.partida.resultado.rescatados, 1);
  m.partida.reiniciar();
  assert.ok(!m.mundo.abiertas.has("p"));
  assert.strictEqual(m.piezas.valida("barrera", 1000, 800).motivo, "roca", "no se pueden poner piezas dentro de una puerta");
});

prueba("tinis de colores: cada uno entra solo en la casa de su color", () => {
  const nivel = LLANO({ tinis: 2, objetivo: 2, casa: undefined, meta: undefined,
    casas: [{ x: 100, y: 800, dir: 1, color: "rosa" }, { x: 1500, y: 800, dir: -1, color: "azul" }],
    metas: [{ x: 300, y: 800, color: "azul" }, { x: 1300, y: 800, color: "rosa" }] });
  const m = montar([nivel]);
  correr(m.partida, 40);
  assert.strictEqual(m.partida.resultado.rescatados, 2, "se cruzan y cada uno llega a la suya");
  const pv = Prevision.simularTodas(m.mundo, nivel, C, 40);
  assert.deepStrictEqual(pv.map((r) => [r.color, r.final]), [["rosa", "meta"], ["azul", "meta"]]);
});

prueba("cinta: a favor los lleva más rápido; en contra no avanzan hasta que su botón la da la vuelta", () => {
  let m = montar([LLANO({ elementos: [{ tipo: "cinta", x1: 300, x2: 900, y: 800, velocidad: 150 }] })]);
  correr(m.partida, 40);
  const rapido = m.partida.reloj;
  m = montar([LLANO()]);
  correr(m.partida, 40);
  assert.ok(rapido < m.partida.reloj - 3, `con cinta tarda ${rapido.toFixed(1)} s y sin ella ${m.partida.reloj.toFixed(1)} s`);
  const enContra = (botón) => LLANO({ elementos: [{ tipo: "cinta", id: "c", x1: 300, x2: 900, y: 800, velocidad: -150 }, ...(botón ? [{ tipo: "boton", id: "b", x: 200, y: 800, abre: "c" }] : [])] });
  m = montar([enContra(false)]);
  correr(m.partida, 90);
  assert.strictEqual(m.partida.resultado.rescatados, 0, "en contra no pasan");
  m = montar([enContra(true)]);
  correr(m.partida, 40);
  assert.ok(m.sucesos.includes("boton") && m.partida.resultado.rescatados === 1, "el botón le da la vuelta");
});

prueba("charco: se dan la vuelta (salvo por encima de un puente); erizo: corta el paso", () => {
  const conCharco = () => LLANO({ elementos: [{ tipo: "charco", x1: 600, x2: 720, y: 800 }] });
  let m = montar([conCharco()]);
  correr(m.partida, 90);
  assert.ok(m.sucesos.includes("charco") && m.partida.resultado.rescatados === 0);
  m = montar([conCharco()]);
  assert.ok(m.piezas.colocar({ tipo: "puente", x: 660, y: 800 }).ok);
  correr(m.partida, 40);
  assert.strictEqual(m.partida.resultado.rescatados, 1, "por el puente no se mojan");
  m = montar([LLANO({ elementos: [{ tipo: "erizo", x: 700, y: 800 }] })]);
  correr(m.partida, 90);
  assert.strictEqual(m.partida.resultado.rescatados, 0);
  assert.strictEqual(m.piezas.valida("barrera", 700, 800).motivo, "roca", "no se pueden poner piezas encima del erizo");
  m = montar([LLANO({ elementos: [{ tipo: "erizo", x: 700, y: 800 }] })]);
  m.piezas.colocar({ tipo: "rampa", x: 600, y: 800, orient: "der" });
  correr(m.partida, 40);
  assert.strictEqual(m.partida.resultado.rescatados, 1, "con una rampa lo pasan por encima");
});

prueba("reiniciar devuelve los tinis a casa y conserva las piezas", () => {
  const { partida, piezas } = montar([LLANO()]);
  piezas.colocar({ tipo: "barrera", x: 1200, y: 800 });
  correr(partida, 3);
  partida.reiniciar();
  assert.deepStrictEqual([partida.estado, partida.tinis.length, piezas.piezas.length], ["preparando", 0, 1]);
});

// ---------------------------------------------------------------- niveles

prueba("estrellas: ★ el objetivo, ★★ todos a salvo, ★★★ todos y todas las bayas; se guarda la mejor", () => {
  const { partida } = montar(NIVELES);
  partida.cargarNivel(0); // 5 tinis, objetivo 3, 3 bayas
  assert.deepStrictEqual([[2, 3], [3, 3], [4, 3], [5, 2], [5, 3]].map(([n, b]) => partida.estrellasPara(n, b)), [0, 1, 1, 2, 3]);
  const g = new GestorNiveles(NIVELES);
  g.completar(0, 2); g.completar(0, 1);
  assert.ok(g.estrellas(0) === 2 && g.desbloqueado(1) && !g.desbloqueado(2));
});

NIVELES.forEach((n, i) => {
  prueba(`nivel ${i + 1} (${n.nombre}): no se supera sin piezas; con cada solución sí, y la primera da ★★★`, () => {
    let m = montar(NIVELES);
    m.partida.cargarNivel(i);
    correr(m.partida, 150);
    assert.strictEqual(m.partida.estado, "terminado");
    assert.ok(!m.partida.resultado.ok, "se supera sin poner piezas");
    n.soluciones.forEach((sol, k) => {
      m = montar(NIVELES);
      m.partida.cargarNivel(i);
      for (const p of sol) assert.ok(m.piezas.colocar(p).ok, `solución ${k + 1}: no se puede colocar ${p.tipo} en ${p.x},${p.y}`);
      correr(m.partida, 150);
      assert.ok(m.partida.resultado && m.partida.resultado.rescatados >= n.objetivo, `la solución ${k + 1} no llega al objetivo`);
      if (k === 0) assert.strictEqual(m.partida.resultado.estrellas, 3, "la primera solución no consigue todas las bayas");
    });
    // nada importante en la franja de la barra
    assert.ok(n.terreno.every((r) => r.y >= C.mundo.franjaUI) && Mundo.casas(n).every((c) => c.y - 60 >= C.mundo.franjaUI) && Mundo.metas(n).every((c) => c.y - 90 >= C.mundo.franjaUI));
    for (const t of Object.keys(n.piezas)) assert.ok(Piezas.tipo(t), `pieza desconocida: ${t}`);
  });
});

// ---------------------------------------------------------------- carrera para dos (mundo bajo)

const CARRERA = require(R + "niveles-carrera.js");
const CC = { ...C, mundo: { ...C.mundo, ...CARRERA.mundo } };
function montarCarrera() {
  const mundo = new Mundo(CC), piezas = new GestorPiezas(mundo, CC);
  return { mundo, piezas, partida: new Partida(mundo, piezas, new GestorNiveles(CARRERA.niveles), CC) };
}

CARRERA.niveles.forEach((n, i) => {
  prueba(`carrera ${i + 1} (${n.nombre}): cabe en el mundo bajo, no se gana sin piezas y sí con cada solución`, () => {
    const alto = CARRERA.mundo.alto;
    assert.ok(n.terreno.every((r) => r.y >= 60 && r.y + r.h <= alto), "el terreno se sale del mundo bajo");
    assert.ok(Mundo.casas(n).concat(Mundo.metas(n)).every((c) => c.y - 150 >= 0 && c.y < alto - 40), "casa o meta fuera");
    assert.ok(!n.agua || n.agua < alto);
    const g = CARRERA.mundo.rejilla;
    assert.ok(n.terreno.every((r) => r.y % g === 0) && Mundo.casas(n).every((c) => c.y % g === 0), "el suelo no va en la rejilla");
    let m = montarCarrera();
    m.partida.cargarNivel(i);
    correr(m.partida, 150);
    assert.ok(m.partida.rescatados < n.objetivo, "se gana sin poner piezas");
    n.soluciones.forEach((sol, k) => {
      m = montarCarrera();
      m.partida.cargarNivel(i);
      for (const p of sol) assert.ok(m.piezas.colocar(p).ok, `solución ${k + 1}: no se puede colocar ${p.tipo} en ${p.x},${p.y}`);
      let t = 0;
      correr(m.partida, 150, () => { t++; return m.partida.rescatados >= n.objetivo; });
      assert.ok(m.partida.rescatados >= n.objetivo, `la solución ${k + 1} no llega al objetivo`);
      assert.ok(t / 60 < 40, `la solución ${k + 1} tarda demasiado para una carrera (${(t / 60).toFixed(1)} s)`);
    });
  });
});

// ---------------------------------------------------------------- editor de niveles

const E = require(R + "editor-nivel.js");
const CLASES = { Mundo, GestorPiezas, GestorNiveles, Partida };

prueba("editor: el nivel nuevo se puede jugar, no se gana sin piezas y sí con un puente", () => {
  const n = E.nuevo();
  assert.deepStrictEqual(E.problemas(n), []);
  assert.ok(!E.simular(n, [], CLASES).ok, "el nivel nuevo se gana sin piezas");
  assert.ok(E.simular(n, [{ tipo: "puente", x: 760, y: 700 }], CLASES).ok);
  assert.ok(E.revisar(n, CLASES).some((a) => /solución/.test(a)), "debería avisar de que no tiene solución");
});

prueba("editor: rocas en la rejilla (hasta el fondo si llegan casi), casa y meta en el suelo", () => {
  const n = E.nuevo();
  assert.ok(E.roca(n, { x: 1013, y: 507 }, { x: 1191, y: 968 }));
  assert.deepStrictEqual(n.terreno[n.terreno.length - 1], { x: 1020, y: 500, w: 180, h: 500 });
  assert.ok(!E.roca(n, { x: 100, y: 300 }, { x: 120, y: 310 }), "una roca diminuta no vale");
  assert.ok(E.casa(n, { x: 1105, y: 480 }));
  assert.deepStrictEqual(n.casa, { x: 1100, y: 500, dir: 1 });
  assert.ok(E.casa(n, { x: 1110, y: 495 }) && n.casa.dir === -1, "tocar la casa la gira");
  assert.ok(!E.meta(n, { x: 760, y: 500 }), "la meta no puede ir en el aire (sobre el hueco)");
  assert.ok(E.meta(n, { x: 300, y: 690 }) && n.meta.y === 700);
  // una roca encima de la casa: ya no se puede jugar
  E.roca(n, { x: 1060, y: 400 }, { x: 1140, y: 480 });
  assert.ok(E.problemas(n).some((p) => /casa/.test(p)));
});

prueba("editor: tres bayas como mucho; botón con su puerta (o una cinta) y borrar se lleva la pareja", () => {
  const n = E.nuevo();
  for (let i = 0; i < 3; i++) assert.ok(E.baya(n, { x: 300 + i * 100, y: 650 }));
  assert.ok(!E.baya(n, { x: 700, y: 650 }), "una cuarta baya");
  const id = E.boton(n, { x: 400, y: 700 });
  assert.ok(id && E.conectar(n, id, { x: 1200, y: 690 }));
  const puerta = n.elementos.find((e) => e.tipo === "puerta");
  assert.ok(puerta && n.elementos.find((e) => e.id === id).abre === puerta.id && puerta.y === 700);
  assert.ok(E.borrarEn(n, { x: 400, y: 695 }));
  assert.ok(!n.elementos.some((e) => e.tipo === "puerta"), "al borrar el botón, se va su puerta");
  assert.ok(E.elemento(n, "cinta", { x: 1200, y: 700 }));
  const cinta = n.elementos.find((e) => e.tipo === "cinta"), v = cinta.velocidad;
  assert.ok(E.elemento(n, "cinta", { x: 1250, y: 705 }) && cinta.velocidad === -v, "tocar la cinta la cambia de sentido");
  const b2 = E.boton(n, { x: 200, y: 700 });
  assert.ok(E.conectar(n, b2, { x: 1100, y: 700 }) && n.elementos.find((e) => e.id === b2).abre === cinta.id);
  const b3 = E.boton(n, { x: 300, y: 700 });
  assert.ok(E.limpiar(n) && !n.elementos.some((e) => e.id === b3), "un botón sin puerta se quita");
  assert.ok(E.borrarEn(n, { x: 1300, y: 700 }) && !n.elementos.length, "al borrar la cinta, se van sus botones");
  // los elementos del nivel funcionan en el juego
  assert.ok(E.problemas(n).length === 0);
});

prueba("editor: inventario en el orden del catálogo, límites de tinis y objetivo; la solución ★★★ va primero", () => {
  const n = E.nuevo();
  assert.ok(E.inventario(n, "rampa", +1) && E.inventario(n, "trampolin", -1));
  assert.deepStrictEqual(Object.keys(n.piezas), ["puente", "rampa"]);
  for (let i = 0; i < 20; i++) E.tinis(n, -1);
  assert.ok(n.tinis === 1 && n.objetivo === 1 && !E.objetivo(n, +1));
  E.tinis(n, +3);
  assert.ok(E.objetivo(n, +2) && n.objetivo === 3);
  E.grabarSolucion(n, [{ id: "x", tipo: "puente", x: 760, y: 700, orient: "recto" }], 2);
  E.grabarSolucion(n, [{ id: "y", tipo: "rampa", x: 500, y: 700, orient: "der" }, { id: "z", tipo: "puente", x: 760, y: 700, orient: "recto" }], 3);
  E.grabarSolucion(n, [{ id: "x", tipo: "puente", x: 760, y: 700, orient: "recto" }], 2);
  assert.strictEqual(n.soluciones.length, 2, "la misma solución no se repite");
  assert.strictEqual(n.soluciones[0].length, 2, "la de ★★★, primero");
  assert.deepStrictEqual(n.soluciones[1], [{ tipo: "puente", x: 760, y: 700 }], "sin orientación si la pieza no gira");
  assert.ok(!E.revisar(n, CLASES).some((a) => /sin poner piezas|solución/.test(a)));
});

prueba("Mis niveles van detrás de la aventura: siempre abiertos y no cambian por dónde se empieza", () => {
  const g = new GestorNiveles([...NIVELES, { ...E.nuevo(), mio: true }]);
  assert.ok(g.desbloqueado(NIVELES.length) && !g.desbloqueado(2));
  assert.strictEqual(g.inicial(), 0);
  NIVELES.forEach((_, i) => g.completar(i, 1));
  assert.strictEqual(g.inicial(), NIVELES.length - 1);
});

prueba("sprites: manifest, tamaños según su caja en el mundo, transparencia y licencias (tools/fabrica-sprites)", () => {
  const { validar } = require("../tools/fabrica-sprites/validar-assets.js");
  assert.deepStrictEqual(validar("tinyrescue"), []);
});

console.log(`  ${pruebas} pruebas correctas`);
