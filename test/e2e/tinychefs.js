// Pruebas de Tiny Chefs en el navegador (Chromium con Playwright): se juega con el ratón y con
// dedos de verdad (eventos táctiles), y se comprueba que no hay errores en la consola.
//   npm run e2e      (ver test/e2e/navegador.js para instalar Playwright)
const assert = require("assert");
const { playwright, servidor, pagina, marco } = require("./navegador.js");

const { prueba, correr } = marco("Tiny Chefs en el navegador");

// ---------------------------------------------------------------- ayudas sobre la página

function ayudas(page) {
  const Z = () => page.evaluate(() => ({ est: tinychefs.escena.Z.estaciones, mesas: TCConfig.zonas.mesas }));
  // del escenario (1920 × 1080) a la pantalla
  const P = (x, y) => page.evaluate(({ x, y }) => { const r = document.getElementById("escenario").getBoundingClientRect(); return { x: r.left + (x / 1920) * r.width, y: r.top + (y / 1080) * r.height }; }, { x, y });
  const H = async (est, i = 0) => { const z = await Z(); return P(z.est[est].huecos[i][0], z.est[est].huecos[i][1]); };
  const mesa = async (i, dy = 0) => { const z = await Z(); return P(z.mesas[i][0], z.mesas[i][1] + dy); };
  const celda = async (ing) => { const c = await page.evaluate((ing) => { const i = tinychefs.escena.despensa().indexOf(ing); const c = tinychefs.escena.celdaDespensa(i); return { x: c.x + c.w / 2, y: c.y + c.h / 2 }; }, ing); return P(c.x, c.y); };
  const casilla = async (u) => { const c = await page.evaluate((u) => { const r = tinychefs.escena.rectUtensilio(u); return { x: r.x + r.w / 2, y: r.y + r.h / 2 }; }, u); return P(c.x, c.y); };
  async function arrastrar(a, b, pasos = 12) { await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(b.x, b.y, { steps: pasos }); await page.mouse.up(); await page.waitForTimeout(60); }
  async function tocar(a, n = 1) { for (let k = 0; k < n; k++) { await page.mouse.click(a.x, a.y, { delay: 30 }); await page.waitForTimeout(50); } }
  async function mantener(a, ms) { await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.waitForTimeout(ms); await page.mouse.up(); }
  async function frotar(u, a, ms) {
    const t = await casilla(u);
    await page.mouse.move(t.x, t.y); await page.mouse.down(); await page.mouse.move(a.x, a.y, { steps: 10 });
    const t0 = Date.now(); let k = 0;
    while (Date.now() - t0 < ms) { k++; await page.mouse.move(a.x + (k % 2 ? 50 : -50), a.y + (k % 2 ? 20 : -20), { steps: 3 }); await page.waitForTimeout(30); }
    await page.mouse.up();
  }
  const estado = (est, i = 0) => page.evaluate(({ est, i }) => { const a = tinychefs.cocina.item(est, i); return a ? `${a.ing}.${a.estado}` : "-"; }, { est, i });
  const recetaPlato = (i) => page.evaluate((i) => { const p = tinychefs.cocina.item("emplatado", i); const r = p && TCRecetas.recetaDe(p.contenido); return r ? r.id : null; }, i);
  const esperar = (fn, arg, ms = 30000) => page.waitForFunction(fn, arg, { timeout: ms });
  const pedir = (receta) => page.evaluate((r) => {
    const cm = tinychefs.comensales;
    const m = cm.mesas.find((x) => x.estado === "esperando") || cm.mesas.find((x) => x.estado === "libre");
    Object.assign(m, { estado: "esperando", t: 2, clientes: [{ pelo: "#333", peinado: "corto", ropa: "#4f8fe0", piel: "#f6d3b5", fase: 0.5 }], pedido: [{ receta: r, servido: false }], max: 100, paciencia: 100 });
    return m.i;
  }, receta);
  async function servir(i, receta) {
    const m = await pedir(receta);
    const antes = await page.evaluate(() => tinychefs.partida.servidos);
    await arrastrar(await H("emplatado", i), await mesa(m));
    assert.strictEqual(await page.evaluate(() => tinychefs.partida.servidos), antes + 1, `${receta} servida`);
  }
  const platoLibre = (i) => esperar((i) => tinychefs.cocina.item("emplatado", i) && !tinychefs.cocina.item("emplatado", i).contenido.length, i, 20000);
  async function abrir(base, consulta = "", limpiar = true) {
    await page.goto(base + "/games/tinychefs/" + consulta);
    if (limpiar) { await page.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith("tinychefs.") || k === "mesa.sim") localStorage.removeItem(k); }); await page.reload(); }
    await esperar(() => window.tinychefs && window.tinychefs.partida, null, 10000);
    await page.evaluate(() => { tinychefs.comensales.nivel.abandonan = false; });
  }
  return { P, H, mesa, celda, casilla, arrastrar, tocar, mantener, frotar, estado, recetaPlato, esperar, pedir, servir, platoLibre, abrir };
}

