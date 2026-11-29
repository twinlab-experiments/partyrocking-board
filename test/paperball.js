// Pruebas de Paper Ball Physics sin navegador: geometría, físicas de los dibujos, reglas de
// la partida y que cada nivel se resuelve con sus soluciones y NO se resuelve sin dibujar.
//   npm test
const assert = require("assert");
const R = "../games/paperball/js/";
const C = require(R + "config.js");
const G = require(R + "geometria.js");
const Fisica = require(R + "fisica.js");
const Gestor = require(R + "gestor-niveles.js");
const Partida = require(R + "partida.js");
const Dibujo = require(R + "dibujo.js");
const NIVELES = require(R + "niveles.js");
const DUELO = require(R + "niveles-duelo.js");

let pruebas = 0;
function prueba(nombre, fn) { fn(); pruebas++; console.log("  ✓ " + nombre); }

const linea = (a, b, n = 12) => Array.from({ length: n + 1 }, (_, i) => ({ x: a[0] + ((b[0] - a[0]) * i) / n, y: a[1] + ((b[1] - a[1]) * i) / n }));

// Un nivel vacío con suelo, para probar las físicas sin depender de los niveles de verdad.
const SUELO = {
  id: "prueba", nombre: "prueba", bola: { x: 100, y: 951 }, papelera: { x: 1700, y: 1075 },
  solidos: [{ puntos: G.rect(960, 1030, 1920, 100) }],
};

function montar(niveles = [SUELO], config = C) {
  const fisica = new Fisica(config);
  const partida = new Partida(fisica, new Gestor(niveles), config);
  const dibujo = new Dibujo(partida, config);
  partida.cargarNivel(0);
  return { fisica, partida, dibujo };
}

function correr(partida, segundos, hasta = () => false) {
  partida.jugar();
  for (let i = 0; i < segundos * 60 && !hasta(); i++) {
    partida.actualizar();
    if (partida.estado === "preparando") partida.jugar(); // si se perdió la bola, seguir
  }
}

console.log("Paper Ball Physics:");

// ---------------------------------------------------------------- geometría

prueba("simplifica los trazos y respeta el máximo de puntos", () => {
  const recta = linea([0, 0], [500, 0], 100);
  assert.strictEqual(G.simplificar(recta, 1).length, 2);
  const zigzag = Array.from({ length: 300 }, (_, i) => ({ x: i * 3, y: (i % 2) * 20 }));
  assert.ok(G.simplificarHasta(zigzag, 1, 40).length <= 40);
});

prueba("distingue trazo abierto, forma cerrada y puntito", () => {
  const op = { ...C.dibujo, bloqueado: false };
  assert.strictEqual(G.prepararTrazo(linea([0, 0], [300, 100]), op).tipo, "abierto");
  const cuadrado = [...linea([0, 0], [200, 0]), ...linea([200, 0], [200, 200]), ...linea([200, 200], [0, 200]), ...linea([0, 200], [5, 8])];
  assert.strictEqual(G.prepararTrazo(cuadrado, op).tipo, "cerrado");
  assert.strictEqual(G.prepararTrazo(cuadrado, { ...op, bloqueado: true }).tipo, "abierto", "un trazo cortado no se cierra");
  assert.strictEqual(G.prepararTrazo([{ x: 10, y: 10 }, { x: 13, y: 12 }], op).tipo, "punto");
  const ocho = [...linea([0, 0], [200, 200]), ...linea([200, 200], [200, 0]), ...linea([200, 0], [0, 200]), ...linea([0, 200], [3, 5])];
  assert.strictEqual(G.prepararTrazo(ocho, op).tipo, "abierto", "una forma que se cruza no se rellena");
});

// ---------------------------------------------------------------- físicas de los dibujos

