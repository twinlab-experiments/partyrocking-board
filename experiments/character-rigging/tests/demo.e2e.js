// La demo de personajes en Chromium (node experiments/character-rigging/tests/demo.e2e.js; también
// en npm run e2e): carga y valida los paquetes de ejemplo, reproduce cada animación de cada uno sin
// errores, señala con un toque real (CDP), carga una carpeta de paquete, exporta una hoja, mide FPS
// y tiempos con 1, 6 y 12 personajes, y comprueba que al liberarlos se sueltan las imágenes.
// Guarda capturas en experiments/character-rigging/screenshots/ y las medidas en metricas.json.
const fs = require("fs");
const path = require("path");
const { playwright, servidor, pagina, marco } = require(path.join(__dirname, "..", "..", "..", "test", "e2e", "navegador.js"));
const { prueba, correr } = marco("Personajes animados: demo (Chromium)");
const URL = "/experiments/character-rigging/demo/";
const SHOTS = path.join(__dirname, "..", "screenshots");
const CAPTURAS = process.env.CAPTURAS !== "0";
const errores = (page) => page.errores.filter((e) => !/404|Failed to load resource/.test(e));
const metricas = {};

async function abrir(nav, base) {
  const page = await pagina(nav);
  const t0 = Date.now();
  await page.goto(base + URL);
  await page.waitForFunction(() => window.demo && demo.listo, null, { timeout: 20000 });
  metricas.cargaDemoMs = Date.now() - t0;
  return page;
}
const foto = (page, n) => (CAPTURAS ? page.screenshot({ path: path.join(SHOTS, n + ".jpg"), type: "jpeg", quality: 82 }) : null);

prueba("los paquetes de ejemplo cargan, son válidos y hacen todo el catálogo sin errores", async ({ nav, base }) => {
  const page = await abrir(nav, base);
  const ids = await page.evaluate(() => Object.keys(demo.S.paquetes));
  for (const id of ["cachorro-a", "cachorro-b", "zorro", "liebre", "cachorro-a-hoja", "cachorro-openbone"]) if (!ids.includes(id)) throw new Error("falta " + id);
  for (const id of ids) {
    const inf = await page.evaluate((id) => demo.validarPaquete(id).then((r) => ({ ok: r.ok, errores: r.errores, nivel: r.capacidades.nivel })), id);
    if (!inf.ok) throw new Error(id + ": " + inf.errores.join("; "));
  }
  // cada animación de cada paquete, un rato
  await page.evaluate(() => { while (demo.S.personajes.length) demo.quitar(0); });
  for (const id of ids) {
    await page.evaluate((id) => demo.anadir(id, 960), id);
    for (const a of ["reposo", "señalar", "pensar", "alegria", "celebrar", "animar", "andar", "hablar"]) {
      await page.evaluate((a) => demo.reproducir(a), a);
      await page.waitForTimeout(120);
    }
    await page.evaluate(() => demo.quitar());
  }
  const e = errores(page);
  if (e.length) throw new Error(e.join("\n"));
  await page.close();
});

prueba("capturas: reposo, señalar (derecha e izquierda), pensar, celebrar, piezas, huesos y comparación", async ({ nav, base }) => {
  const page = await abrir(nav, base);
  await page.evaluate(async () => {
    while (demo.S.personajes.length) demo.quitar(0);
    await demo.anadir("cachorro-a", 520); await demo.anadir("cachorro-b", 900); await demo.anadir("zorro", 1240); await demo.anadir("liebre", 1520);
    demo.S.sel = 0;
  });
  await page.selectOption("#fondo", "cocina");
  await page.waitForTimeout(1500);
  await foto(page, "01-reposo-cocina");
  await page.evaluate(() => { demo.S.objetivo = { x: 1100, y: 420 }; for (const p of demo.S.personajes) p.señalar(1100, 420); });
  await page.waitForTimeout(1100);
  await foto(page, "02-senalar-derecha");
  await page.evaluate(() => { demo.S.objetivo = { x: 180, y: 380 }; for (const p of demo.S.personajes) p.señalar(180, 380); });
  await page.waitForTimeout(1100);
  await foto(page, "03-senalar-izquierda");
  await page.evaluate(() => { demo.S.objetivo = null; for (const p of demo.S.personajes) { p.objetivo = null; p.reproducir("pensar"); } });
  await page.waitForTimeout(900);
  await foto(page, "04-pensar");
  await page.evaluate(() => { for (const p of demo.S.personajes) p.reproducir("celebrar"); });
  await page.waitForTimeout(560);
  await foto(page, "05-celebrar-salto");
  await page.waitForTimeout(900);
  await foto(page, "06-celebrar-aterriza");
  await page.selectOption("#fondo", "cuadricula");
  await page.check("#huesos"); await page.check("#articulaciones"); await page.check("#partes");
  await page.evaluate(() => { const p = demo.S.personajes[0]; p.reproducir("andar"); });
  await page.waitForTimeout(400);
  await foto(page, "07-huesos-piezas-andar");
  await page.uncheck("#partes"); await page.uncheck("#huesos"); await page.uncheck("#articulaciones");
  await page.check("#comparar");
  await page.evaluate(() => { demo.S.sel = 2; demo.S.personajes[2].reproducir("reposo"); });
  await page.waitForTimeout(500);
  await foto(page, "08-comparar-zorro");
  await page.uncheck("#comparar");
  await page.evaluate(() => { demo.S.sel = 0; demo.S.personajes[0].decir("Can you find the apple?"); demo.S.personajes[1].expresion("sorprendida"); });
  await page.waitForTimeout(500);
  await foto(page, "09-hablar-expresiones");
  if (errores(page).length) throw new Error(errores(page).join("\n"));
  await page.close();
});

