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
  const b1 = await pantalla(page, 500, 150), b2 = await pantalla(page, 1420, 930);
  // las dos piezas a la vez, cada una en su base (el eje vertical: los 180° los resuelve la base)
  await toque("touchStart", [...dos(1, b1.x, b1.y, r), ...dos(3, b2.x, b2.y, r)]);
  for (let k = 0; k < 10; k++) { await toque("touchMove", [...dos(1, b1.x, b1.y, r), ...dos(3, b2.x, b2.y, r)]); await page.waitForTimeout(20); }
  let e = await estado(page);
  if (!e.naves.every((n) => n.v && n.c && n.o === "pareja")) throw new Error("no se han vinculado: " + JSON.stringify(e));
  if (e.naves[0].a !== 180 || e.naves[1].a !== 0) throw new Error("rumbos: " + e.naves.map((n) => n.a));
  // el 1 se mueve y gira un poco; el 2 se queda
  for (let k = 1; k <= 25; k++) { await toque("touchMove", [...dos(1, b1.x + k * 8, b1.y + k * 10, r, k), ...dos(3, b2.x, b2.y, r)]); await page.waitForTimeout(16); }
  e = await estado(page);
  const p1 = await pantalla(page, e.naves[0].x, e.naves[0].y);
  if (Math.hypot(p1.x - (b1.x + 200), p1.y - (b1.y + 250)) > 4) throw new Error("nave 1 no sigue a su pieza: " + JSON.stringify(p1));
  if (Math.abs(e.naves[0].a - 205) > 3) throw new Error("rumbo continuo esperado 205: " + e.naves[0].a);
  // se suelta la pieza 2 (desaparecen sus contactos): perdida; vuelve un poco más allá: recuperada
  await toque("touchEnd", dos(3, b2.x, b2.y, r));
  await page.waitForTimeout(400);
  e = await estado(page);
  if (e.naves[1].c) throw new Error("la nave 2 debería haber perdido el contacto");
  await toque("touchStart", [...dos(1, b1.x + 200, b1.y + 250, r, 25), ...dos(5, b2.x - 30, b2.y - 20, r)]);
  for (let k = 0; k < 10; k++) { await toque("touchMove", [...dos(1, b1.x + 200, b1.y + 250, r, 25), ...dos(5, b2.x - 30, b2.y - 20, r)]); await page.waitForTimeout(20); }
  e = await estado(page);
  if (!e.naves[1].c || e.naves[1].a !== 0) throw new Error("la nave 2 debería volver mirando hacia donde miraba: " + JSON.stringify(e.naves[1]));
  await toque("touchEnd", [...dos(1, 0, 0, r), ...dos(5, 0, 0, r)]);
  sinErrores(page); await page.close();
});

prueba("un dedo suelto no es una nave, y dos dedos que no guardan la distancia tampoco", async ({ nav, base }) => {
  const page = await abrir(nav, base, "?fichas=0", { hasTouch: true });
  const toque = await tactil(page);
  const b1 = await pantalla(page, 500, 150), r = (await mmAPx(page, 30)) / 2;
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
  const b2 = await pantalla(page, 1420, 930);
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

prueba("final y reinicio: el cartel sale hacia los dos lados y «Otra vez» vuelve a empezar", async ({ nav, base }) => {
  const page = await abrir(nav, base);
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

prueba("sin sprites y sin efectos sigue funcionando (dibujo por código)", async ({ nav, base }) => {
  for (const q of ["?sprites=0", "?efectos=nada", "?efectos=poco&uncontacto=1"]) {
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