// ---------------------------------------------------------------- pruebas

prueba("sale en el menú y se abre; el nivel 1 se gana con el ratón (4 ensaladas)", async ({ nav, base }) => {
  const page = await pagina(nav, { viewport: { width: 1600, height: 900 } });   // (también a otra escala)
  const h = ayudas(page);
  await page.goto(base + "/");
  await page.waitForSelector(".juego");
  await page.locator(".juego", { hasText: "Tiny Chefs" }).click();
  await h.esperar(() => window.tinychefs && window.tinychefs.partida, null, 10000);
  await page.evaluate(() => { localStorage.removeItem("tinychefs.progreso"); localStorage.removeItem("tinychefs.jugadores"); });
  await h.abrir(base, "", false);
  for (let ronda = 0; ronda < 4; ronda++) {
    await h.esperar(() => tinychefs.comensales.mesas.some((m) => m.estado === "esperando" && m.pedido.some((p) => !p.servido)));
    const m = await page.evaluate(() => tinychefs.comensales.mesas.find((m) => m.estado === "esperando" && m.pedido.some((p) => !p.servido)).i);
    for (const ing of ["lechuga", "tomate", "zanahoria"]) {
      await h.arrastrar(await h.celda(ing), await h.H("tabla"));
      await h.tocar(await h.H("tabla"), 4);
      await h.arrastrar(await h.H("tabla"), await h.H("emplatado", 0));
    }
    await h.arrastrar(await h.H("emplatado", 0), await h.mesa(m));
  }
  await h.esperar(() => tinychefs.partida.estado === "terminado");
  const r = await page.evaluate(() => tinychefs.partida.resultado);
  assert.ok(r.ok && r.servidos === 4 && r.estrellas >= 2, JSON.stringify(r));
  await page.waitForTimeout(1500);
  assert.ok(await page.locator("#fin").evaluate((e) => e.classList.contains("visible")));
  assert.deepStrictEqual(page.errores, []);
  await page.close();
});

