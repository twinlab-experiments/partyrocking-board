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

let pruebas = 0;
function prueba(nombre, fn) { fn(); pruebas++; console.log("  ✓ " + nombre); }

const linea = (a, b, n = 12) => Array.from({ length: n + 1 }, (_, i) => ({ x: a[0] + ((b[0] - a[0]) * i) / n, y: a[1] + ((b[1] - a[1]) * i) / n }));

// Un nivel vacío con suelo, para probar las físicas sin depender de los niveles de verdad.
const SUELO = {
  id: "prueba", nombre: "prueba", bola: { x: 100, y: 951 }, papelera: { x: 1700, y: 1075 },
  solidos: [{ puntos: G.rect(960, 1030, 1920, 100) }],
};

function montar(niveles = [SUELO]) {
  const fisica = new Fisica(C);
  const partida = new Partida(fisica, new Gestor(niveles), C);
  const dibujo = new Dibujo(partida, C);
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

// ---------------------------------------------------------------- niveles

NIVELES.forEach((n, i) => {
  prueba(`nivel ${i + 1} (${n.nombre}): no se gana sin dibujar y sí con cada solución`, () => {
    let m = montar(NIVELES);
    m.partida.cargarNivel(i);
    correr(m.partida, 20, () => m.partida.estado === "ganado");
    assert.notStrictEqual(m.partida.estado, "ganado", "se gana sin dibujar");
    n.soluciones.forEach((sol, k) => {
      m = montar(NIVELES);
      m.partida.cargarNivel(i);
      for (const t of sol) assert.ok(m.dibujo.trazar(t), `solución ${k + 1}: un trazo no se pudo dibujar`);
      correr(m.partida, 25, () => m.partida.estado === "ganado");
      assert.strictEqual(m.partida.estado, "ganado", `la solución ${k + 1} no lo resuelve`);
    });
  });
});

prueba("el progreso desbloquea el siguiente nivel", () => {
  const g = new Gestor(NIVELES);
  assert.ok(g.desbloqueado(0) && !g.desbloqueado(1));
  g.completar(0);
  assert.ok(g.desbloqueado(1) && !g.desbloqueado(2));
  assert.strictEqual(g.inicial(), 1);
});

console.log(`  ${pruebas} pruebas correctas`);
