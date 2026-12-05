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

// ---------------------------------------------------------------- perfil ilustrado

const IL = require(R + "ilustrado.js");
const TARJETA = { x0: 835, y0: 100, x1: 1085, y1: 290 };     // (la tarjeta de la misión, render.tarjeta)

prueba("perfiles: el clásico y el ilustrado no se mezclan (fondo, sitios, props y figuras van juntos)", () => {
  for (const d0 of E.DESTINOS) {
    const cl = E.destino(d0.id), il = E.destino(d0.id, "ilustrado");
    assert.strictEqual(cl.perfil, "clasico"); assert.strictEqual(il.perfil, "ilustrado");
    assert.strictEqual(cl.sitios, d0.sitios); assert.strictEqual(cl.props, d0.props); assert.strictEqual(cl.figuras, null);
    assert.ok(cl.fondoCodigo, "el fondo clásico se pinta por código (fondos/<id>.webp es el ilustrado)");
    assert.strictEqual(il.sitios, E.PERFILES[d0.id].sitios); assert.strictEqual(il.props, E.PERFILES[d0.id].props);
    for (const pr of il.props) assert.ok(!d0.props.includes(pr), `${d0.id}: el prop ${pr.id} del clásico está en el ilustrado`);
    // las figuras del ilustrado son las ilustradas, con la silueta de su dibujo
    for (const [palabra, f] of Object.entries(il.figuras)) {
      assert.strictEqual(f.fig, "ilustrado/objetos/" + palabra);
      const m = IL.dato(f.fig);
      assert.ok(m, `${palabra}: sin datos en ilustrado.js`);
      assert.ok(Math.abs(f.forma.rx - (m.visible[0] / 2) * 0.92) < 0.01 && Math.abs(f.forma.ry - (m.visible[1] / 2) * 0.92) < 0.01, `${palabra}: la silueta no es la de su dibujo`);
    }
    // y la partida usa las de su perfil
    const pc = new Partida(C, cl, { semilla: 3 }), pi = new Partida(C, il, { semilla: 3 });
    for (const o of pc.objetos) assert.strictEqual(o.def, E.OBJETOS[o.palabra]);
    for (const o of pi.objetos) { assert.strictEqual(o.def, il.figuras[o.palabra]); assert.ok(il.sitios.some((s) => s.x === o.x0 && s.y === o.y0)); }
  }
});

prueba("perfiles: el ilustrado solo si están todos sus sprites; si falta uno (o ninguno), el clásico entero", () => {
  for (const d of E.DESTINOS) {
    const req = E.requeridos(d.id);
    assert.ok(req.includes(d.fondo), d.id + ": el fondo es requisito");
    for (const p of [...d.objetivos, ...d.distractores]) assert.ok(req.includes("ilustrado/objetos/" + p), `${d.id}: falta ${p} en los requisitos`);
    for (const pr of E.PERFILES[d.id].props) if (pr.fig) assert.ok(req.includes(pr.fig));
    assert.strictEqual(E.perfilPosible(d.id, () => true), "ilustrado");
    assert.strictEqual(E.perfilPosible(d.id, null), "clasico");
    for (const quitado of req) assert.strictEqual(E.perfilPosible(d.id, (f) => f !== quitado), "clasico", `${d.id}: sin ${quitado} no debe ser ilustrado`);
  }
});

prueba("perfil ilustrado: el arte está activo (manifest, datos y sprites de la receta, sin sobrescribir)", () => {
  const manifest = require(path.join(__dirname, "..", "games", "circleandsnap", "assets", "manifest.json")).map((r) => r.replace(/\.webp$/, ".png"));
  for (const d of E.DESTINOS) for (const id of E.requeridos(d.id)) {
    assert.ok(manifest.includes(id + ".png"), `${id} no está en el manifest`);
    assert.ok(IL.dato(id), `${id} no tiene datos en ilustrado.js`);
  }
  for (const id of ["pantallas/portada", "pantallas/mapa", "ilustrado/ui/album-pagina", "ilustrado/ui/album-tapa", "ilustrado/guias/zorro-reposo", "ilustrado/guias/liebre-reposo", "ilustrado/fx/enfoque"]) {
    assert.ok(manifest.includes(id + ".png") && IL.dato(id), id + " no está activo");
  }
  // (validar.js comprueba además que cada fichero es el que produjo la importación)
});