prueba("las cinco primeras recetas con todos los gestos (utensilios, mantener, voltear, horno, fregadero, papelera)", async ({ nav, base }) => {
  const page = await pagina(nav);
  const h = ayudas(page);
  await h.abrir(base, "?nivel=completo");
  // ensalada: cuchillo frotando, extra y molinillo
  await h.arrastrar(await h.celda("lechuga"), await h.H("tabla"));
  await h.frotar("cuchillo", await h.H("tabla"), 1400);
  assert.strictEqual(await h.estado("tabla"), "lechuga.cortado");
  await h.arrastrar(await h.H("tabla"), await h.H("emplatado", 0));
  for (const ing of ["tomate", "pimiento"]) { await h.arrastrar(await h.celda(ing), await h.H("tabla")); await h.tocar(await h.H("tabla"), 4); await h.arrastrar(await h.H("tabla"), await h.H("emplatado", 0)); }
  assert.strictEqual(await h.recetaPlato(0), "ensalada");
  await h.frotar("molinillo", await h.H("emplatado", 0), 1500);
  assert.strictEqual(await page.evaluate(() => tinychefs.cocina.item("emplatado", 0).sazonado), 1);
  await h.servir(0, "ensalada");
  // hamburguesa: la parrilla se para hasta darle la vuelta
  await h.arrastrar(await h.celda("carne"), await h.H("parrilla", 0));
  await h.esperar(() => tinychefs.cocina.item("parrilla", 0).bloqueado);
  await h.tocar(await h.H("parrilla", 0));
  await h.arrastrar(await h.celda("lechuga"), await h.H("tabla")); await h.tocar(await h.H("tabla"), 4);
  await h.arrastrar(await h.H("tabla"), await h.H("emplatado", 1));
  await h.arrastrar(await h.celda("pan"), await h.H("emplatado", 1));
  await h.arrastrar(await h.celda("queso"), await h.H("emplatado", 1));
  await h.esperar(() => tinychefs.cocina.item("parrilla", 0).estado === "asado");
  await h.arrastrar(await h.H("parrilla", 0), await h.H("emplatado", 1));
  assert.strictEqual(await h.recetaPlato(1), "hamburguesa");
  await h.servir(1, "hamburguesa");
  // tortilla: bol manteniendo pulsado, sartén con toques
  await h.arrastrar(await h.celda("huevo"), await h.H("bol"));
  await h.mantener(await h.H("bol"), 3300);
  assert.strictEqual(await h.estado("bol"), "huevo.batido");
  await h.arrastrar(await h.H("bol"), await h.H("sarten"));
  for (let k = 0; k < 4; k++) { await h.tocar(await h.H("sarten")); await page.waitForTimeout(250); }
  await h.esperar(() => tinychefs.cocina.item("sarten", 0).estado === "cocinado");
  await h.platoLibre(0);
  await h.arrastrar(await h.H("sarten"), await h.H("emplatado", 0));
  assert.strictEqual(await h.recetaPlato(0), "tortilla");
  await h.servir(0, "tortilla");
  // pasta: cuchara frotando en la olla, salsa con el batidor
  await h.arrastrar(await h.celda("pasta"), await h.H("olla"));
  await h.frotar("cuchara", await h.H("olla"), 1500);
  await h.arrastrar(await h.celda("tomate"), await h.H("tabla")); await h.tocar(await h.H("tabla"), 4); await h.arrastrar(await h.H("tabla"), await h.H("bol"));
  await h.frotar("batidor", await h.H("bol"), 3600);
  assert.strictEqual(await h.estado("bol"), "tomate.batido");
  await h.esperar(() => tinychefs.cocina.item("olla", 0).estado === "hervido");
  await h.platoLibre(1);
  await h.arrastrar(await h.H("olla"), await h.H("emplatado", 1)); await h.arrastrar(await h.H("bol"), await h.H("emplatado", 1));
  assert.strictEqual(await h.recetaPlato(1), "pasta");
  await h.servir(1, "pasta");
  // pizza: montaje en el horno, un extra de última hora y un toque para hornear
  await h.arrastrar(await h.celda("harina"), await h.H("bol")); await h.mantener(await h.H("bol"), 3200); await h.arrastrar(await h.H("bol"), await h.H("horno"));
  await h.arrastrar(await h.celda("tomate"), await h.H("tabla")); await h.tocar(await h.H("tabla"), 4); await h.arrastrar(await h.H("tabla"), await h.H("bol")); await h.mantener(await h.H("bol"), 3200);
  await h.arrastrar(await h.H("bol"), await h.H("horno"));
  await h.arrastrar(await h.celda("queso"), await h.H("horno"));
  assert.strictEqual(await h.estado("horno"), "pizza.crudo");
  await h.arrastrar(await h.celda("champi"), await h.H("tabla")); await h.tocar(await h.H("tabla"), 4); await h.arrastrar(await h.H("tabla"), await h.H("horno"));
  assert.ok(await page.evaluate(() => tinychefs.cocina.item("horno", 0).partes.includes("champi")), "extra después del queso");
  await h.tocar(await h.H("horno"));
  await h.esperar(() => tinychefs.cocina.item("horno", 0).estado === "horneado");
  await page.evaluate(() => { tinychefs.cocina.sucios += 2; });
  await h.frotar("esponja", await h.H("fregadero"), 2000);
  await h.tocar(await h.H("fregadero"), 5);
  await h.platoLibre(0);
  await h.arrastrar(await h.H("horno"), await h.H("emplatado", 0));
  assert.strictEqual(await h.recetaPlato(0), "pizza");
  await h.servir(0, "pizza");
  // lo quemado no va al plato; a la papelera sí
  await page.evaluate(() => { tinychefs.cocina.C.estaciones.sarten.quemar = 1; });
  await h.arrastrar(await h.celda("champi"), await h.H("tabla")); await h.tocar(await h.H("tabla"), 4); await h.arrastrar(await h.H("tabla"), await h.H("sarten"));
  await h.esperar(() => tinychefs.cocina.item("sarten", 0).estado === "quemado");
  await h.arrastrar(await h.H("sarten"), await h.H("emplatado", 1));
  assert.strictEqual(await h.estado("sarten"), "champi.quemado");
  await h.arrastrar(await h.H("sarten"), await h.H("papelera"));
  assert.strictEqual(await h.estado("sarten"), "-");
  assert.deepStrictEqual(page.errores, []);
  await page.close();
});

