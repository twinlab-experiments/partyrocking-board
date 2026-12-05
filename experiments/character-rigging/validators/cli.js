// Valida paquetes de personaje desde el disco.
//   node experiments/character-rigging/validators/cli.js <carpeta o manifest.json> […]
// Sale con código 1 si alguno tiene errores.
const fs = require("fs");
const path = require("path");
const { validar, texto } = require("../../../public/lib/validar-personaje.js");
const { cabecera } = require(path.join(__dirname, "..", "..", "..", "tools", "fabrica-sprites", "validar-assets.js"));

// Cómo es un fichero del disco: formato, tamaño y si tiene alfa (PNG RGBA o WebP con alfa; SVG por su viewBox).
function infoDisco(base) {
  return async (ruta) => {
    const f = path.resolve(base, ruta);
    if (!fs.existsSync(f)) return { existe: false };
    const ext = path.extname(f).slice(1).toLowerCase().replace("jpg", "jpeg");
    if (ext === "svg") {
      const s = fs.readFileSync(f, "utf8"), vb = s.match(/viewBox="\s*[-\d.]+\s+[-\d.]+\s+([\d.]+)\s+([\d.]+)/);
      return { existe: /<svg[\s>]/.test(s), formato: "svg", ancho: vb ? +vb[1] : null, alto: vb ? +vb[2] : null, alfa: true };
    }
    const c = cabecera(f);
    return c ? { existe: true, formato: ext, ancho: c.ancho, alto: c.alto, alfa: c.rgba } : { existe: true, formato: ext, alfa: null };
  };
}

async function validarRuta(r) {
  const manifest = fs.statSync(r).isDirectory() ? path.join(r, "manifest.json") : r;
  let m;
  try { m = JSON.parse(fs.readFileSync(manifest, "utf8")); } catch (e) { return { ok: false, errores: [`${manifest}: ${e.message}`], avisos: [], faltan: [], recursos: {} }; }
  return validar(m, infoDisco(path.dirname(manifest)));
}

module.exports = { infoDisco, validarRuta };
if (require.main === module) {
  (async () => {
    let mal = 0;
    for (const r of process.argv.slice(2)) {
      const inf = await validarRuta(r);
      console.log(r + "\n" + texto(inf));
      if (!inf.ok) mal++;
    }
    process.exit(mal ? 1 : 0);
  })();
}