prueba("un trazo en el aire es un cuerpo dinámico: cae, gira y se queda quieto en el suelo", () => {
  const { fisica, partida, dibujo } = montar();
  const c = dibujo.trazar(linea([600, 300], [900, 420]));
  assert.ok(c && !c.isStatic && c.plugin.pb.forma === "abierto");
  const y0 = c.position.y, a0 = c.angle;
  correr(partida, 3);
  assert.ok(c.position.y > y0 + 400, "ha caído");
  assert.ok(Math.abs(c.angle - a0) > 0.2, "ha girado al apoyarse");
  const v = Math.hypot(c.velocity.x, c.velocity.y);
  assert.ok(v < 0.05 && Math.abs(c.angularVelocity) < 0.01, `reposa sin vibrar (v=${v})`);
  assert.ok(c.position.y < 980, "no atraviesa el suelo");
});

prueba("una forma cerrada cóncava se rellena, conserva su geometría y su masa depende del área", () => {
  const { fisica, dibujo } = montar();
  // una "L" cerrada
  const L = [[400, 200], [600, 200], [600, 260], [460, 260], [460, 420], [400, 420]];
  const trazo = [];
  L.forEach((p, i) => trazo.push(...linea(p, L[(i + 1) % L.length], 6).slice(i ? 1 : 0)));
  const c = dibujo.trazar(trazo);
  assert.strictEqual(c.plugin.pb.forma, "cerrado");
  assert.ok(c.parts.length >= 3, "se ha dividido en piezas convexas");
  assert.ok(fisica.ocupado({ x: 430, y: 380 }), "el interior es sólido");
  assert.ok(!fisica.ocupado({ x: 540, y: 380 }), "el hueco de la L sigue vacío");
  const area = 200 * 60 + 60 * 160;
  assert.ok(Math.abs(c.mass - area * C.dibujo.densidad) / (area * C.dibujo.densidad) < 0.08, `masa ${c.mass}`);
  // lo que se pinta (puntos locales + posición) coincide con lo que choca
  const xs = c.plugin.pb.puntos.map((p) => p.x + c.position.x), ys = c.plugin.pb.puntos.map((p) => p.y + c.position.y);
  assert.ok(Math.abs(Math.min(...xs) - c.bounds.min.x) < 2 && Math.abs(Math.max(...ys) - c.bounds.max.y) < 2);
});

prueba("un toque crea un puntito; no se puede dibujar dentro de nada ni atravesarlo", () => {
  const { fisica, dibujo } = montar();
  const p = dibujo.trazar([{ x: 300, y: 300 }, { x: 302, y: 301 }]);
  assert.strictEqual(p.plugin.pb.forma, "punto");
  assert.strictEqual(dibujo.trazar(linea([500, 1040], [700, 1040])), null, "dentro del suelo no se empieza");
  const cortado = dibujo.trazar(linea([800, 900], [800, 1060], 20));
  const yMax = Math.max(...cortado.plugin.pb.puntos.map((q) => q.y + cortado.position.y));
  assert.ok(yMax <= 982, `el trazo se para al tocar el suelo (llega a ${yMax})`);
});

prueba("los dibujos empujan la bola", () => {
  const { fisica, partida, dibujo } = montar();
  const x0 = fisica.bola.position.x;
  // una piedra que cae sobre una rampa y rueda contra la bola
  dibujo.trazar([...linea([60, 700], [60, 940]), ...linea([60, 940], [300, 975]).slice(1)]);
  const piedra = [];
  for (let i = 0; i <= 16; i++) piedra.push({ x: 90 + 30 * Math.cos((i / 16) * 6.283), y: 600 + 30 * Math.sin((i / 16) * 6.283) });
  dibujo.trazar(piedra);
  correr(partida, 4);
  assert.ok(fisica.bola.position.x > x0 + 50, `la bola se ha movido (${x0} → ${fisica.bola.position.x})`);
});

