// Importadores de paquetes de personaje (Node). Cada uno escribe un manifest.json (formato de
// docs/paquetes.md) y lo valida.
//
//   node importers/importar.js privados <personajes.json> <salida>         contrato de Circle & Snap (nivel 1)
//   node importers/importar.js poses <carpeta> [--alto 340] [--apoyo 0.5,0.97]   una imagen por pose (nivel 1)
//   node importers/importar.js partes <carpeta> <rig.json>                  piezas + rig con pivotes en px (nivel 3)
//   node importers/importar.js hoja <manifest> <anim> <datos.json>          añade una hoja (nivel 2; TexturePacker o la del motor)
//   node importers/importar.js openbone <proyecto.json> <salida> [--alto 330]   rig y animaciones de OpenBone (nivel 4)
//
// No copian ni transforman las imágenes: el manifest apunta a ellas (rutas relativas a su carpeta).
// Las de terceros se importan solo con derechos documentados para el uso concreto («derechos»).
const fs = require("fs");
const path = require("path");
const { cabecera } = require(path.join(__dirname, "..", "..", "..", "tools", "fabrica-sprites", "validar-assets.js"));
const M = require("../../../public/lib/personaje.js");

const IMG = /\.(png|webp|svg)$/i;
const rel = (desde, a) => path.relative(desde, a).split(path.sep).join("/");
const escribir = (dir, m) => { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, "manifest.json"), JSON.stringify(m, null, 1) + "\n"); return path.join(dir, "manifest.json"); };
const tam = (f) => { const c = cabecera(f); return c ? [c.ancho, c.alto] : null; };

// 1. El contrato de assets/privados/personajes.json: un paquete por hueco, mismas imágenes, mismos
// nombres de pose, mismo alto y apoyo (y voltear). Compatible hacia atrás: no cambia el fichero.
function desdePrivados(ruta, salida) {
  const def = JSON.parse(fs.readFileSync(ruta, "utf8")), base = path.dirname(ruta), out = [];
  for (const [hueco, d] of Object.entries(def)) {
    if (!d || !d.poses || !d.poses.reposo) continue;
    const dir = path.join(salida, hueco), poses = {};
    for (const [p, r] of Object.entries(d.poses)) poses[p] = rel(dir, path.resolve(base, r));
    out.push(escribir(dir, { formato: 1, id: hueco, nombre: hueco, alto: d.alto || 380, apoyo: d.apoyo || [0.5, 0.97], voltear: !!d.voltear, poses,
      derechos: d.derechos || { tipo: "autorizado-local", alcance: "uso familiar privado; no publicar ni desplegar" } }));
  }
  return out;
}

// 2. Una carpeta con una imagen por pose (reposo.png, celebrar.png…; los nombres en inglés valen).
function desdePoses(dir, { alto = 340, apoyo = [0.5, 0.97], id } = {}) {
  const poses = {};
  for (const f of fs.readdirSync(dir).filter((f) => IMG.test(f))) {
    const n = M.nombre(path.basename(f).replace(IMG, "").toLowerCase());
    poses[n === "blink" ? "parpadeo" : n] = f;
  }
  if (!poses.reposo) throw new Error(`${dir}: falta reposo.png (o idle.png)`);
  return escribir(dir, { formato: 1, id: id || path.basename(dir), nombre: id || path.basename(dir), alto, apoyo, poses, derechos: { tipo: "sin-documentar" } });
}

// 3. Piezas sueltas + rig.json: { alto, huesos: [{id, padre, x, y, rot, limites, parte, espejo, z}],
// partes: { nombre: { imagen, pivote: [px, py] (en px de la imagen), escala (px por unidad, 1) } } }
function desdePartes(dir, rigRuta, extra = {}) {
  const R = JSON.parse(fs.readFileSync(rigRuta, "utf8")), partes = {};
  for (const [n, p] of Object.entries(R.partes)) {
    const t = tam(path.join(dir, p.imagen));
    if (!t) throw new Error(`${p.imagen}: no se puede leer`);
    const e = p.escala || 1, [px, py] = p.pivote;
    partes[n] = { imagen: p.imagen, caja: [-px / e, -py / e, (t[0] - px) / e, (t[1] - py) / e] };
  }
  return escribir(dir, { formato: 1, id: R.id || path.basename(dir), nombre: R.nombre || R.id, alto: R.alto || 340, apoyo: [0.5, 1], partes,
    rig: { alto: R.altoRig || R.alto || 340, huesos: R.huesos }, cara: R.cara, caracter: R.caracter || {}, derechos: R.derechos || { tipo: "sin-documentar" }, ...extra });
}