prueba("pantalla táctil: un toque real (CDP) en el escenario hace señalar ahí", async ({ nav, base }) => {
  const page = await abrir(nav, base);
  const cdp = await page.context().newCDPSession(page);
  const caja = await page.evaluate(() => { const r = document.getElementById("escena").getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
  const x = caja.x + caja.w * 0.75, y = caja.y + caja.h * 0.3;
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, id: 1 }] });
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await page.waitForTimeout(900);
  const r = await page.evaluate(() => ({ anim: demo.actual.animacion, obj: demo.actual.objetivo, lado: demo.actual.ladoSeñala }));
  if (r.anim !== "señalar" || !r.obj || r.lado !== "brazoD") throw new Error(JSON.stringify(r));
  await page.close();
});

prueba("cargar una carpeta de paquete (como lo haría la familia con un paquete autorizado local)", async ({ nav, base }) => {
  const page = await abrir(nav, base);
  const dir = path.join(__dirname, "..", "..", "..", "games", "circleandsnap", "personajes", "cachorro-b");
  await page.setInputFiles("#carpeta", dir);
  await page.waitForFunction(() => Object.keys(demo.S.paquetes).some((k) => k.endsWith("-local")), null, { timeout: 5000 });
  await page.waitForTimeout(300);
  const r = await page.evaluate(() => { const id = Object.keys(demo.S.paquetes).find((k) => k.endsWith("-local")); const p = demo.S.paquetes[id]; return { ok: p.informe && p.informe.ok, nivel: p.informe && p.informe.capacidades.nivel, imgs: Object.values(demo.actual.imgs).filter(Boolean).length }; });
  if (!r.ok || r.nivel !== 3 || r.imgs < 6) throw new Error(JSON.stringify(r));
  await page.close();
});

prueba("exportar una hoja de sprites desde el rig (fotogramas iguales y ancla común)", async ({ nav, base }) => {
  const page = await abrir(nav, base);
  const r = await page.evaluate(() => demo.exportarHoja("cachorro-a", "celebrar").then((h) => ({ n: h.datos.fotogramas.length, iguales: h.datos.fotogramas.every((f) => f[2] === h.datos.fotogramas[0][2] && f[3] === h.datos.fotogramas[0][3]), ancla: h.datos.ancla, w: h.ancho, h: h.alto, kb: Math.round(h.webp.length * 0.75 / 1024) })));
  if (r.n < 40 || !r.iguales) throw new Error(JSON.stringify(r));
  metricas.hojaCelebrar = r;
  await page.close();
});

prueba("rendimiento y memoria: 1, 6 y 12 personajes; al liberar se sueltan las imágenes", async ({ nav, base }) => {
  const page = await abrir(nav, base);
  metricas.rendimiento = {};
  for (const [id, ns] of [["cachorro-a", [1, 6, 12]], ["cachorro-a-hoja", [6]], ["zorro", [6]]]) {
    for (const n of ns) {
      const m = await page.evaluate(([n, id]) => demo.medir(n, 3, id), [n, id]);
      metricas.rendimiento[`${id}×${n}`] = Object.fromEntries(Object.entries(m).map(([k, v]) => [k, typeof v === "number" ? +v.toFixed(2) : v]));
    }
  }
  const quedan = await page.evaluate(() => demo.liberarTodo());
  metricas.imagenesTrasLiberar = quedan;
  if (quedan !== 0) throw new Error("quedan " + quedan + " imágenes en caché");
  const r12 = metricas.rendimiento["cachorro-a×12"];
  // (Chromium sin GPU en este equipo, no la mesa: ver docs/comparativa.md)
  if (r12.actualizarMs + r12.dibujarMs > 8) throw new Error("12 personajes cuestan " + (r12.actualizarMs + r12.dibujarMs) + " ms por fotograma");
  await page.close();
});

(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const { chromium } = playwright();
  const srv = await servidor();
  const nav = await chromium.launch();
  const mal = await correr({ nav, base: srv.base });
  await nav.close();
  srv.cerrar();
  if (Object.keys(metricas).length) fs.writeFileSync(path.join(SHOTS, "metricas.json"), JSON.stringify({ entorno: `Chromium (Playwright ${require(process.env.PLAYWRIGHT ? path.join(process.env.PLAYWRIGHT, "package.json") : "playwright/package.json").version}), ${process.platform}, ventana 1920×1080; NO es la Lenovo`, ...metricas }, null, 1) + "\n");
  process.exit(mal ? 1 : 0);
})();
