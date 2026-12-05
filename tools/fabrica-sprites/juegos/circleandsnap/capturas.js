// Circle & Snap: capturas comparables del juego a 1920 × 1080 y con semilla fija (portada, mapa,
// las tres escenas, la foto y el álbum), para revisar el arte antes y después de un cambio.
//
//   PLAYWRIGHT=/ruta/a/node_modules/playwright node tools/fabrica-sprites/juegos/circleandsnap/capturas.js <carpeta> [consulta]
//
// consulta: lo que se añade a la dirección (p. ej. "sprites=0" para el dibujo por código). Escribe
// JPG (calidad 82) en <carpeta>. Usa el mismo Playwright que las pruebas (test/e2e/navegador.js).
const path = require("path");
const fs = require("fs");
const { playwright, servidor, pagina } = require(path.join(__dirname, "..", "..", "..", "..", "test", "e2e", "navegador.js"));

const SEMILLA = 4;
const salida = path.resolve(process.argv[2] || "capturas");
const extra = process.argv[3] ? "&" + process.argv[3] : "";

async function abrir(nav, base, q) {
  const page = await pagina(nav);
  // (sin las voces locales: lo que se ve no depende de los audios de cada equipo)
  await page.goto(base + "/games/circleandsnap/?voces=sistema&efectos=poco" + extra + (q ? "&" + q : ""));
  await page.waitForFunction(() => window.circleandsnap && circleandsnap.render && circleandsnap.listo !== false);
  await page.waitForTimeout(900);
  return page;
}
const foto = (page, nombre) => page.screenshot({ path: path.join(salida, nombre + ".jpg"), type: "jpeg", quality: 82 });

async function rodear(page, palabra) {
  const f = await page.evaluate((w) => circleandsnap.forma(w), palabra);
  const r = Math.max(f.rx, f.ry) * 1.28, N = 36;
  await page.mouse.move(f.x + r, f.y);
  await page.mouse.down();
  for (let i = 1; i <= N; i++) { const a = (i / N) * Math.PI * 2; await page.mouse.move(f.x + Math.cos(a) * r, f.y + Math.sin(a) * r * 1.05); }
  await page.mouse.up();
}

(async () => {
  fs.mkdirSync(salida, { recursive: true });
  const { chromium } = playwright();
  const srv = await servidor();
  const nav = await chromium.launch();
  const base = srv.base;
  const errores = [];

  let page = await abrir(nav, base, "");
  await page.evaluate(() => circleandsnap.album.borrar());
  await foto(page, "portada");
  await page.mouse.click(960, 900);
  await page.waitForFunction(() => circleandsnap.S.pantalla === "mapa");
  await page.waitForTimeout(1400);
  await foto(page, "mapa");
  errores.push(...page.errores);
  await page.close();

  for (const [id, nombre] of [["kitchen", "escena-cocina"], ["farm", "escena-granja"], ["safari", "escena-safari"]]) {
    page = await abrir(nav, base, `destino=${id}&semilla=${SEMILLA}`);
    await page.waitForTimeout(1200);
    await foto(page, nombre);
    if (id === "kitchen") {
      // la foto: rodear el objetivo y capturar mientras se enseña la instantánea
      await page.waitForFunction(() => circleandsnap.partida.estado === "mision" && !circleandsnap.S.foto, null, { timeout: 30000 });
      const palabra = await page.evaluate(() => circleandsnap.partida.palabra);
      await rodear(page, palabra);
      await page.waitForFunction(() => circleandsnap.S.foto && circleandsnap.S.foto.fase === "enfoque", null, { timeout: 5000 });
      await page.waitForTimeout(250);
      await foto(page, "foto-enfoque");
      await page.waitForFunction(() => circleandsnap.S.foto && circleandsnap.S.foto.fase === "mostrar", null, { timeout: 8000 });
      await page.waitForTimeout(700);
      await foto(page, "foto-instantanea");
      await page.waitForFunction(() => !circleandsnap.S.foto, null, { timeout: 30000 });
      // una segunda foto y el álbum
      await page.waitForFunction(() => circleandsnap.partida.estado === "mision" && !circleandsnap.S.foto, null, { timeout: 30000 });
      await rodear(page, await page.evaluate(() => circleandsnap.partida.palabra));
      await page.waitForFunction(() => circleandsnap.album.hechas("kitchen").length === 2, null, { timeout: 30000 });
      await page.click("#btn-album");
      await page.waitForFunction(() => circleandsnap.S.pantalla === "album");
      await page.waitForTimeout(1500);
      await foto(page, "album");
    }
    errores.push(...page.errores);
    await page.close();
  }
  await nav.close();
  srv.cerrar();
  const malos = errores.filter((e) => !/404|Failed to load resource/.test(e));
  console.log(`capturas en ${salida}` + (malos.length ? "\nerrores de consola:\n  " + malos.join("\n  ") : " (sin errores de consola)"));
  process.exit(malos.length ? 1 : 0);
})();
