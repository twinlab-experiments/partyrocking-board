// Pruebas del reconocimiento y el seguimiento de piezas, sin pantalla.
//   npm test
const assert = require("assert");
const P = require("../public/lib/piezas.js");
const CATALOGO = require("../public/lib/catalogo.js");

// Azar con semilla, para que las pruebas den siempre lo mismo.
let semilla = 12345;
const azar = () => ((semilla = (semilla * 1103515245 + 12345) % 2147483648) / 2147483648);

const PLANTILLAS = CATALOGO.map(P.plantilla);
const TIPO = Object.fromEntries(PLANTILLAS.map((p) => [p.id, p]));
let idToque = 0;

// Los tres toques (en mm) de una pieza puesta en (x, y) mirando a `angulo` grados.
function patas(tipo, x, y, angulo, ruido = 0, espejo = false) {
  const t = (angulo * Math.PI) / 180;
  return TIPO[tipo].patas.map((p) => {
    const q = P.rotar(espejo ? { x: -p.x, y: p.y } : p, t);
    return { id: "t" + idToque++, x: x + q.x + (azar() - 0.5) * 2 * ruido, y: y + q.y + (azar() - 0.5) * 2 * ruido };
  });
}

let pruebas = 0;
function prueba(nombre, fn) { fn(); pruebas++; console.log("  ✓ " + nombre); }

console.log("Piezas:");

prueba("el catálogo cumple las reglas", () => {
  assert.deepStrictEqual(P.validarCatalogo(CATALOGO), []);
});

prueba("la plantilla tiene el frente (pata A) hacia arriba y los lados en orden", () => {
  for (const pl of PLANTILLAS) {
    assert.ok(Math.abs(pl.patas[0].x) < 1e-9 && pl.patas[0].y < 0);
    const [A, B, C] = pl.patas;
    const d = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
    assert.ok(Math.abs(d(B, C) - pl.lados[0]) < 1e-9);
    assert.ok(Math.abs(d(A, C) - pl.lados[1]) < 1e-9);
    assert.ok(Math.abs(d(A, B) - pl.lados[2]) < 1e-9);
  }
});

prueba("reconoce cada pieza en 200 posiciones y giros al azar con ruido de ±0,5 mm", () => {
  for (const pl of PLANTILLAS) {
    for (let i = 0; i < 200; i++) {
      const x = 50 + azar() * 400, y = 50 + azar() * 250, ang = azar() * 360;
      const r = P.reconocer(patas(pl.id, x, y, ang, 0.5), PLANTILLAS);
      assert.strictEqual(r.piezas.length, 1, `${pl.id} no reconocida`);
      const p = r.piezas[0];
      assert.strictEqual(p.tipo, pl.id);
      assert.ok(Math.hypot(p.x - x, p.y - y) < 1, "posición");
      assert.ok(P.difAngulo(p.angulo, ang) < 4, `ángulo ${p.angulo} frente a ${ang}`);
    }
  }
});

prueba("varias piezas a la vez y dedos sueltos", () => {
  const dedos = [{ id: "d1", x: 300, y: 20 }, { id: "d2", x: 20, y: 280 }];
  const toques = [
    ...patas("ficha-roja", 60, 60, 10, 0.5),
    ...patas("ficha-azul", 160, 70, 200, 0.5),
    ...patas("ficha-roja", 260, 200, 95, 0.5), // dos piezas iguales
    ...patas("comodin", 120, 220, 300, 0.5),
    ...dedos,
  ];
  const r = P.reconocer(toques, PLANTILLAS);
  assert.deepStrictEqual(r.piezas.map((p) => p.tipo).sort(), ["comodin", "ficha-azul", "ficha-roja", "ficha-roja"]);
  assert.deepStrictEqual(r.libres.sort(), ["d1", "d2"]);
});

prueba("una pieza en espejo no se reconoce", () => {
  for (const pl of PLANTILLAS) {
    const r = P.reconocer(patas(pl.id, 100, 100, 30, 0, true), PLANTILLAS);
    assert.strictEqual(r.piezas.length, 0, pl.id);
  }
});