prueba("merendero: crema de zanahoria (tabla, olla y bol), crep en la sartén y bocadillo", async ({ nav, base }) => {
  const page = await pagina(nav);
  const h = ayudas(page);
  await h.abrir(base, "?nivel=merendero");
  // crema: cortar, hervir y triturar; con picatostes (pan)
  await h.arrastrar(await h.celda("zanahoria"), await h.H("tabla"));
  await h.tocar(await h.H("tabla"), 4);
  await h.arrastrar(await h.H("tabla"), await h.H("olla"));
  await h.esperar(() => tinychefs.cocina.item("olla", 0) && tinychefs.cocina.item("olla", 0).estado === "hervido");
  await h.arrastrar(await h.H("olla"), await h.H("bol"));
  await h.mantener(await h.H("bol"), 3300);
  assert.strictEqual(await h.estado("bol"), "zanahoria.batido");
  await h.arrastrar(await h.H("bol"), await h.H("emplatado", 0));
  await h.arrastrar(await h.celda("pan"), await h.H("emplatado", 0));
  assert.strictEqual(await h.recetaPlato(0), "crema");
  await h.servir(0, "crema");
  // crep: masa en el bol y a la sartén
  await h.arrastrar(await h.celda("harina"), await h.H("bol"));
  await h.mantener(await h.H("bol"), 3300);
  await h.arrastrar(await h.H("bol"), await h.H("sarten"));
  await h.esperar(() => tinychefs.cocina.item("sarten", 0) && tinychefs.cocina.item("sarten", 0).estado === "cocinado");
  await h.arrastrar(await h.H("sarten"), await h.H("emplatado", 1));
  await h.arrastrar(await h.celda("queso"), await h.H("emplatado", 1));
  assert.strictEqual(await h.recetaPlato(1), "crep");
  await h.servir(1, "crep");
  // bocadillo
  await h.platoLibre(0);
  await h.arrastrar(await h.celda("tomate"), await h.H("tabla")); await h.tocar(await h.H("tabla"), 4);
  await h.arrastrar(await h.H("tabla"), await h.H("emplatado", 0));
  await h.arrastrar(await h.celda("pan"), await h.H("emplatado", 0));
  await h.arrastrar(await h.celda("queso"), await h.H("emplatado", 0));
  assert.strictEqual(await h.recetaPlato(0), "bocadillo");
  await h.servir(0, "bocadillo");
  assert.deepStrictEqual(page.errores, []);
  await page.close();
});

prueba("locales: cartel del local, patatas en la freidora (hamburguesería) y chuletón a la brasa con su vuelta (braserí)", async ({ nav, base }) => {
  const page = await pagina(nav);
  const h = ayudas(page);
  await h.abrir(base, "?nivel=patatas");
  assert.match(await page.evaluate(() => tinychefs.escena.anuncio && tinychefs.escena.anuncio.texto), /Hamburguesería/);
  assert.ok(await page.evaluate(() => !!tinychefs.escena.Z.estaciones.freidora && !tinychefs.escena.Z.estaciones.horno));
  // V2.3: la línea de plancha (la parrilla a lo ancho del fondo, con tres huecos) y la freidora alta
  assert.deepStrictEqual(await page.evaluate(() => { const z = tinychefs.escena.Z.estaciones; return [z.parrilla.w, z.parrilla.huecos.length, z.freidora.h]; }), [628, 3, 452]);
  await h.arrastrar(await h.celda("patata"), await h.H("tabla"));
  await h.tocar(await h.H("tabla"), 4);
  await h.arrastrar(await h.H("tabla"), await h.H("freidora"));
  await h.tocar(await h.H("freidora"));                 // sacudir la cesta
  await h.esperar(() => tinychefs.cocina.item("freidora", 0) && tinychefs.cocina.item("freidora", 0).estado === "frito");
  await h.arrastrar(await h.H("freidora"), await h.H("emplatado", 0));
  assert.strictEqual(await h.recetaPlato(0), "patatas");
  await h.servir(0, "patatas");
  // braserí: la chuleta y la patata a la brasa, dales la vuelta, y al plato enseguida
  await h.abrir(base, "?nivel=braseria");
  await h.arrastrar(await h.celda("chuleta"), await h.H("brasa", 0));
  await h.arrastrar(await h.celda("patata"), await h.H("brasa", 1));
  for (const i of [0, 1]) { await h.esperar((i) => tinychefs.cocina.item("brasa", i).bloqueado || tinychefs.cocina.item("brasa", i).hecho, i); await h.tocar(await h.H("brasa", i)); }
  await h.esperar(() => [0, 1].every((i) => tinychefs.cocina.item("brasa", i).hecho === "brasa"));
  await h.arrastrar(await h.H("brasa", 0), await h.H("emplatado", 0));
  await h.arrastrar(await h.H("brasa", 1), await h.H("emplatado", 0));
  assert.strictEqual(await h.recetaPlato(0), "chuleton");
  assert.ok(await page.evaluate(() => tinychefs.cocina.item("emplatado", 0).contenido.some((a) => a.punto)), "sacado a tiempo: al punto");
  await h.servir(0, "chuleton");
  assert.deepStrictEqual(page.errores, []);
  await page.close();
});

