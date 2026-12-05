// MesaPersonaje: personajes animados para los juegos de PartyRocking Board (lo usa Circle & Snap:
// games/circleandsnap/js/guias.js; la demo y las herramientas están en experiments/character-rigging/).
//
// Un PAQUETE de personaje (manifest.json, ver docs/paquetes.md) dice qué recursos tiene, y el motor
// se adapta a lo que haya (niveles; un paquete puede tener varios):
//   1. poses    imágenes completas (PNG/WebP/SVG): se cambian según la animación (con fundido) y se
//               mueven con transformaciones (botar, aplastar, inclinarse). Es el contrato de siempre
//               de Circle & Snap (assets/privados/personajes.json: alto, apoyo, poses.reposo…).
//   2. hojas    spritesheets (imagen + fotogramas): cada animación con sus fotogramas.
//   3. partes   piezas con un rig (huesos con pivote, padre, límites, orden): brazos, piernas, cola,
//               orejas y cabeza que se mueven por separado; cara por capas o procedural.
//   4. rig      animaciones propias por fotogramas clave (p. ej. importadas de OpenBone), IK para
//               señalar, muelles para orejas y cola, expresiones a la vez que el cuerpo.
// El juego no necesita saber qué nivel tiene: pide animaciones por nombre y el motor usa lo mejor
// que tenga (rig > hoja > pose) o, si no, una versión procedural con transformaciones.
//
//   const p = await MesaPersonaje.cargar("paquetes/cachorro/manifest.json")   (o el objeto ya leído)
//   p.reproducir("celebrar")  p.señalar(x, y)  p.mirar(x, y)  p.expresion("alegre")
//   p.decir("Find the apple!", { duracion })  p.boca = 0..1 (con el audio)  p.moverA(x, y)
//   p.escala = 0.8  p.velocidad = 1.2  p.soporta("señalar")  p.animaciones()  p.expresiones()
//   p.on("fin" | "evento" | "llega", fn)  p.actualizar(dt)  p.dibujar(ctx, { huesos, articulaciones })
//   p.liberar()
// También con los nombres en inglés (play, pointAt, lookAt, setExpression, say, moveTo, setScale,
// setAnimationSpeed, supports, getAvailableAnimations, getAvailableExpressions, dispose) y los de
// las animaciones (idle, pointing, thinking, happy, celebration, encouraging, walking, talking).
//
// Unidades: px del mundo del juego, y hacia abajo; ángulos en grados en el sentido de las agujas
// del reloj (como Canvas). El apoyo (0, 0) del personaje está entre sus pies.
// El núcleo (clips, poses, IK, muelles, capacidades) no usa el DOM: se prueba en Node.
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica();
  else raiz.MesaPersonaje = fabrica();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const RAD = Math.PI / 180;
  const limitar = (v, a, b) => Math.max(a, Math.min(b, v));
  const mezclar = (a, b, k) => a + (b - a) * k;

  // ---------------------------------------------------------------- nombres
  // Los de Circle & Snap (personajes.js: reposo, hablar, señalar, saludar, sorpresa, alegria,
  // celebrar, parpadeo) y los nuevos del catálogo.
  const ANIMACIONES = ["reposo", "señalar", "pensar", "alegria", "celebrar", "animar", "andar", "hablar", "saludar", "sorpresa"];
  const ALIAS = {
    idle: "reposo", pointing: "señalar", thinking: "pensar", happy: "alegria", celebration: "celebrar",
    encouraging: "animar", walking: "andar", talking: "hablar", waving: "saludar", surprised: "sorpresa",
    señalar: "señalar", senalar: "señalar", "alegría": "alegria",
  };
  const nombre = (n) => ALIAS[n] || n;
  const EXPRESIONES = {
    // ojos: abiertos | felices | cerrados · boca: neutra | sonrisa | abierta | o · cejas: px (− sube)
    neutra: { ojos: "abiertos", boca: "neutra", cejas: 0, mejillas: 0.4 },
    alegre: { ojos: "abiertos", boca: "sonrisa", cejas: -3, mejillas: 0.6 },
    emocionada: { ojos: "felices", boca: "abierta", cejas: -6, mejillas: 0.75 },
    pensativa: { ojos: "abiertos", boca: "neutra", cejas: -2, inclinaCejas: 6, mejillas: 0.35, pupila: [3, -4] },
    sorprendida: { ojos: "abiertos", tamOjo: 1.3, boca: "o", cejas: -10, mejillas: 0.35 },
    animando: { ojos: "abiertos", boca: "sonrisa", cejas: -5, mejillas: 0.6, guiño: false },
    hablando: { ojos: "abiertos", boca: "abierta", cejas: -2, mejillas: 0.45 },
    parpadeo: { ojos: "cerrados", boca: "neutra", cejas: 0, mejillas: 0.4 },
  };
  const ALIAS_EXP = { neutral: "neutra", happy: "alegre", excited: "emocionada", thinking: "pensativa", surprised: "sorprendida", encouraging: "animando", talking: "hablando", blinking: "parpadeo" };
  const nombreExp = (n) => ALIAS_EXP[n] || n;
  // Si un paquete no tiene una animación, lo más parecido que sí tiene (nunca un error).
  const ALTERNATIVA = { pensar: "reposo", animar: "alegria", alegria: "celebrar", andar: "reposo", hablar: "reposo", saludar: "alegria", sorpresa: "alegria", señalar: "reposo", celebrar: "alegria" };

  // ---------------------------------------------------------------- curvas
  const CURVAS = {
    lineal: (u) => u,
    escalon: () => 0,
    entrada: (u) => u * u * u,
    salida: (u) => 1 - Math.pow(1 - u, 3),
    suave: (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2),
    // (se pasa un poco y vuelve: el «follow-through» de un brazo que llega)
    rebote: (u) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); },
  };
  // Bézier [x1, y1, x2, y2] (OpenBone, CSS): y para un x dado, por bisección.
  function bezier([x1, y1, x2, y2]) {
    const B = (a, b, t) => 3 * a * t * (1 - t) * (1 - t) + 3 * b * t * t * (1 - t) + t * t * t;
    return (u) => { let lo = 0, hi = 1; for (let i = 0; i < 20; i++) { const m = (lo + hi) / 2; if (B(x1, x2, m) < u) lo = m; else hi = m; } return B(y1, y2, (lo + hi) / 2); };
  }
  const curva = (c) => (Array.isArray(c) ? bezier(c) : CURVAS[c] || CURVAS.suave);

  // Una pista: [[t, valor, curva hacia la siguiente], …] → valor en t.
  function muestrear(keys, t) {
    if (!keys.length) return 0;
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 0; i < keys.length - 1; i++) {
      const [t0, v0, c] = keys[i], [t1, v1] = keys[i + 1];
      if (t <= t1) { const u = t1 > t0 ? (t - t0) / (t1 - t0) : 1; return mezclar(v0, v1, curva(c || "suave")(u)); }
    }
    return keys[keys.length - 1][1];
  }

  // ---------------------------------------------------------------- el catálogo de animaciones
  // Clips por fotogramas clave para el esqueleto común «bípedo» (huesos: raiz, torso, cabeza,
  // brazoD, brazoI, piernaD, piernaI, cola, orejaD, orejaI; si falta uno, se ignora). Pistas
  // «hueso.prop» (rot en grados, x, y, sx, sy) y «ik» (cuánto señala el brazo, 0–1). El carácter
  // del personaje (energia, tempo, rebote, ternura) cambia amplitudes, tiempos y caídas.
  // Convención de brazos: cuelgan en reposo (0°); el derecho (a la derecha de la pantalla) sube con
  // ángulos negativos y el izquierdo con positivos. sim(…) escribe los dos a la vez.
  function catalogo(car = {}) {
    const e = car.energia || 1, ten = car.ternura || 0, reb = car.rebote || 1;
    const E = (v) => v * e;
    const C = {};
    const clip = (n, duracion, bucle, pistas, extra = {}) => (C[n] = { nombre: n, duracion: duracion / (car.tempo || 1), bucle, pistas: escalarTiempo(pistas, 1 / (car.tempo || 1)), ...extra, eventos: (extra.eventos || []).map(([t, ev]) => [t / (car.tempo || 1), ev]) });
    const sim = (p, keys, d = 1) => ({ ["brazoD." + p]: keys, ["brazoI." + p]: keys.map(([t, v, c]) => [t, -v * d, c]) });
    const piernas = (keys) => ({ "piernaD.rot": keys, "piernaI.rot": keys.map(([t, v, c]) => [t, -v, c]) });
    const ladeo = 1 + ten * 0.8;

    clip("reposo", 3, true, {
      "raiz.sy": [[0, 1], [1.5, 1.018], [3, 1]], "raiz.sx": [[0, 1], [1.5, 0.992], [3, 1]],
      "torso.rot": [[0, 0], [1.5, E(1.4)], [3, 0]],
      "cabeza.rot": [[0, 0], [0.9, -3 * ladeo], [2.1, 2.5 * ladeo], [3, 0]],
      ...sim("rot", [[0, 4], [1.5, 7], [3, 4]]),
      "cola.rot": [[0, -8], [1.5, 8], [3, -8]],
    }, { cara: "neutra" });

    clip("señalar", 1.2, false, {
      "ik": [[0, 0, "entrada"], [0.18, -0.12, "rebote"], [0.5, 1, "suave"], [1.2, 1]],
      "raiz.sy": [[0, 1], [0.18, 0.95, "salida"], [0.42, 1.03], [0.62, 1]],
      "torso.rot": [[0, 0], [0.18, E(-2)], [0.5, E(5)], [1.2, E(4)]],
      "cola.rot": [[0, 0], [0.5, 14], [0.8, -6], [1.2, 0]],
    }, { cara: "pensativa", mira: true, mantener: true });

    clip("celebrar", 2, false, {
      "raiz.y": [[0, 0, "salida"], [0.25, 6, "salida"], [0.58, E(-95), "entrada"], [0.95, 0, "salida"], [1.08, 4], [1.3, 0]],
      "raiz.sy": [[0, 1], [0.25, 0.86, "salida"], [0.4, 1.1], [0.62, 1], [0.95, 1], [1.05, 0.88, "rebote"], [1.3, 1]],
      "raiz.sx": [[0, 1], [0.25, 1.1], [0.4, 0.94], [0.62, 1], [1.05, 1.1], [1.3, 1]],
      // (los brazos en V, a los lados de la cabeza: no se esconden detrás de ella)
      ...sim("rot", [[0, 4], [0.25, 26, "salida"], [0.55, -138 * Math.min(1.1, e), "rebote"], [1.0, -128], [1.25, -146], [1.5, -122], [1.75, -144], [2, 4, "suave"]]),
      ...piernas([[0, 0], [0.4, E(-14)], [0.62, E(10)], [0.95, 0]]),
      "torso.rot": [[0, 0], [0.6, E(-4)], [1.25, E(5)], [1.5, E(-5)], [1.75, E(4)], [2, 0]],
      "cabeza.rot": [[0, 0], [0.25, 6], [0.6, -8 * ladeo], [1.25, 6 * ladeo], [1.75, -5], [2, 0]],
      "cola.rot": [[0, 0], [0.2, 25], [0.4, -25], [0.6, 25], [0.8, -25], [1.0, 25], [1.2, -25], [1.4, 25], [1.6, -20], [2, 0]],
    }, { cara: "emocionada", eventos: [[0.3, "salta"], [0.95, "aterriza"]] });

    clip("alegria", 1, false, {
      "raiz.y": [[0, 0, "salida"], [0.12, 4, "salida"], [0.35, E(-40) * reb, "entrada"], [0.6, 0, "salida"], [0.7, 2], [0.85, 0]],
      "raiz.sy": [[0, 1], [0.12, 0.92], [0.3, 1.06], [0.6, 0.93, "rebote"], [0.85, 1]],
      ...sim("rot", [[0, 4], [0.12, 14], [0.35, -124, "rebote"], [0.7, -112], [1, 4]]),
      "cabeza.rot": [[0, 0], [0.35, -7 * ladeo], [0.7, 6 * ladeo], [1, 0]],
      "cola.rot": [[0, 0], [0.15, 22], [0.3, -22], [0.45, 22], [0.6, -22], [0.8, 10], [1, 0]],
    }, { cara: "alegre", eventos: [[0.6, "aterriza"]] });

    clip("pensar", 2, true, {
      "brazoD.rot": [[0, 4, "salida"], [0.35, -118, "suave"], [1.0, -124], [1.6, -116], [2, -118]],
      "brazoI.rot": [[0, -4], [0.35, -10], [2, -10]],
      "cabeza.rot": [[0, 0], [0.4, -9 * ladeo], [1.2, -11 * ladeo], [2, -9 * ladeo]],
      "torso.rot": [[0, 0], [0.4, E(-2)], [1.2, E(-3)], [2, E(-2)]],
      "raiz.sy": [[0, 1], [1, 1.012], [2, 1]],
      "cola.rot": [[0, 0], [1, 6], [2, 0]],
    }, { cara: "pensativa", miraArriba: true, bucleDesde: 0.35 });

    clip("animar", 1.5, false, {
      "brazoD.rot": [[0, 4, "salida"], [0.2, -95], [0.4, -150, "rebote"], [0.6, -105], [0.8, -150, "rebote"], [1.1, -120], [1.5, 4, "suave"]],
      "brazoI.rot": [[0, -4], [0.4, 18], [1.5, -4]],
      "cabeza.rot": [[0, 0], [0.3, 6], [0.5, -4], [0.7, 6], [0.9, -4], [1.5, 0]],
      "torso.rot": [[0, 0], [0.4, E(4)], [0.8, E(4)], [1.5, 0]],
      "raiz.sy": [[0, 1], [0.35, 0.95], [0.45, 1.03], [0.75, 0.95], [0.85, 1.03], [1.5, 1]],
      "cola.rot": [[0, 0], [0.25, 18], [0.5, -18], [0.75, 18], [1, -18], [1.5, 0]],
    }, { cara: "animando" });

    clip("andar", 0.8, true, {
      ...piernas([[0, E(22)], [0.4, E(-22)], [0.8, E(22)]]),
      ...sim("rot", [[0, -16], [0.4, 16], [0.8, -16]], -1),
      "raiz.y": [[0, 0, "salida"], [0.2, E(-7)], [0.4, 0, "salida"], [0.6, E(-7)], [0.8, 0]],
      "torso.rot": [[0, E(-2)], [0.4, E(2)], [0.8, E(-2)]],
      "cabeza.rot": [[0, 1], [0.4, -1], [0.8, 1]],
      "cola.rot": [[0, 10], [0.4, -10], [0.8, 10]],
    }, { cara: "alegre", eventos: [[0, "paso"], [0.4, "paso"]] });

    clip("hablar", 0.9, true, {
      "cabeza.rot": [[0, 0], [0.3, 3 * ladeo], [0.6, -2], [0.9, 0]],
      "brazoD.rot": [[0, 4], [0.45, -22], [0.9, 4]],
      "torso.rot": [[0, 0], [0.45, E(1.5)], [0.9, 0]],
      "raiz.sy": [[0, 1], [0.45, 1.012], [0.9, 1]],
    }, { cara: "hablando", habla: true });

    clip("saludar", 1.6, false, {
      "brazoD.rot": [[0, 4, "salida"], [0.25, -150, "rebote"], [0.45, -125], [0.65, -160], [0.85, -125], [1.05, -160], [1.6, 4, "suave"]],
      "cabeza.rot": [[0, 0], [0.3, 6 * ladeo], [1.2, 6 * ladeo], [1.6, 0]],
      "cola.rot": [[0, 0], [0.3, 18], [0.6, -18], [0.9, 18], [1.2, -18], [1.6, 0]],
    }, { cara: "alegre" });

    clip("sorpresa", 0.8, false, {
      "raiz.y": [[0, 0, "salida"], [0.15, E(-22), "entrada"], [0.35, 0]],
      "raiz.sy": [[0, 1], [0.12, 1.08], [0.35, 0.94], [0.5, 1]],
      ...sim("rot", [[0, 4], [0.15, -60, "rebote"], [0.6, -50], [0.8, 4]]),
      "cabeza.rot": [[0, 0], [0.15, -4], [0.8, 0]],
    }, { cara: "sorprendida" });
    return C;
  }
  function escalarTiempo(pistas, k) {
    const out = {};
    for (const [p, keys] of Object.entries(pistas)) out[p] = keys.map(([t, v, c]) => [t * k, v, c]);
    return out;
  }

  // Una pose = {hueso: {rot, x, y, sx, sy}} (desviaciones sobre el reposo del rig) + ik.
  function poseDe(clip, t) {
    const pose = { ik: 0 };
    for (const [pista, keys] of Object.entries(clip.pistas)) {
      if (pista === "ik") { pose.ik = muestrear(keys, t); continue; }
      const [h, prop] = pista.split(".");
      (pose[h] = pose[h] || {})[prop] = muestrear(keys, t);
    }
    return pose;
  }
  const NEUTRO = { rot: 0, x: 0, y: 0, sx: 1, sy: 1 };
  function mezclarPoses(a, b, k) {
    if (k >= 1) return b;
    const out = { ik: mezclar(a.ik || 0, b.ik || 0, k) };
    for (const h of new Set([...Object.keys(a), ...Object.keys(b)])) {
      if (h === "ik") continue;
      const pa = a[h] || {}, pb = b[h] || {}, o = (out[h] = {});
      for (const p of new Set([...Object.keys(pa), ...Object.keys(pb)])) o[p] = mezclar(pa[p] != null ? pa[p] : NEUTRO[p], pb[p] != null ? pb[p] : NEUTRO[p], k);
    }
    return out;
  }

  // ---------------------------------------------------------------- matrices 2D
  // [a, b, c, d, e, f] como Canvas: x' = a x + c y + e, y' = b x + d y + f
  const mult = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
  const local = (x, y, rot, sx, sy) => { const c = Math.cos(rot * RAD), s = Math.sin(rot * RAD); return [c * sx, s * sx, -s * sy, c * sy, x, y]; };
  const aplicar = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
  const anguloDe = (m) => Math.atan2(m[1], m[0]) / RAD;

  // ---------------------------------------------------------------- el paquete
  // Normaliza un manifest (ver docs/paquetes.md) y dice qué niveles y qué animaciones tiene.
  function normalizar(m, base = "") {
    const P = JSON.parse(JSON.stringify(m || {}));
    P.base = base;
    P.formato = P.formato || 1;
    P.alto = P.alto || 380;
    P.apoyo = P.apoyo || [0.5, 0.97];
    P.poses = P.poses || {};
    P.hojas = P.hojas || {};
    P.partes = P.partes || {};
    P.animaciones = P.animaciones || {};
    P.expresiones = P.expresiones || {};
    P.caracter = P.caracter || {};
    const rig = P.rig && Array.isArray(P.rig.huesos) && P.rig.huesos.length ? P.rig : null;
    P.niveles = {
      poses: !!P.poses.reposo,
      hojas: Object.keys(P.hojas).length > 0,
      partes: !!rig && Object.keys(P.partes).length > 0,
      rig: !!rig && Object.keys(P.animaciones).length > 0,
      cara: !!(P.cara && (P.cara.tipo === "procedural" || P.cara.tipo === "capas")),
    };
    P.nivel = P.niveles.rig ? 4 : P.niveles.partes ? 3 : P.niveles.hojas ? 2 : P.niveles.poses ? 1 : 0;
    return P;
  }

  // Cómo hace cada animación del catálogo un paquete: rig (sus fotogramas clave o el catálogo sobre
  // su esqueleto), hoja (spritesheet), pose (una imagen propia + movimiento) o procedural (la imagen
  // de reposo + movimiento). null: no la puede hacer (solo si no tiene ni reposo).
  function estrategia(P, anim) {
    anim = nombre(anim);
    if (P.animaciones[anim] && P.niveles.partes) return "rig";
    if (P.hojas[anim]) return "hoja";
    if (P.niveles.partes) return "rig";
    if (P.poses[anim]) return "pose";
    if (P.niveles.poses) return "procedural";
    if (P.niveles.hojas) return "hoja-alternativa";
    return null;
  }
  function capacidades(P) {
    const anims = {};
    for (const a of new Set([...ANIMACIONES, ...Object.keys(P.animaciones), ...Object.keys(P.hojas)])) anims[a] = estrategia(P, a);
    const exps = {};
    for (const x of Object.keys(EXPRESIONES)) {
      exps[x] = P.cara && P.cara.tipo === "procedural" ? "procedural" : P.cara && P.cara.tipo === "capas" ? (capaBoca(P, x) ? "capas" : "capas-parcial") : P.expresiones[x] ? "pose" : null;
    }
    return { nivel: P.nivel, niveles: P.niveles, animaciones: anims, expresiones: exps };
  }
  const capaBoca = (P, x) => { const c = P.cara.capas || {}, e = EXPRESIONES[x]; return !!(c.boca && c.boca[e.boca] && c.ojos && c.ojos[e.ojos]); };

  // ---------------------------------------------------------------- imágenes compartidas
  // Una caché con cuenta de usos: dos personajes con la misma imagen la cargan una vez, y al
  // liberar el último se suelta (memoria de la mesa al cambiar de juego).
  const CACHE = new Map();
  function resolver(base, ruta) {
    if (/^(data:|blob:|https?:|\/)/.test(ruta)) return ruta;
    const b = base.endsWith("/") || !base ? base : base + "/";
    const partes = (b + ruta).split("/"), out = [];
    for (const p of partes) { if (p === "..") { if (out.length && out[out.length - 1] !== "..") out.pop(); else out.push(p); } else if (p !== ".") out.push(p); }
    return out.join("/");
  }
  function cargarImagen(url) {
    let e = CACHE.get(url);
    if (!e) {
      e = { usos: 0, img: null, promesa: null };
      e.promesa = typeof Image === "undefined" ? Promise.resolve(null) : new Promise((ok) => {
        const im = new Image();
        im.onload = () => (im.decode ? im.decode() : Promise.resolve()).catch(() => {}).then(() => { e.img = im; ok(im); });
        im.onerror = () => ok(null);
        im.src = url;
      });
      CACHE.set(url, e);
    }
    e.usos++;
    return e.promesa;
  }
  function soltarImagen(url) {
    const e = CACHE.get(url);
    if (!e) return;
    if (--e.usos <= 0) { if (e.img) { if (e.img.close) e.img.close(); e.img.src = ""; } CACHE.delete(url); }
  }

  // ---------------------------------------------------------------- el personaje
  class Personaje {
    constructor(paquete, op = {}) {
      this.P = paquete.niveles ? paquete : normalizar(paquete, op.base || "");
      this.x = op.x || 0; this.y = op.y || 0;
      this.escala = op.escala != null ? op.escala : 1;
      this.velocidad = 1;
      this.dir = 1;                                    // 1: mira a la derecha, −1: a la izquierda
      this.imgs = {};                                  // ruta → Image
      this.urls = [];
      this.clips = { ...catalogo(this.P.caracter), ...this._clipsPropios() };
      this.estado = { clip: this.clips.reposo, t: 0, previo: null, tPrevio: 0, mezcla: 1, duracionMezcla: 0.2, op: {} };
      this.objetivo = null; this.mirada = null;
      this.exp = null;                                 // expresión puesta por el juego (o la del clip)
      this.boca = 0; this.hablando = false; this._decirHasta = 0;
      this._parpadeo = 1.5 + Math.random() * 2; this._ojosCerrados = 0;
      this._muelles = {};
      this._oyentes = {};
      this._movimiento = null;
      this.t = 0;
      this._poseImg = { actual: null, previa: null, k: 1 };
      this._ultimaPose = null;
    }

    // Las animaciones propias del paquete (fotogramas clave) con el mismo formato que el catálogo.
    _clipsPropios() {
      const out = {};
      for (const [n, a] of Object.entries(this.P.animaciones)) out[nombre(n)] = { nombre: nombre(n), duracion: a.duracion, bucle: !!a.bucle, pistas: a.pistas || {}, eventos: a.eventos || [], cara: a.cara, mantener: a.mantener, propia: true };
      return out;
    }

    // Carga las imágenes del paquete (las de todos sus niveles).
    precargar() {
      const P = this.P, rutas = new Set();
      for (const r of Object.values(P.poses)) rutas.add(r);
      for (const h of Object.values(P.hojas)) rutas.add(h.imagen);
      for (const p of Object.values(P.partes)) { rutas.add(p.imagen); for (const v of Object.values(p.variantes || {})) rutas.add(v.imagen); }
      if (P.cara && P.cara.tipo === "capas") for (const grupo of Object.values(P.cara.capas || {})) for (const c of Object.values(grupo)) rutas.add(c.imagen);
      return Promise.all([...rutas].filter(Boolean).map((r) => {
        const url = resolver(P.base, r);
        this.urls.push(url);
        return cargarImagen(url).then((im) => { this.imgs[r] = im; });
      })).then(() => this);
    }

    // ------------------------------------------------------------ API
    reproducir(n, op = {}) {
      n = nombre(n);
      let clip = this.clips[n];
      if (!clip || !estrategia(this.P, n)) { const alt = ALTERNATIVA[n]; clip = this.clips[alt] || this.clips.reposo; }
      const e = this.estado;
      if (e.clip === clip && !op.reiniciar) { e.op = { ...e.op, ...op }; return this; }
      e.previo = this._poseActual(); e.mezcla = 0;
      // (si estaba en el aire, la transición dura lo que tardaría en bajar: no cae de golpe)
      const enAire = Math.abs(((e.previo.raiz || {}).y) || 0);
      e.duracionMezcla = op.transicion != null ? op.transicion : Math.max(0.18, enAire / 300);
      e.clip = clip; e.t = 0; e.op = op; e.eventosHechos = new Set();
      return this;
    }
    señalar(x, y) { this.objetivo = { x, y }; return this.reproducir("señalar", { reiniciar: true }); }
    mirar(x, y) { this.mirada = x == null ? null : { x, y }; return this; }
    expresion(n) { this.exp = n ? nombreExp(n) : null; return this; }
    decir(texto, { duracion } = {}) {
      this.texto = texto;
      this._decirHasta = this.t + (duracion != null ? duracion : Math.max(1, String(texto || "").split(/\s+/).length * 0.32));
      this.hablando = true;
      if (this.estado.clip.nombre === "reposo") this.reproducir("hablar");
      return this;
    }
    callar() { this._decirHasta = 0; this.hablando = false; this.texto = null; if (this.estado.clip.nombre === "hablar") this.reproducir("reposo"); return this; }
    moverA(x, y, { vel = 260 } = {}) {
      return new Promise((ok) => { this._movimiento = { x, y, vel, ok }; this.dir = x >= this.x ? 1 : -1; this.reproducir("andar"); });
    }
    soporta(n) { return !!estrategia(this.P, n) && (!!this.clips[nombre(n)] || !!this.P.hojas[nombre(n)]); }
    animaciones() { return capacidades(this.P).animaciones; }
    expresiones() { return capacidades(this.P).expresiones; }
    on(ev, fn) { (this._oyentes[ev] = this._oyentes[ev] || new Set()).add(fn); return () => this._oyentes[ev].delete(fn); }
    _emitir(ev, d) { for (const fn of this._oyentes[ev] || []) fn(d); }
    get animacion() { return this.estado.clip.nombre; }
    liberar() { for (const u of this.urls) soltarImagen(u); this.urls = []; this.imgs = {}; this._oyentes = {}; this.liberado = true; }

    // ------------------------------------------------------------ tiempo
    actualizar(dt) {
      dt *= this.velocidad;
      this._dt = dt;
      this.t += dt;
      const e = this.estado, c = e.clip;
      e.t += dt;
      e.mezcla = Math.min(1, e.mezcla + dt / Math.max(0.001, e.duracionMezcla));
      // eventos del clip (para sonidos: pasos, saltos, aterrizajes)
      for (const [te, ev] of c.eventos || []) {
        const tl = c.bucle ? e.t % c.duracion : e.t;
        const clave = (c.bucle ? Math.floor(e.t / c.duracion) : 0) + ":" + te;
        if (tl >= te && !e.eventosHechos.has(clave)) { e.eventosHechos.add(clave); this._emitir("evento", { nombre: ev, animacion: c.nombre }); }
      }
      if (!c.bucle && e.t >= c.duracion && !e.terminado) {
        if (c.mantener || e.op.mantener) e.t = c.duracion;
        else { e.terminado = true; const sig = e.op.siguiente || "reposo"; this._emitir("fin", { animacion: c.nombre }); this.reproducir(sig); }
      }
      // hablar: hasta que acaba el texto (o lo dice el audio con boca)
      if (this.hablando && this._decirHasta && this.t > this._decirHasta) this.callar();
      // parpadeo natural
      this._parpadeo -= dt;
      if (this._parpadeo <= 0) { this._ojosCerrados = 0.13; this._parpadeo = 2.2 + Math.random() * 3; if (Math.random() < 0.2) this._parpadeo = 0.25; }
      this._ojosCerrados = Math.max(0, this._ojosCerrados - dt);
      // desplazarse andando
      const m = this._movimiento;
      if (m) {
        const dx = m.x - this.x, dy = m.y - this.y, d = Math.hypot(dx, dy), paso = m.vel * dt * this.escala;
        if (d <= paso) { this.x = m.x; this.y = m.y; this._movimiento = null; this.reproducir("reposo"); this._emitir("llega", {}); m.ok(); }
        else { this.x += (dx / d) * paso; this.y += (dy / d) * paso; }
      }
      this._calcular(dt);
    }

    _poseActual() { return this._ultimaPose || poseDe(this.clips.reposo, 0); }

    // La pose de este instante: el clip (mezclado con el anterior), el IK de señalar, la mirada y
    // los muelles de orejas y cola.
    _calcular(dt) {
      const e = this.estado, c = e.clip;
      let tl = e.t;
      if (c.bucle) { const desde = Math.min(c.bucleDesde || 0, c.duracion * 0.9); tl = e.t < c.duracion ? e.t : desde + ((e.t - desde) % (c.duracion - desde)); }
      let pose = poseDe(c, tl);
      if (e.previo && e.mezcla < 1) pose = mezclarPoses(e.previo, pose, CURVAS.suave(e.mezcla));
      this._ultimaPose = pose;
      this.mundo = this._mundo(pose);
      // señalar (IK de un hueso con límites): el brazo del lado del objetivo apunta a él
      if (this.objetivo && Math.abs(pose.ik) > 0.001 && this.P.rig) {
        const lado = (this.objetivo.x - this.x) * this.dir >= 0 ? "brazoD" : "brazoI";
        const b = this.mundo[lado];
        if (b) {
          const obj = this.aRig(this.objetivo.x, this.objetivo.y);
          const [hx, hy] = aplicar(b.m, 0, 0);
          // el brazo cuelga (0° = hacia abajo, +90° en el mundo): ángulo que lo apunta al objetivo
          const deseado = Math.atan2(obj[1] - hy, obj[0] - hx) / RAD - 90;
          const padre = b.padre ? anguloDe(this.mundo[b.padre].m) : 0;
          const def = this._hueso(lado);
          let rot = deseado - padre - (def.rot || 0);
          while (rot > 180) rot -= 360; while (rot < -180) rot += 360;
          if (def.limites) rot = limitar(rot, def.limites[0], def.limites[1]);
          const p = (pose[lado] = { ...(pose[lado] || {}) });
          const k = limitar(pose.ik, -0.2, 1.2);
          const base = p.rot || 0;
          // (k < 0: anticipación, el brazo coge impulso hacia atrás; k > 1: se pasa un poco y vuelve)
          p.rot = k < 0 ? base - k * 40 * (lado === "brazoD" ? 1 : -1) : k <= 1 ? mezclar(base, rot, k) : rot + (rot - base) * (k - 1);
          this.ladoSeñala = lado;
        }
      }
      // mirada: la cabeza se inclina un poco hacia lo que mira (o hacia lo que señala)
      const mira = this.mirada || (c.mira && this.objetivo) || null;
      if (mira && pose) {
        const dx = (mira.x - this.x) * this.dir;
        const h = (pose.cabeza = { ...(pose.cabeza || {}) });
        h.rot = (h.rot || 0) + limitar(dx / 60, -8, 8);
      }
      if (c.miraArriba) this._miraArriba = true; else this._miraArriba = false;
      // muelles (follow-through): orejas y cola siguen al cuerpo con retraso
      for (const def of (this.P.rig && this.P.rig.huesos) || []) {
        if (!def.muelle || !dt) continue;
        const M = (this._muelles[def.id] = this._muelles[def.id] || { a: 0, v: 0, prev: null });
        const pm = this.mundo[def.padre];
        const ang = pm ? anguloDe(pm.m) : 0, py = pm ? pm.m[5] : 0;
        if (M.prev) {
          const empuje = -(ang - M.prev.ang) * (def.muelle.giro || 0.8) - ((py - M.prev.y) / dt) * (def.muelle.salto || 0.02) * dt * 60;
          const k = def.muelle.rigidez || 90, d = def.muelle.amortiguacion || 9;
          M.v += (-k * M.a - d * M.v) * dt + empuje * 8;
          M.a = limitar(M.a + M.v * dt, -(def.muelle.max || 35), def.muelle.max || 35);
        }
        M.prev = { ang, y: py };
        const p = (pose[def.id] = { ...(pose[def.id] || {}) });
        p.rot = (p.rot || 0) + M.a * (def.muelle.signo || 1);
      }
      this.mundo = this._mundo(pose);
      this.pose = pose;
    }

    _hueso(id) { return (this.P.rig && this.P.rig.huesos.find((h) => h.id === id)) || {}; }

    // Las matrices de cada hueso en el espacio del rig (y hacia abajo, apoyo en 0, 0).
    _mundo(pose) {
      const out = {}, rig = this.P.rig;
      const raizP = pose.raiz || {};
      const mRaiz = local(raizP.x || 0, raizP.y || 0, raizP.rot || 0, raizP.sx || 1, raizP.sy || 1);
      out.raiz = { m: mRaiz, padre: null };
      if (!rig) return out;
      for (const h of rig.huesos) {
        if (h.id === "raiz") continue;
        const p = pose[h.id] || {}, padre = out[h.padre || "raiz"] || out.raiz;
        let rot = (h.rot || 0) + (p.rot || 0);
        if (h.limites && !h.libre) rot = limitar(rot, h.limites[0] + (h.rot || 0), h.limites[1] + (h.rot || 0));
        out[h.id] = { m: mult(padre.m, local((h.x || 0) + (p.x || 0), (h.y || 0) + (p.y || 0), rot, (h.sx || 1) * (p.sx || 1), (h.sy || 1) * (p.sy || 1))), padre: h.padre || "raiz" };
      }
      return out;
    }

    // Un punto del mundo del juego al espacio del rig (sin la raíz).
    aRig(x, y) {
      const k = this.escala * this.factor(), dir = this.dir;
      return [((x - this.x) / k) * dir, (y - this.y) / k];
    }
    // Rig → mundo: el alto del paquete (px del mundo) sobre el alto de su rig.
    factor() { return this.P.rig && this.P.rig.alto ? this.P.alto / this.P.rig.alto : 1; }

    // Dónde está la cabeza (para bocadillos) en el mundo.
    cabeza() {
      if (this.mundo && this.mundo.cabeza) { const [x, y] = aplicar(this.mundo.cabeza.m, 0, -60); const k = this.escala * this.factor(); return { x: this.x + x * k * this.dir, y: this.y + y * k }; }
      const salto = this.pose && this.pose.raiz ? this.pose.raiz.y || 0 : 0;
      return { x: this.x, y: this.y + salto * this.escala - this.P.alto * this.escala * 0.75 };
    }

    // La cara de este instante: la del juego, si no la del clip; con parpadeo y boca al hablar.
    caraActual() {
      const c = this.estado.clip;
      let n = this.exp || c.cara || "neutra";
      const base = { ...(EXPRESIONES[n] || EXPRESIONES.neutra) };
      if (this._ojosCerrados > 0 && base.ojos === "abiertos") base.ojos = "cerrados";
      const habla = this.hablando || c.habla;
      const abre = this.boca > 0.05 ? this.boca : habla && this.hablando ? Math.abs(Math.sin(this.t * 13)) * 0.8 : 0;
      if (abre > 0.08) { base.boca = abre > 0.55 ? "abierta" : "o"; base.abre = abre; }
      if (this._miraArriba) base.pupila = [2, -5];
      if (this.mirada || (this.objetivo && c.mira)) {
        const o = this.mirada || this.objetivo, dx = (o.x - this.x) * this.dir;
        base.pupila = [limitar(dx / 120, -4, 4), limitar((o.y - (this.y - this.P.alto * this.escala * 0.8)) / 150, -3, 3)];
      }
      base.nombre = n;
      return base;
    }

    // ------------------------------------------------------------ dibujo
    // Dibuja con la estrategia de la animación actual. op: huesos, articulaciones, sinSombra.
    dibujar(ctx, op = {}) {
      if (this.liberado) return;
      const est = estrategia(this.P, this.estado.clip.nombre);
      ctx.save();
      if (!op.sinSombra) {
        const salto = this.pose && this.pose.raiz ? this.pose.raiz.y || 0 : 0;
        ctx.fillStyle = "rgba(60,40,20,0.18)";
        ctx.beginPath(); ctx.ellipse(this.x, this.y + 2, this.P.alto * this.escala * 0.2 * (1 + salto / 600), this.P.alto * this.escala * 0.04, 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.translate(this.x, this.y);
      ctx.scale(this.escala * this.dir, this.escala);
      if (est === "rig") this._dibujarRig(ctx, op);
      else if (est === "hoja" || est === "hoja-alternativa") this._dibujarHoja(ctx);
      else this._dibujarPose(ctx);
      ctx.restore();
    }

    // Nivel 1: la imagen de la pose (o la de reposo), movida por la raíz y el torso del clip.
    _dibujarPose(ctx) {
      const P = this.P, a = this.estado.clip.nombre, pose = this.pose || {};
      let ruta = P.poses[a] || P.poses[P.expresiones[this.exp]] || P.poses.reposo;
      if (this.hablando && P.poses.hablar && this.boca > 0.35) ruta = P.poses.hablar;
      if (this._ojosCerrados > 0 && P.poses.parpadeo && ruta === P.poses.reposo) ruta = P.poses.parpadeo;
      const s = this._poseImg;
      if (s.actual !== ruta) { s.previa = s.actual; s.actual = ruta; s.k = 0; }
      s.k = Math.min(1, s.k + (this._dt || 1 / 60) * 7);          // (fundido de ~0,15 s, sea cual sea el refresco)
      const r = pose.raiz || {}, t = pose.torso || {};
      ctx.translate(r.x || 0, r.y || 0);
      // (sin pose de hablar, un pequeño estirón con la voz: la boca del audio se ve en el cuerpo)
      const voz = this.hablando && !P.poses.hablar ? this.boca * 0.03 : 0;
      ctx.scale((r.sx || 1) * (1 - voz * 0.4), (r.sy || 1) * (1 + voz));
      ctx.rotate(((t.rot || 0) + (pose.cabeza ? (pose.cabeza.rot || 0) * 0.3 : 0)) * RAD);
      // señalar sin pose propia: un poco más inclinado hacia el objetivo
      if (a === "señalar" && !P.poses.señalar && this.objetivo) ctx.rotate(((this.objetivo.x - this.x) * this.dir >= 0 ? 6 : -6) * RAD * limitar(pose.ik || 0, -0.2, 1.1));
      if (P.voltear) ctx.scale(-1, 1);
      const pinta = (rr, alfa) => {
        const im = this.imgs[rr];
        if (!im || !im.width) return;
        // (cada pose puede tener su alto y su apoyo: altos, apoyos; si no, los del paquete)
        const n = Object.keys(P.poses).find((q) => P.poses[q] === rr);
        const alto = (P.altos && P.altos[n]) || P.alto, k = alto / im.height, w = im.width * k;
        const ap = (P.apoyos && P.apoyos[n]) || P.apoyo;
        ctx.globalAlpha = alfa;
        ctx.drawImage(im, -ap[0] * w, -ap[1] * alto, w, alto);
      };
      if (s.previa && s.k < 1) pinta(s.previa, 1 - s.k);
      pinta(s.actual, s.k < 1 && s.previa ? s.k : 1);
      ctx.globalAlpha = 1;
    }

    // Nivel 2: el fotograma de la hoja de la animación (o, si no tiene, el primero de reposo).
    _dibujarHoja(ctx) {
      const P = this.P, a = this.estado.clip.nombre, h = P.hojas[a] || P.hojas.reposo || Object.values(P.hojas)[0];
      const im = h && this.imgs[h.imagen];
      if (!im) return;
      const n = h.fotogramas.length, fps = h.fps || 24;
      let i = Math.floor(this.estado.t * fps);
      i = h.bucle !== false && this.estado.clip.bucle ? i % n : Math.min(n - 1, i);
      const f = h.fotogramas[i], k = P.alto / (h.alto || f[3]);
      const [ax, ay] = h.ancla || [f[2] / 2, f[3]];
      ctx.drawImage(im, f[0], f[1], f[2], f[3], -ax * k, -ay * k, f[2] * k, f[3] * k);
    }

    // Niveles 3 y 4: cada parte en su hueso, por orden; la cara encima de la cabeza.
    _dibujarRig(ctx, op) {
      const P = this.P, rig = P.rig, k = this.factor();
      ctx.scale(k, k);
      const lista = rig.huesos.filter((h) => h.parte).slice().sort((a, b) => (a.z || 0) - (b.z || 0));
      const cara = P.cara;
      for (const h of lista) {
        const parte = this._variante(P.partes[h.parte], h.id), im = parte && this.imgs[parte.imagen], w = this.mundo[h.id];
        if (!w) continue;
        ctx.save();
        ctx.transform(...w.m);
        // (adjunto: la imagen desplazada, girada o escalada en su hueso, como en OpenBone o Spine)
        if (h.adjunto) { const a = h.adjunto; ctx.translate(a.x || 0, a.y || 0); ctx.rotate((a.rot || 0) * RAD); ctx.scale(a.sx || 1, a.sy || 1); }
        if (h.espejo) ctx.scale(-1, 1);
        if (im && im.width) { const [x0, y0, x1, y1] = parte.caja; ctx.drawImage(im, x0, y0, x1 - x0, y1 - y0); }
        ctx.restore();
        if (cara && cara.hueso === h.id) { ctx.save(); ctx.transform(...w.m); this._dibujarCara(ctx); ctx.restore(); }
      }
      if (op.huesos || op.articulaciones) this._dibujarEsqueleto(ctx, op);
    }

    // La imagen de una parte en este instante: su variante para la animación que suena, si la trae y
    // ha cargado (partes.<p>.variantes: { animación: { imagen, caja } }). La de «señalar», solo en el
    // brazo que señala.
    _variante(parte, hueso) {
      const v = parte && parte.variantes && parte.variantes[this.estado.clip.nombre];
      if (!v || !this.imgs[v.imagen] || !this.imgs[v.imagen].width) return parte;
      if (this.estado.clip.nombre === "señalar" && hueso !== this.ladoSeñala) return parte;
      return { imagen: v.imagen, caja: v.caja || parte.caja };
    }

    _dibujarEsqueleto(ctx, op) {
      const rig = this.P.rig;
      ctx.save();
      ctx.lineWidth = 3 / (this.factor() * this.escala); ctx.lineCap = "round";
      for (const h of rig.huesos) {
        const w = this.mundo[h.id];
        if (!w) continue;
        const [x, y] = aplicar(w.m, 0, 0);
        if (op.huesos && w.padre && this.mundo[w.padre]) {
          const [px, py] = aplicar(this.mundo[w.padre].m, 0, 0);
          ctx.strokeStyle = "rgba(40,140,255,0.85)"; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(x, y); ctx.stroke();
          if (h.largo) { const [ex, ey] = aplicar(w.m, 0, h.largo); ctx.strokeStyle = "rgba(255,120,40,0.85)"; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(ex, ey); ctx.stroke(); }
        }
        if (op.articulaciones) {
          ctx.fillStyle = h.limites ? "#ff3b6b" : "#2bd17a"; ctx.beginPath(); ctx.arc(x, y, 6 / (this.factor() * this.escala), 0, Math.PI * 2); ctx.fill();
        }
      }
      if (this.objetivo && this.estado.clip.nombre === "señalar" && op.huesos) {
        const [ox, oy] = this.aRig(this.objetivo.x, this.objetivo.y);
        ctx.strokeStyle = "rgba(255,0,120,0.6)"; ctx.setLineDash([8, 8]);
        const b = this.mundo[this.ladoSeñala || "brazoD"];
        if (b) { const [hx, hy] = aplicar(b.m, 0, 0); ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(ox, oy); ctx.stroke(); }
      }
      ctx.restore();
    }

    // La cara: por capas (imágenes del paquete) o procedural (ojos, cejas, boca, mejillas).
    _dibujarCara(ctx) {
      const C = this.P.cara, F = this.caraActual();
      if (C.tipo === "capas") {
        const capa = (grupo, n, dx = 0, dy = 0) => {
          const g = (C.capas || {})[grupo] || {}, c = g[n] || g.neutra || g.abiertos;
          const im = c && this.imgs[c.imagen];
          if (!im) return;
          const [x0, y0, x1, y1] = c.caja;
          ctx.drawImage(im, x0 + dx, y0 + dy, x1 - x0, y1 - y0);
        };
        capa("ojos", F.ojos);
        if (F.ojos === "abiertos") capa("pupilas", "neutra", (F.pupila || [0, 0])[0], (F.pupila || [0, 0])[1]);
        capa("cejas", F.nombre, 0, F.cejas || 0);
        capa("boca", F.boca);
        return;
      }
      // procedural (para paquetes de prueba con la cabeza sin cara)
      const O = C.colorOjo || "#2c2220", feliz = F.ojos === "felices", cerrado = F.ojos === "cerrados";
      ctx.lineCap = "round"; ctx.lineJoin = "round";
      ctx.fillStyle = C.mejilla || "#ff9eae"; ctx.globalAlpha = F.mejillas;
      for (const [x, y] of C.mejillas || []) { ctx.beginPath(); ctx.ellipse(x, y, 14, 8, 0, 0, Math.PI * 2); ctx.fill(); }
      ctx.globalAlpha = 1;
      const [px, py] = F.pupila || [0, 0], r = (C.radioOjo || 12) / 13;
      for (const [x, y] of C.ojos) {
        if (feliz || cerrado) {
          ctx.strokeStyle = O; ctx.lineWidth = 5; ctx.beginPath();
          if (feliz) ctx.arc(x, y + 4, 10 * r, Math.PI * 1.1, Math.PI * 1.9); else { ctx.moveTo(x - 10 * r, y); ctx.lineTo(x + 10 * r, y); }
          ctx.stroke(); continue;
        }
        const t = F.tamOjo || 1;
        if (t > 1.1) { ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.ellipse(x, y, 14 * r * t, 16 * r * t, 0, 0, Math.PI * 2); ctx.fill(); }
        ctx.fillStyle = O; ctx.beginPath(); ctx.ellipse(x + px, y + py, 9 * r * t, 12 * r * t, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(x + px + 3, y + py - 4, 3.5 * r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.strokeStyle = O; ctx.lineWidth = 4;
      for (const [x] of C.ojos) {
        const inc = (F.inclinaCejas || 0) * (x < 0 ? 1 : -1) * 0.5, yb = C.cejas + (F.cejas || 0);
        ctx.beginPath(); ctx.moveTo(x - 10, yb + inc); ctx.quadraticCurveTo(x, yb - 6, x + 10, yb - inc); ctx.stroke();
      }
      const [bx, by] = C.boca;
      ctx.lineWidth = 4.5;
      if (F.boca === "neutra") { ctx.beginPath(); ctx.arc(bx, by - 8, 13, Math.PI * 0.25, Math.PI * 0.75); ctx.stroke(); return; }
      if (F.boca === "sonrisa") { ctx.beginPath(); ctx.arc(bx, by - 12, 17, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke(); return; }
      ctx.fillStyle = "#7a2a2e"; ctx.lineWidth = 4;
      ctx.beginPath();
      if (F.boca === "o") ctx.ellipse(bx, by, 8, 6 + (F.abre || 0.5) * 9, 0, 0, Math.PI * 2);
      else { const ab = F.abre || 0.7, w = 15 + ab * 4, hh = 4 + ab * 16; ctx.moveTo(bx - w, by - 4); ctx.quadraticCurveTo(bx, by - 4 + hh * 0.2, bx + w, by - 4); ctx.quadraticCurveTo(bx, by - 4 + hh * 1.6, bx - w, by - 4); }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#ff8f9e"; ctx.beginPath(); ctx.ellipse(bx, by + 6, 7, 4, 0, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Alias en inglés (la API de referencia del encargo).
  const P_ = Personaje.prototype;
  Object.assign(P_, {
    play(n, op) { return this.reproducir(n, op); }, pointAt(x, y) { return this.señalar(x, y); }, lookAt(x, y) { return this.mirar(x, y); },
    setExpression(n) { return this.expresion(n); }, say(t, op) { return this.decir(t, op); }, moveTo(x, y, op) { return this.moverA(x, y, op); },
    setScale(k) { this.escala = k; return this; }, setAnimationSpeed(k) { this.velocidad = k; return this; }, supports(n) { return this.soporta(n); },
    getAvailableAnimations() { return this.animaciones(); }, getAvailableExpressions() { return this.expresiones(); }, dispose() { this.liberar(); },
    update(dt) { this.actualizar(dt); }, draw(ctx, op) { this.dibujar(ctx, op); },
  });

  // Carga un paquete: su manifest (URL o el objeto ya leído) y sus imágenes.
  function cargar(paquete, op = {}) {
    const leer = typeof paquete === "string"
      ? fetch(paquete).then((r) => { if (!r.ok) throw new Error("no se puede leer " + paquete); return r.json(); }).then((m) => [m, op.base || paquete.replace(/[^/]*$/, "")])
      : Promise.resolve([paquete, op.base || ""]);
    return leer.then(([m, base]) => new Personaje(normalizar(m, base), op).precargar());
  }

  // Adaptador del contrato de Circle & Snap (assets/privados/personajes.json): un hueco → manifest.
  function desdeContratoPrivado(def, base = "") {
    return normalizar({ id: def.id, nombre: def.id, alto: def.alto || 380, apoyo: def.apoyo || [0.5, 0.97], voltear: !!def.voltear, poses: def.poses || {}, derechos: def.derechos || { tipo: "autorizado-local" } }, base);
  }

  return {
    Personaje, cargar, normalizar, capacidades, estrategia, catalogo, poseDe, muestrear, mezclarPoses, desdeContratoPrivado,
    ANIMACIONES, ALIAS, EXPRESIONES, ALIAS_EXP, ALTERNATIVA, CURVAS, bezier, nombre, nombreExp, resolver, _cache: CACHE,
  };
});
