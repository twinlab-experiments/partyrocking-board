// Circle & Snap en el navegador (node test/e2e/circleandsnap.js, dentro de npm run e2e): portada,
// mapa, la cocina entera rodeando con el ratón, fotos recortadas de la escena, álbum persistente
// tras recargar, fallos amables, repetir, dos dedos a la vez (toques reales por CDP), sin sprites y
// sin efectos. Y el arte ilustrado: activo en los tres destinos (fondo, figuras, guías e iconos), la
// foto recorta el fondo ilustrado que se ve, si falta un sprite se juega el perfil clásico entero, la
// vista girada, una foto pegada al borde y sin destellos a pantalla completa. Comprueba la consola
// (los 404 esperados, sin voces generadas o sin paquete privado, no cuentan).
const { playwright, servidor, pagina, marco } = require("./navegador.js");
const { prueba, correr } = marco("Circle & Snap (Chromium)");
const URL = "/games/circleandsnap/";
const errores = (page) => page.errores.filter((e) => !/404|Failed to load resource/.test(e));

async function abrir(nav, base, q = "") {
  const page = await pagina(nav);
  await page.goto(base + URL + q);
  await page.waitForFunction(() => window.circleandsnap && circleandsnap.render && circleandsnap.listo);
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
const misionLista = (page) => page.waitForFunction(() => circleandsnap.partida && circleandsnap.partida.estado === "mision" && !circleandsnap.S.foto && !circleandsnap.S.trans, null, { timeout: 30000 });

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
  // todo clásico: el perfil, los guías provisionales y los iconos emoji
  const clasico = await page.evaluate(() => ({ perfil: circleandsnap.partida.destino.perfil, guia: !!circleandsnap.guias.bluey.ilustrada, iconos: document.querySelectorAll(".con-imagen").length }));
  if (clasico.perfil !== "clasico" || clasico.guia || clasico.iconos) throw new Error("con ?sprites=0 no es todo clásico: " + JSON.stringify(clasico));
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

// ---------------------------------------------------------------- arte ilustrado

prueba("arte ilustrado activo: los tres destinos con su perfil, guías originales e iconos; sin imágenes rotas", async ({ nav, base }) => {
  for (const id of ["kitchen", "farm", "safari"]) {
    const page = await abrir(nav, base, `?destino=${id}&semilla=4&voces=sistema`);
    await misionLista(page);
    const r = await page.evaluate(() => ({
      perfil: circleandsnap.partida.destino.perfil, pinta: circleandsnap.render.perfil,
      figuras: circleandsnap.partida.objetos.every((o) => o.def.fig.startsWith("ilustrado/") && circleandsnap.render.hay(o.def.fig)),
      guias: !!(circleandsnap.guias.bluey.ilustrada && circleandsnap.guias.bingo.ilustrada),
      iconos: document.querySelectorAll("#barra .icono-img").length,
      rotas: [...document.images].filter((i) => !i.complete || !i.naturalWidth).map((i) => i.src),
    }));
    if (r.perfil !== "ilustrado" || r.pinta !== "ilustrado" || !r.figuras || !r.guias) throw new Error(id + ": el arte ilustrado no está activo " + JSON.stringify(r));
    if (r.iconos !== 3 || r.rotas.length) throw new Error(id + ": iconos " + r.iconos + ", rotas " + r.rotas.join(", "));
    const e = errores(page);
    if (e.length) throw new Error(e.join("\n"));
    await page.close();
  }
});

// Lo que se parece la foto (64 × 64) al mismo recorte de una imagen de 1920 × 1080.
async function parecidoFoto(page) {
  return page.evaluate(() => {
    const f = circleandsnap.S.foto, m = f.marco, R = circleandsnap.render, d = circleandsnap.partida.destino;
    const muestra = (src, recorte) => {
      const c = document.createElement("canvas"); c.width = c.height = 64;
      const g = c.getContext("2d");
      if (recorte) g.drawImage(src, m.x - m.lado / 2, m.y - m.lado / 2, m.lado, m.lado, 0, 0, 64, 64); else g.drawImage(src, 0, 0, 64, 64);
      return g.getImageData(0, 0, 64, 64).data;
    };
    const foto = muestra(f.imagen, false);
    const igual = (a) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - foto[i]) + Math.abs(a[i + 1] - foto[i + 1]) + Math.abs(a[i + 2] - foto[i + 2]) < 45) n++; return n / (a.length / 4); };
    return { ilustrado: igual(muestra(R.sprites.imagen(d.fondo + ".png"), true)), clasico: igual(muestra(R.fondo(d.fondo, true), true)) };
  });
}

prueba("la foto recorta el fondo ilustrado que se ve (no el clásico, sin interfaz ni trazo)", async ({ nav, base }) => {
  const page = await abrir(nav, base, "?destino=kitchen&semilla=4&voces=sistema");
  await misionLista(page);
  await rodear(page, await page.evaluate(() => circleandsnap.partida.palabra));
  await page.waitForFunction(() => circleandsnap.S.foto && circleandsnap.S.foto.imagen, null, { timeout: 8000 });
  const p = await parecidoFoto(page);
  if (!(p.ilustrado > 0.3 && p.ilustrado > p.clasico + 0.2)) throw new Error("la foto no es del fondo ilustrado: " + JSON.stringify(p));
  await page.close();
});

