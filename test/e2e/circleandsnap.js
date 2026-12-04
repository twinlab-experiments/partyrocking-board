// Circle & Snap en el navegador (node test/e2e/circleandsnap.js, dentro de npm run e2e): portada,
// mapa, la cocina entera rodeando con el ratón, fotos recortadas de la escena, álbum persistente
// tras recargar, fallos amables, repetir, dos dedos a la vez (toques reales por CDP), sin sprites y
// sin efectos. Comprueba la consola (los 404 esperados, sin voces generadas o sin paquete privado,
// no cuentan).
const { playwright, servidor, pagina, marco } = require("./navegador.js");
const { prueba, correr } = marco("Circle & Snap (Chromium)");
const URL = "/games/circleandsnap/";
const errores = (page) => page.errores.filter((e) => !/404|Failed to load resource/.test(e));

async function abrir(nav, base, q = "") {
  const page = await pagina(nav);
  await page.goto(base + URL + q);
  await page.waitForFunction(() => window.circleandsnap && circleandsnap.render);
  await page.waitForTimeout(600);
  return page;
}

// Un círculo con el ratón alrededor de la silueta de una palabra (o de un punto).
async function rodear(page, palabra, { k = 1.28, vueltas = 1, centro = null } = {}) {
  const f = centro || (await page.evaluate((w) => circleandsnap.forma(w), palabra));
  const r = Math.max(f.rx, f.ry) * k, N = 36;
  await page.mouse.move(f.x + r, f.y);
  await page.mouse.down();
  for (let i = 1; i <= N * vueltas; i++) { const a = (i / N) * Math.PI * 2; await page.mouse.move(f.x + Math.cos(a) * r, f.y + Math.sin(a) * r * 1.05); }
  await page.mouse.up();
}
const misionLista = (page) => page.waitForFunction(() => circleandsnap.partida && circleandsnap.partida.estado === "mision" && !circleandsnap.S.foto, null, { timeout: 30000 });

prueba("portada → mapa → cocina con toques; sin errores en la consola", async ({ nav, base }) => {
  const page = await abrir(nav, base);
  if ((await page.evaluate(() => circleandsnap.S.pantalla)) !== "portada") throw new Error("no empieza en la portada");
  await page.mouse.click(960, 900);
  await page.waitForFunction(() => circleandsnap.S.pantalla === "mapa", null, { timeout: 5000 });
  await page.waitForTimeout(500);
  const cocina = (await page.evaluate(() => circleandsnap.zonas())).find((z) => z.id === "kitchen");
  await page.mouse.click(cocina.cx, cocina.cy);
  await page.waitForFunction(() => circleandsnap.S.pantalla === "escena" && circleandsnap.partida && circleandsnap.partida.destino.id === "kitchen", null, { timeout: 5000 });
  const e = errores(page);
  if (e.length) throw new Error(e.join("\n"));
  await page.close();
});

prueba("la cocina entera: seis fotos recortadas de la escena, fiesta y álbum; persiste al recargar", async ({ nav, base }) => {
  const page = await abrir(nav, base, "?destino=kitchen&semilla=4");
  await page.evaluate(() => circleandsnap.album.borrar());
  const hechas = [];
  for (let i = 0; i < 6; i++) {
    await misionLista(page);
    const palabra = await page.evaluate(() => circleandsnap.partida.palabra);
    await rodear(page, palabra);
    await page.waitForFunction(() => circleandsnap.S.foto, null, { timeout: 3000 });
    await page.waitForFunction(() => !circleandsnap.S.foto, null, { timeout: 30000 });
    hechas.push(palabra);
  }
  await page.waitForFunction(() => circleandsnap.S.pantalla === "album", null, { timeout: 30000 });
  const fotos = await page.evaluate(() => ["apple", "banana", "milk", "bread", "cheese", "spoon"].map((p) => { const f = circleandsnap.album.foto("kitchen", p); return f && f.url && f.url.slice(0, 23); }));
  if (fotos.some((u) => u !== "data:image/jpeg;base64,")) throw new Error("faltan fotos capturadas: " + JSON.stringify(fotos));
  if (!(await page.evaluate(() => circleandsnap.album.completa("kitchen")))) throw new Error("la página no está completa");
  // al recargar, el álbum sigue ahí (miniaturas en IndexedDB)
  await page.reload();
  await page.waitForFunction(() => window.circleandsnap && circleandsnap.album.total() === 6, null, { timeout: 5000 });
  await page.waitForFunction(() => circleandsnap.album.foto("kitchen", "apple").url, null, { timeout: 5000 });
  const e = errores(page);
  if (e.length) throw new Error(e.join("\n"));
  await page.close();
});

