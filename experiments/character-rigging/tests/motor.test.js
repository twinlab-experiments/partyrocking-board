// Pruebas del motor de personajes (sin navegador): node experiments/character-rigging/tests/motor.test.js
// Paquetes y niveles, catálogo y nombres, bucles sin saltos, transiciones suaves, IK de señalar con
// límites, expresiones sin reiniciar el cuerpo, comportamientos alternativos, eventos, andar,
// memoria compartida, el contrato de Circle & Snap, el adaptador, los importadores (OpenBone
// comparado con su propio motor) y el validador.
const fs = require("fs");
const os = require("os");
const path = require("path");
const assert = require("assert");
const EXP = path.join(__dirname, "..");
const RAIZ = path.join(EXP, "..", "..");
const M = require(path.join(RAIZ, "public", "lib", "personaje.js"));
const { validar } = require(path.join(RAIZ, "public", "lib", "validar-personaje.js"));
const { validarRuta } = require(path.join(EXP, "validators", "cli.js"));
const IMP = require(path.join(EXP, "importers", "importar.js"));
const AD = require(path.join(RAIZ, "games", "circleandsnap", "js", "guias.js"));

const EJ = path.join(EXP, "character-packages", "examples");
// (los paquetes de los guías viven en el juego: games/circleandsnap/personajes/)
const GUIAS = path.join(RAIZ, "games", "circleandsnap", "personajes");
const dirDe = (id) => (fs.existsSync(path.join(EJ, id, "manifest.json")) ? path.join(EJ, id) : path.join(GUIAS, id));
const leer = (id) => JSON.parse(fs.readFileSync(path.join(dirDe(id), "manifest.json"), "utf8"));
const nuevo = (id, op) => new M.Personaje(M.normalizar(leer(id)), op);
const pruebas = [];
const prueba = (n, fn) => pruebas.push({ n, fn });
const pasar = (p, seg, dt = 1 / 60) => { for (let t = 0; t < seg; t += dt) p.actualizar(dt); };
const pos = (p, h) => { const m = p.mundo[h].m; return [m[4], m[5]]; };
const ang = (p, h) => { const m = p.mundo[h].m; return (Math.atan2(m[1], m[0]) * 180) / Math.PI; };

prueba("paquetes de ejemplo: niveles y capacidades (rig, pose, hoja; nada sin estrategia)", () => {
  const esperados = { "cachorro-a": 3, "cachorro-b": 3, zorro: 1, liebre: 1, "cachorro-a-hoja": 2, "cachorro-openbone": 4 };
  for (const [id, n] of Object.entries(esperados)) {
    const P = M.normalizar(leer(id)), c = M.capacidades(P);
    assert.strictEqual(P.nivel, n, id);
    for (const a of ["reposo", "señalar", "pensar", "alegria", "celebrar", "animar", "andar", "hablar"]) assert.ok(c.animaciones[a], `${id}: ${a} sin estrategia`);
  }
  assert.strictEqual(M.capacidades(M.normalizar(leer("zorro"))).animaciones.celebrar, "pose");
  assert.strictEqual(M.capacidades(M.normalizar(leer("zorro"))).animaciones.pensar, "procedural");
  assert.strictEqual(M.capacidades(M.normalizar(leer("cachorro-a-hoja"))).animaciones.celebrar, "hoja");
  assert.strictEqual(M.normalizar({}).nivel, 0);
});

prueba("catálogo: las ocho animaciones con su duración, nombres del juego y alias en inglés", () => {
  const C = M.catalogo();
  const dur = { reposo: 3, señalar: 1.2, pensar: 2, alegria: 1, celebrar: 2, animar: 1.5, andar: 0.8 };
  for (const [n, d] of Object.entries(dur)) assert.ok(Math.abs(C[n].duracion - d) < 1e-9, n);
  assert.ok(C.hablar.bucle, "hablar dura lo que dure la frase (bucle)");
  for (const [en, es] of Object.entries({ idle: "reposo", pointing: "señalar", thinking: "pensar", happy: "alegria", celebration: "celebrar", encouraging: "animar", walking: "andar", talking: "hablar" })) assert.strictEqual(M.nombre(en), es);
  // los nombres de pose de Circle & Snap (personajes.js) están todos
  for (const n of ["reposo", "hablar", "señalar", "saludar", "sorpresa", "alegria", "celebrar"]) assert.ok(C[n], n);
  const p = nuevo("cachorro-a");
  p.play("celebration"); assert.strictEqual(p.animacion, "celebrar");
  p.setExpression("happy"); assert.strictEqual(p.exp, "alegre");
});