prueba("lo que está a punto de quemarse y lo quemado se dibujan bien (sin errores)", async ({ nav, base }) => {
  const page = await pagina(nav);
  const h = ayudas(page);
  await h.abrir(base, "?nivel=completo");
  await page.evaluate(() => {
    const k = tinychefs.cocina;
    for (const [ing, est] of [["carne", "parrilla"], ["pasta", "olla"]]) { k.coger("z", { tipo: "despensa", ing }); k.soltar("z", { tipo: "estacion", est }); }
    k.huecos.parrilla[0].volteado = true;
  });
  await page.evaluate(() => { for (let t = 0; t < 60 * 14; t++) tinychefs.partida.actualizar(1 / 60); });
  await page.waitForTimeout(300);
  await page.evaluate(() => { for (let t = 0; t < 60 * 10; t++) tinychefs.partida.actualizar(1 / 60); });
  await page.waitForTimeout(300);
  assert.deepStrictEqual([await h.estado("parrilla"), await h.estado("olla")], ["carne.quemado", "pasta.quemado"]);
  const r0 = await page.evaluate(() => performance.now());
  await page.waitForTimeout(300);
  assert.ok(await page.evaluate(() => tinychefs.escena.t * 1000) > r0, "el bucle sigue");
  assert.deepStrictEqual(page.errores, []);
  await page.close();
});

prueba("dos dedos a la vez (eventos táctiles reales): uno bate mientras otro arrastra", async ({ nav, base }) => {
  const page = await pagina(nav, { hasTouch: true });
  const h = ayudas(page);
  await h.abrir(base, "?nivel=completo");
  await page.evaluate(() => { const k = tinychefs.cocina; k.coger("z", { tipo: "despensa", ing: "huevo" }); k.soltar("z", { tipo: "estacion", est: "bol" }); });
  const cdp = await page.context().newCDPSession(page);
  const toque = (type, puntos) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: puntos.map(([id, x, y]) => ({ id, x, y, radiusX: 5, radiusY: 5, force: 1 })) });
  const b = await h.H("bol"), c = await h.celda("tomate"), t = await h.H("tabla");
  await toque("touchStart", [[1, b.x, b.y]]);
  await page.waitForTimeout(400);
  await toque("touchStart", [[1, b.x, b.y], [2, c.x, c.y]]);
  for (let k = 1; k <= 20; k++) { await toque("touchMove", [[1, b.x, b.y], [2, c.x + ((t.x - c.x) * k) / 20, c.y + ((t.y - c.y) * k) / 20]]); await page.waitForTimeout(40); }
  assert.ok(await page.evaluate(() => tinychefs.cocina.acciones.size === 1 && tinychefs.cocina.agarres.size === 1), "una mano bate y otra lleva algo");
  await toque("touchEnd", [[2, t.x, t.y]]);
  await page.waitForTimeout(2600);
  await toque("touchEnd", [[1, b.x, b.y]]);
  assert.strictEqual(await h.estado("bol"), "huevo.batido");
  assert.strictEqual(await h.estado("tabla"), "tomate.crudo");
  assert.deepStrictEqual(page.errores, []);
  await page.close();
});

prueba("ayudas: arrastre lento del bol, tirar el montaje, recetario, mensaje que se quita y la mano guía", async ({ nav, base }) => {
  const page = await pagina(nav);
  const h = ayudas(page);
  await h.abrir(base, "?nivel=completo");
  assert.ok(await page.locator("#pista").evaluate((e) => e.classList.contains("visible")));
  await h.tocar(await h.H("encimera", 1));
  assert.ok(!(await page.locator("#pista").evaluate((e) => e.classList.contains("visible"))), "el primer toque quita el mensaje");
  // huevo sin batir: un arrastre lento bate; ya batido, el mismo arrastre lo saca
  await h.arrastrar(await h.celda("huevo"), await h.H("bol"));
  const lento = async (a, b) => { await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.waitForTimeout(700); for (let k = 1; k <= 30; k++) { await page.mouse.move(a.x + ((b.x - a.x) * k) / 30, a.y + ((b.y - a.y) * k) / 30); await page.waitForTimeout(30); } await page.mouse.up(); };
  await lento(await h.H("bol"), await h.H("sarten"));
  assert.strictEqual(await h.estado("sarten"), "-");
  await h.mantener(await h.H("bol"), 2600);
  await lento(await h.H("bol"), await h.H("sarten"));
  assert.strictEqual(await h.estado("sarten"), "huevo.batido");
  // montaje a medias: no va a la encimera, sí a la papelera
  await page.evaluate(() => { tinychefs.cocina.montaje = [{ ing: "harina", estado: "batido" }]; });
  await h.arrastrar(await h.H("horno"), await h.H("encimera", 0));
  assert.strictEqual(await page.evaluate(() => tinychefs.cocina.montaje.length), 1);
  await h.arrastrar(await h.H("horno"), await h.H("papelera"));
  assert.strictEqual(await page.evaluate(() => tinychefs.cocina.montaje.length), 0);
  // recetario
  const m = await h.pedir("pizza");
  await h.tocar(await h.mesa(m, -118));
  assert.strictEqual(await page.evaluate(() => tinychefs.escena.recetario && tinychefs.escena.recetario.receta), "pizza");
  await h.tocar(await h.mesa(m, -118));
  assert.ok(await page.evaluate(() => !tinychefs.escena.recetario));
  // la mano guía (nivel sin completar) sabe el siguiente paso de la pizza
  assert.ok(await page.evaluate(() => tinychefs.escena.guia() && !!tinychefs.escena.siguientePaso()));
  assert.deepStrictEqual(page.errores, []);
  await page.close();
});

