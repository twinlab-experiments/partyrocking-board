// Validador de paquetes de personaje (sin DOM ni fs: recibe quién le dice cómo es cada fichero).
//
//   const informe = await MesaValidarPersonaje.validar(manifest, info)
//     info(ruta) → Promise<{ existe, formato: "png"|"webp"|"svg"|…, ancho, alto, alfa }>
//   informe = { ok, errores: [...], avisos: [...], recursos: { ruta: {...} }, capacidades, faltan: [...] }
//
// Lo usan la línea de órdenes (validators/cli.js, con los ficheros del disco) y la demo (con las
// imágenes cargadas en el navegador). Comprueba: recursos que existen y que faltan, formatos,
// transparencia, dimensiones (que la caja de cada parte cuadre con su imagen), apoyos coherentes,
// el rig (huesos únicos, padres, sin ciclos, partes, pivotes dentro de la imagen, límites), las
// animaciones propias (huesos que existen, tiempos en orden), la cara, los derechos, y lo que el
// motor podrá hacer con el paquete (capacidades) y lo que no.
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica(require("../runtime/personaje.js"));
  else raiz.MesaValidarPersonaje = fabrica(raiz.MesaPersonaje);
})(typeof self !== "undefined" ? self : this, function (M) {
  "use strict";
  const IMAGEN = /\.(png|webp|svg|jpe?g)$/i;

  async function validar(manifest, info) {
    const errores = [], avisos = [], recursos = {};
    const err = (m) => errores.push(m), aviso = (m) => avisos.push(m);
    if (!manifest || typeof manifest !== "object") return { ok: false, errores: ["el manifest no es un objeto JSON"], avisos, recursos, capacidades: null, faltan: [] };
    const P = M.normalizar(manifest);
    if (!manifest.id) aviso("sin «id»");
    if (!(P.alto > 0)) err("«alto» debe ser un número positivo (px del mundo)");
    const apoyoBien = (a) => Array.isArray(a) && a.length === 2 && a.every((v) => typeof v === "number" && v >= -0.05 && v <= 1.05);
    if (!apoyoBien(P.apoyo)) err("«apoyo» debe ser [x, y] normalizado (0–1)");
    if (!P.nivel) err("no hay ni poses.reposo, ni hojas, ni partes con rig: no hay nada que dibujar");
    if (!P.derechos) aviso("sin «derechos»: indica tipo (propio | autorizado), titular y alcance antes de usar recursos de terceros");
    else if (P.derechos.tipo !== "propio" && !P.derechos.alcance) aviso("derechos de terceros sin «alcance»: documenta para qué uso está autorizado");

    // los ficheros
    const revisar = async (ruta, donde, { alfa = true } = {}) => {
      if (!ruta || typeof ruta !== "string") { err(`${donde}: falta la ruta de la imagen`); return null; }
      // (blob: y data: son ficheros elegidos en el navegador: su tipo lo dice la imagen, no el nombre)
      if (!IMAGEN.test(ruta) && !/^(blob|data):/.test(ruta)) err(`${donde}: «${ruta}» no es PNG, WebP, SVG ni JPEG`);
      const r = recursos[ruta] || (recursos[ruta] = await info(ruta).catch(() => ({ existe: false })));
      if (!r.existe) { err(`${donde}: no existe ${ruta}`); return null; }
      if (alfa && r.formato !== "svg" && r.alfa === false) err(`${donde}: ${ruta} no tiene transparencia`);
      if (r.formato === "jpeg") aviso(`${donde}: ${ruta} es JPEG (sin transparencia)`);
      return r;
    };
    // nivel 1: poses
    const tams = {};
    for (const [pose, ruta] of Object.entries(P.poses)) {
      const r = await revisar(ruta, `poses.${pose}`);
      if (r) tams[pose] = r;
      if (!M.ANIMACIONES.includes(pose) && !["parpadeo"].includes(pose) && !P.expresiones && !Object.values(P.expresiones || {}).includes(pose)) aviso(`poses.${pose}: no es un nombre del catálogo (${M.ANIMACIONES.join(", ")}, parpadeo)`);
      if (P.apoyos && P.apoyos[pose] && !apoyoBien(P.apoyos[pose])) err(`apoyos.${pose} no es [x, y] normalizado`);
    }
    if (Object.keys(P.poses).length && !P.poses.reposo) err("poses: falta «reposo» (obligatoria en el contrato de Circle & Snap)");
    // anclajes: sin apoyos propios, las poses deben medir lo mismo (si no, el personaje salta al cambiar)
    const lista = Object.entries(tams);
    if (lista.length > 1 && !P.apoyos && !P.altos) {
      const [, t0] = lista[0];
      for (const [pose, t] of lista.slice(1)) if (t.ancho && t0.ancho && (t.ancho !== t0.ancho || t.alto !== t0.alto)) aviso(`poses.${pose} mide ${t.ancho}×${t.alto} y reposo ${t0.ancho}×${t0.alto}: con un solo apoyo el personaje saltará al cambiar de pose (usa lienzos iguales o «apoyos»/«altos» por pose)`);
    }
    // nivel 2: hojas
    for (const [anim, h] of Object.entries(P.hojas)) {
      const r = await revisar(h.imagen, `hojas.${anim}`);
      if (!Array.isArray(h.fotogramas) || !h.fotogramas.length) { err(`hojas.${anim}: sin fotogramas`); continue; }
      const t0 = h.fotogramas[0];
      for (const [i, f] of h.fotogramas.entries()) {
        if (!Array.isArray(f) || f.length !== 4) { err(`hojas.${anim}: el fotograma ${i} no es [x, y, ancho, alto]`); break; }
        if (r && r.ancho && (f[0] + f[2] > r.ancho || f[1] + f[3] > r.alto)) { err(`hojas.${anim}: el fotograma ${i} se sale de la imagen`); break; }
        if (f[2] !== t0[2] || f[3] !== t0[3]) { aviso(`hojas.${anim}: los fotogramas no miden igual (el ancla se moverá)`); break; }
      }
      if (!h.ancla) aviso(`hojas.${anim}: sin «ancla» (se usa el centro de abajo del fotograma)`);
    }
    // nivel 3: partes y rig
    const rig = P.rig && Array.isArray(P.rig.huesos) ? P.rig : null;
    for (const [p, d] of Object.entries(P.partes)) {
      const r = await revisar(d.imagen, `partes.${p}`);
      const c = d.caja;
      if (!Array.isArray(c) || c.length !== 4 || !(c[2] > c[0] && c[3] > c[1])) { err(`partes.${p}: «caja» debe ser [x0, y0, x1, y1] alrededor del pivote`); continue; }
      // (el pivote puede quedar justo en el borde: un cuello, un hombro; lejos de la imagen es un error de caja)
      const mx = (c[2] - c[0]) * 0.1, my = (c[3] - c[1]) * 0.1;
      if (!(c[0] <= mx && c[2] >= -mx && c[1] <= my && c[3] >= -my)) aviso(`partes.${p}: el pivote (0, 0) queda lejos de su imagen`);
      if (r && r.ancho && r.formato !== "svg") {
        const ex = r.ancho / (c[2] - c[0]), ey = r.alto / (c[3] - c[1]);
        if (Math.abs(ex - ey) / Math.max(ex, ey) > 0.03) err(`partes.${p}: la imagen (${r.ancho}×${r.alto}) no tiene las proporciones de su caja (se deformaría)`);
      }
    }
    if (Object.keys(P.partes).length && !rig) err("hay partes pero no rig (rig.huesos)");
    if (rig) {
      const ids = new Set();
      for (const h of rig.huesos) {
        if (!h.id) { err("rig: un hueso sin id"); continue; }
        if (ids.has(h.id)) err(`rig: el hueso «${h.id}» está repetido`);
        ids.add(h.id);
      }
      for (const h of rig.huesos) {
        if (h.padre && !ids.has(h.padre)) err(`rig.${h.id}: su padre «${h.padre}» no existe`);
        if (h.parte && !P.partes[h.parte]) err(`rig.${h.id}: la parte «${h.parte}» no existe`);
        if (h.limites && !(Array.isArray(h.limites) && h.limites[0] < h.limites[1])) err(`rig.${h.id}: «limites» debe ser [mínimo, máximo] en grados`);
        // ciclos
        let p = h, vueltas = 0;
        while (p && p.padre && vueltas < 64) { p = rig.huesos.find((q) => q.id === p.padre); vueltas++; }
        if (vueltas >= 64) err(`rig.${h.id}: hay un ciclo de padres`);
      }
      const plantilla = ["torso", "cabeza", "brazoD", "brazoI"];
      const faltan = plantilla.filter((b) => !ids.has(b));
      if (faltan.length) aviso(`rig: sin ${faltan.join(", ")}: las animaciones del catálogo no los moverán (sus pistas se ignoran)`);
      if (!rig.alto) aviso("rig: sin «alto» (alto del rig en sus unidades): se supone 1 unidad = 1 px del mundo");
    }
    for (const [n, a] of Object.entries(P.animaciones)) {
      if (!(a.duracion > 0)) err(`animaciones.${n}: «duracion» debe ser positiva`);
      for (const [pista, keys] of Object.entries(a.pistas || {})) {
        const [h] = pista.split(".");
        if (pista !== "ik" && rig && !rig.huesos.some((b) => b.id === h)) err(`animaciones.${n}: la pista ${pista} usa un hueso que no existe`);
        for (let i = 1; i < keys.length; i++) if (keys[i][0] < keys[i - 1][0]) { err(`animaciones.${n}.${pista}: los tiempos no van en orden`); break; }
      }
    }
    // cara
    if (P.cara) {
      if (P.cara.tipo === "capas") {
        for (const [grupo, capas] of Object.entries(P.cara.capas || {})) for (const [n, c] of Object.entries(capas)) await revisar(c.imagen, `cara.${grupo}.${n}`);
        if (rig && !rig.huesos.some((b) => b.id === P.cara.hueso)) err(`cara: el hueso «${P.cara.hueso}» no existe`);
      } else if (P.cara.tipo !== "procedural") err("cara.tipo debe ser «capas» o «procedural»");
    }
    // lo que podrá hacer
    const cap = M.capacidades(P);
    const faltan = [];
    for (const [a, e] of Object.entries(cap.animaciones)) if (e === "procedural") faltan.push(`animación «${a}»: solo con transformaciones de la imagen de reposo (sin pose, hoja ni rig propios)`);
    for (const [x, e] of Object.entries(cap.expresiones)) if (!e) faltan.push(`expresión «${x}»: no disponible (se usa la cara de la pose)`);
    return { ok: errores.length === 0, errores, avisos, recursos, capacidades: cap, faltan };
  }

  // Un informe en texto (para la consola y la demo).
  function texto(inf) {
    const L = [];
    L.push(inf.ok ? "✓ paquete válido" : `✗ ${inf.errores.length} errores`);
    for (const e of inf.errores) L.push("  ✗ " + e);
    for (const a of inf.avisos) L.push("  ! " + a);
    if (inf.capacidades) {
      L.push(`  nivel ${inf.capacidades.nivel} · ` + Object.entries(inf.capacidades.niveles).filter(([, v]) => v).map(([k]) => k).join(", "));
      L.push("  animaciones: " + Object.entries(inf.capacidades.animaciones).map(([a, e]) => `${a}=${e || "—"}`).join(", "));
      L.push("  expresiones: " + Object.entries(inf.capacidades.expresiones).map(([a, e]) => `${a}=${e || "—"}`).join(", "));
    }
    for (const f of inf.faltan) L.push("  · " + f);
    return L.join("\n");
  }

  return { validar, texto };
});