prueba("personalidad: el enérgico salta más alto y va más rápido que el tierno", () => {
  const a = nuevo("cachorro-a"), b = nuevo("cachorro-b");
  assert.ok(a.clips.celebrar.duracion < b.clips.celebrar.duracion);
  const pico = (p) => { p.reproducir("celebrar"); let min = 0; for (let i = 0; i < 150; i++) { p.actualizar(1 / 60); min = Math.min(min, (p.pose.raiz || {}).y || 0); } return min; };
  assert.ok(pico(a) < pico(b) - 10, "el salto del enérgico debe ser mayor");
});

prueba("bucles sin saltos: reposo, pensar, andar y hablar empiezan donde acaban", () => {
  for (const n of ["reposo", "andar", "hablar"]) {
    const c = M.catalogo({ energia: 1.25 })[n], a = M.poseDe(c, 0), b = M.poseDe(c, c.duracion);
    for (const h of Object.keys(a)) if (h !== "ik") for (const k of Object.keys(a[h])) assert.ok(Math.abs(a[h][k] - b[h][k]) < 1e-6, `${n}.${h}.${k}`);
  }
  const pe = M.catalogo().pensar, d = pe.bucleDesde;
  const a = M.poseDe(pe, d), b = M.poseDe(pe, pe.duracion);
  for (const h of Object.keys(a)) if (h !== "ik") for (const k of Object.keys(a[h])) assert.ok(Math.abs(a[h][k] - b[h][k]) < 3, `pensar.${h}.${k}`);
});

prueba("transiciones suaves: al cambiar de animación a mitad (incluso en el aire) no hay saltos", () => {
  const p = nuevo("cachorro-a", { x: 500, y: 900 });
  const orden = ["reposo", "celebrar", "andar", "pensar", "alegria", "animar", "hablar", "sorpresa", "reposo", "celebrar", "reposo"];
  const huesos = ["brazoD", "brazoI", "cabeza", "piernaD", "torso"];
  pasar(p, 0.5);
  let antes = huesos.map((h) => pos(p, h)), max = 0, maxCambio = 0;
  for (const [i, n] of orden.entries()) {
    p.reproducir(n);
    for (let k = 0; k < 20 + i * 3; k++) {
      p.actualizar(1 / 60);
      const ahora = huesos.map((h) => pos(p, h));
      const d = Math.max(...ahora.map((q, j) => Math.hypot(q[0] - antes[j][0], q[1] - antes[j][1])));
      max = Math.max(max, d);
      if (k < 3) maxCambio = Math.max(maxCambio, d);          // (los fotogramas justo después de cambiar)
      antes = ahora;
    }
  }
  // al cambiar se funde con la pose anterior (≤ 10 px por fotograma); el impulso de un salto llega
  // a ~30 px por fotograma a 60 fps (es movimiento, no un corte), nunca un teletransporte
  assert.ok(maxCambio < 10, "al cambiar: " + maxCambio.toFixed(1));
  assert.ok(max < 36, "máximo: " + max.toFixed(1));
});