prueba("si falta un sprite del perfil ilustrado, ese destino juega el clásico entero (sin mezclar)", async ({ nav, base }) => {
  const page = await pagina(nav);
  await page.route("**/assets/ilustrado/objetos/cheese.webp", (r) => r.fulfill({ status: 404, body: "" }));
  await page.goto(base + URL + "?destino=kitchen&semilla=4&voces=sistema");
  await page.waitForFunction(() => window.circleandsnap && circleandsnap.listo && circleandsnap.partida);
  const r = await page.evaluate(() => ({ cocina: circleandsnap.partida.destino.perfil, granja: circleandsnap.perfilDe("farm"), figuras: circleandsnap.partida.objetos.map((o) => o.def.fig) }));
  if (r.cocina !== "clasico" || r.granja !== "ilustrado" || r.figuras.some((f) => f.startsWith("ilustrado/"))) throw new Error(JSON.stringify(r));
  await misionLista(page);
  await rodear(page, await page.evaluate(() => circleandsnap.partida.palabra));
  await page.waitForFunction(() => circleandsnap.S.foto && circleandsnap.S.foto.imagen, null, { timeout: 8000 });
  const p = await parecidoFoto(page);
  if (!(p.clasico > p.ilustrado)) throw new Error("la foto del clásico no es del fondo clásico: " + JSON.stringify(p));
  if (errores(page).length) throw new Error(errores(page).join("\n"));
  await page.close();
});

prueba("vista girada 180°: el mapa responde en su sitio y rodear hace la foto", async ({ nav, base }) => {
  const page = await abrir(nav, base, "?voces=sistema");
  await page.mouse.click(960, 900);
  await page.waitForFunction(() => circleandsnap.S.pantalla === "mapa" && !circleandsnap.S.trans, null, { timeout: 5000 });
  await page.click("#btn-girar");
  // con la mesa girada, lo que se ve en (x, y) es el mundo en (1920 − x, 1080 − y)
  const cocina = (await page.evaluate(() => circleandsnap.zonas())).find((z) => z.id === "kitchen");
  await page.mouse.click(1920 - cocina.cx, 1080 - cocina.cy);
  await page.waitForFunction(() => circleandsnap.S.pantalla === "escena" && circleandsnap.partida, null, { timeout: 5000 });
  await misionLista(page);
  const f = await page.evaluate(() => circleandsnap.forma(circleandsnap.partida.palabra));
  await rodear(page, null, { centro: { ...f, x: 1920 - f.x, y: 1080 - f.y } });
  await page.waitForFunction(() => circleandsnap.S.foto, null, { timeout: 5000 });
  await page.close();
});

prueba("una foto pegada al borde se recorta bien y llega al álbum", async ({ nav, base }) => {
  const page = await abrir(nav, base, "?destino=kitchen&semilla=4&voces=sistema");
  await page.evaluate(() => circleandsnap.album.borrar());
  await misionLista(page);
  // el objetivo, junto al borde izquierdo (fuera de los guías): su marco se sale de la pantalla
  const f = await page.evaluate(() => {
    const p = circleandsnap.partida, o = p.objetivo, fo = p.forma(o), R = Math.max(fo.rx, fo.ry);
    o.x = o.x0 = Math.ceil(R * 1.16) + 3; o.y = o.y0 = 330 + (o.y - fo.y);
    return circleandsnap.forma(o.palabra);
  });
  await rodear(page, null, { centro: f, k: 1.13 });
  await page.waitForFunction(() => circleandsnap.S.foto && circleandsnap.S.foto.imagen, null, { timeout: 8000 });
  const marco = await page.evaluate(() => { const m = circleandsnap.S.foto.marco; return m.x - m.lado / 2; });
  if (marco >= 0) throw new Error("el marco no se sale del borde (" + marco + ")");
  await page.waitForFunction(() => circleandsnap.album.total() === 1, null, { timeout: 30000 });
  if (errores(page).length) throw new Error(errores(page).join("\n"));
  await page.close();
});

prueba("efectos=nada con el arte ilustrado: la foto sin destellos a pantalla completa", async ({ nav, base }) => {
  const page = await abrir(nav, base, "?destino=kitchen&semilla=4&voces=sistema&efectos=nada");
  await misionLista(page);
  // un punto lejos del objetivo: su brillo antes y durante el disparo
  const brillo = () => page.evaluate(() => {
    const c = circleandsnap.render.canvas, d = c.getContext("2d").getImageData(Math.round(c.width * 0.97), Math.round(c.height * 0.12), 1, 1).data;
    return d[0] + d[1] + d[2];
  });
  const antes = await brillo();
  await rodear(page, await page.evaluate(() => circleandsnap.partida.palabra));
  await page.waitForFunction(() => circleandsnap.S.foto && circleandsnap.S.foto.fase === "disparo", null, { timeout: 5000 });
  let maximo = 0;
  for (let i = 0; i < 6; i++) { maximo = Math.max(maximo, await brillo()); await page.waitForTimeout(40); }
  if (maximo > antes + 15) throw new Error(`fuera del marco se aclara: ${antes} → ${maximo}`);
  await page.waitForFunction(() => circleandsnap.partida.n === 1, null, { timeout: 30000 });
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