prueba("deshacer quita el último dibujo; lo que sale del escenario desaparece", () => {
  const { fisica, partida, dibujo } = montar();
  dibujo.trazar(linea([300, 300], [400, 300]));
  dibujo.trazar(linea([1915, 100], [1920, 160]));
  assert.strictEqual(fisica.dibujos.length, 2);
  assert.ok(partida.deshacer());
  assert.strictEqual(fisica.dibujos.length, 1);
  // llevar el que queda fuera del escenario
  require("../games/paperball/vendor/matter.min.js").Body.setPosition(fisica.dibujos[0], { x: 300, y: 2000 });
  correr(partida, 0.1);
  assert.strictEqual(fisica.dibujos.length, 0);
  assert.strictEqual(partida.pila.length, 0);
});

prueba("como mucho " + C.dibujo.maxDibujos + " dibujos: el más antiguo desaparece", () => {
  const { fisica, dibujo } = montar();
  for (let i = 0; i < C.dibujo.maxDibujos + 3; i++) dibujo.trazar(linea([100 + (i % 20) * 80, 100 + Math.floor(i / 20) * 80], [150 + (i % 20) * 80, 100 + Math.floor(i / 20) * 80], 4));
  assert.strictEqual(fisica.dibujos.length, C.dibujo.maxDibujos);
});

// ---------------------------------------------------------------- partida

prueba("preparando: nada se mueve hasta pulsar ▶", () => {
  const { fisica, partida, dibujo } = montar();
  const c = dibujo.trazar(linea([600, 300], [900, 420]));
  const y = c.position.y;
  for (let i = 0; i < 60; i++) partida.actualizar();
  assert.strictEqual(partida.estado, "preparando");
  assert.strictEqual(c.position.y, y);
});

prueba("si la bola se sale, vuelve a su sitio y la partida espera otra vez", () => {
  const nivel = { ...SUELO, bola: { x: 100, y: 500 }, solidos: [] };
  const { fisica, partida } = montar([nivel]);
  const sucesos = [];
  partida.on("perdida", () => sucesos.push("perdida"));
  partida.jugar();
  for (let i = 0; i < 6 * 60 && partida.estado === "jugando"; i++) partida.actualizar();
  assert.deepStrictEqual(sucesos, ["perdida"]);
  assert.strictEqual(partida.estado, "preparando");
  assert.deepStrictEqual({ x: Math.round(fisica.bola.position.x), y: Math.round(fisica.bola.position.y) }, { x: 100, y: 500 });
});

// ---------------------------------------------------------------- chinchetas, borrar, deshacer

prueba("chincheta en el centro: el dibujo no cae; en un extremo: cuelga y gira; al quitarla, cae", () => {
  const { fisica, partida, dibujo } = montar();
  const c = dibujo.trazar(linea([600, 300], [900, 300]));
  const centro = { x: c.position.x, y: c.position.y };
  assert.strictEqual(partida.alternarChincheta(centro), "puesta");
  correr(partida, 2);
  assert.ok(Math.hypot(c.position.x - centro.x, c.position.y - centro.y) < 2, "sigue en su sitio");

  const { partida: p2, dibujo: d2, fisica: f2 } = montar();
  const c2 = d2.trazar(linea([600, 300], [900, 300]));
  p2.alternarChincheta({ x: 610, y: 300 });
  correr(p2, 4);
  const ch = f2.chinchetas[0];
  assert.ok(Math.abs(Math.abs(c2.angle) - Math.PI / 2) < 0.3, `cuelga vertical (ángulo ${c2.angle.toFixed(2)})`);
  const q = { x: c2.position.x + ch.restriccion.pointB.x, y: c2.position.y + ch.restriccion.pointB.y };
  assert.ok(Math.hypot(q.x - 610, q.y - 300) < 3, "el punto clavado no se mueve");
  assert.strictEqual(p2.alternarChincheta({ x: 612, y: 302 }), "quitada");
  correr(p2, 2);
  assert.ok(c2.position.y > 800, "sin chincheta, cae");
});

