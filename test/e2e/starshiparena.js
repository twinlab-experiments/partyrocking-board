// Starship Arena en el navegador (npm run e2e): ratón, dos dedos a la vez (eventos táctiles reales
// por CDP), piezas de dos contactos hechas con toques reales, el simulador (F2), el final y el
// reinicio. Son simulaciones: NO validan la Lenovo (ver «Pruebas pendientes en la mesa» en
// games/starshiparena/README.md).
const { playwright, servidor, pagina, marco } = require("./navegador.js");

const { prueba, correr } = marco("Starship Arena en el navegador");

async function abrir(nav, base, consulta = "", op = {}) {
  const page = await pagina(nav, op);
  await page.goto(`${base}/games/starshiparena/${consulta}`);
  await page.waitForFunction(() => window.starshiparena && (location.search.includes("sprites=0") || SASprites.cuantas() >= 15), null, { timeout: 15000 });
  await page.waitForTimeout(300);
  return page;
}
const sinErrores = (page) => { if (page.errores.length) throw new Error(page.errores.join("\n")); };
const estado = (page) => page.evaluate(() => {
  const p = starshiparena.partida;
  return { estado: p.estado, naves: p.naves.map((n) => ({ v: n.vinculada, c: n.conectada, o: n.origen, x: Math.round(n.x || 0), y: Math.round(n.y || 0), a: Math.round(n.angulo || 0) })) };
});
// Dónde está en la pantalla (px CSS) un punto del mundo, y cuántos px son tantos mm.
const pantalla = (page, x, y) => page.evaluate(([x, y]) => starshiparena.render.aPantalla(x, y), [x, y]);
const mmAPx = (page, mm) => page.evaluate((mm) => starshiparena.mesa.mmAPx(mm), mm);
// Las bases (en los lados estrechos): dónde están en la pantalla y hacia dónde miran.
const bases = (page) => page.evaluate(() => starshiparena.C.bases.map((b) => ({ ...starshiparena.render.aPantalla(b.x, b.y), angulo: b.angulo })));

// Toques reales con CDP (como la pantalla táctil): cada «pieza de dos contactos» son dos toques.
async function tactil(page) {
  const cdp = await page.context().newCDPSession(page);
  return (type, puntos) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: puntos.map(([id, x, y]) => ({ id, x, y, radiusX: 4, radiusY: 4, force: 1 })) });
}
const dos = (id, x, y, r, g = 0) => { const t = (g * Math.PI) / 180, dx = Math.sin(t) * r, dy = -Math.cos(t) * r; return [[id, x - dx, y - dy], [id + 1, x + dx, y + dy]]; };

prueba("se abre sin errores, con sus sprites, y espera las naves en las bases (60 fps)", async ({ nav, base }) => {
  const page = await abrir(nav, base);
  const e = await estado(page);
  if (e.estado !== "esperando" || e.naves.some((n) => n.v)) throw new Error(JSON.stringify(e));
  const fps = await page.evaluate(() => new Promise((ok) => { let n = 0; const t0 = performance.now(); const f = () => { if (++n < 60) requestAnimationFrame(f); else ok(60000 / (performance.now() - t0)); }; requestAnimationFrame(f); }));
  if (fps < 50) throw new Error("fps " + fps);
  sinErrores(page); await page.close();
});

prueba("ratón: se coge la nave 1 de su base, empieza la cuenta atrás y la nave sigue a la ficha", async ({ nav, base }) => {
  const page = await abrir(nav, base);
  const f = await page.evaluate(() => { const f = starshiparena.fichas.get(1); return { x: f.x, y: f.y }; });
  await page.mouse.move(f.x, f.y); await page.mouse.down();
  for (let k = 1; k <= 15; k++) { await page.mouse.move(f.x + k * 12, f.y + k * 16); await page.waitForTimeout(16); }
  await page.mouse.up();
  await page.waitForTimeout(200);
  const e = await estado(page);
  if (!e.naves[0].v || e.naves[0].o !== "ficha" || e.estado !== "cuentaAtras") throw new Error(JSON.stringify(e));
  const p = await pantalla(page, e.naves[0].x, e.naves[0].y);
  if (Math.hypot(p.x - (f.x + 180), p.y - (f.y + 240)) > 3) throw new Error("la nave no está bajo la ficha");
  if (Math.abs(((e.naves[0].a - 143 + 540) % 360) - 180) > 30) throw new Error("debería mirar hacia donde se ha movido: " + e.naves[0].a);
  await page.waitForTimeout(3300);
  if ((await estado(page)).estado !== "jugando") throw new Error("no ha empezado");
  sinErrores(page); await page.close();
});