prueba("jugadores: estrellas y cocina ampliada; dos lados de la mesa", async ({ nav, base }) => {
  const page = await pagina(nav);
  const h = ayudas(page);
  await h.abrir(base, "?nivel=completo");
  const umbrales2 = await page.evaluate(() => tinychefs.partida.umbrales);
  await page.locator("#b-niveles").click(); await page.waitForTimeout(300);
  await page.locator('#jugadores [data-n="1"]').click();
  assert.ok(await page.evaluate((u) => tinychefs.partida.umbrales[2] < u[2], umbrales2), "con uno solo, menos puntos");
  await page.locator('#jugadores [data-n="3"]').click();
  await page.locator("#b-cerrar").click();
  assert.deepStrictEqual(await page.evaluate(() => [tinychefs.cocina.huecos.tabla.length, tinychefs.cocina.huecos.emplatado.filter(Boolean).length]), [2, 3]);
  await h.arrastrar(await h.celda("lechuga"), await h.H("tabla", 0));
  await h.arrastrar(await h.celda("tomate"), await h.H("tabla", 1));
  await h.tocar(await h.H("tabla", 1), 4);
  assert.deepStrictEqual([await h.estado("tabla", 0), await h.estado("tabla", 1)], ["lechuga.crudo", "tomate.cortado"]);
  // dos lados
  await page.locator("#b-lados").click();
  assert.ok(await page.evaluate(() => document.body.classList.contains("dos-lados") && getComputedStyle(document.getElementById("marcador-b")).display !== "none"));
  await page.evaluate(() => { const m = tinychefs.comensales.mesas[0]; Object.assign(m, { estado: "esperando", t: 2, clientes: [{ pelo: "#333", peinado: "corto", ropa: "#4f8fe0", piel: "#f6d3b5", fase: 0.5 }], pedido: [{ receta: "pasta", servido: false }], max: 100, paciencia: 100 }); });
  await h.tocar(await h.mesa(0, -118));
  assert.ok(await page.evaluate(() => tinychefs.escena.recetario.girar), "el recetario de una mesa de arriba sale girado");
  await page.evaluate(() => { for (let t = 0; t < 60 * 400 && tinychefs.partida.estado === "jugando"; t++) tinychefs.partida.actualizar(1 / 60); });
  await page.waitForTimeout(1600);
  assert.strictEqual(await page.evaluate(() => [...document.querySelectorAll("#fin .tarjeta")].filter((t) => getComputedStyle(t).display !== "none").length), 2);
  await page.locator("#fin .tarjeta.copia [data-b='otra']").click();
  assert.strictEqual(await page.evaluate(() => tinychefs.partida.estado), "jugando");
  assert.deepStrictEqual(page.errores, []);
  await page.close();
});