prueba("dos chinchetas lo dejan fijo; un toque fuera de los dibujos no clava nada", () => {
  const { fisica, partida, dibujo } = montar();
  const c = dibujo.trazar(linea([600, 300], [900, 400]));
  partida.alternarChincheta({ x: 620, y: 307 });
  partida.alternarChincheta({ x: 880, y: 393 });
  const a0 = c.angle, p0 = { ...c.position };
  correr(partida, 2);
  assert.ok(Math.abs(c.angle - a0) < 0.02 && Math.hypot(c.position.x - p0.x, c.position.y - p0.y) < 2);
  assert.strictEqual(partida.alternarChincheta({ x: 300, y: 100 }), null);
});

prueba("deshacer va al revés por dibujos y chinchetas; borrar quita un dibujo concreto y sus chinchetas", () => {
  const { fisica, partida, dibujo } = montar();
  const a = dibujo.trazar(linea([300, 300], [500, 300]));
  const b = dibujo.trazar(linea([700, 300], [900, 300]));
  partida.alternarChincheta({ x: 400, y: 300 });
  assert.strictEqual(partida.usados, 2);
  partida.deshacer();                       // la chincheta
  assert.strictEqual(fisica.chinchetas.length, 0);
  assert.strictEqual(fisica.dibujos.length, 2);
  partida.alternarChincheta({ x: 800, y: 300 });
  assert.ok(partida.borrarDibujo(b));       // borra b y su chincheta
  assert.deepStrictEqual([fisica.dibujos.length, fisica.chinchetas.length, partida.usados], [1, 0, 1]);
  partida.deshacer();                       // ahora toca a
  assert.deepStrictEqual([fisica.dibujos.length, partida.usados, partida.pila.length], [0, 0, 0]);
  assert.strictEqual(partida.deshacer(), false);
  void a;
});

// ---------------------------------------------------------------- estrellas y ayuda

prueba("estrellas: ★★★ con 1 dibujo, ★★ hasta 3 y ★ con más; se guarda la mejor", () => {
  const { partida } = montar(NIVELES);
  assert.deepStrictEqual([0, 1, 2, 3, 4, 9].map((n) => partida.estrellasPara(n)), [3, 3, 2, 2, 1, 1]);
  const g = new Gestor(NIVELES);
  g.completar(0, 2); g.completar(0, 1);
  assert.strictEqual(g.estrellas(0), 2);
  g.completar(0, 3);
  assert.strictEqual(g.estrellas(0), 3);
});

prueba("la ayuda sale a los 40 s, o al perder la bola 3 veces, y enseña la primera solución", () => {
  let m = montar(NIVELES);
  const avisos = [];
  m.partida.on("ayuda", () => avisos.push("ayuda"));
  m.partida.cargarNivel(2);
  m.partida.pasarTiempo(39);
  assert.strictEqual(m.partida.trazosAyuda, null);
  m.partida.pasarTiempo(2);
  assert.deepStrictEqual(avisos, ["ayuda"]);
  assert.deepStrictEqual(m.partida.trazosAyuda, NIVELES[2].soluciones[0]);
  m.partida.reiniciar();
  assert.ok(m.partida.trazosAyuda, "sigue al reiniciar el mismo nivel");

  m = montar(NIVELES);
  m.partida.cargarNivel(0);                 // en el nivel 1 la bola se cae sola
  correr(m.partida, 30, () => !!m.partida.trazosAyuda);
  assert.ok(m.partida.trazosAyuda && m.partida.perdidas === 3);
});

// ---------------------------------------------------------------- elementos de los niveles

const conElementos = (elementos, extra = {}) => ({ ...SUELO, bola: { x: 300, y: 600 }, elementos, ...extra });

prueba("trampolín: lanza la bola hacia arriba (y de lado si está inclinado)", () => {
  let m = montar([conElementos([{ tipo: "muelle", x: 300, y: 980, ancho: 160, fuerza: 22 }])]);
  let alto = Infinity, saltos = 0;
  m.fisica.on("muelle", () => saltos++);
  m.partida.jugar();
  for (let i = 0; i < 150; i++) { m.partida.actualizar(); alto = Math.min(alto, m.fisica.bola.position.y); }
  assert.ok(saltos === 1 && alto < 300, `sube hasta y=${Math.round(alto)}`);
  m = montar([conElementos([{ tipo: "muelle", x: 300, y: 980, ancho: 160, angulo: 0.5, fuerza: 22 }])]);
  correr(m.partida, 2);
  assert.ok(m.fisica.bola.position.x > 700, "inclinado, la lanza hacia la derecha");
});

