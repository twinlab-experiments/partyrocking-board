// Circle & Snap: pruebas de las reglas sin navegador (node test/circleandsnap.js).
// Reconocimiento de círculos, misiones, pistas, dedos a la vez, álbum, datos y sprites.
const path = require("path");
const assert = require("assert");
const R = path.join(__dirname, "..", "games", "circleandsnap", "js") + path.sep;
const C = require(R + "config.js");
const V = require(R + "vocabulario.js");
const E = require(R + "escenarios.js");
const REC = require(R + "reconocimiento.js");
const Partida = require(R + "partida.js");
const Album = require(R + "album.js");
const ARTE = require(R + "arte.js");

const pruebas = [];
const prueba = (nombre, fn) => pruebas.push({ nombre, fn });

// ---------------------------------------------------------------- trazos de prueba
// Un círculo alrededor de (cx, cy) de radio r: vueltas (1 = cerrado), ruido (px), elipse ry/rx.
function circulo(cx, cy, r, { vueltas = 1, ruido = 0, ry = r, pasos = 60, giro = 0, semilla = 1 } = {}) {
  const az = Partida.azar(semilla), ps = [];
  for (let i = 0; i <= pasos * vueltas; i++) {
    const a = giro + (i / pasos) * Math.PI * 2;
    ps.push({ x: cx + Math.cos(a) * r + (az() - 0.5) * ruido, y: cy + Math.sin(a) * ry + (az() - 0.5) * ruido });
  }
  return ps;
}
const linea = (x0, y0, x1, y1, n = 30) => Array.from({ length: n + 1 }, (_, i) => ({ x: x0 + ((x1 - x0) * i) / n, y: y0 + ((y1 - y0) * i) / n }));
const zigzag = (x0, y0, ancho, alto, n = 8) => Array.from({ length: n * 2 + 1 }, (_, i) => ({ x: x0 + (ancho * i) / (n * 2), y: y0 + (i % 2 ? alto : 0) }));

const manzana = { uid: "apple", forma: { x: 800, y: 500, rx: 60, ry: 64 } };
const platano = { uid: "banana", forma: { x: 1000, y: 500, rx: 85, ry: 48 } };
const leche = { uid: "milk", forma: { x: 1200, y: 480, rx: 54, ry: 92 } };
const tres = [manzana, platano, leche];

// ---------------------------------------------------------------- reconocimiento

prueba("círculo perfecto alrededor de la manzana: la elige", () => {
  const r = REC.analizar(circulo(800, 500, 95), tres, C);
  assert.strictEqual(r.tipo, "objeto"); assert.strictEqual(r.uid, "apple");
});

prueba("círculos irregulares, ovalados, temblorosos y en sentido contrario también valen", () => {
  for (const [i, op] of [{ ruido: 30 }, { ry: 120, ruido: 16 }, { ruido: 24, giro: 2 }].entries()) {
    const r = REC.analizar(circulo(800, 500, 100, { ...op, semilla: i + 3 }), tres, C);
    assert.strictEqual(r.uid, "apple", JSON.stringify(op) + " → " + r.tipo);
  }
  const alReves = circulo(800, 500, 100).reverse();
  assert.strictEqual(REC.analizar(alReves, tres, C).uid, "apple");
});

prueba("casi cerrado (le falta un buen trozo) y pasado de largo (se cruza): valen", () => {
  assert.strictEqual(REC.analizar(circulo(800, 500, 100, { vueltas: 0.82 }), tres, C).uid, "apple");
  assert.strictEqual(REC.analizar(circulo(800, 500, 100, { vueltas: 1.25 }), tres, C).uid, "apple");
});

prueba("una C muy abierta, una línea, un toque y un zigzag no valen", () => {
  assert.strictEqual(REC.analizar(circulo(800, 500, 100, { vueltas: 0.45 }), tres, C).tipo, "abierto");
  assert.strictEqual(REC.analizar(linea(600, 300, 1300, 700), tres, C).tipo, "abierto");
  assert.strictEqual(REC.analizar(linea(800, 500, 820, 505), tres, C).tipo, "corto");
  const z = REC.analizar(zigzag(600, 400, 500, 200), tres, C);
  assert.ok(["abierto", "garabato"].includes(z.tipo), z.tipo);
});