prueba("perfil ilustrado: sin solapes, fuera de los guías, los botones y la tarjeta, en pantalla (25 semillas)", () => {
  for (const d0 of E.DESTINOS) for (let s = 1; s <= 25; s++) {
    const d = E.destino(d0.id, "ilustrado"), p = new Partida(C, d, { semilla: s });
    assert.deepStrictEqual(p.objetos.filter((o) => o.objetivo).map((o) => o.palabra).sort(), d.objetivos.slice().sort(), d.id + " semilla " + s);
    assert.strictEqual(p.objetos.length, d.objetivos.length + d.distractores.length, `${d.id}: no caben los distractores`);
    for (const a of p.objetos) {
      const fa = p.forma(a), Z = C.zonaGuias, B = C.zonaBotones;
      // (la mariposa vuela: su recorrido entero)
      const m = a.def.mov && a.def.anim === "volar" ? a.def.mov : { rx: 0, ry: 0 };
      const x0 = fa.x - fa.rx - m.rx, x1 = fa.x + fa.rx + m.rx, y0 = fa.y - fa.ry - m.ry, y1 = fa.y + fa.ry + m.ry;
      assert.ok(x0 >= 0 && x1 <= 1920 && y0 >= 0 && y1 <= 1080, `${d.id}: ${a.palabra} se sale de la pantalla`);
      assert.ok(!(x1 > Z.x0 && x0 < Z.x1 && y1 > Z.y0), `${d.id}: ${a.palabra} tapa a los guías`);
      assert.ok(!(x1 > B.x0 && y1 > B.y0), `${d.id}: ${a.palabra} queda debajo de los botones`);
      assert.ok(!(x1 > TARJETA.x0 && x0 < TARJETA.x1 && y0 < TARJETA.y1 && y1 > TARJETA.y0), `${d.id}: ${a.palabra} queda debajo de la tarjeta`);
      for (const b of p.objetos) {
        if (a === b) continue;
        const fb = p.forma(b);
        const solape = Math.max(0, Math.min(fa.x + fa.rx, fb.x + fb.rx) - Math.max(fa.x - fa.rx, fb.x - fb.rx)) * Math.max(0, Math.min(fa.y + fa.ry, fb.y + fb.ry) - Math.max(fa.y - fa.ry, fb.y - fb.ry));
        assert.ok(solape < 0.12 * Math.min(fa.rx * fa.ry, fb.rx * fb.ry) * 4, `${d.id} semilla ${s}: ${a.palabra} y ${b.palabra} se solapan`);
      }
    }
  }
});

prueba("perfil ilustrado: cada objetivo se puede fotografiar con un círculo imperfecto (las tolerancias no cambian)", () => {
  assert.strictEqual(C.trazo.cubre, 0.55); assert.strictEqual(C.trazo.precisionMin, 0.06); assert.strictEqual(C.trazo.dominio, 1.8);
  for (const d0 of E.DESTINOS) for (const s of [1, 2, 3, 7]) {
    const p = new Partida(C, E.destino(d0.id, "ilustrado"), { semilla: s });
    let aciertos = 0;
    p.on("acierto", () => aciertos++);
    p.empezar();
    for (let i = 0; i < 6; i++) {
      const f = p.forma(p.objetivo);
      // un círculo tembloroso y algo ovalado, un poco más grande que la silueta
      p.empezarTrazo(1, { x: f.x + f.rx * 1.25, y: f.y });
      for (const q of circulo(f.x, f.y, f.rx * 1.25, { ry: f.ry * 1.25, ruido: 10, semilla: s + i })) p.moverTrazo(1, q);
      const r = p.terminarTrazo(1);
      assert.strictEqual(r.tipo, "objeto", `${d0.id} semilla ${s}: ${p.palabra} no se reconoce (${r.tipo})`);
      p.confirmarCaptura();
    }
    assert.strictEqual(aciertos, 6); assert.strictEqual(p.estado, "completada");
  }
});