prueba("dos dedos a la vez: cada uno mueve su nave, sin cruzarse", async ({ nav, base }) => {
  const page = await abrir(nav, base, "", { hasTouch: true });
  const toque = await tactil(page);
  const [f1, f2] = await page.evaluate(() => [1, 2].map((j) => { const f = starshiparena.fichas.get(j); return { x: f.x, y: f.y }; }));
  await toque("touchStart", [[1, f1.x, f1.y], [2, f2.x, f2.y]]);
  for (let k = 1; k <= 20; k++) { await toque("touchMove", [[1, f1.x + k * 10, f1.y + k * 12], [2, f2.x - k * 14, f2.y - k * 8]]); await page.waitForTimeout(16); }
  await toque("touchEnd", [[1, f1.x + 200, f1.y + 240], [2, f2.x - 280, f2.y - 160]]);
  await page.waitForTimeout(150);
  const e = await estado(page);
  const p1 = await pantalla(page, e.naves[0].x, e.naves[0].y), p2 = await pantalla(page, e.naves[1].x, e.naves[1].y);
  if (Math.hypot(p1.x - (f1.x + 200), p1.y - (f1.y + 240)) > 3) throw new Error("nave 1: " + JSON.stringify(p1));
  if (Math.hypot(p2.x - (f2.x - 280), p2.y - (f2.y - 160)) > 3) throw new Error("nave 2: " + JSON.stringify(p2));
  sinErrores(page); await page.close();
});

prueba("piezas de dos contactos (toques reales): se vinculan en su base mirando a la arena, se mueven, se pierden al soltarlas y se recuperan", async ({ nav, base }) => {
  const page = await abrir(nav, base, "?fichas=0", { hasTouch: true });
  const toque = await tactil(page);
  const r = (await mmAPx(page, 30)) / 2;
  const [b1, b2] = await bases(page), g1 = b1.angulo, g2 = b2.angulo;
  // las dos piezas a la vez, cada una en su base y alineada hacia la arena (los 180° los resuelve la base)
  await toque("touchStart", [...dos(1, b1.x, b1.y, r, g1), ...dos(3, b2.x, b2.y, r, g2)]);
  for (let k = 0; k < 10; k++) { await toque("touchMove", [...dos(1, b1.x, b1.y, r, g1), ...dos(3, b2.x, b2.y, r, g2)]); await page.waitForTimeout(20); }
  let e = await estado(page);
  if (!e.naves.every((n) => n.v && n.c && n.o === "pareja")) throw new Error("no se han vinculado: " + JSON.stringify(e));
  if (e.naves[0].a !== g1 || e.naves[1].a !== g2) throw new Error("rumbos: " + e.naves.map((n) => n.a));
  // el 1 se mueve y gira un poco; el 2 se queda
  for (let k = 1; k <= 25; k++) { await toque("touchMove", [...dos(1, b1.x + k * 8, b1.y + k * 10, r, g1 + k), ...dos(3, b2.x, b2.y, r, g2)]); await page.waitForTimeout(16); }
  e = await estado(page);
  const p1 = await pantalla(page, e.naves[0].x, e.naves[0].y);
  if (Math.hypot(p1.x - (b1.x + 200), p1.y - (b1.y + 250)) > 4) throw new Error("nave 1 no sigue a su pieza: " + JSON.stringify(p1));
  if (Math.abs(e.naves[0].a - (g1 + 25)) > 3) throw new Error(`rumbo continuo esperado ${g1 + 25}: ` + e.naves[0].a);
  // se suelta la pieza 2 (desaparecen sus contactos): perdida; vuelve un poco más allá: recuperada
  await toque("touchEnd", dos(3, b2.x, b2.y, r, g2));
  await page.waitForTimeout(400);
  e = await estado(page);
  if (e.naves[1].c) throw new Error("la nave 2 debería haber perdido el contacto");
  await toque("touchStart", [...dos(1, b1.x + 200, b1.y + 250, r, g1 + 25), ...dos(5, b2.x - 30, b2.y - 20, r, g2)]);
  for (let k = 0; k < 10; k++) { await toque("touchMove", [...dos(1, b1.x + 200, b1.y + 250, r, g1 + 25), ...dos(5, b2.x - 30, b2.y - 20, r, g2)]); await page.waitForTimeout(20); }
  e = await estado(page);
  if (!e.naves[1].c || e.naves[1].a !== g2) throw new Error("la nave 2 debería volver mirando hacia donde miraba: " + JSON.stringify(e.naves[1]));
  await toque("touchEnd", [...dos(1, 0, 0, r), ...dos(5, 0, 0, r)]);
  sinErrores(page); await page.close();
});