prueba("rodear media pantalla no vale (ni aunque el objetivo esté dentro)", () => {
  const r = REC.analizar(circulo(960, 540, 600, { ry: 480 }), tres, C);
  assert.strictEqual(r.tipo, "grande");
  // un círculo enorme alrededor de uno solo (sin nada más): demasiado grande para lo que rodea
  const solo = REC.analizar(circulo(800, 500, 400), [manzana], C);
  assert.strictEqual(solo.tipo, "grande");
});

prueba("dos objetos dentro sin que uno gane: ambiguo; si uno gana claramente, ese", () => {
  const ambos = REC.analizar(circulo(900, 500, 230, { ry: 130 }), tres, C);
  assert.strictEqual(ambos.tipo, "ambiguo");
  assert.deepStrictEqual(ambos.uids.sort(), ["apple", "banana"]);
  // un círculo ajustado al plátano que roza la manzana: el plátano
  const r = REC.analizar(circulo(1000, 500, 105, { ry: 72 }), tres, C);
  assert.strictEqual(r.uid, "banana");
});

prueba("medio objeto dentro: «casi»; nada dentro: «vacío»; circulito encima del objeto: lo elige", () => {
  assert.strictEqual(REC.analizar(circulo(860, 500, 70), [manzana], C).tipo, "casi");
  assert.strictEqual(REC.analizar(circulo(400, 300, 90), tres, C).tipo, "vacio");
  const encima = REC.analizar(circulo(1200, 480, 45), tres, C);
  assert.strictEqual(encima.uid, "milk");
});

// ---------------------------------------------------------------- partida

function partida(id = "kitchen", op = {}) { return new Partida(C, E.destino(id), { semilla: 7, ...op }); }
function rodear(p, o, id = 1, op = {}) {
  const f = p.forma(o);
  const ps = circulo(f.x, f.y, Math.max(f.rx, f.ry) * 1.3, { ry: f.ry * 1.35, ...op });
  p.empezarTrazo(id, ps[0]);
  for (const q of ps.slice(1)) p.moverTrazo(id, q);
  return p.terminarTrazo(id);
}

prueba("cada destino coloca sus seis objetivos sin solaparse, fuera de los guías y de los botones", () => {
  for (const d of E.DESTINOS) for (let s = 1; s <= 25; s++) {
    const p = new Partida(C, d, { semilla: s });
    const obj = p.objetos.filter((o) => o.objetivo).map((o) => o.palabra).sort();
    assert.deepStrictEqual(obj, d.objetivos.slice().sort(), d.id + " semilla " + s);
    for (const a of p.objetos) {
      const fa = p.forma(a), Z = C.zonaGuias, B = C.zonaBotones;
      assert.ok(!(fa.x + fa.rx > Z.x0 && fa.x - fa.rx < Z.x1 && fa.y + fa.ry > Z.y0), `${d.id}: ${a.palabra} tapa a los guías`);
      assert.ok(!(fa.x + fa.rx > B.x0 && fa.y + fa.ry > B.y0), `${d.id}: ${a.palabra} queda debajo de los botones`);
      for (const b of p.objetos) {
        if (a === b) continue;
        const fb = p.forma(b);
        const solape = Math.max(0, Math.min(fa.x + fa.rx, fb.x + fb.rx) - Math.max(fa.x - fa.rx, fb.x - fb.rx)) * Math.max(0, Math.min(fa.y + fa.ry, fb.y + fb.ry) - Math.max(fa.y - fa.ry, fb.y - fb.ry));
        assert.ok(solape < 0.12 * Math.min(fa.rx * fa.ry, fb.rx * fb.ry) * 4, `${d.id} semilla ${s}: ${a.palabra} y ${b.palabra} se solapan`);
      }
    }
  }
});

prueba("las posiciones cambian entre partidas (no basta con aprenderse el sitio)", () => {
  const sitios = new Set();
  for (let s = 1; s <= 12; s++) { const p = partida("kitchen", { semilla: s }); const o = p.objeto("apple"); sitios.add(o.x0 + "," + o.y0); }
  assert.ok(sitios.size >= 4, "la manzana solo ha estado en " + sitios.size + " sitios");
});

