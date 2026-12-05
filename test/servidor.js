// Prueba del servidor sin navegador.
//   npm test
const assert = require("assert");
const { server } = require("../server");

async function main() {
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const get = (p) => fetch(base + p, { redirect: "manual" });
  console.log("Servidor:");

  let r = await get("/?sim=1");
  assert.strictEqual(r.status, 302);
  assert.strictEqual(r.headers.get("location"), "/games/_menu/?sim=1");
  console.log("  ✓ / lleva al menú y conserva la consulta");

  r = await get("/api/games");
  const juegos = await r.json();
  assert.ok(juegos.some((j) => j.id === "detector"), "falta el detector");
  assert.ok(!juegos.some((j) => j.id.startsWith("_")), "las carpetas con _ no salen");
  console.log("  ✓ /api/games lista los juegos (sin _menu)");

  assert.strictEqual((await get("/games/_menu/")).status, 200);
  assert.strictEqual((await get("/games/detector")).status, 301);
  assert.strictEqual((await get("/lib/piezas.js")).headers.get("content-type"), "text/javascript; charset=utf-8");
  console.log("  ✓ sirve el menú, los juegos y el SDK");

  assert.strictEqual((await get("/experiments/character-rigging/demo/")).status, 200);
  console.log("  ✓ sirve los experimentos (experiments/)");

  for (const p of ["/../package.json", "/lib/..%2f..%2fpackage.json", "/games/..%2fserver.js", "/experiments/..%2fserver.js"]) {
    const s = (await get(p)).status;
    assert.ok(s === 403 || s === 404, `${p} → ${s}`);
  }
  console.log("  ✓ no deja salir de public/, games/ ni experiments/");

  server.close();
}

main().catch((e) => { console.error(e); process.exit(1); });