prueba("señalar: el brazo del lado del objetivo apunta a él (IK) y respeta sus límites", () => {
  for (const [tx, ty, lado] of [[1200, 500, "brazoD"], [-200, 520, "brazoI"]]) {
    const p = nuevo("cachorro-a", { x: 500, y: 900 });
    p.señalar(tx, ty); pasar(p, 1.0);
    assert.strictEqual(p.ladoSeñala, lado);
    const [hx, hy] = pos(p, lado), obj = p.aRig(tx, ty);
    const quiere = (Math.atan2(obj[1] - hy, obj[0] - hx) * 180) / Math.PI - 90;
    let dif = ((ang(p, lado) - quiere + 540) % 360) - 180;
    assert.ok(Math.abs(dif) < 6, `${lado}: apunta ${dif.toFixed(1)}° fuera`);
  }
  // un objetivo detrás y abajo: el brazo se queda en su límite (sin girar del revés)
  const p = nuevo("cachorro-a", { x: 500, y: 900 });
  p.señalar(560, 1400); pasar(p, 1.0);
  const lim = p._hueso("brazoD").limites, rot = p.pose.brazoD.rot;
  assert.ok(rot >= lim[0] - 1e-6 && rot <= lim[1] + 1e-6);
  // mirar y señalar al otro lado cambia de brazo
  p.señalar(-100, 600); pasar(p, 1);
  assert.strictEqual(p.ladoSeñala, "brazoI");
});

prueba("expresiones: cambian sin reiniciar el cuerpo; parpadeo y boca al hablar; las que faltan no fallan", () => {
  const p = nuevo("cachorro-a");
  p.reproducir("andar"); pasar(p, 0.5);
  const t = p.estado.t;
  p.expresion("thinking");
  assert.strictEqual(p.estado.t, t, "el clip no se reinicia");
  assert.strictEqual(p.caraActual().nombre, "pensativa");
  p.expresion(null); assert.strictEqual(p.caraActual().nombre, "alegre", "sin expresión, la del clip (andar → alegre)");
  p._ojosCerrados = 0.1; assert.strictEqual(p.caraActual().ojos, "cerrados");
  p._ojosCerrados = 0; p.boca = 0.8; assert.strictEqual(p.caraActual().boca, "abierta");
  for (const x of Object.keys(M.EXPRESIONES)) assert.ok(p.expresiones()[x], x);
  const z = nuevo("zorro");
  z.expresion("sorprendida");
  assert.strictEqual(z.expresiones().sorprendida, null);
  pasar(z, 0.3);                                            // (nivel 1 sin esa cara: no falla)
});

prueba("alternativas: un paquete solo con reposo hace todo el catálogo; sin nada, el validador lo dice", async () => {
  const p = new M.Personaje(M.desdeContratoPrivado({ id: "bluey", alto: 380, apoyo: [0.5, 0.97], poses: { reposo: "a.png" } }));
  for (const n of M.ANIMACIONES) { p.reproducir(n); pasar(p, 0.4); }
  p.reproducir("inexistente"); pasar(p, 0.1);
  assert.strictEqual(p.animacion, "reposo");
  const inf = await validar({ id: "vacio" }, async () => ({ existe: false }));
  assert.ok(!inf.ok && inf.errores.some((e) => /nada que dibujar/.test(e)));
});

prueba("eventos para sonidos (salta, aterriza, paso) y andar hasta un punto", async () => {
  const p = nuevo("cachorro-a", { x: 100, y: 900 });
  const ev = [];
  p.on("evento", (e) => ev.push(e.nombre));
  p.reproducir("celebrar"); pasar(p, 2.2);
  assert.deepStrictEqual(ev.slice(0, 2), ["salta", "aterriza"]);
  ev.length = 0;
  let llego = false;
  const prom = p.moverA(500, 900, { vel: 400 }).then(() => (llego = true));
  pasar(p, 1.4);
  await prom;
  assert.ok(llego && Math.abs(p.x - 500) < 1e-6);
  assert.strictEqual(p.animacion, "reposo");
  assert.ok(ev.filter((e) => e === "paso").length >= 2, "pasos: " + ev.length);
});

prueba("memoria: las imágenes se comparten entre personajes y se sueltan al liberar el último", async () => {
  M._cache.clear();
  const a = await M.cargar(leer("cachorro-a"), { base: "x/" }), b = await M.cargar(leer("cachorro-a"), { base: "x/" });
  const n = M._cache.size;
  assert.strictEqual(n, Object.keys(leer("cachorro-a").partes).length);
  a.liberar(); assert.strictEqual(M._cache.size, n, "b aún las usa");
  b.liberar(); assert.strictEqual(M._cache.size, 0);
});