prueba("perfil ilustrado: los props se tocan sobre algo que se ve y en pantalla (sin zonas invisibles)", () => {
  const DIBUJADOS = ["placa", "olla", "colgante", "ventana", "aspas", "brillo", "pintado", "nubes", "matas", "hojas", "ondas"];
  for (const d0 of E.DESTINOS) {
    const d = E.destino(d0.id, "ilustrado"), p = new Partida(C, d, { semilla: 1 });
    p.objetos = [];
    for (const pr of d.props) {
      assert.ok(DIBUJADOS.includes(pr.tipo), `${d.id}: el prop ${pr.id} (${pr.tipo}) no se dibuja en el ilustrado`);
      if (!pr.zona && !pr.r) continue;                    // (nubes y matas: solo se ven)
      const [cx, cy] = pr.zona ? [(pr.zona[0] + pr.zona[2]) / 2, (pr.zona[1] + pr.zona[3]) / 2] : [pr.x, pr.y];
      assert.ok(cx > 0 && cx < 1920 && cy > 0 && cy < 1080);
      assert.strictEqual(p.tocar({ x: cx, y: cy }), pr, `${d.id}: tocar ${pr.id} no lo encuentra`);
    }
  }
  // la nevera ilustrada está a la izquierda: a la derecha (donde estaba la clásica) no hay nada
  const k = new Partida(C, E.destino("kitchen", "ilustrado"), { semilla: 1 });
  k.objetos = [];
  assert.strictEqual(k.tocar({ x: 1700, y: 700 }), null);
});

prueba("fábrica: la receta del arte ilustrado (másteres del inventario, salidas únicas, respaldo por código)", () => {
  const F = path.join(__dirname, "..", "tools", "fabrica-sprites", "juegos", "circleandsnap");
  const receta = require(path.join(F, "receta.json"));
  const inv = require(path.join(__dirname, "..", "ejemplos", "circleandsnap", "produccion", "inventario.json"));
  const ids = receta.salidas.map((s) => s.id);
  assert.strictEqual(new Set(ids).size, ids.length);
  assert.deepStrictEqual(Object.keys(IL.SPRITES).sort(), ids.slice().sort(), "ilustrado.js no es el de la receta");
  for (const [m, h] of Object.entries(receta.masters)) assert.strictEqual(inv.archivos.find((a) => a.archivo === "originales/" + m).sha256, h, m);
  for (const s of receta.salidas) if (s.reemplaza) assert.ok(ARTE.figura(s.id), `${s.id}: sin dibujo por código`);
  // el catálogo dice de dónde sale cada sprite ilustrado sin inventar licencias
  const cat = require(path.join(F, "catalogo.json"));
  for (const id of ids) {
    const e = cat.find((c) => c.id === id);
    assert.ok(e && e.fuente === "ilustrado" && e.licencia === receta.licencia && e.procedencia === receta.procedencia && e.sha256_master, id);
  }
});

prueba("sprites: manifest, transparencia, tamaños y licencias (tools/fabrica-sprites)", () => {
  const { validar } = require(path.join(__dirname, "..", "tools", "fabrica-sprites", "validar-assets.js"));
  const mal = validar("circleandsnap");
  assert.deepStrictEqual(mal, []);
});

// ---------------------------------------------------------------- los guías con el motor de personajes
prueba("guías: los paquetes propios son válidos y cada hueco tiene su cachorro nuevo, su ilustrada y su provisional", async () => {
  const fs = require("fs");
  const M = require(path.join(__dirname, "..", "public", "lib", "personaje.js"));
  const GA = require(R + "guias.js");
  const { validarRuta } = require(path.join(__dirname, "..", "experiments", "character-rigging", "validators", "cli.js"));
  const JUEGO = path.join(__dirname, "..", "games", "circleandsnap");
  for (const [tipo, niv] of [["principal", 3], ["ilustrado", 1], ["articulado", 3]]) {
    for (const hueco of Object.keys(C.guias)) {
      const ruta = path.join(JUEGO, GA.PAQUETES[tipo][hueco]);
      const inf = await validarRuta(ruta);
      assert.ok(inf.ok, `${tipo}/${hueco}: ${inf.errores.join("; ")}`);
      const P = M.normalizar(JSON.parse(fs.readFileSync(ruta, "utf8")));
      assert.strictEqual(P.nivel, niv, `${tipo}/${hueco}`);
      assert.strictEqual(P.derechos.tipo, "propio", "solo arte propio en Git");
      for (const a of ["reposo", "señalar", "pensar", "alegria", "celebrar", "animar", "andar", "hablar"]) assert.ok(M.estrategia(P, a), `${tipo}/${hueco}: ${a}`);
    }
  }
});