prueba("cinta: arrastra lo que tiene encima", () => {
  const m = montar([conElementos([{ tipo: "cinta", x: 600, y: 980, ancho: 800, velocidad: 4 }], { bola: { x: 300, y: 940 } })]);
  correr(m.partida, 2);
  assert.ok(m.fisica.bola.position.x > 650 && Math.abs(m.fisica.bola.velocity.x - 4) < 0.5);
});

prueba("ventilador: levanta la bola; una caja delante le tapa el aire", () => {
  const vent = { tipo: "ventilador", x: 300, y: 980, alcance: 600, ancho: 160, fuerza: 1.6 };
  let m = montar([conElementos([vent], { bola: { x: 300, y: 700 } })]);
  correr(m.partida, 3);
  assert.ok(m.fisica.bola.position.y < 700, "flota en el aire");
  m = montar([conElementos([{ ...vent, angulo: Math.PI / 2, x: 150, y: 950, fuerza: 0.6 }], { bola: { x: 300, y: 951 } })]);
  correr(m.partida, 2);
  const lejos = m.fisica.bola.position.x;
  m = montar([conElementos([{ ...vent, angulo: Math.PI / 2, x: 150, y: 950, fuerza: 0.6 }], { bola: { x: 300, y: 951 } })]);
  m.dibujo.trazar([...linea([200, 880], [250, 880]), ...linea([250, 880], [250, 975]).slice(1), ...linea([250, 975], [200, 975]).slice(1), ...linea([200, 975], [200, 884]).slice(1)]);
  correr(m.partida, 2);
  assert.ok(lejos > 600 && m.fisica.bola.position.x < 400, `sin escudo llega a ${Math.round(lejos)}; con escudo, a ${Math.round(m.fisica.bola.position.x)}`);
});

prueba("botón: al apoyarle algo abre la compuerta o enciende el ventilador", () => {
  const m = montar([conElementos([
    { tipo: "boton", x: 700, y: 980, activa: "c" },
    { tipo: "compuerta", id: "c", puntos: G.rect(1000, 880, 30, 200), mueve: { x: 0, y: -260 } },
    { tipo: "boton", x: 1300, y: 980, activa: "v" },
    { tipo: "ventilador", id: "v", x: 1600, y: 980, apagado: true },
  ], { bola: { x: 300, y: 940 } })]);
  const [b1, comp, b2, vent] = m.fisica.elementos;
  m.dibujo.trazar(linea([680, 700], [720, 700], 2));
  correr(m.partida, 3);
  assert.ok(b1.pulsado && comp.hecho === 1 && Math.round(comp.cuerpo.position.y) === 620, "la compuerta ha subido");
  assert.ok(!b2.pulsado && !vent.encendido);
  m.dibujo.trazar(linea([1280, 700], [1320, 700], 2));
  correr(m.partida, 2);
  assert.ok(b2.pulsado && vent.encendido);
});

prueba("papelera móvil: va y viene, también con el mundo parado", () => {
  const m = montar([{ ...SUELO, papelera: { x: 1200, y: 1075, mueve: { dx: 400, periodo: 4 } } }]);
  m.partida.pasarTiempo(2);
  assert.strictEqual(m.partida.estado, "preparando");
  assert.ok(Math.abs(m.fisica.papelera.x - 1600) < 1, `a mitad de periodo está al otro lado (${m.fisica.papelera.x})`);
  const dentro = m.fisica.papelera.interior[0].x;
  m.partida.pasarTiempo(2);
  assert.ok(Math.abs(m.fisica.papelera.x - 1200) < 1 && m.fisica.papelera.interior[0].x < dentro - 399, "y vuelve, con su interior");
});