prueba("contrato de Circle & Snap: importar personajes.json da el mismo alto, apoyo, poses y voltear", async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "personajes-"));
  const png = fs.readFileSync(path.join(dirDe("cachorro-a"), "partes", "cabeza.webp"));
  fs.writeFileSync(path.join(tmp, "a.webp"), png); fs.writeFileSync(path.join(tmp, "b.webp"), png);
  const def = { bluey: { alto: 380, apoyo: [0.5, 0.97], voltear: true, poses: { reposo: "a.webp", celebrar: "b.webp" } }, bingo: { alto: 310, poses: { reposo: "b.webp" } } };
  fs.writeFileSync(path.join(tmp, "personajes.json"), JSON.stringify(def));
  const rutas = IMP.desdePrivados(path.join(tmp, "personajes.json"), path.join(tmp, "paquetes"));
  assert.strictEqual(rutas.length, 2);
  const m = JSON.parse(fs.readFileSync(rutas[0], "utf8"));
  assert.strictEqual(m.alto, 380); assert.deepStrictEqual(m.apoyo, [0.5, 0.97]); assert.strictEqual(m.voltear, true);
  assert.deepStrictEqual(Object.keys(m.poses), ["reposo", "celebrar"]);
  assert.ok((await validarRuta(rutas[0])).ok);
  const b = JSON.parse(fs.readFileSync(rutas[1], "utf8"));
  assert.deepStrictEqual(b.apoyo, [0.5, 0.97], "apoyo por defecto, como personajes.js");
  fs.rmSync(tmp, { recursive: true, force: true });
});

prueba("adaptador: GuiaAnimada tiene la forma de la Guia de Circle & Snap y vuelve a reposo", () => {
  const g = new AD.GuiaAnimada("bluey", { x: 150, y: 1040, escala: 1 }, nuevo("cachorro-a"));
  for (const m of ["poner", "actualizar", "dibujar", "cabeza"]) assert.strictEqual(typeof g[m], "function", m);
  g.poner("celebrar", 1); g.actualizar(0.5); assert.strictEqual(g.p.animacion, "celebrar");
  g.actualizar(0.6); assert.strictEqual(g.p.animacion, "reposo", "acabada la duración, a reposo");
  g.poner("señalar", 2, { x: 900, y: 500 }); g.actualizar(0.8); assert.strictEqual(g.p.animacion, "señalar");
  g.hablando = true; g.actualizar(0.1); g.boca = 0.7; assert.ok(g.p.hablando);
  const c = g.cabeza(); assert.ok(c.y < 1040 - 150 && Math.abs(c.x - 150) < 80);
  // eventos del juego, siempre positivos (un fallo anima, nunca regaña)
  const guias = { bluey: nuevo("cachorro-a"), bingo: nuevo("cachorro-b") };
  for (const ev of Object.keys(AD.EVENTOS)) assert.ok(AD.aplicarEvento(guias, ev, { objetivo: { x: 900, y: 500 } }), ev);
  AD.aplicarEvento(guias, "fallo");
  assert.strictEqual(guias.bingo.animacion, "animar"); assert.strictEqual(guias.bingo.exp, "animando");
  for (const [, v] of Object.entries(AD.EVENTOS)) for (const [, [, exp]] of Object.entries(v)) assert.ok(exp === null || M.EXPRESIONES[exp], exp);
});

