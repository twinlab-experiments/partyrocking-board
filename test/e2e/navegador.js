// Ayudas para las pruebas en el navegador (npm run e2e): Playwright, el servidor y un mini
// marco de pruebas. Playwright NO es una dependencia del proyecto (que no tiene ninguna): se usa
// si está instalado, o el de la ruta de la variable PLAYWRIGHT.
//
//   npm i --no-save playwright && npx playwright install chromium     (una vez)
//   npm run e2e
const path = require("path");

function playwright() {
  const intentos = [process.env.PLAYWRIGHT, "playwright", "playwright-core"].filter(Boolean);
  for (const p of intentos) { try { return require(p); } catch {} }
  console.error([
    "Las pruebas en el navegador necesitan Playwright, que no viene con el proyecto.",
    "Instálalo sin añadirlo a package.json:",
    "  npm i --no-save playwright && npx playwright install chromium",
    "o di dónde está:  PLAYWRIGHT=/ruta/a/node_modules/playwright npm run e2e",
  ].join("\n"));
  process.exit(1);
}

// Arranca el servidor del proyecto en un puerto libre.
async function servidor() {
  const { server } = require(path.join(__dirname, "..", "..", "server.js"));
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  return { base: `http://127.0.0.1:${server.address().port}`, cerrar: () => server.close() };
}

// Una página con registro de errores de la consola.
async function pagina(navegador, op = {}) {
  const page = await navegador.newPage({ viewport: { width: 1920, height: 1080 }, ...op });
  page.errores = [];
  page.on("pageerror", (e) => page.errores.push("pageerror: " + e.message + (process.env.TRAZA ? " " + e.stack : "")));
  page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") page.errores.push(m.type() + ": " + m.text()); });
  return page;
}

// Pruebas en orden; si una falla, se dice cuál y se sigue con las demás.
function marco(titulo) {
  const lista = [];
  return {
    prueba: (nombre, fn) => { if (!process.env.SOLO || nombre.includes(process.env.SOLO)) lista.push({ nombre, fn }); },
    async correr(contexto) {
      console.log(titulo + ":");
      let mal = 0;
      for (const { nombre, fn } of lista) {
        const t0 = Date.now();
        try { await fn(contexto); console.log(`  ✓ ${nombre} (${((Date.now() - t0) / 1000).toFixed(1)} s)`); }
        catch (e) { mal++; console.log(`  ✗ ${nombre}\n    ${(e && e.stack || e).toString().split("\n").slice(0, 4).join("\n    ")}`); }
      }
      console.log(mal ? `  ${mal} de ${lista.length} pruebas fallan` : `  ${lista.length} pruebas correctas`);
      return mal;
    },
  };
}

module.exports = { playwright, servidor, pagina, marco };