prueba("modo libre: el mundo corre solo, cada canasta devuelve la bola y no se acaba", () => {
  const m = montar(NIVELES);
  const canastas = [];
  m.partida.on("canasta", (c) => canastas.push(c.canastas));
  m.partida.on("victoria", () => assert.fail("en el modo libre no se gana"));
  m.partida.cargarLibre();
  assert.strictEqual(m.partida.estado, "jugando");
  require("../games/paperball/vendor/matter.min.js").Body.setPosition(m.fisica.bola, { x: m.fisica.papelera.x, y: m.fisica.papelera.y - 60 });
  for (let i = 0; i < 120; i++) m.partida.actualizar();
  assert.deepStrictEqual(canastas, [1]);
  assert.strictEqual(m.partida.estado, "jugando");
  assert.ok(Math.hypot(m.fisica.bola.position.x - NIVELES.libre.bola.x, m.fisica.bola.position.y - NIVELES.libre.bola.y) < 40, "la bola ha vuelto a su sitio");
  assert.strictEqual(m.partida.trazosAyuda, null);
  m.partida.pasarTiempo(60);
  assert.strictEqual(m.partida.trazosAyuda, null, "sin ayuda");
});

// ---------------------------------------------------------------- niveles

// Juega una solución: trazos, chinchetas ({chincheta: p}) y esperas ({esperar: s}).
function jugarSolucion(m, sol, k) {
  for (const paso of sol) {
    if (paso.esperar !== undefined) m.partida.pasarTiempo(paso.esperar);
    else if (paso.chincheta) assert.strictEqual(m.partida.alternarChincheta(paso.chincheta), "puesta", `solución ${k + 1}: una chincheta no se pudo clavar`);
    else assert.ok(m.dibujo.trazar(paso), `solución ${k + 1}: un trazo no se pudo dibujar`);
  }
}

assert.strictEqual(NIVELES.length, 15);
assert.deepStrictEqual(NIVELES.mundos.map((_, m) => NIVELES.filter((n) => n.mundo === m).length), [5, 5, 5]);

NIVELES.forEach((n, i) => {
  prueba(`nivel ${i + 1} (${n.nombre}): no se gana sin dibujar y sí con cada solución (★★★)`, () => {
    let m = montar(NIVELES);
    m.partida.cargarNivel(i);
    correr(m.partida, 20, () => m.partida.estado === "ganado");
    assert.notStrictEqual(m.partida.estado, "ganado", "se gana sin dibujar");
    n.soluciones.forEach((sol, k) => {
      m = montar(NIVELES);
      let premio = null;
      m.partida.on("victoria", (v) => { premio = v; });
      m.partida.cargarNivel(i);
      jugarSolucion(m, sol, k);
      correr(m.partida, 25, () => m.partida.estado === "ganado");
      assert.strictEqual(m.partida.estado, "ganado", `la solución ${k + 1} no lo resuelve`);
      assert.strictEqual(premio.estrellas, 3, "las soluciones de ejemplo dan ★★★");
    });
  });
});

// Los niveles del duelo: mundo bajo (1920 × 540) y sin ayuda.
const CD = { ...C, mundo: { ...C.mundo, ...DUELO.mundo }, ayuda: { tiempo: Infinity, perdidas: Infinity } };
DUELO.forEach((n, i) => {
  prueba(`duelo ${i + 1} (${n.nombre}): no se gana sin dibujar y sí con cada solución`, () => {
    let m = montar(DUELO, CD);
    m.partida.cargarNivel(i);
    correr(m.partida, 15, () => m.partida.estado === "ganado");
    assert.notStrictEqual(m.partida.estado, "ganado", "se gana sin dibujar");
    n.soluciones.forEach((sol, k) => {
      m = montar(DUELO, CD);
      m.partida.cargarNivel(i);
      jugarSolucion(m, sol, k);
      correr(m.partida, 15, () => m.partida.estado === "ganado");
      assert.strictEqual(m.partida.estado, "ganado", `la solución ${k + 1} no lo resuelve`);
    });
    // nada del nivel invade la franja de los botones (y < 90), salvo lo que cuelga del techo
    const alto = Math.min(...n.solidos.flatMap((s) => s.puntos.map((p) => p.y)), n.bola.y - 28);
    assert.ok(alto >= 80, `algo invade la franja de los botones (y = ${alto})`);
  });
});