prueba("OpenBone → motor: el rig importado se mueve igual que en OpenBone (inspect_pose del MCP)", () => {
  const ref = require(path.join(__dirname, "fixtures", "openbone-celebrar-pose.json"));
  const p = nuevo("cachorro-openbone");
  p.reproducir("celebrar"); p.estado.mezcla = 1;
  let peor = 0;
  for (const [t, huesos] of Object.entries(ref)) {
    p.estado.t = Number(t); p.estado.mezcla = 1; p.estado.previo = null; p._calcular(0);
    for (const h of huesos) {
      const [x, y] = pos(p, h.bone);
      peor = Math.max(peor, Math.hypot(x - h.worldX, y + h.worldY));
      let d = ((ang(p, h.bone) + h.worldRotation + 540) % 360) - 180;
      assert.ok(Math.abs(d) < 0.6, `t=${t} ${h.bone}: ángulo ${d.toFixed(2)}°`);
    }
  }
  assert.ok(peor < 0.6, "posición: " + peor.toFixed(2) + " px");
});

prueba("validador: ficheros, alfa, proporciones, rig, anclas y animaciones", async () => {
  const info = (t) => async (r) => t[r] || { existe: false };
  const base = { id: "x", alto: 300, apoyo: [0.5, 1], derechos: { tipo: "propio" } };
  let inf = await validar({ ...base, poses: { reposo: "r.png", celebrar: "c.png" } }, info({ "r.png": { existe: true, formato: "png", ancho: 200, alto: 300, alfa: true }, "c.png": { existe: true, formato: "png", ancho: 260, alto: 300, alfa: false } }));
  assert.ok(inf.errores.some((e) => /transparencia/.test(e)));
  assert.ok(inf.avisos.some((a) => /saltará/.test(a)), "lienzos distintos con un solo apoyo");
  inf = await validar({ ...base, poses: { celebrar: "c.png" } }, info({ "c.png": { existe: true, formato: "png", ancho: 10, alto: 10, alfa: true } }));
  assert.ok(inf.errores.some((e) => /falta «reposo»/.test(e)));
  const rig = { ...base, partes: { a: { imagen: "a.png", caja: [-10, -10, 10, 10] } }, rig: { alto: 300, huesos: [{ id: "raiz" }, { id: "b", padre: "c", parte: "a" }, { id: "c", padre: "b", parte: "zz" }] }, animaciones: { x: { duracion: 1, pistas: { "nope.rot": [[0, 0], [1, 1]] } } } };
  inf = await validar(rig, info({ "a.png": { existe: true, formato: "png", ancho: 40, alto: 20, alfa: true } }));
  for (const re of [/proporciones/, /parte «zz»/, /ciclo/, /hueso que no existe/]) assert.ok(inf.errores.some((e) => re.test(e)), String(re));
  inf = await validar({ ...base, poses: { reposo: "falta.png" } }, info({}));
  assert.ok(inf.errores.some((e) => /no existe/.test(e)));
  // y los de ejemplo, desde el disco
  for (const d of [EJ, GUIAS]) for (const id of fs.readdirSync(d).filter((x) => fs.existsSync(path.join(d, x, "manifest.json")))) assert.ok((await validarRuta(path.join(d, id))).ok, id);
});

prueba("hojas de sprites: fotogramas del mismo tamaño y ancla común; la hoja se elige sobre la pose", () => {
  const P = M.normalizar(leer("cachorro-a-hoja"));
  for (const [n, h] of Object.entries(P.hojas)) {
    const [, , w, hh] = h.fotogramas[0];
    assert.ok(h.fotogramas.every((f) => f[2] === w && f[3] === hh), n);
    assert.ok(h.ancla[0] > 0 && h.ancla[1] <= hh, n);
  }
  assert.strictEqual(M.estrategia(P, "celebrar"), "hoja");
  assert.strictEqual(M.estrategia(P, "pensar"), "hoja-alternativa");
});

(async () => {
  console.log("Personajes animados (experiments/character-rigging):");
  let mal = 0;
  for (const { n, fn } of pruebas) {
    try { await fn(); console.log("  ✓ " + n); } catch (e) { mal++; console.log("  ✗ " + n + "\n    " + (e.stack || e).toString().split("\n").slice(0, 3).join("\n    ")); }
  }
  console.log(mal ? `  ${mal} de ${pruebas.length} pruebas fallan` : `  ${pruebas.length} pruebas correctas`);
  process.exit(mal ? 1 : 0);
})();