prueba("un dedo suelto no es una nave, y dos dedos que no guardan la distancia tampoco", async ({ nav, base }) => {
  const page = await abrir(nav, base, "?fichas=0", { hasTouch: true });
  const toque = await tactil(page);
  const [b1] = await bases(page), r = (await mmAPx(page, 30)) / 2;
  await toque("touchStart", [[1, b1.x, b1.y]]);
  await page.waitForTimeout(300);
  await toque("touchEnd", [[1, b1.x, b1.y]]);
  await toque("touchStart", [[1, b1.x, b1.y - r * 1.6], [2, b1.x, b1.y + r * 1.6]]);
  for (let k = 0; k < 15; k++) { await toque("touchMove", [[1, b1.x + k * 6, b1.y - r * 1.6], [2, b1.x - k * 5, b1.y + r * 1.6 + k * 3]]); await page.waitForTimeout(16); }
  await toque("touchEnd", [[1, 0, 0], [2, 0, 0]]);
  const e = await estado(page);
  if (e.naves[0].v) throw new Error("no debería haberse vinculado: " + JSON.stringify(e));
  sinErrores(page); await page.close();
});

prueba("simulador (F2): la bandeja trae la pieza de dos contactos y, arrastrada a la base 2, es la nave 2", async ({ nav, base }) => {
  const page = await abrir(nav, base, "?fichas=0");
  await page.keyboard.press("F2");
  await page.waitForSelector(".mesa-sim-bandeja");
  const item = page.locator(".mesa-sim-item", { hasText: "dos puntos" });
  if (!(await item.count())) throw new Error("no está la pieza de dos contactos en la bandeja");
  const [, b2] = await bases(page);
  const caja = await item.first().boundingBox();
  await page.mouse.move(caja.x + 20, caja.y + caja.height / 2); await page.mouse.down();
  for (let k = 1; k <= 20; k++) { await page.mouse.move(caja.x + 20 + ((b2.x - caja.x - 20) * k) / 20, caja.y + ((b2.y - caja.y) * k) / 20); await page.waitForTimeout(16); }
  // «solo al sujetarla»: mientras se sujeta, la mesa ve sus dos contactos
  await page.waitForTimeout(300);
  let e = await estado(page);
  if (!e.naves[1].v || e.naves[1].o !== "pareja") throw new Error(JSON.stringify(e));
  await page.mouse.up();
  await page.waitForTimeout(400);
  e = await estado(page);
  if (e.naves[1].c) throw new Error("al soltarla debería perderse (como en la Lenovo)");
  sinErrores(page); await page.close();
});

prueba("misiones (cooperativo): final y reinicio; el cartel sale hacia los dos lados y «Otra vez» vuelve a empezar", async ({ nav, base }) => {
  const page = await abrir(nav, base, "?modo=coop");
  await page.evaluate(() => { const { partida: p } = starshiparena; p.vincularNave(1, p.C.bases[0]); for (let k = 0; k < 200; k++) p.actualizar(1 / 60); p._fin(true); });
  await page.waitForSelector(".sa-lado-2.con-fin", { timeout: 4000 });
  if (!(await page.locator(".sa-lado-1.con-fin").count())) throw new Error("falta el cartel del otro lado");
  const b = await page.locator(".sa-lado-2 .sa-fin .sa-boton", { hasText: "Otra vez" }).boundingBox();
  await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
  await page.waitForTimeout(300);
  const e = await estado(page);
  if (!["esperando", "cuentaAtras"].includes(e.estado) || (await page.locator(".con-fin").count())) throw new Error(JSON.stringify(e));
  sinErrores(page); await page.close();
});

prueba("duelo (el modo de entrada): tocar cada mitad pone las naves y las gira hacia el dedo; las dos disparan", async ({ nav, base }) => {
  const page = await abrir(nav, base, "", { hasTouch: true });
  if (!(await page.evaluate(() => starshiparena.partida.duelo))) throw new Error("el modo de entrada debería ser el duelo");
  const toque = await tactil(page);
  const a = await pantalla(page, 600, 300), b = await pantalla(page, 1300, 800);
  await toque("touchStart", [[1, a.x, a.y], [2, b.x, b.y]]);
  for (let k = 0; k < 10; k++) { await toque("touchMove", [[1, a.x, a.y], [2, b.x, b.y]]); await page.waitForTimeout(16); }
  await toque("touchEnd", [[1, a.x, a.y], [2, b.x, b.y]]);
  const e = await estado(page);
  if (!e.naves.every((n) => n.v && n.o === "ficha")) throw new Error(JSON.stringify(e));
  const esperado = await page.evaluate(() => { const p = starshiparena.partida, F = SAFisica; return [F.angulo(600 - p.nave(1).x, 300 - p.nave(1).y), F.angulo(1300 - p.nave(2).x, 800 - p.nave(2).y)].map(Math.round); });
  if (Math.abs(e.naves[0].a - esperado[0]) > 2 || Math.abs(e.naves[1].a - esperado[1]) > 2) throw new Error(`rumbos ${e.naves.map((n) => n.a)} y debían ser ${esperado}`);
  await page.waitForTimeout(3600);
  const d = await page.evaluate(() => { const p = starshiparena.partida; return { estado: p.estado, de: [...new Set(p.disparos.map((x) => x.de))].sort() }; });
  if (d.estado !== "jugando" || d.de.join() !== "1,2") throw new Error(JSON.stringify(d));
  sinErrores(page); await page.close();
});