prueba("se juega la cocina entera: seis aciertos, seis capturas y completada", () => {
  const p = partida("kitchen");
  const sucesos = [];
  for (const ev of ["mision", "acierto", "captura", "completada", "fallo"]) p.on(ev, (d) => sucesos.push(ev));
  p.empezar();
  const vistas = new Set();
  while (p.estado !== "completada") {
    assert.strictEqual(p.estado, "mision");
    vistas.add(p.palabra);
    const r = rodear(p, p.objetivo);
    assert.strictEqual(r.tipo, "objeto", p.palabra + ": " + r.tipo);
    assert.strictEqual(p.estado, "capturando");
    p.confirmarCaptura();
  }
  assert.strictEqual(vistas.size, 6);
  assert.strictEqual(sucesos.filter((s) => s === "captura").length, 6);
  assert.strictEqual(sucesos.filter((s) => s === "fallo").length, 0);
  assert.ok(sucesos.includes("completada"));
});

prueba("rodear otro objeto lo nombra (fallo «otro») y sube las pistas, sin penalizar", () => {
  const p = partida("kitchen");
  const fallos = [], pistas = [];
  p.on("fallo", (d) => fallos.push(d)); p.on("pista", (d) => pistas.push(d.nivel));
  p.empezar();
  const otro = p.objetos.find((o) => o.palabra !== p.palabra);
  for (let i = 0; i < 3; i++) rodear(p, otro, 1, { semilla: i + 1 });
  assert.strictEqual(fallos[0].tipo, "otro");
  assert.strictEqual(fallos[0].objeto.palabra, otro.palabra);
  assert.deepStrictEqual(pistas, [1, 2, 3]);
  assert.strictEqual(p.estado, "mision");
  assert.strictEqual(p.n, 0);
  // y se sigue pudiendo acertar
  assert.strictEqual(rodear(p, p.objetivo).uid, p.palabra);
});

prueba("las pistas también llegan esperando (sin temporizador visible) y con el botón de repetir", () => {
  const p = partida("farm");
  const pistas = [];
  p.on("pista", (d) => pistas.push(d.nivel));
  p.empezar();
  for (let i = 0; i < 60 * 13; i++) p.actualizar(1 / 60);
  assert.deepStrictEqual(pistas, [1]);
  p.pedirPista();
  assert.ok(pistas.length === 2 && pistas[1] >= 1);
});

prueba("dos dedos a la vez: un acierto cancela el otro trazo y no hay dos capturas", () => {
  const p = partida("kitchen");
  let aciertos = 0, cancelados = 0;
  p.on("acierto", () => aciertos++); p.on("trazos:cancelados", () => cancelados++);
  p.empezar();
  const o = p.objetivo, f = p.forma(o);
  const a = circulo(f.x, f.y, Math.max(f.rx, f.ry) * 1.3), b = circulo(f.x, f.y, Math.max(f.rx, f.ry) * 1.4, { giro: 1 });
  p.empezarTrazo(1, a[0]); p.empezarTrazo(2, b[0]);
  for (let i = 1; i < Math.max(a.length, b.length); i++) { if (a[i]) p.moverTrazo(1, a[i]); if (b[i]) p.moverTrazo(2, b[i]); }
  assert.notStrictEqual(p.trazos.get(1).color, p.trazos.get(2).color, "cada dedo con su color");
  p.terminarTrazo(1);
  assert.strictEqual(p.terminarTrazo(2), null);
  assert.strictEqual(aciertos, 1); assert.strictEqual(cancelados, 1);
  // mientras se confirma no se puede empezar otro
  assert.strictEqual(p.empezarTrazo(3, { x: 1, y: 1 }), false);
});

prueba("cancelar un trazo (el dedo sale de la pantalla) no cuenta como intento", () => {
  const p = partida("kitchen");
  let fallos = 0; p.on("fallo", () => fallos++);
  p.empezar();
  p.empezarTrazo(1, { x: 800, y: 500 }); p.moverTrazo(1, { x: 900, y: 520 });
  assert.ok(p.cancelarTrazo(1));
  assert.strictEqual(p.terminarTrazo(1), null);
  assert.strictEqual(fallos, 0);
});

