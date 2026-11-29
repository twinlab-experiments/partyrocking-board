// Pruebas del módulo común de efectos (public/lib/efectos.js): sin DOM, en Node.
const assert = require("assert");
const MesaEfectos = require("../public/lib/efectos.js");

let ok = 0;
function prueba(nombre, fn) { fn(); ok++; console.log("  ✓ " + nombre); }

// Un contexto falso que solo cuenta lo que se dibuja (el módulo no necesita nada más).
function ctxFalso() {
  const c = { dibujos: 0, trazos: 0, rects: 0 };
  for (const m of ["save", "restore", "translate", "rotate", "scale", "beginPath", "arc", "ellipse", "fill"]) c[m] = () => {};
  c.drawImage = () => c.dibujos++;
  c.stroke = () => c.trazos++;
  c.fillRect = () => c.rects++;
  return c;
}
// Texturas falsas: un «lienzo» con un contexto que no pinta nada.
const lienzo = (w, h) => ({ width: w, height: h, getContext: () => new Proxy({}, { get: (o, k) => (k in o ? o[k] : () => ({ addColorStop() {} })), set: (o, k, v) => ((o[k] = v), true) }) });

console.log("efectos");

prueba("cada efecto da partículas válidas (posición, vida, tamaño) y todas mueren", () => {
  for (const nombre of Object.keys(MesaEfectos.EFECTOS)) {
    const ef = new MesaEfectos({ semilla: 1, nivel: "todo", lienzo });
    const n = ef.lanzar(nombre, 100, 200, { color: "#ff0000" });
    assert(n > 0, nombre + ": no da partículas");
    for (const p of ef.particulas) {
      assert(Number.isFinite(p.x) && Number.isFinite(p.y) && p.vida > 0 && p.vida < 5 && p.tam >= 0, nombre);
      assert(p.tex || p.forma, nombre + ": sin textura ni forma");
    }
    for (let i = 0; i < 6 * 60; i++) ef.actualizar(1 / 60);
    assert.strictEqual(ef.cuantas(), 0, nombre + ": quedan partículas vivas");
  }
});

prueba("la misma semilla da el mismo efecto", () => {
  const a = new MesaEfectos({ semilla: 42, nivel: "todo" }), b = new MesaEfectos({ semilla: 42, nivel: "todo" });
  a.lanzar("purpurina", 0, 0); b.lanzar("purpurina", 0, 0);
  for (let i = 0; i < 30; i++) { a.actualizar(1 / 60); b.actualizar(1 / 60); }
  assert.deepStrictEqual(a.particulas.map((p) => [p.x, p.y]), b.particulas.map((p) => [p.x, p.y]));
});

prueba("seguir(): emite a su ritmo mientras se llama y se apaga solo si no", () => {
  const ef = new MesaEfectos({ semilla: 3, nivel: "todo" });
  for (let i = 0; i < 60; i++) { ef.actualizar(1 / 60); ef.seguir("horno", "fuego", 0, 0); }
  const n = ef.cuantas();
  assert(n > 25 && n < 120, "un segundo de fuego: " + n);
  assert.strictEqual(ef.emisores.size, 1);
  for (let i = 0; i < 3 * 60; i++) ef.actualizar(1 / 60);
  assert.strictEqual(ef.emisores.size, 0, "el emisor no se ha apagado");
  assert.strictEqual(ef.cuantas(), 0);
});

prueba("nunca pasa del máximo de partículas (se van las más viejas)", () => {
  const ef = new MesaEfectos({ semilla: 5, nivel: "todo", max: 150 });
  for (let i = 0; i < 10; i++) ef.lanzar("confeti", 0, 0);
  assert.strictEqual(ef.cuantas(), 150);
});

prueba("el nivel «poco» lanza menos y «nada» no lanza", () => {
  const todo = new MesaEfectos({ semilla: 9, nivel: "todo" }), poco = new MesaEfectos({ semilla: 9, nivel: "poco" }), nada = new MesaEfectos({ semilla: 9, nivel: "nada" });
  const nt = todo.lanzar("confeti", 0, 0), np = poco.lanzar("confeti", 0, 0), nn = nada.lanzar("confeti", 0, 0);
  assert(np > 0 && np < nt * 0.6, `todo ${nt}, poco ${np}`);
  assert.strictEqual(nn, 0);
  for (let i = 0; i < 30; i++) { nada.actualizar(1 / 60); nada.seguir("f", "fuego", 0, 0); }
  assert.strictEqual(nada.cuantas(), 0);
});

prueba("las capas: cada partícula se dibuja solo en la suya", () => {
  const ef = new MesaEfectos({ semilla: 2, nivel: "todo", lienzo });
  ef.lanzar("chispas", 0, 0, { n: 5, capa: "debajo" });
  ef.lanzar("confeti", 0, 0, { n: 7 });
  ef.actualizar(0.05);
  const abajo = ctxFalso(), arriba = ctxFalso();
  ef.dibujar(abajo, "debajo"); ef.dibujar(arriba);
  assert.strictEqual(abajo.dibujos, 5);
  assert.strictEqual(arriba.rects, 7);
  assert.strictEqual(arriba.dibujos, 0);
});

prueba("un juego puede poner sus propias texturas (y, si no tiene, se usa la del módulo)", () => {
  const pedidas = [];
  const ef = new MesaEfectos({ semilla: 2, nivel: "todo", lienzo, imagen: (tex, color) => { pedidas.push(tex); return tex.startsWith("humo") ? { propia: true } : null; } });
  ef.lanzar("humo", 0, 0, { n: 3 }); ef.lanzar("chispas", 0, 0, { n: 2 });
  ef.actualizar(0.1);
  const c = ctxFalso(); ef.dibujar(c);
  assert.strictEqual(c.dibujos, 5);
  assert(pedidas.some((t) => t.startsWith("humo")) && pedidas.includes("destello"));
});

prueba("no toca nada global ni necesita la página", () => {
  const antes = Object.keys(global).sort().join();
  const ef = new MesaEfectos({ semilla: 1 });
  ef.lanzar("fuego", 0, 0); ef.actualizar(0.1);
  assert.strictEqual(Object.keys(global).sort().join(), antes);
  assert.strictEqual(MesaEfectos.nivelGuardado(), "todo");      // (sin página ni localStorage: todo)
});

console.log(`  ${ok} pruebas correctas`);