// ---------------------------------------------------------------- Seguidor

// El Seguidor trabaja en px; con mmPorPx = 1 los mm y los px coinciden.
const nuevo = () => new P.Seguidor(CATALOGO, { mmPorPx: 1, gracia: 250, esperaDedo: 90 });
const tipos = (ev) => ev.map((e) => e.tipo);

prueba("pieza puesta, movida, con una pata que parpadea y quitada", () => {
  const s = nuevo();
  let ev = s.actualizar(patas("ficha-verde", 100, 100, 0), 0);
  assert.deepStrictEqual(tipos(ev), ["puesta"]);
  const uid = ev[0].pieza.uid;

  // Al arrastrarla, los toques conservan su id (como en la pantalla de verdad).
  const t = patas("ficha-verde", 110, 100, 20).map((p, i) => ({ ...p, id: s.piezas.get(uid).toques[i] }));
  ev = s.actualizar(t, 16);
  assert.deepStrictEqual(tipos(ev), ["movida"]);
  assert.strictEqual(ev[0].pieza.uid, uid);

  // Se pierde una pata: ni quitada ni dedos falsos con las otras dos.
  ev = s.actualizar(t.slice(0, 2), 32);
  assert.deepStrictEqual(tipos(ev), []);
  ev = s.actualizar(t.slice(0, 2), 200);
  assert.deepStrictEqual(tipos(ev), [], "las patas huérfanas no son dedos");
  // Vuelve dentro de la gracia: es la misma pieza.
  ev = s.actualizar(t, 220);
  assert.ok(!tipos(ev).includes("puesta"));
  assert.strictEqual(s.estado().piezas[0].uid, uid);

  // Se levanta: se da por quitada cuando pasa la gracia.
  assert.deepStrictEqual(tipos(s.actualizar([], 240)), []);
  ev = s.actualizar([], 600);
  assert.deepStrictEqual(tipos(ev), ["quitada"]);
  assert.strictEqual(s.estado().piezas.length, 0);
});

prueba("dedo: abajo tras la espera, movido y arriba; un toque rápido también cuenta", () => {
  const s = nuevo();
  assert.deepStrictEqual(tipos(s.actualizar([{ id: "a", x: 10, y: 10 }], 0)), []);
  assert.deepStrictEqual(tipos(s.actualizar([{ id: "a", x: 10, y: 10 }], 100)), ["dedo-abajo"]);
  assert.deepStrictEqual(tipos(s.actualizar([{ id: "a", x: 30, y: 10 }], 120)), ["dedo-movido"]);
  assert.deepStrictEqual(tipos(s.actualizar([], 140)), ["dedo-arriba"]);

  s.actualizar([{ id: "b", x: 50, y: 50 }], 200);
  assert.deepStrictEqual(tipos(s.actualizar([], 230)), ["dedo-abajo", "dedo-arriba"]);
});

prueba("una pieza que se apoya pata a pata cancela el dedo de la primera", () => {
  const s = nuevo();
  const t = patas("ficha-amarilla", 200, 150, 45);
  s.actualizar([t[0]], 0);
  assert.deepStrictEqual(tipos(s.actualizar([t[0]], 100)), ["dedo-abajo"]);
  assert.deepStrictEqual(tipos(s.actualizar(t, 120)), ["puesta", "dedo-cancelado"]);
  assert.deepStrictEqual(tipos(s.actualizar([], 130)), [], "sin dedo-arriba después de cancelarlo");
});

prueba("convierte px a mm con mmPorPx", () => {
  const s = new P.Seguidor(CATALOGO, { mmPorPx: 0.25 });
  const t = patas("comodin", 100, 100, 0).map((p) => ({ id: p.id, x: p.x / 0.25, y: p.y / 0.25 }));
  const ev = s.actualizar(t, 0);
  assert.strictEqual(ev[0].pieza.tipo, "comodin");
  assert.ok(Math.abs(ev[0].pieza.x - 400) < 1e-6 && Math.abs(ev[0].pieza.xMm - 100) < 1e-6);
});

console.log(`  ${pruebas} pruebas correctas`);
