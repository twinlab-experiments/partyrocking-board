// Pruebas de las piezas de dos contactos (public/lib/parejas.js) y de su paso por el Seguidor de
// piezas.js, sin pantalla. Son simulaciones: NO validan la Lenovo (ver el README de Starship Arena).
//   npm test
const assert = require("assert");
const MP = require("../public/lib/parejas.js");
const P = require("../public/lib/piezas.js");
const CATALOGO = require("../public/lib/catalogo.js");

let pruebas = 0;
function prueba(nombre, fn) { fn(); pruebas++; console.log("  ✓ " + nombre); }
const cerca = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg || ""} ${a} ≠ ${b} (±${tol})`);
const ang = (a, b, tol, msg) => assert.ok(MP.difAng(a, b) <= tol, `${msg || ""} ${a}° ≠ ${b}° (±${tol})`);

// Los dos contactos (mm) de una pieza de `mm` con centro (x, y) y el eje a `grados` (0 = vertical).
function contactos(x, y, grados, mm = 30, ids = ["a", "b"]) {
  const t = (grados * Math.PI) / 180, dx = Math.sin(t) * mm / 2, dy = -Math.cos(t) * mm / 2;
  return [{ id: ids[0], x: x - dx, y: y - dy }, { id: ids[1], x: x + dx, y: y + dy }];
}

// Un reloj y una función para avanzar con unos toques durante un rato (a 120 Hz, como la Lenovo).
function banco(op) {
  const par = new MP.Parejas(MP.TIPOS, op);
  let t = 0;
  const sucesos = [];
  return {
    par, sucesos,
    get t() { return t; },
    paso(toques, ms = 8) { t += ms; const r = par.actualizar(toques, t); sucesos.push(...r.sucesos); return r; },
    durante(ms, f) { for (let k = 0; k < ms; k += 8) this.paso(typeof f === "function" ? f(k) : f); },
    de(tipo) { return sucesos.filter((s) => s.tipo === tipo); },
  };
}

console.log("Piezas de dos contactos:");

prueba("dos contactos a la distancia del tipo son una pieza cuando se mantienen (y no antes)", () => {
  const b = banco();
  b.paso(contactos(200, 150, 0));
  assert.strictEqual(b.de("puesta").length, 0, "no debe aceptarse en el primer instante");
  b.durante(120, contactos(200, 150, 0));
  assert.strictEqual(b.de("puesta").length, 1);
  const p = b.de("puesta")[0].pieza;
  assert.strictEqual(p.puntos, 2);
  cerca(p.xMm, 200, 0.01); cerca(p.yMm, 150, 0.01);
  assert.strictEqual(p.eje, 0);
});

prueba("otras distancias no son piezas, y la tolerancia se puede configurar", () => {
  const b = banco();
  b.durante(200, contactos(200, 150, 30, 40));
  assert.strictEqual(b.de("puesta").length, 0);
  const c = new MP.Parejas([{ id: "nave-40", mm: 40, tol: 2 }]);
  let t = 0, puestas = 0;
  for (let k = 0; k < 20; k++) puestas += c.actualizar(contactos(200, 150, 30, 41.5), (t += 8)).sucesos.filter((s) => s.tipo === "puesta").length;
  assert.strictEqual(puestas, 1);
});

prueba("dos dedos que no mantienen la distancia no son una pieza (ni lo siguen siendo si se separan)", () => {
  const b = banco();
  b.durante(200, (k) => contactos(200, 150, 0, 30 + Math.sin(k / 20) * 6));
  assert.strictEqual(b.de("puesta").length, 0, "la distancia varía demasiado: no es rígida");
  const c = banco();
  c.durante(200, contactos(100, 100, 90));
  assert.strictEqual(c.de("puesta").length, 1);
  c.durante(40, contactos(100, 100, 90, 45));
  assert.strictEqual(c.de("rota").length, 1, "si se separan más del doble de la tolerancia, se rompe");
});

prueba("pose: centro, eje y velocidad mientras se mueve", () => {
  const b = banco();
  b.durante(200, contactos(100, 100, 45));
  b.par.fijarRumbo(b.de("puesta")[0].pieza.uid, 45);
  b.durante(500, (k) => contactos(100 + k * 0.1, 100, 45));       // 100 mm/s hacia la derecha
  const p = b.par.estado()[0];
  cerca(p.xMm, 149.6, 1); cerca(p.eje, 45, 0.01);
  cerca(p.velocidad, 100, 8, "velocidad");
  ang(MP.grados(p.vxMm, p.vyMm), 90, 3, "dirección del movimiento");
});

prueba("el rumbo sigue el giro sin saltar 180° (continuidad), incluso al dar la vuelta entera", () => {
  const b = banco();
  b.durante(200, contactos(150, 150, 0));
  const uid = b.de("puesta")[0].pieza.uid;
  b.par.fijarRumbo(uid, 0);
  for (let g = 0; g <= 720; g += 6) {
    b.paso(contactos(150, 150, g));
    ang(b.par.estado()[0].angulo, g, 0.01, "girando");
  }
});

prueba("ambigüedad de 180°: la fija el juego (zona de salida) y se puede voltear", () => {
  const b = banco();
  b.durante(200, contactos(150, 150, 0));
  const uid = b.de("puesta")[0].pieza.uid;
  assert.strictEqual(b.par.fijarRumbo(uid, 170).angulo, 180, "el sentido del eje más cercano a 170°");
  assert.strictEqual(b.par.fijarRumbo(uid, 20).angulo, 0);
  assert.strictEqual(b.par.voltear(uid).angulo, 180);
  b.paso(contactos(150, 150, 10));
  ang(b.par.estado()[0].angulo, 190, 0.01, "y la continuidad sigue desde el volteado");
});

prueba("ambigüedad de 180°: sin fijar, la resuelve la dirección del movimiento", () => {
  const b = banco();
  b.durante(120, contactos(100, 100, 90));       // eje horizontal: 90° o 270°
  b.durante(400, (k) => contactos(100 - k * 0.15, 100, 90));   // se mueve hacia la izquierda (270°)
  ang(b.par.estado()[0].angulo, 270, 0.01);
  assert.strictEqual(b.par.estado()[0].dudoso, false);
});

prueba("con un solo contacto se sigue moviendo (parcial) y el otro se reengancha al volver", () => {
  const b = banco();
  b.durante(200, contactos(100, 100, 90));
  const [a] = contactos(100, 100, 90);
  b.durante(200, (k) => [{ id: "a", x: a.x + k * 0.05, y: a.y }]);   // solo «a», moviéndose 10 mm
  let p = b.par.estado()[0];
  assert.strictEqual(p.parcial, true);
  cerca(p.xMm, 110, 0.5, "el centro sigue al contacto que queda");
  b.durante(40, contactos(110, 100, 90, 30, ["a", "c"]));             // vuelve el otro, con otro id
  p = b.par.estado()[0];
  assert.strictEqual(p.parcial, false);
  assert.strictEqual(p.contactos, 2);
  assert.strictEqual(b.de("puesta").length, 1, "es la misma pieza");
});

prueba("una pérdida breve conserva la pose y la pieza vuelve con el mismo uid (también con un contacto)", () => {
  const b = banco();
  b.durante(200, contactos(300, 200, 0));
  const uid = b.de("puesta")[0].pieza.uid;
  b.durante(200, []);
  assert.strictEqual(b.de("perdida").length, 1);
  const p = b.par.estado()[0];
  assert.ok(p.perdida); cerca(p.xMm, 300, 0.01, "conserva la posición");
  b.durante(40, contactos(320, 205, 0, 30, ["x", "y"]));          // vuelve un poco más allá
  assert.strictEqual(b.de("recuperada").length, 1);
  assert.strictEqual(b.par.estado()[0].uid, uid);
  assert.strictEqual(b.de("puesta").length, 1, "no es una pieza nueva");
  // y con un solo contacto, si la pérdida ha sido breve
  b.durante(150, []);
  const [, q] = contactos(320, 205, 0);
  b.durante(40, [{ id: "z", x: q.x + 2, y: q.y }]);
  assert.strictEqual(b.de("recuperada").length, 2);
  assert.strictEqual(b.par.estado()[0].parcial, true);
});

prueba("una pérdida larga queda perdida y, pasado el olvido, la pieza se da por quitada", () => {
  const b = banco({ olvido: 2000 });
  b.durante(200, contactos(300, 200, 0));
  b.durante(1500, []);
  assert.strictEqual(b.de("quitada").length, 0);
  assert.ok(b.par.estado()[0].perdida);
  b.durante(700, []);
  assert.strictEqual(b.de("quitada").length, 1);
  assert.strictEqual(b.par.estado().length, 0);
});

prueba("tras una pérdida larga, un solo contacto no basta para recuperarla (podría ser un dedo)", () => {
  const b = banco();
  b.durante(200, contactos(300, 200, 0));
  b.durante(1000, []);
  const [a] = contactos(300, 200, 0);
  b.durante(200, [{ id: "dedo", x: a.x, y: a.y }]);
  assert.strictEqual(b.de("recuperada").length, 0);
});

prueba("dos piezas que se cruzan y se pierden a la vez no intercambian su identidad", () => {
  const b = banco();
  b.durante(200, [...contactos(100, 100, 0, 30, ["a1", "b1"]), ...contactos(200, 100, 0, 30, ["a2", "b2"])]);
  const [u1, u2] = b.de("puesta").map((s) => s.pieza.uid);
  // se acercan (sin tocarse), se pierden las dos y reaparecen cada una un poco más allá en su lado
  b.durante(300, (k) => [...contactos(100 + k * 0.1, 100, 0, 30, ["a1", "b1"]), ...contactos(200 - k * 0.1, 100, 0, 30, ["a2", "b2"])]);
  b.durante(150, []);
  b.durante(40, [...contactos(175, 100, 0, 30, ["c2", "d2"]), ...contactos(125, 100, 0, 30, ["c1", "d1"])]);
  const est = Object.fromEntries(b.par.estado().map((p) => [p.uid, p]));
  cerca(est[u1].xMm, 125, 1, "la primera sigue en su lado");
  cerca(est[u2].xMm, 175, 1, "la segunda sigue en el suyo");
});

// ---------------------------------------------------------------- con el Seguidor de piezas.js

function seguidor() {
  const mmPorPx = 0.25;                     // (px de 0,25 mm, para pasar de mm a px)
  const s = new P.Seguidor(CATALOGO, { mmPorPx, parejas: new MP.Parejas(MP.TIPOS) });
  let t = 0;
  const ev = [];
  return {
    s, ev,
    paso(toquesMm) { t += 8; ev.push(...s.actualizar(toquesMm.map((q) => ({ id: q.id, x: q.x / mmPorPx, y: q.y / mmPorPx })), t)); },
    durante(ms, f) { for (let k = 0; k < ms; k += 8) this.paso(typeof f === "function" ? f(k) : f); },
  };
}
const patas = (tipo, x, y, ids) => P.plantilla(CATALOGO.find((c) => c.id === tipo)).patas.map((p, i) => ({ id: ids[i], x: x + p.x, y: y + p.y }));

prueba("en el Seguidor: la pareja es una pieza (en px), sus contactos no son dedos, y los dedos siguen siéndolo", () => {
  const g = seguidor();
  g.durante(300, [...contactos(100, 100, 0), { id: "dedo", x: 300, y: 300 }]);
  const puestas = g.ev.filter((e) => e.tipo === "puesta");
  assert.strictEqual(puestas.length, 1);
  assert.strictEqual(puestas[0].pieza.puntos, 2);
  cerca(puestas[0].pieza.x, 400, 0.1, "en px");
  const dedos = g.ev.filter((e) => e.tipo === "dedo-abajo").map((e) => e.dedo.id);
  assert.deepStrictEqual(dedos, ["dedo"]);
  assert.strictEqual(g.s.estado().piezas.length, 1);
  g.durante(100, []);
  assert.ok(g.ev.some((e) => e.tipo === "perdida"));
  assert.ok(g.ev.some((e) => e.tipo === "dedo-arriba"));
});

prueba("en el Seguidor: las piezas de tres patas se siguen reconociendo igual (y no se toman por parejas)", () => {
  const g = seguidor();
  g.durante(300, [...patas("ficha-verde", 200, 200, ["t1", "t2", "t3"]), ...contactos(80, 80, 30)]);
  const puestas = g.ev.filter((e) => e.tipo === "puesta").map((e) => e.pieza);
  assert.deepStrictEqual(puestas.map((p) => p.tipo).sort(), ["ficha-verde", "pareja-30"]);
  assert.ok(!g.ev.some((e) => e.tipo === "dedo-abajo"));
});

prueba("sin parejas, el Seguidor no cambia: dos contactos a 30 mm son dos dedos", () => {
  const s = new P.Seguidor(CATALOGO, { mmPorPx: 1 });
  let ev = [];
  for (let t = 0; t < 200; t += 8) ev = ev.concat(s.actualizar(contactos(100, 100, 0), t));
  assert.strictEqual(ev.filter((e) => e.tipo === "dedo-abajo").length, 2);
  assert.ok(!ev.some((e) => e.tipo === "puesta"));
});

console.log(`  ${pruebas} pruebas correctas`);