// 4. Una hoja de sprites: la del motor ({fotogramas, fps, ancla, alto}) o TexturePacker/Aseprite
// ({frames: {…} | […], meta: {size}}), ordenada por nombre.
function anadirHoja(manifestRuta, anim, datosRuta, { fps = 24, ancla } = {}) {
  const m = JSON.parse(fs.readFileSync(manifestRuta, "utf8")), d = JSON.parse(fs.readFileSync(datosRuta, "utf8"));
  const dir = path.dirname(manifestRuta);
  let hoja;
  if (Array.isArray(d.fotogramas)) hoja = { ...d, imagen: rel(dir, path.resolve(path.dirname(datosRuta), d.imagen)) };
  else {
    const frames = Array.isArray(d.frames) ? d.frames : Object.entries(d.frames).sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true })).map(([filename, f]) => ({ filename, ...f }));
    const fotogramas = frames.map((f) => [f.frame.x, f.frame.y, f.frame.w, f.frame.h]);
    const dur = frames[0] && frames[0].duration;
    hoja = { imagen: rel(dir, path.resolve(path.dirname(datosRuta), d.meta.image)), fps: dur ? Math.round(1000 / dur) : fps, fotogramas,
      ancla: ancla || [fotogramas[0][2] / 2, fotogramas[0][3]], alto: m.alto };
  }
  m.hojas = { ...(m.hojas || {}), [M.nombre(anim)]: hoja };
  return escribir(dir, m);
}