prueba("rodear otro objeto lo nombra («That's …») y vuelve a pedir el objetivo; repetir da pistas", async ({ nav, base }) => {
  const page = await abrir(nav, base, "?destino=kitchen&semilla=4&voces=sistema");
  await misionLista(page);
  const otro = await page.evaluate(() => circleandsnap.partida.objetos.find((o) => o.palabra !== circleandsnap.partida.palabra).palabra);
  await rodear(page, otro);
  await page.waitForFunction(() => circleandsnap.S.bocadillo && /^That's/.test(circleandsnap.S.bocadillo.texto), null, { timeout: 5000 });
  if ((await page.evaluate(() => circleandsnap.partida.n)) !== 0) throw new Error("un fallo no debe avanzar");
  await page.waitForFunction(() => circleandsnap.S.bocadillo && /Can you find/.test(circleandsnap.S.bocadillo.texto), null, { timeout: 15000 });
  await page.click("#btn-repetir");
  await page.waitForFunction(() => circleandsnap.partida.pista >= 1, null, { timeout: 3000 });
  // un círculo enorme no vale
  await rodear(page, null, { centro: { x: 960, y: 540, rx: 700, ry: 420 }, k: 1 });
  await page.waitForFunction(() => circleandsnap.S.bocadillo && /big|Circle just one|Almost/.test(circleandsnap.S.bocadillo.texto), null, { timeout: 15000 });
  await page.close();
});

prueba("dos dedos a la vez rodeando el objetivo (toques reales): una sola foto", async ({ nav, base }) => {
  const page = await abrir(nav, base, "?destino=farm&semilla=2");
  await misionLista(page);
  const palabra = await page.evaluate(() => circleandsnap.partida.palabra);
  const f = await page.evaluate((w) => circleandsnap.forma(w), palabra);
  const cdp = await page.context().newCDPSession(page);
  const toque = (type, ps) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: ps.map(([id, x, y]) => ({ id, x, y, radiusX: 4, radiusY: 4, force: 1 })) });
  let aciertos = 0;
  await page.exposeFunction("contar", () => aciertos++);
  await page.evaluate(() => circleandsnap.partida.on("acierto", () => window.contar()));
  const r1 = Math.max(f.rx, f.ry) * 1.3, r2 = r1 * 1.12, N = 30;
  const p = (r, i, d) => [f.x + Math.cos((i / N) * Math.PI * 2 + d) * r, f.y + Math.sin((i / N) * Math.PI * 2 + d) * r];
  await toque("touchStart", [[1, ...p(r1, 0, 0)], [2, ...p(r2, 0, 1)]]);
  for (let i = 1; i <= N; i++) { await toque("touchMove", [[1, ...p(r1, i, 0)], [2, ...p(r2, i, 1)]]); await page.waitForTimeout(12); }
  await toque("touchEnd", []);
  await page.waitForTimeout(500);
  if (aciertos !== 1) throw new Error("aciertos: " + aciertos);
  await page.close();
});

prueba("sin sprites (dibujo por código) y sin efectos: se juega igual", async ({ nav, base }) => {
  const page = await abrir(nav, base, "?destino=safari&semilla=3&sprites=0&efectos=nada");
  await page.waitForTimeout(800);
  const n = await page.evaluate(() => circleandsnap.render.sprites.cuantas());
  if (n !== 0) throw new Error("con ?sprites=0 hay " + n + " sprites");
  await misionLista(page);
  const palabra = await page.evaluate(() => circleandsnap.partida.palabra);
  await rodear(page, palabra);
  await page.waitForFunction(() => circleandsnap.partida.n === 1, null, { timeout: 30000 });
  const e = errores(page);
  if (e.length) throw new Error(e.join("\n"));
  await page.close();
});

prueba("voces: con las locuciones locales suenan los audios; si no, la voz del sistema o el bocadillo", async ({ nav, base }) => {
  const page = await abrir(nav, base, "?destino=kitchen&semilla=4");
  await page.mouse.click(1700, 200);                                  // (un toque: el navegador deja sonar)
  await page.waitForTimeout(400);
  const hay = await page.evaluate(() => circleandsnap.sonido.listaVoces && circleandsnap.sonido.listaVoces.size > 0);
  await page.click("#btn-repetir");
  await page.waitForFunction(() => circleandsnap.sonido.hablando, null, { timeout: 5000 });
  await page.waitForTimeout(400);
  const modo = await page.evaluate(() => circleandsnap.sonido.modoVoz);
  if (hay && modo !== "audio") throw new Error("hay locuciones pero suena " + modo);
  console.log(`    (voces: ${hay ? "locuciones locales" : "sin locuciones generadas: " + modo})`);
  await page.close();
});

prueba("álbum: las pestañas cambian de página y tocar una foto dice su palabra", async ({ nav, base }) => {
  const page = await abrir(nav, base);
  await page.evaluate(async () => {
    await circleandsnap.album.guardarFoto("farm", "cow", "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q==");
  });
  await page.mouse.click(960, 900);
  await page.waitForFunction(() => circleandsnap.S.pantalla === "mapa");
  await page.waitForTimeout(500);
  await page.click("#btn-album");
  await page.waitForFunction(() => circleandsnap.S.pantalla === "album");
  await page.waitForTimeout(500);
  const granja = (await page.evaluate(() => circleandsnap.zonas())).find((z) => z.tipo === "pestaña" && z.id === "farm");
  await page.mouse.click(granja.cx, granja.cy);
  await page.waitForFunction(() => circleandsnap.S.albumDestino === "farm");
  await page.waitForTimeout(400);
  const vaca = (await page.evaluate(() => circleandsnap.zonas())).find((z) => z.tipo === "foto" && z.palabra === "cow");
  await page.mouse.click(vaca.cx, vaca.cy);
  await page.waitForFunction(() => circleandsnap.S.bocadillo && circleandsnap.S.bocadillo.texto === "Cow!", null, { timeout: 8000 });
  await page.close();
});

(async () => {
  const { chromium } = playwright();
  const srv = await servidor();
  const nav = await chromium.launch();
  const mal = await correr({ nav, base: srv.base });
  await nav.close();
  srv.cerrar();
  process.exit(mal ? 1 : 0);
})();