prueba("los animales pasean, van más despacio mientras se dibuja y el fotografiado se queda quieto", () => {
  const p = partida("farm", { semilla: 3 });
  const vaca = p.objeto("cow");
  vaca.pausa = 0; vaca.destino = vaca.x0 + 60;
  const x0 = vaca.x;
  p.actualizar(0.5);
  const libre = Math.abs(vaca.x - x0);
  assert.ok(libre > 3, "la vaca no anda");
  vaca.x = x0; vaca.pausa = 0; vaca.destino = vaca.x0 + 60;
  p.empezarTrazo(9, { x: 0, y: 0 });
  p.actualizar(0.5);
  assert.ok(Math.abs(vaca.x - x0) < libre * 0.5, "no frena al dibujar");
  // la mariposa vuela por su zona
  const m = partida("safari").objeto("butterfly"), p2 = partida("safari");
  const mariposa = p2.objeto("butterfly"), antes = { x: mariposa.x, y: mariposa.y };
  p2.actualizar(1);
  assert.ok(Math.hypot(mariposa.x - antes.x, mariposa.y - antes.y) > 5 && m);
});

prueba("las que ya están en el álbum van al final de la expedición", () => {
  const p = partida("kitchen", { hechas: ["apple", "banana", "milk"] });
  assert.deepStrictEqual(p.misiones.slice(3).sort(), ["apple", "banana", "milk"]);
});

prueba("tocar un objeto o un prop lo hace reaccionar (no es un intento)", () => {
  const p = partida("kitchen");
  const toques = []; p.on("toque", (d) => toques.push(d));
  const o = p.objetos[0], f = p.forma(o);
  assert.strictEqual(p.tocar({ x: f.x, y: f.y }), o);
  const nevera = E.destino("kitchen").props.find((x) => x.id === "nevera");
  assert.strictEqual(p.tocar({ x: nevera.x + 100, y: nevera.y + 300 }).id, "nevera");
  assert.strictEqual(toques.length, 2);
});

// ---------------------------------------------------------------- álbum

prueba("álbum: guarda fotos, completa páginas con medalla y lo recuerda al volver", async () => {
  const almacen = Album.memoria(), fotos = Album.fotosEnMemoria();
  const a = new Album(E.DESTINOS, almacen, { fotos });
  for (const p of E.destino("kitchen").objetivos) await a.guardarFoto("kitchen", p, "data:image/jpeg;base64,AAA" + p);
  assert.ok(a.completa("kitchen"));
  assert.ok(a.pegatinas("kitchen").some((s) => s.tipo === "medalla"));
  assert.strictEqual(await a.guardarFoto("kitchen", "lion", "x"), false, "una palabra de otro destino no entra");
  const b = new Album(E.DESTINOS, almacen, { fotos });
  await b.cargar();
  assert.strictEqual(b.hechas("kitchen").length, 6);
  assert.strictEqual(b.foto("kitchen", "apple").url, "data:image/jpeg;base64,AAAapple");
  assert.strictEqual(b.total(), 6);
  await b.borrar();
  assert.strictEqual(b.total(), 0);
  assert.strictEqual(new Album(E.DESTINOS, almacen, { fotos }).total(), 0);
});

prueba("álbum: si el almacén está lleno (cuota), sigue funcionando en memoria", async () => {
  const lleno = { getItem: () => null, setItem: () => { throw new Error("QuotaExceededError"); } };
  const a = new Album(E.DESTINOS, lleno);
  assert.strictEqual(await a.guardarFoto("farm", "cow", "u"), true);
  assert.strictEqual(a.hechas("farm").length, 1);
});

// ---------------------------------------------------------------- datos

prueba("vocabulario: todas las frases tienen texto y voz; las de cada palabra existen", () => {
  const todas = V.todas();
  const ids = new Set();
  for (const f of todas) {
    assert.ok(f && f.texto && ["bluey", "bingo"].includes(f.quien), JSON.stringify(f));
    assert.ok(!ids.has(f.id), "repetida " + f.id); ids.add(f.id);
  }
  for (const d of E.DESTINOS) for (const p of d.objetivos.concat(d.distractores)) {
    assert.ok(V.PALABRAS[p], "falta la palabra " + p);
    for (const t of ["find", "where", "found", "thats", "word", "sayit", "otra"]) assert.ok(ids.has(t + "_" + p), t + "_" + p);
  }
  assert.strictEqual(V.frase("thats_egg").texto, "That's an egg!");
  assert.strictEqual(V.frase("thats_milk").texto, "That's milk!");
  assert.strictEqual(V.frase("find_apple").texto, "Find the apple!");
});