prueba("editor: crear, añadir piezas y máquinas, borrar, cambiar de papel; el nivel se puede jugar", () => {
  const E = require(R + "editor-nivel.js");
  const nivel = E.nuevo(0);
  assert.deepStrictEqual(E.problemas(nivel), []);
  assert.ok(E.bloque(nivel, { x: 600, y: 600 }, { x: 900, y: 700 }));
  assert.ok(!E.bloque(nivel, { x: 600, y: 600 }, { x: 605, y: 700 }), "un bloque sin anchura no vale");
  const ocho = [...linea([1000, 300], [1200, 500]), ...linea([1200, 500], [1200, 300]), ...linea([1200, 300], [1000, 500]), ...linea([1000, 500], [1000, 305])];
  assert.ok(!E.suelo(nivel, ocho), "un contorno que se cruza no vale");
  const cuadrado = [...linea([1000, 300], [1200, 300]), ...linea([1200, 300], [1200, 450]), ...linea([1200, 450], [1000, 450]), ...linea([1000, 450], [1003, 305])];
  assert.ok(E.suelo(nivel, cuadrado));
  for (const t of ["muelle", "cinta", "ventilador", "boton"]) assert.ok(E.maquina(nivel, t, { x: 300 + nivel.elementos.length * 250, y: 1000 }));
  assert.strictEqual(nivel.elementos.length, 5, "el botón trae su compuerta");
  const boton = nivel.elementos.find((e) => e.tipo === "boton");
  assert.ok(E.borrarEn(nivel, { x: boton.x, y: boton.y - 5 }));
  assert.ok(!nivel.elementos.some((e) => e.tipo === "boton" || e.tipo === "compuerta"), "se va con su compuerta");
  assert.ok(E.borrarEn(nivel, { x: 750, y: 650 }) && nivel.solidos.length === 3);
  E.cambiarMundo(nivel); E.cambiarMundo(nivel);
  assert.strictEqual(nivel.mundo, 2);
  E.bola(nivel, { x: 1100, y: 380 });
  assert.deepStrictEqual(E.problemas(nivel), ["La bola está dentro de un sólido"]);
  E.bola(nivel, { x: 150, y: 330 });
  // se monta y se juega como cualquier nivel (aquí la bola no se mueve: no se gana sola)
  const m = montar([JSON.parse(JSON.stringify(nivel))]);
  correr(m.partida, 3);
  assert.notStrictEqual(m.partida.estado, "ganado");
});

prueba("la ayuda de un nivel con chinchetas enseña dónde clavar", () => {
  const m = montar(NIVELES);
  const i = NIVELES.findIndex((n) => n.id === "clavalo");
  m.partida.cargarNivel(i);
  m.partida.pasarTiempo(41);
  assert.strictEqual(m.partida.trazosAyuda.length, 1);
  assert.strictEqual(m.partida.chinchetasAyuda.length, 2);
});

prueba("el progreso desbloquea el siguiente nivel", () => {
  const g = new Gestor(NIVELES);
  assert.ok(g.desbloqueado(0) && !g.desbloqueado(1));
  g.completar(0);
  assert.ok(g.desbloqueado(1) && !g.desbloqueado(2));
  assert.strictEqual(g.inicial(), 1);
});

prueba("sprites: manifest, tamaños según su caja en el mundo, transparencia y licencias (tools/fabrica-sprites)", () => {
  const { validar } = require("../tools/fabrica-sprites/validar-assets.js");
  assert.deepStrictEqual(validar("paperball"), []);
});

console.log(`  ${pruebas} pruebas correctas`);