// 5. Un proyecto de OpenBone (export_file «json» o el .obone): huesos, regiones y animaciones de
// huesos (rotación, posición y escala; curvas lineales, escalonadas y Bézier). OpenBone usa y hacia
// arriba y ángulos antihorarios; el motor, y hacia abajo y horarios. Los muelles de física se pasan
// a muelles del motor; IK, mallas y caminos de OpenBone no (se avisa).
function desdeOpenBone(ruta, salida, { alto = 330, id } = {}) {
  const d = JSON.parse(fs.readFileSync(ruta, "utf8")), sk = d.skeleton, avisos = [];
  const porId = Object.fromEntries(sk.bones.map((b) => [b.id, b]));
  const nom = (bid) => (porId[bid].parent ? porId[bid].name : "raiz");
  const imgs = Object.fromEntries((d.images || []).map((i) => [i.id, i]));
  const skin = sk.skins[0] || { attachments: {} };
  const huesos = [{ id: "raiz" }], partes = {};
  const deSlot = Object.fromEntries(sk.slots.map((s, i) => [s.bone, { slot: s, z: i }]));
  for (const b of sk.bones) {
    if (!b.parent) continue;
    const h = { id: b.name, padre: nom(b.parent), x: b.x, y: -b.y, rot: -b.rotation, largo: b.length || 0 };
    if (b.scaleX !== 1) h.sx = b.scaleX; if (b.scaleY !== 1) h.sy = b.scaleY;
    const s = sk.slots.find((q) => q.bone === b.id);
    if (s) {
      const at = (skin.attachments[s.id] || {})[s.attachment];
      if (at && at.type === "region") {
        const im = imgs[at.image];
        const nombreParte = im ? im.name : at.name;
        partes[nombreParte] = { imagen: rel(salida, path.resolve(path.dirname(ruta), im.src)), caja: [-at.width / 2, -at.height / 2, at.width / 2, at.height / 2] };
        h.parte = nombreParte; h.z = sk.slots.indexOf(s);
        h.adjunto = { x: at.x, y: -at.y, rot: -at.rotation || 0, sx: at.scaleX, sy: at.scaleY };
      } else if (at) avisos.push(`slot ${s.name}: adjunto «${at.type}» sin equivalente (solo regiones)`);
    }
    huesos.push(h);
  }
  void deSlot;
  for (const ph of sk.physics || []) { const h = huesos.find((q) => q.id === porId[ph.bone].name); if (h) h.muelle = { rigidez: ph.strength || 80, amortiguacion: (ph.damping || 0.6) * 12, giro: ph.inertia || 0.5, max: 30 }; }
  if ((sk.ik || []).length) avisos.push("restricciones IK de OpenBone no importadas (el motor tiene su IK de señalar)");
  if ((sk.path || []).length || (sk.transform || []).length) avisos.push("restricciones de camino/transformación no importadas");
  const CURVA = { linear: "lineal", stepped: "escalon", easeIn: "entrada", easeOut: "salida", easeInOut: "suave", backOut: "rebote" };
  const animaciones = {};
  for (const a of d.animations || []) {
    const pistas = {};
    for (const tl of a.timelines) {
      if (tl.target !== "bone") { avisos.push(`${a.name}: pista ${tl.target} no importada`); continue; }
      const b = porId[tl.id], n = nom(tl.id);
      const conv = { rotation: ["rot", (v) => b.rotation - v], x: ["x", (v) => v - b.x], y: ["y", (v) => b.y - v], scaleX: ["sx", (v) => v / (b.scaleX || 1)], scaleY: ["sy", (v) => v / (b.scaleY || 1)] }[tl.property];
      if (!conv) { avisos.push(`${a.name}: propiedad ${tl.property} no importada`); continue; }
      pistas[n + "." + conv[0]] = tl.keys.map((k) => [k.time, conv[1](k.value), Array.isArray(k.curve) ? k.curve : CURVA[k.curve] || "lineal"]);
    }
    animaciones[M.nombre(a.name)] = { duracion: a.duration || Math.max(...a.timelines.flatMap((t) => t.keys.map((k) => k.time))), bucle: !!a.loop, pistas };
  }
  // (la altura del rig: lo que ocupan las piezas en reposo; se fija con --alto)
  const m = { formato: 1, id: id || d.name, nombre: d.name, alto, apoyo: [0.5, 1], partes, rig: { alto, origen: "openbone", huesos }, animaciones,
    importado: { de: "OpenBone " + (d.version || ""), fichero: path.basename(ruta), avisos }, derechos: { tipo: "sin-documentar" } };
  return { ruta: escribir(salida, m), avisos };
}

module.exports = { desdePrivados, desdePoses, desdePartes, anadirHoja, desdeOpenBone };

if (require.main === module) {
  const [orden, ...a] = process.argv.slice(2);
  const opt = (n, d) => { const i = a.indexOf("--" + n); return i >= 0 ? a[i + 1] : d; };
  const { validarRuta } = require("../validators/cli.js");
  const { texto } = require("../../../public/lib/validar-personaje.js");
  (async () => {
    let rutas = [];
    if (orden === "privados") rutas = desdePrivados(a[0], a[1]);
    else if (orden === "poses") rutas = [desdePoses(a[0], { alto: Number(opt("alto", 340)), apoyo: opt("apoyo", "0.5,0.97").split(",").map(Number) })];
    else if (orden === "partes") rutas = [desdePartes(a[0], a[1])];
    else if (orden === "hoja") rutas = [anadirHoja(a[0], a[1], a[2])];
    else if (orden === "openbone") { const r = desdeOpenBone(a[0], a[1], { alto: Number(opt("alto", 330)) }); rutas = [r.ruta]; for (const w of r.avisos) console.log("  ! " + w); }
    else { console.log(fs.readFileSync(__filename, "utf8").split("\n").slice(2, 10).join("\n")); process.exit(1); }
    for (const r of rutas) console.log(r + "\n" + texto(await validarRuta(r)));
  })().catch((e) => { console.error("✗ " + e.message); process.exit(1); });
}