prueba("retos futuros: colores, tamaños, cantidades y posiciones (preparado)", () => {
  assert.strictEqual(V.textoReto({ palabra: "apple", color: "red" }), "Find the red apple!");
  assert.strictEqual(V.textoReto({ palabra: "apple", tam: "big", color: "green" }), "Find the big green apple!");
  assert.strictEqual(V.textoReto({ palabra: "apple", cantidad: 2 }), "Find two apples!");
  assert.strictEqual(V.textoReto({ palabra: "cup", posicion: { donde: "on", de: "table" } }), "Find the cup on the table!");
  const roja = { palabra: "apple", color: "red" }, verde = { palabra: "apple", color: "green" };
  assert.ok(V.cumple({ palabra: "apple", color: "red" }, [roja]));
  assert.ok(!V.cumple({ palabra: "apple", color: "red" }, [verde]));
  assert.ok(V.cumple({ palabra: "apple", cantidad: 2 }, [roja, verde]));
  assert.ok(!V.cumple({ palabra: "apple", cantidad: 2 }, [roja]));
});

prueba("escenarios: tres destinos de seis objetivos, con figura, sitio compatible y silueta", () => {
  assert.deepStrictEqual(E.DESTINOS.map((d) => d.id), ["kitchen", "farm", "safari"]);
  for (const d of E.DESTINOS) {
    assert.strictEqual(d.objetivos.length, 6, d.id);
    assert.ok(ARTE.figura(d.fondo), "falta el fondo " + d.fondo);
    for (const p of d.objetivos.concat(d.distractores)) {
      const o = E.OBJETOS[p];
      assert.ok(o && o.forma.rx > 20 && o.forma.ry > 20, p);
      assert.ok(d.sitios.some((s) => o.sitios.includes(s.tipo)), `${p} no tiene sitio en ${d.id}`);
      assert.ok(ARTE.figura(o.fig), "falta la figura de " + p);
    }
    for (const pr of d.props) if (pr.fig) assert.ok(ARTE.figura(pr.fig), "falta la figura de " + pr.fig);
  }
});

prueba("arte: cada figura se aplana en formas válidas dentro de su caja", () => {
  const ids = ARTE.ids();
  assert.ok(ids.length > 40, "solo hay " + ids.length + " figuras");
  for (const id of ids) {
    const f = ARTE.plana(id);
    assert.ok(f.formas.length > 0, id + " vacía");
    const [x0, y0, x1, y1] = f.caja;
    for (const s of f.formas) {
      assert.ok(s.pts.length >= 4 && s.pts.every(Number.isFinite), id + ": puntos no válidos");
      if (f.opaca) continue;                          // (los fondos se recortan a la pantalla)
      for (let i = 0; i < s.pts.length; i += 2) {
        const m = (s.ancho || s.bw || 0) / 2 + 2;
        assert.ok(s.pts[i] >= x0 - m && s.pts[i] <= x1 + m && s.pts[i + 1] >= y0 - m && s.pts[i + 1] <= y1 + m, `${id}: se sale de su caja (${s.pts[i]}, ${s.pts[i + 1]})`);
      }
    }
  }
});

prueba("sprites: manifest, transparencia, tamaños y licencias (tools/fabrica-sprites)", () => {
  const { validar } = require(path.join(__dirname, "..", "tools", "fabrica-sprites", "validar-assets.js"));
  const mal = validar("circleandsnap");
  assert.deepStrictEqual(mal, []);
});

(async () => {
  let mal = 0;
  for (const { nombre, fn } of pruebas) {
    try { await fn(); console.log("  ✓ " + nombre); }
    catch (e) { mal++; console.log("  ✗ " + nombre + "\n    " + (e && e.message)); }
  }
  console.log(mal ? `  ${mal} de ${pruebas.length} pruebas fallan` : `  ${pruebas.length} pruebas correctas`);
  process.exit(mal ? 1 : 0);
})();