prueba("cachorros azul y naranja: piezas sueltas editables (pierna derecha propia) y la pata abierta solo en el brazo que señala", () => {
  const fs = require("fs");
  const M = require(path.join(__dirname, "..", "public", "lib", "personaje.js"));
  const GA = require(R + "guias.js");
  const JUEGO = path.join(__dirname, "..", "games", "circleandsnap");
  for (const hueco of Object.keys(C.guias)) {
    const ruta = path.join(JUEGO, GA.PAQUETES.principal[hueco]);
    const m = JSON.parse(fs.readFileSync(ruta, "utf8"));
    // todas sus imágenes son sprites del juego (assets/personajes/<id>/), nada copiado junto al manifest
    const imgs = [...Object.values(m.partes).map((x) => x.imagen), ...Object.values(m.partes).flatMap((x) => Object.values(x.variantes || {}).map((v) => v.imagen))];
    for (const r of imgs) {
      assert.ok(r.startsWith(`../../assets/personajes/${m.id}/`), r);
      assert.ok(fs.existsSync(path.join(path.dirname(ruta), r)), r);
    }
    const huesos = Object.fromEntries(m.rig.huesos.map((h) => [h.id, h]));
    assert.strictEqual(huesos.piernaD.parte, "piernaD"); assert.ok(!huesos.piernaD.espejo, "la pierna derecha tiene su imagen");
    assert.ok(huesos.brazoI.z > huesos.torso.z && huesos.brazoD.z > huesos.torso.z && huesos.cabeza.z > huesos.brazoI.z, "los dos brazos delante del cuerpo y bajo la cabeza");
  const [a0, , a1] = m.partes.pierna.caja, [b0, , b1] = m.partes.piernaD.caja;
    assert.deepStrictEqual([b0, b1], [-a1, -a0], "la caja de la derecha es la de la izquierda en espejo");
    // la variante: en el brazo que señala, mientras señala; el otro y el resto del tiempo, el brazo de siempre
    const p = new M.Personaje(M.normalizar(m, path.dirname(ruta) + "/"));
    for (const r of imgs) p.imgs[r] = { width: 1 };
    const brazo = m.partes.brazo, abierta = brazo.variantes["señalar"].imagen;
    assert.strictEqual(p._variante(brazo, "brazoD").imagen, brazo.imagen);
    p.x = 500; p.señalar(900, 300); p.actualizar(0.4);
    assert.strictEqual(p.ladoSeñala, "brazoD");
    assert.strictEqual(p._variante(brazo, "brazoD").imagen, abierta);
    assert.strictEqual(p._variante(brazo, "brazoI").imagen, brazo.imagen);
    // si la variante no ha cargado, el brazo de siempre
    delete p.imgs[abierta];
    assert.strictEqual(p._variante(brazo, "brazoD").imagen, brazo.imagen);
  }
});

prueba("guías ilustradas: alto y apoyo de cada pose = la caja de su sprite (mismo tamaño que el dibujo de siempre)", () => {
  const fs = require("fs");
  const ILU = require(R + "ilustrado.js");
  const GA = require(R + "guias.js");
  for (const hueco of Object.keys(C.guias)) {
    const m = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "games", "circleandsnap", GA.PAQUETES.ilustrado[hueco]), "utf8"));
    for (const [pose, ruta] of Object.entries(m.poses)) {
      const id = "ilustrado/guias/" + path.basename(ruta, ".webp"), d = ILU.dato(id);
      assert.ok(d && d.caja, id);
      const [x0, y0, x1, y1] = d.caja, alto = y1 - y0;
      assert.ok(Math.abs((m.altos[pose] || m.alto) - alto) < 1, `${hueco}.${pose}: alto ${m.altos[pose]} ≠ ${alto}`);
      const ap = m.apoyos[pose] || m.apoyo;
      assert.ok(Math.abs(ap[1] - -y0 / alto) < 0.002 && Math.abs(ap[0] - -x0 / (x1 - x0)) < 0.002, `${hueco}.${pose}: apoyo ${ap}`);
    }
  }
});