prueba("utensilios físicos con el simulador (cuchillo en la tabla); patas y dedos", async ({ nav, base }) => {
  const page = await pagina(nav);
  const h = ayudas(page);
  await h.abrir(base, "?nivel=completo&sim=1");
  await h.esperar(() => document.querySelector(".mesa-sim-item"));
  await h.arrastrar(await h.celda("lechuga"), await h.H("tabla"));
  const it = await page.locator(".mesa-sim-item", { hasText: "Ficha roja" }).boundingBox();
  const tabla = await h.H("tabla");
  await page.mouse.move(it.x + 20, it.y + it.height / 2); await page.mouse.down(); await page.mouse.move(tabla.x, tabla.y, { steps: 15 }); await page.mouse.up();
  await page.waitForTimeout(400);
  assert.ok(await page.evaluate(() => tinychefs.escena.utensiliosFisicos.has("cuchillo")));
  for (let k = 0; k < 10; k++) {
    const el = await page.locator(".mesa-sim-pieza").last().boundingBox();
    await page.mouse.move(el.x + el.width / 2, el.y + el.height / 2); await page.mouse.down();
    await page.mouse.move(tabla.x + (k % 2 ? 60 : -60), tabla.y, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(100);
  }
  assert.strictEqual(await h.estado("tabla"), "lechuga.cortado");
  // una «pieza» bajo un dedo que ya se usa es en realidad dedos: se ignora
  const b = await h.H("bol");
  await page.mouse.move(b.x, b.y); await page.mouse.down(); await page.waitForTimeout(600);
  await page.evaluate(({ x, y }) => tinychefs.mesa._emitir("pieza:puesta", { uid: 901, tipo: "ficha-amarilla", x, y, angulo: 0, origen: "fisica" }), b);
  assert.ok(!(await page.evaluate(() => tinychefs.escena.utensiliosFisicos.has("batidor"))));
  await page.mouse.up();
  await page.evaluate(() => localStorage.removeItem("mesa.sim"));
  assert.deepStrictEqual(page.errores, []);
  await page.close();
});

prueba("variedad: racha, hora punta y las imágenes de assets/ en vez del dibujo", async ({ nav, base }) => {
  const page = await pagina(nav);
  const h = ayudas(page);
  await h.abrir(base, "?nivel=completo");
  const rachas = await page.evaluate(() => {
    const p = tinychefs.partida, cm = tinychefs.comensales, r = [];
    p.on("puntos", (e) => r.push(e.extraRacha));
    for (let n = 0; n < 4; n++) { const m = cm.mesas[n]; Object.assign(m, { estado: "esperando", pedido: [{ receta: "ensalada", servido: false }] }); p._servir({ contenido: [], sazonado: 0 }, { id: "ensalada", extras: 0 }, m.i); }
    return r;
  });
  assert.deepStrictEqual(rachas, [0, 0, 5, 10]);
  await page.evaluate(() => { const hp = tinychefs.partida.nivel.horaPunta; for (let t = 0; t < (hp.desde + 1) * 60; t++) tinychefs.partida.actualizar(1 / 60); });
  assert.ok(await page.evaluate(() => tinychefs.partida.enHoraPunta && tinychefs.comensales.prisa === 2 && tinychefs.escena.anuncio));
  // una imagen en el manifiesto sustituye al dibujo
  const png = await page.screenshot({ clip: { x: 0, y: 0, width: 64, height: 64 } });
  await page.route("**/assets/manifest.json", (r) => r.fulfill({ contentType: "application/json", body: JSON.stringify(["ingredients/raw/tomate.png"]) }));
  await page.route("**/assets/ingredients/raw/tomate.png", (r) => r.fulfill({ contentType: "image/png", body: png }));
  await page.reload();
  await h.esperar(() => window.TCSprites && TCSprites.cuantas() === 1, null, 5000);
  assert.ok(await page.evaluate(() => !!TCSprites.imagen("ingredients/raw/tomate.png")));
  assert.deepStrictEqual(page.errores, []);
  await page.close();
});

prueba("editor de niveles: crear, calcular estrellas, probar, guardar y jugarlo desde «Mis niveles»", async ({ nav, base }) => {
  const page = await pagina(nav, { acceptDownloads: true });
  const h = ayudas(page);
  await h.abrir(base, "");
  await page.locator("#b-niveles").click(); await page.waitForTimeout(300);
  await page.locator(".nivel-carta.editar").click();
  await page.waitForURL(/modo=editor/);
  await h.esperar(() => window.tinychefs && window.tinychefs.editor);
  await page.locator(".ed-nombre").fill("Mi pizzería");
  await page.locator('.ed-receta[data-r="pizza"]').click();
  await page.locator('.ed-receta[data-r="ensalada"]').click();
  await page.locator('.ed-opciones[data-a="mesas"] [data-v="4"]').click();
  assert.ok(await page.evaluate(() => tinychefs.cocina.activa("horno") && !tinychefs.cocina.activa("parrilla") && tinychefs.comensales.mesas.length === 4), "la cocina de detrás enseña el nivel");
  await page.locator('[data-b="estrellas"]').click();
  await h.esperar(() => tinychefs.editor.nivel.estrellas, null, 30000);
  await page.locator('[data-b="probar"]').click();
  await page.waitForTimeout(800);
  assert.ok(await page.evaluate(() => !tinychefs.editor.editando && tinychefs.partida.reloj > 0));
  await page.locator('[data-b="editar"]').click();
  await page.locator('[data-b="guardar"]').click();
  const [descarga] = await Promise.all([page.waitForEvent("download"), page.locator('[data-b="exportar"]').click()]);
  assert.ok(/\.json$/.test(descarga.suggestedFilename()));
  await page.locator('[data-b="volver"]').click();
  await h.esperar(() => window.tinychefs && !window.tinychefs.editor && tinychefs.partida, null, 10000);
  assert.strictEqual(await page.evaluate(() => tinychefs.partida.nivel.nombre), "Mi pizzería");
  await page.locator("#b-niveles").click(); await page.waitForTimeout(300);
  assert.strictEqual(await page.locator(".nivel-carta.mio").count(), 1);
  await page.evaluate(() => localStorage.removeItem("tinychefs.mios"));
  assert.deepStrictEqual(page.errores, []);
  await page.close();
});

prueba("sprites: se cargan todos los del manifest, se usan en la cocina y ?sprites=0 vuelve a los dibujos", async ({ nav, base }) => {
  const page = await pagina(nav);
  const fallos = [];
  page.on("response", (r) => { if (r.status() >= 400) fallos.push(r.status() + " " + r.url()); });
  const h = ayudas(page);
  await h.abrir(base, "?nivel=completo");
  const manifest = await page.evaluate(() => fetch("assets/manifest.json").then((r) => r.json()));
  await h.esperar((n) => window.TCSprites && TCSprites.cuantas() === n, manifest.length, 10000);
  assert.ok(manifest.length > 50, "hay sprites");
  // los usa: un tomate en la tabla se dibuja con su imagen (la escena pide la ruta del sprite)
  const usadas = await page.evaluate(() => {
    const pedidas = new Set(), orig = TCSprites.imagen;
    TCSprites.imagen = (r) => { pedidas.add(r); return orig(r); };
    const k = tinychefs.cocina; k.coger("x", { tipo: "despensa", ing: "tomate" }); k.soltar("x", { tipo: "estacion", est: "tabla" });
    tinychefs.escena.frame(performance.now() / 1000, 0.016);
    TCSprites.imagen = orig;
    return [...pedidas];
  });
  assert.ok(["ingredients/raw/tomate.png", "dishes/plato-vacio.png", "tools/cuchillo.png", "stations/horno.png"].every((r) => usadas.includes(r)), usadas.join(","));
  // sin sprites: no se pide ninguna imagen y el juego funciona igual
  const page2 = await pagina(nav);
  const pedidas2 = [];
  page2.on("request", (r) => { if (/\/assets\//.test(r.url())) pedidas2.push(r.url()); });
  const h2 = ayudas(page2);
  await h2.abrir(base, "?nivel=completo&sprites=0");
  await page2.waitForTimeout(500);
  assert.strictEqual(await page2.evaluate(() => TCSprites.cuantas()), 0);
  assert.deepStrictEqual(pedidas2, []);
  await h2.arrastrar(await h2.celda("lechuga"), await h2.H("tabla"));
  assert.strictEqual(await h2.estado("tabla"), "lechuga.crudo");
  assert.deepStrictEqual(fallos, []);
  assert.deepStrictEqual(page.errores, []);
  assert.deepStrictEqual(page2.errores, []);
  await page.close(); await page2.close();
});

prueba("rendimiento: 60 fps en 1920 × 1080 con la cocina llena", async ({ nav, base }) => {
  const page = await pagina(nav);
  const h = ayudas(page);
  await h.abrir(base, "?nivel=completo");
  const fps = await page.evaluate(async () => {
    const { cocina: k, comensales: cm } = tinychefs;
    for (const [ing, est, i] of [["lechuga", "tabla"], ["huevo", "bol"], ["carne", "parrilla", 0], ["pasta", "olla"], ["zanahoria", "encimera", 0]]) { k.coger("x", { tipo: "despensa", ing }); k.soltar("x", { tipo: "estacion", est, i }); }
    cm.mesas.forEach((m, i) => Object.assign(m, { estado: "esperando", t: 3, clientes: [{ pelo: "#333", peinado: "rizos", ropa: "#4f8fe0", piel: "#f6d3b5", fase: 0.1 * i }], pedido: [{ receta: "pizza", servido: false }, { receta: "pasta", servido: false }], max: 100, paciencia: 40 }));
    let n = 0; const t0 = performance.now();
    await new Promise((ok) => { const f = () => { n++; if (performance.now() - t0 < 2000) requestAnimationFrame(f); else ok(); }; requestAnimationFrame(f); });
    return n / 2;
  });
  assert.ok(fps >= 50, `fps ${fps}`);
  assert.deepStrictEqual(page.errores, []);
  await page.close();
});

// ---------------------------------------------------------------- correr

(async () => {
  const { chromium } = playwright();
  const srv = await servidor();
  const nav = await chromium.launch();
  const mal = await correr({ nav, base: srv.base });
  await nav.close();
  srv.cerrar();
  process.exit(mal ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