prueba("duelo con piezas de dos contactos: girar la pieza gira la nave; con una sola pieza, el rival es el ordenador", async ({ nav, base }) => {
  const page = await abrir(nav, base, "?fichas=0", { hasTouch: true });
  const toque = await tactil(page);
  const r = (await mmAPx(page, 30)) / 2, [, b2] = await bases(page), g0 = b2.angulo, gf = (g0 + 60) % 360;
  await toque("touchStart", dos(1, b2.x, b2.y, r, g0));
  for (let g = 0; g <= 60; g += 2) { await toque("touchMove", dos(1, b2.x, b2.y, r, g0 + g)); await page.waitForTimeout(16); }
  let e = await estado(page);
  if (e.naves[1].o !== "pareja" || Math.abs(e.naves[1].a - gf) > 2) throw new Error(`debería mirar a ${gf}°: ` + JSON.stringify(e.naves[1]));
  await page.waitForTimeout(3400);
  for (let k = 0; k < 10; k++) { await toque("touchMove", dos(1, b2.x, b2.y, r, g0 + 60)); await page.waitForTimeout(16); }
  e = await estado(page);
  const bot = await page.evaluate(() => starshiparena.partida.nave(1).bot);
  if (e.estado !== "jugando" || !bot) throw new Error("debería jugar contra el ordenador: " + JSON.stringify(e));
  await toque("touchEnd", dos(1, b2.x, b2.y, r, g0 + 60));
  sinErrores(page); await page.close();
});

prueba("duelo: el final sale hacia los dos lados (quien gana y quien no) y la revancha vuelve a empezar", async ({ nav, base }) => {
  const page = await abrir(nav, base);
  await page.evaluate(() => { const p = starshiparena.partida; p.vincularNave(1, p.C.bases[0]); p.vincularNave(2, p.C.bases[1]); for (let k = 0; k < 200; k++) p.actualizar(1 / 60); p.rondas[1] = 1; p._danar(p.nave(2), 1000, "prueba"); p.actualizar(1 / 60); });
  await page.waitForSelector(".sa-lado-2.con-fin", { timeout: 4000 });
  const t = await page.evaluate(() => [...document.querySelectorAll(".sa-fin h1")].map((h) => h.textContent));
  if (t[0] !== "¡Has ganado el duelo!" || t[1] !== "¡Buen duelo!") throw new Error(JSON.stringify(t));
  const b = await page.locator(".sa-lado-2 .sa-fin .sa-boton", { hasText: "Otra vez" }).boundingBox();
  await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
  await page.waitForTimeout(300);
  const r = await page.evaluate(() => [starshiparena.partida.estado, starshiparena.partida.rondas]);
  if (!["esperando", "cuentaAtras"].includes(r[0]) || r[1][1] !== 0) throw new Error(JSON.stringify(r));
  sinErrores(page); await page.close();
});

prueba("sin sprites y sin efectos sigue funcionando (dibujo por código)", async ({ nav, base }) => {
  for (const q of ["?sprites=0", "?efectos=nada&modo=coop", "?efectos=poco&uncontacto=1"]) {
    const page = await abrir(nav, base, q);
    await page.evaluate(() => { const { partida: p } = starshiparena; p.vincularNave(1, p.C.bases[0]); p.vincularNave(2, p.C.bases[1]); for (let k = 0; k < 600; k++) p.actualizar(1 / 60); });
    await page.waitForTimeout(500);
    sinErrores(page); await page.close();
  }
});

(async () => {
  const pw = playwright();
  const srv = await servidor();
  const nav = await pw.chromium.launch();
  const mal = await correr({ nav, base: srv.base });
  await nav.close(); srv.cerrar();
  process.exit(mal ? 1 : 0);
})();