prueba("guías: la misma forma que la Guia de siempre; sucesos siempre positivos y para las dos clases", () => {
  const M = require(path.join(__dirname, "..", "public", "lib", "personaje.js"));
  const GA = require(R + "guias.js");
  const fs = require("fs");
  const leer = (id) => M.normalizar(JSON.parse(fs.readFileSync(path.join(__dirname, "..", "games", "circleandsnap", "personajes", id, "manifest.json"), "utf8")));
  const guias = { bluey: new GA.GuiaAnimada("bluey", C.guias.bluey, new M.Personaje(leer("zorro"))), bingo: new GA.GuiaAnimada("bingo", C.guias.bingo, new M.Personaje(leer("cachorro-b"))) };
  for (const g of Object.values(guias)) for (const m of ["poner", "actualizar", "dibujar", "cabeza", "atender", "entrar", "liberar"]) assert.strictEqual(typeof g[m], "function", m);
  // ninguna reacción enfadada, triste ni sorprendida-negativa
  for (const [ev, por] of Object.entries(GA.EVENTOS)) for (const [, [anim, exp]] of Object.entries(por)) {
    assert.ok(M.ANIMACIONES.includes(anim), `${ev}: ${anim}`);
    assert.ok(exp === null || ["alegre", "emocionada", "pensativa", "animando"].includes(exp), `${ev}: ${exp}`);
  }
  assert.deepStrictEqual(GA.EVENTOS.fallo.bingo.slice(0, 2), ["animar", "animando"]);
  // pista: bingo señala el objetivo; sin objetivo no señala a ningún sitio
  GA.aplicarEvento(guias, "pista", { objetivo: { x: 1200, y: 500 } });
  assert.strictEqual(guias.bingo.animacion, "señalar"); assert.deepStrictEqual(guias.bingo.p.objetivo, { x: 1200, y: 500 });
  GA.aplicarEvento(guias, "fallo");
  assert.strictEqual(guias.bingo.animacion, "animar");
  for (let i = 0; i < 120; i++) for (const g of Object.values(guias)) g.actualizar(1 / 60);
  assert.strictEqual(guias.bingo.animacion, "reposo", "acabada la duración, a reposo");
  // andando no se corta: lo pedido se hace al llegar
  const g = guias.bluey;
  g.entrar(300);
  g.poner("saludar", 1);
  assert.strictEqual(g.animacion, "andar");
  return new Promise((ok) => { for (let i = 0; i < 200; i++) g.actualizar(1 / 60); setTimeout(() => { assert.strictEqual(Math.round(g.x), C.guias.bluey.x); assert.strictEqual(g.animacion, "saludar"); ok(); }, 0); });
});

prueba("guías: la Guia de siempre recibe los mismos sucesos (pensar, animar y andar con lo que sabe hacer)", () => {
  const GA = require(R + "guias.js");
  const vistas = [];
  const clasica = (h) => ({ hueco: h, poner: (pose, dur, mirar) => vistas.push([h, pose, dur, mirar]) });
  const guias = { bluey: clasica("bluey"), bingo: clasica("bingo") };
  for (const ev of Object.keys(GA.EVENTOS)) assert.ok(GA.aplicarEvento(guias, ev, { objetivo: { x: 1, y: 2 } }), ev);
  const poses = new Set(["reposo", "hablar", "señalar", "saludar", "sorpresa", "alegria", "celebrar"]);
  for (const [, pose] of vistas) assert.ok(poses.has(pose), "la Guia de siempre no sabe hacer " + pose);
  assert.ok(vistas.some(([h, p, , m]) => h === "bingo" && p === "señalar" && m && m.x === 1));
  assert.ok(!GA.aplicarEvento(guias, "no-existe"));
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
