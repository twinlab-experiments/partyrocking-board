// PartyRocking Board: efectos visuales comunes (partículas). Fuego, humo, vapor, ascuas, chispas,
// purpurina, confeti, polvo, gotas, trozos, corazones, virutas, propulsores, estelas y ondas, para
// todos los juegos. Es una pieza propia y sin dependencias, y SIN EFECTOS SECUNDARIOS: no crea lienzos en la
// página, no tiene bucle propio, no escucha toques ni deja nada global (salvo MesaEfectos). El
// juego le dice cuándo avanzar y en qué contexto dibujar, con la transformación que ya tenga (la
// vista girada, el escalado del mundo). Sin DOM: se prueba en Node (test/efectos.js).
//
//   const ef = new MesaEfectos({ max, semilla, nivel, imagen })
//   ef.lanzar("chispas", x, y, { n, color, colores, fuerza, escala, capa })   una ráfaga
//   ef.seguir(clave, "fuego", x, y, op)   llamado en cada fotograma mientras dure (un fuego, un
//                                         humo): emite a su ritmo y se apaga solo si se deja de llamar
//   ef.actualizar(dt)                     dt en segundos
//   ef.dibujar(ctx, capa = "arriba")      cada partícula va en una capa (op.capa): el juego dibuja
//                                         cada capa en su momento (p. ej. el fuego del horno, debajo)
//   ef.vaciar()  ef.cuantas()
//
// Las texturas (una bocanada de humo, una lengua de fuego, un destello, una escama de purpurina…)
// se pintan por código la primera vez que se dibujan, en blanco, y se tiñen del color de cada
// partícula (con caché). Un juego puede poner las suyas: imagen(textura, color) → imagen o null
// (Tiny Chefs usa sus nubes y su destello renderizados).
//
// El nivel de efectos ("todo", "poco", "nada") reduce cuántas partículas salen. Por defecto se lee
// de ?efectos=poco|nada en la dirección o de localStorage «mesa.efectos» (MesaEfectos.nivelGuardado).
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica();
  else raiz.MesaEfectos = fabrica();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const TAU = Math.PI * 2;
  const FACTOR = { todo: 1, poco: 0.4, nada: 0 };

  function azar(semilla) {                       // mulberry32: el mismo efecto con la misma semilla
    let s = semilla >>> 0;
    return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  // ------------------------------------------------------------------ los efectos
  // Cada efecto: (r, x, y, op) → lista de partículas. r() es el azar; r.e(a, b) un número entre a y
  // b. Campos de una partícula (todos opcionales menos x, y):
  //   vx, vy, g (gravedad, px/s²), arrastre (frenado por segundo, 0–1), vida (s), tam → tam1 (radio
  //   al nacer y al morir), giro, vgiro, alfa (opacidad máxima), entra (fracción de la vida en que
  //   aparece), tex (textura) o forma ("rect", "anillo"), color o colores (cambian con la vida),
  //   mezcla ("lighter": suma luz, para el fuego y los brillos), voltea (confeti que da vueltas),
  //   titila (purpurina), mece (amplitud del vaivén lateral, px), estira (gotas y estelas: se
  //   alargan en la dirección en que van).
  const FUEGO = ["#fffbe6", "#ffe27a", "#ffb43a", "#ff7a2a", "#e2431f", "#7a2a12"];
  const DORADOS = ["#ffe27a", "#fff6c8", "#ffd34d", "#ffffff", "#ffc93c", "#f7f2ff"];
  const VIVOS = ["#ff6b6b", "#ffd166", "#6bd66b", "#5ab0ff", "#c38bff", "#ff9ed8"];

  const EFECTOS = {
    // una lengua de fuego que sube, encoge y pasa de blanco a rojo (seguir a un ritmo, o ráfaga)
    fuego(r, x, y, op) {
      const s = op.escala || 1, ancho = op.ancho || 30 * s, out = [];
      for (let i = 0; i < (op.n || 1); i++) {
        // (las de los lados nacen más pequeñas y viven menos: la llama sale en punta)
        const lado = r.e(-0.5, 0.5), centro = 1 - Math.abs(lado) * 1.2;
        out.push({ x: x + lado * ancho, y: y + r.e(-3, 3) * s, vx: -lado * 30 * s + r.e(-8, 8) * s, vy: -r.e(80, 150) * s * (op.fuerza || 1),
          g: -60 * s, arrastre: 0.8, vida: r.e(0.4, 0.8) * (0.6 + 0.4 * centro), tam: r.e(16, 24) * s * (0.55 + 0.45 * centro), tam1: r.e(3, 6) * s, giro: r.e(-0.25, 0.25), vgiro: r.e(-0.8, 0.8),
          alfa: op.alfa || 0.85, entra: 0.1, tex: "llama", colores: op.colores || FUEGO, mezcla: "lighter", mece: 5 * s });
      }
      return out;
    },
    // una llamarada: unas cuantas lenguas de golpe, más grandes (algo que se quema, la grasa en la brasa)
    llamarada(r, x, y, op) {
      return EFECTOS.fuego(r, x, y, { ...op, n: op.n || 14, escala: (op.escala || 1) * 1.4, ancho: op.ancho || 50 * (op.escala || 1), fuerza: 1.3 });
    },
    // ascuas: puntitos brillantes que suben con el calor, oscilando, y se apagan
    ascuas(r, x, y, op) {
      const s = op.escala || 1, ancho = op.ancho || 40 * s, out = [];
      for (let i = 0; i < (op.n || 1); i++) {
        out.push({ x: x + r.e(-0.5, 0.5) * ancho, y, vx: r.e(-25, 25) * s, vy: -r.e(60, 140) * s, g: -20 * s, arrastre: 0.3,
          vida: r.e(0.8, 1.6), tam: r.e(2.6, 4.6) * s, tam1: 0.8 * s, alfa: 1, tex: "suave", colores: op.colores || ["#fff3c4", "#ffb35a", "#ff7a2a", "#c2341a"],
          mezcla: "lighter", mece: r.e(6, 14) * s, titila: 0.4 });
      }
      return out;
    },
    // humo: bocanadas que suben, crecen y se desvanecen (op.color; oscuro para lo quemado)
    humo(r, x, y, op) {
      const s = op.escala || 1, ancho = op.ancho || 30 * s, out = [];
      for (let i = 0; i < (op.n || 1); i++) {
        out.push({ x: x + r.e(-0.5, 0.5) * ancho, y, vx: r.e(-14, 14) * s, vy: -r.e(35, 70) * s * (op.fuerza || 1), g: -6 * s, arrastre: 0.35,
          vida: r.e(1.4, 2.4) * (op.vida || 1), tam: r.e(10, 16) * s, tam1: r.e(30, 46) * s, giro: r.e(0, TAU), vgiro: r.e(-0.6, 0.6),
          alfa: op.alfa || 0.55, entra: 0.15, tex: "humo" + (1 + Math.floor(r() * 3)), color: op.color || "#7a7a7a", mece: 10 * s });
      }
      return out;
    },
    // vapor: como el humo pero blanco, más ligero y que se va antes
    vapor(r, x, y, op) {
      return EFECTOS.humo(r, x, y, { color: "#ffffff", alfa: 0.5, vida: 0.7, fuerza: 1.2, ...op });
    },
    // chispas: destellos de cuatro puntas que salen disparados y giran (algo bien hecho). Con
    // op.brillo suman luz (sobre fondos oscuros: el fuego, la noche)
    chispas(r, x, y, op) {
      const s = op.escala || 1, f = op.fuerza || 1, out = [];
      // (con op.angulo, en un cono de ± op.abre grados hacia ahí: las chispas de un impacto)
      const cono = op.angulo !== undefined ? [((op.angulo - 90) * Math.PI) / 180, ((op.abre || 50) * Math.PI) / 180] : null;
      for (let i = 0; i < (op.n || 10); i++) {
        const a = cono ? cono[0] + r.e(-1, 1) * cono[1] : r.e(0, TAU), v = r.e(60, 210) * f * s;
        out.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (cono ? 0 : 40 * s), g: 120 * s, arrastre: 0.8, vida: r.e(0.55, 1), tam: r.e(6, 11) * s, tam1: 0,
          giro: r.e(0, TAU), vgiro: r.e(-5, 5), alfa: 1, tex: "destello", color: op.color || pick(r, op.colores || ["#ffd34d", "#ffe98a", "#fff4b0"]), mezcla: op.brillo ? "lighter" : undefined });
      }
      return out;
    },
    // estrellitas de cinco puntas que saltan y caen (dibujos, cuentos)
    estrellitas(r, x, y, op) {
      const s = op.escala || 1, f = op.fuerza || 1, out = [];
      for (let i = 0; i < (op.n || 8); i++) {
        const a = -Math.PI / 2 + r.e(-1.2, 1.2), v = r.e(120, 300) * f * s;
        out.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 900 * s, arrastre: 0.2, vida: r.e(0.9, 1.3), tam: r.e(5, 10) * s, tam1: r.e(3, 7) * s,
          giro: r.e(0, TAU), vgiro: r.e(-4, 4), alfa: 1, tex: "estrella", color: op.color || pick(r, op.colores || ["#ffd34d", "#ffffff"]) });
      }
      return out;
    },
    // purpurina: escamas que saltan, flotan y caen despacio brillando (al ganar)
    purpurina(r, x, y, op) {
      const s = op.escala || 1, f = op.fuerza || 1, out = [];
      for (let i = 0; i < (op.n || 80); i++) {
        const a = -Math.PI / 2 + r.e(-1.3, 1.3), v = r.e(150, 520) * f * s;
        out.push({ x: x + r.e(-10, 10) * s, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 260 * s, arrastre: 2.2, vida: r.e(2, 3.4), tam: r.e(3, 6) * s, tam1: r.e(2, 4) * s,
          giro: r.e(0, TAU), vgiro: r.e(-6, 6), alfa: 1, tex: "escama", color: pick(r, op.colores || DORADOS), voltea: r.e(4, 9), titila: 1, mece: r.e(8, 22) * s });
      }
      // y unos destellos grandes entre la purpurina
      for (let i = 0; i < Math.round((op.n || 80) / 8); i++) {
        const a = -Math.PI / 2 + r.e(-1.2, 1.2), v = r.e(100, 360) * f * s;
        out.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 160 * s, arrastre: 2, vida: r.e(0.9, 1.8), tam: r.e(10, 18) * s, tam1: 0,
          giro: r.e(0, TAU), vgiro: r.e(-3, 3), alfa: 1, entra: 0.2, tex: "destello", color: "#fffbe6", mezcla: "lighter" });
      }
      return out;
    },
    // confeti: papelitos de colores que dan vueltas y caen meciéndose (op.papel: con textura de papel)
    confeti(r, x, y, op) {
      const s = op.escala || 1, f = op.fuerza || 1, out = [];
      for (let i = 0; i < (op.n || 60); i++) {
        const a = -Math.PI / 2 + r.e(-1.15, 1.15), v = r.e(300, 760) * f * s;
        const p = { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 700 * s, arrastre: 1.4, vida: r.e(1.8, 2.8), tam: r.e(6, 11) * s,
          giro: r.e(0, TAU), vgiro: r.e(-8, 8), alfa: 1, color: (op.colores || VIVOS)[i % (op.colores || VIVOS).length], voltea: r.e(5, 12), mece: r.e(10, 30) * s };
        if (op.papel) p.tex = "papel" + (1 + Math.floor(r() * 3)); else p.forma = "rect";
        out.push(p);
      }
      return out;
    },
    // polvo: nubecillas que salen hacia los lados y se deshacen (un golpe, algo que se coloca)
    polvo(r, x, y, op) {
      const s = op.escala || 1, f = op.fuerza || 1, out = [];
      for (let i = 0; i < (op.n || 8); i++) {
        const a = r.e(0, TAU), v = r.e(30, 120) * f * s;
        out.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6 - 18 * s, g: -10 * s, arrastre: 3.5, vida: r.e(0.45, 0.9), tam: r.e(4, 7) * s, tam1: r.e(9, 15) * s,
          giro: r.e(0, TAU), vgiro: r.e(-1, 1), alfa: op.alfa || 0.75, tex: "humo" + (1 + Math.floor(r() * 3)), color: op.color || "#ffffff" });
      }
      return out;
    },
    // gotas: salen hacia arriba y caen, alargadas en su dirección
    gotas(r, x, y, op) {
      const s = op.escala || 1, f = op.fuerza || 1, abre = op.abre || 1.1, out = [];
      for (let i = 0; i < (op.n || 8); i++) {
        const a = -Math.PI / 2 + r.e(-abre, abre), v = r.e(120, 260) * f * s;
        out.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 800 * s, vida: r.e(0.45, 0.75), tam: r.e(2.5, 4.5) * s, tam1: r.e(1.5, 3) * s,
          alfa: 0.95, tex: "suave", color: op.color || "#8fd3ff", estira: 0.035 });
      }
      return out;
    },
    // trozos: pedacitos que saltan con peso y giran (cortar, romper)
    trozos(r, x, y, op) {
      const s = op.escala || 1, f = op.fuerza || 1, out = [];
      for (let i = 0; i < (op.n || 8); i++) {
        const a = r.e(0, TAU), v = r.e(80, 240) * f * s;
        out.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120 * s, g: 700 * s, vida: r.e(0.55, 0.9), tam: r.e(3, 6) * s,
          giro: r.e(0, TAU), vgiro: r.e(-10, 10), alfa: 1, forma: op.papel ? undefined : "rect", tex: op.papel ? "papel" + (1 + Math.floor(r() * 3)) : undefined, color: op.color || "#e8c27a", voltea: op.papel ? r.e(6, 12) : 0 });
      }
      return out;
    },
    // virutas de cera o de lápiz: rizos pequeños del color del trazo que caen
    virutas(r, x, y, op) {
      const s = op.escala || 1, out = [];
      for (let i = 0; i < (op.n || 2); i++) {
        const a = r.e(0, TAU), v = r.e(30, 110) * s;
        out.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60 * s, g: 520 * s, arrastre: 0.8, vida: r.e(0.6, 1), tam: r.e(5, 8) * s, tam1: r.e(4, 6) * s,
          giro: r.e(0, TAU), vgiro: r.e(-9, 9), alfa: 1, tex: "viruta", color: op.color || "#e4572e" });
      }
      return out;
    },
    // corazones que suben meciéndose (op.color)
    corazones(r, x, y, op) {
      const s = op.escala || 1, out = [];
      for (let i = 0; i < (op.n || 3); i++) {
        out.push({ x: x + r.e(-30, 30) * s, y, vx: r.e(-15, 15) * s, vy: -r.e(60, 100) * s, vida: 1.4, tam: r.e(12, 17) * s, tam1: r.e(14, 20) * s,
          alfa: 1, entra: 0.12, tex: "corazon", color: op.color || "#ff6b8a", mece: 10 * s });
      }
      return out;
    },
    // propulsor: la llama de un motor que sale hacia `op.angulo` (grados de la mesa: 0 = arriba),
    // abriéndose `op.abre` grados; con su color (op.colores, de dentro a fuera). Es un emisor
    // direccional: con seguir() a cada fotograma, detrás de lo que se mueve.
    propulsor(r, x, y, op) {
      const s = op.escala || 1, a = ((op.angulo === undefined ? 180 : op.angulo) * Math.PI) / 180, abre = ((op.abre || 12) * Math.PI) / 180, out = [];
      for (let i = 0; i < (op.n || 1); i++) {
        const g = a + r.e(-1, 1) * abre, v = r.e(140, 260) * s * (op.fuerza || 1);
        out.push({ x: x + r.e(-2, 2) * s, y: y + r.e(-2, 2) * s, vx: Math.sin(g) * v + (op.vx || 0), vy: -Math.cos(g) * v + (op.vy || 0), arrastre: 2.5, vida: r.e(0.16, 0.32),
          tam: r.e(8, 13) * s, tam1: r.e(1.5, 3) * s, alfa: op.alfa || 0.9, tex: "suave", colores: op.colores || ["#ffffff", "#bff4ff", "#39d6ff", "#1b3f7a"], mezcla: "lighter", estira: 0.004 });
      }
      return out;
    },
    // fragmentos: trazos de luz (neón) que salen disparados y se apagan: explosiones de estilo arcade
    // (op.colores; mezcla aditiva)
    fragmentos(r, x, y, op) {
      const s = op.escala || 1, f = op.fuerza || 1, out = [];
      for (let i = 0; i < (op.n || 14); i++) {
        const a = r.e(0, TAU), v = r.e(160, 460) * f * s;
        out.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, arrastre: 2.6, vida: r.e(0.4, 0.85), tam: r.e(8, 20) * s, tam1: r.e(1, 4) * s,
          alfa: 1, forma: "linea", color: pick(r, op.colores || ["#ffffff", "#39d6ff", "#ff5fd2"]), mezcla: "lighter" });
      }
      return out;
    },
    // estela: un punto suave que se apaga enseguida (el juego lo emite tras algo que va deprisa)
    estela(r, x, y, op) {
      const s = op.escala || 1;
      return [{ x: x + r.e(-2, 2) * s, y: y + r.e(-2, 2) * s, vx: (op.vx || 0) * 0.1, vy: (op.vy || 0) * 0.1, arrastre: 4, vida: op.vida || 0.35,
        tam: (op.tam || 10) * s, tam1: 0.2 * (op.tam || 10) * s, alfa: op.alfa || 0.35, tex: "suave", color: op.color || "#ffffff", mezcla: op.mezcla }];
    },
    // onda: un anillo que se abre (un golpe, un aterrizaje, una llegada)
    onda(r, x, y, op) {
      const s = op.escala || 1;
      return [{ x, y, vida: op.vida || 0.45, tam: (op.tam || 10) * s, tam1: (op.hasta || 60) * s, alfa: op.alfa || 0.7, forma: "anillo", grosor: (op.grosor || 6) * s,
        color: op.color || "#ffffff", aplana: op.aplana || 1 }];
    },
    // destello: un brillo grande que aparece y se va en el sitio (algo que llega, una estrella)
    destello(r, x, y, op) {
      const s = op.escala || 1;
      return [{ x, y, vida: op.vida || 0.6, tam: (op.tam || 26) * s, tam1: 0, giro: r.e(0, 1), vgiro: 2, alfa: 1, entra: 0.25, tex: "destello", color: op.color || "#fffbe6", mezcla: "lighter" },
        { x, y, vida: (op.vida || 0.6) * 0.8, tam: (op.tam || 26) * s * 1.2, tam1: (op.tam || 26) * s * 0.4, alfa: 0.5, entra: 0.2, tex: "suave", color: op.color || "#fff6c8", mezcla: "lighter" }];
    },
  };
  // cuántas partículas por segundo da cada efecto con seguir()
  const RITMO = { propulsor: 60, fuego: 70, ascuas: 6, humo: 4, vapor: 5, estela: 40, polvo: 6, chispas: 4, purpurina: 10 };

  function pick(r, lista) { return lista[Math.floor(r() * lista.length) % lista.length]; }

  // ------------------------------------------------------------------ texturas (por código, en blanco)

  const LADO = { suave: 64, llama: 64, destello: 64, escama: 32, estrella: 48, corazon: 48, viruta: 32, humo1: 96, humo2: 96, humo3: 96, papel1: 32, papel2: 32, papel3: 32 };

  function pintarTextura(nombre, crear) {
    const n = LADO[nombre];
    if (!n || !crear) return null;
    const c = crear(n, n), g = c.getContext("2d"), m = n / 2;
    g.fillStyle = "#fff"; g.strokeStyle = "#fff";
    const radial = (x, y, r0, r1, paradas) => { const gr = g.createRadialGradient(x, y, r0, x, y, r1); for (const [o, a] of paradas) gr.addColorStop(o, `rgba(255,255,255,${a})`); return gr; };
    if (nombre === "suave") { g.fillStyle = radial(m, m, 0, m, [[0, 1], [0.35, 0.75], [1, 0]]); g.fillRect(0, 0, n, n); }
    else if (nombre === "llama") {        // una gota de luz más ancha abajo y en punta arriba
      g.save(); g.translate(m, m * 1.15); g.scale(1, 1.55);
      g.fillStyle = radial(0, 0, 0, m * 0.62, [[0, 1], [0.45, 0.8], [1, 0]]); g.beginPath(); g.arc(0, 0, m * 0.62, 0, TAU); g.fill(); g.restore();
    } else if (nombre === "destello") {   // cuatro puntas finas y un centro brillante
      g.fillStyle = radial(m, m, 0, m * 0.45, [[0, 1], [0.3, 0.6], [1, 0]]); g.fillRect(0, 0, n, n);
      for (const ang of [0, Math.PI / 2]) {
        g.save(); g.translate(m, m); g.rotate(ang);
        g.beginPath(); g.moveTo(-m, 0); g.quadraticCurveTo(0, -m * 0.09, m, 0); g.quadraticCurveTo(0, m * 0.09, -m, 0); g.fillStyle = "rgba(255,255,255,0.95)"; g.fill();
        g.restore();
      }
    } else if (nombre === "escama") {     // un hexágono con una cara clara y otra más apagada
      g.beginPath(); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; g.lineTo(m + Math.cos(a) * m * 0.9, m + Math.sin(a) * m * 0.9); } g.closePath();
      g.fillStyle = "rgba(255,255,255,0.8)"; g.fill();
      g.beginPath(); g.moveTo(m, m); for (let i = 0; i < 3; i++) { const a = (i / 6) * TAU - Math.PI / 3; g.lineTo(m + Math.cos(a) * m * 0.9, m + Math.sin(a) * m * 0.9); } g.closePath();
      g.fillStyle = "#fff"; g.fill();
    } else if (nombre === "estrella") {
      g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? m * 0.42 : m * 0.95; g.lineTo(m + Math.cos(a) * r, m + Math.sin(a) * r); } g.closePath(); g.fill();
    } else if (nombre === "corazon") {
      g.save(); g.translate(m, m * 1.08); g.scale(n / 34, n / 34);
      g.beginPath(); g.moveTo(0, 10); g.bezierCurveTo(-22, -4, -12, -22, 0, -10); g.bezierCurveTo(12, -22, 22, -4, 0, 10); g.fill(); g.restore();
    } else if (nombre === "viruta") {     // un rizo
      g.lineWidth = n * 0.16; g.lineCap = "round"; g.beginPath(); g.arc(m, m, m * 0.55, 0.3, Math.PI * 1.7); g.stroke();
    } else if (nombre.startsWith("humo")) { // una bocanada: bolitas suaves juntas, con algo de hueco
      const r = azar(nombre.charCodeAt(4) * 7919);
      for (let i = 0; i < 9; i++) {
        const a = r() * TAU, d = r() * m * 0.42, rr = m * (0.28 + r() * 0.26);
        const x = m + Math.cos(a) * d, y = m + Math.sin(a) * d;
        g.fillStyle = radial(x, y, 0, rr, [[0, 0.55], [0.6, 0.35], [1, 0]]); g.beginPath(); g.arc(x, y, rr, 0, TAU); g.fill();
      }
    } else if (nombre.startsWith("papel")) { // un recorte de papel irregular, con el borde algo más oscuro
      const r = azar(nombre.charCodeAt(5) * 104729);
      g.beginPath(); for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + r() * 0.6, d = m * (0.62 + r() * 0.3); g.lineTo(m + Math.cos(a) * d, m + Math.sin(a) * d * 0.75); } g.closePath();
      g.fillStyle = "#fff"; g.fill(); g.lineWidth = 1.5; g.strokeStyle = "rgba(200,200,200,1)"; g.stroke();
    }
    return c;
  }

  function lienzoPorDefecto(w, h) {
    if (typeof OffscreenCanvas !== "undefined") return new OffscreenCanvas(w, h);
    if (typeof document !== "undefined") { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
    return null;
  }

  // ------------------------------------------------------------------ colores

  function rgb(c) {
    if (Array.isArray(c)) return c;
    if (c[0] === "#") { const h = c.length === 4 ? c.slice(1).split("").map((x) => x + x).join("") : c.slice(1, 7); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)); }
    const m = c.match(/[\d.]+/g); return m ? m.slice(0, 3).map(Number) : [255, 255, 255];
  }
  // el color de una partícula a esa altura de su vida (los colores se reparten por la vida); se
  // redondea a 6 pasos para que la caché de texturas teñidas no crezca sin fin
  function colorEn(p, u) {
    if (!p.colores) return p.color;
    const k = Math.min(p.colores.length - 1, Math.round(u * 6) / 6 * (p.colores.length - 1));
    const i = Math.floor(k), f = k - i, a = p._rgb[i], b = p._rgb[Math.min(i + 1, p._rgb.length - 1)];
    return `rgb(${Math.round(a[0] + (b[0] - a[0]) * f)},${Math.round(a[1] + (b[1] - a[1]) * f)},${Math.round(a[2] + (b[2] - a[2]) * f)})`;
  }

  // ------------------------------------------------------------------ el sistema

  class MesaEfectos {
    constructor({ max = 700, semilla, nivel, imagen = null, lienzo = lienzoPorDefecto } = {}) {
      this.max = max;
      const r = azar(semilla === undefined ? (Math.random() * 2 ** 32) >>> 0 : semilla);
      r.e = (a, b) => a + (b - a) * r();
      this.r = r;
      this.nivel = nivel || MesaEfectos.nivelGuardado();
      this.imagen = imagen;            // (textura, color) → imagen del juego, o null
      this.lienzo = lienzo;
      this.particulas = [];
      this.emisores = new Map();       // clave → {acum, visto}
      this.t = 0;
      this.texturas = new Map();
      this.tenidas = new Map();
    }

    get factor() { return FACTOR[this.nivel] === undefined ? 1 : FACTOR[this.nivel]; }

    // Una ráfaga del efecto `nombre` en (x, y). Con el nivel «poco», salen menos partículas.
    lanzar(nombre, x, y, op = {}) {
      const ef = EFECTOS[nombre];
      if (!ef || !this.factor) return 0;
      let nuevas = ef(this.r, x, y, op);
      if (this.factor < 1) nuevas = nuevas.filter((p, i) => i === 0 || this.r() < this.factor);
      for (const p of nuevas) this._añadir(p, op.capa);
      return nuevas.length;
    }

    // Un efecto continuo: se llama en cada fotograma mientras dure, con la misma clave, y emite a su
    // ritmo (op.ritmo, partículas por segundo). Si deja de llamarse, se apaga solo.
    seguir(clave, nombre, x, y, op = {}) {
      if (!EFECTOS[nombre] || !this.factor) return;
      let e = this.emisores.get(clave);
      if (!e) { e = { acum: this.r(), ultimo: this.t }; this.emisores.set(clave, e); }
      const dt = Math.min(0.1, Math.max(0, this.t - e.ultimo));
      e.ultimo = this.t; e.visto = this.t;
      e.acum += dt * (op.ritmo || RITMO[nombre] || 10) * this.factor;
      const n = Math.floor(e.acum);
      if (n > 0) { e.acum -= n; const nuevas = EFECTOS[nombre](this.r, x, y, { ...op, n }); for (const p of nuevas) this._añadir(p, op.capa); }
    }

    _añadir(p, capa) {
      if (this.particulas.length >= this.max) this.particulas.splice(0, this.particulas.length - this.max + 1);
      p.edad = 0; p.capa = capa || p.capa || "arriba";
      p.vida = p.vida || 1; p.tam = p.tam || 4; if (p.tam1 === undefined) p.tam1 = p.tam;
      p.vx = p.vx || 0; p.vy = p.vy || 0; p.giro = p.giro || 0;
      p.fase = this.r() * TAU;
      if (p.colores) p._rgb = p.colores.map(rgb);
      this.particulas.push(p);
    }

    actualizar(dt) {
      dt = Math.min(Math.max(dt || 0, 0), 0.1);
      this.t += dt;
      const vivas = [];
      for (const p of this.particulas) {
        p.edad += dt;
        if (p.edad >= p.vida) continue;
        if (p.arrastre) { const k = Math.max(0, 1 - p.arrastre * dt); p.vx *= k; p.vy *= k; }
        p.vy += (p.g || 0) * dt;
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.vgiro) p.giro += p.vgiro * dt;
        vivas.push(p);
      }
      this.particulas = vivas;
      for (const [k, e] of this.emisores) if (this.t - e.visto > 0.25) this.emisores.delete(k);
    }

    vaciar() { this.particulas = []; this.emisores.clear(); }
    cuantas(capa) { return capa ? this.particulas.filter((p) => p.capa === capa).length : this.particulas.length; }

    // ---------------------------------------------------------------- dibujo

    _textura(nombre) {
      if (!this.texturas.has(nombre)) this.texturas.set(nombre, pintarTextura(nombre, this.lienzo));
      return this.texturas.get(nombre);
    }
    _tenida(nombre, color) {
      if (this.imagen) { const img = this.imagen(nombre, color); if (img) return img; }
      const clave = nombre + "|" + color;
      let c = this.tenidas.get(clave);
      if (c === undefined) {
        const base = this._textura(nombre);
        c = null;
        if (base) {
          c = this.lienzo(base.width, base.height);
          const g = c.getContext("2d");
          g.drawImage(base, 0, 0); g.globalCompositeOperation = "source-in"; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height);
        }
        if (this.tenidas.size > 400) this.tenidas.clear();
        this.tenidas.set(clave, c);
      }
      return c;
    }

    dibujar(ctx, capa = "arriba") {
      let mezcla = null;
      ctx.save();
      for (const p of this.particulas) {
        if (p.capa !== capa) continue;
        const u = p.edad / p.vida;
        let a = (p.alfa === undefined ? 1 : p.alfa) * (p.entra && u < p.entra ? u / p.entra : Math.min(1, (1 - u) * 2.2));
        if (p.titila) a *= 1 - p.titila + p.titila * Math.abs(Math.sin(p.fase + p.edad * 9));
        if (a <= 0.01) continue;
        const r = p.tam + (p.tam1 - p.tam) * u;
        if (r <= 0.2) continue;
        const m = p.mezcla || "source-over";
        if (m !== mezcla) { ctx.globalCompositeOperation = m; mezcla = m; }
        ctx.globalAlpha = Math.min(1, a);
        const color = colorEn(p, u);
        const x = p.x + (p.mece ? Math.sin(p.fase + p.edad * 3.2) * p.mece * Math.min(1, u * 3) : 0);
        if (p.forma === "linea") {     // un trazo de luz a lo largo de su velocidad (con su halo)
          const ang = Math.atan2(p.vy, p.vx), dx = Math.cos(ang) * r, dy = Math.sin(ang) * r;
          ctx.strokeStyle = color; ctx.lineCap = "round";
          ctx.lineWidth = Math.max(2, r * 0.45); ctx.globalAlpha = Math.min(1, a * 0.35);
          ctx.beginPath(); ctx.moveTo(x - dx, p.y - dy); ctx.lineTo(x + dx, p.y + dy); ctx.stroke();
          ctx.lineWidth = Math.max(1, r * 0.14); ctx.globalAlpha = Math.min(1, a);
          ctx.beginPath(); ctx.moveTo(x - dx, p.y - dy); ctx.lineTo(x + dx, p.y + dy); ctx.stroke();
          continue;
        }
        if (p.forma === "anillo") {
          ctx.strokeStyle = color; ctx.lineWidth = Math.max(0.5, (p.grosor || 4) * (1 - u));
          ctx.beginPath(); ctx.ellipse(x, p.y, r, r * (p.aplana || 1), 0, 0, TAU); ctx.stroke();
          continue;
        }
        ctx.save();
        ctx.translate(x, p.y);
        if (p.estira) { const v = Math.hypot(p.vx, p.vy); ctx.rotate(Math.atan2(p.vy, p.vx)); ctx.scale(1 + v * p.estira, 1); }
        else if (p.giro) ctx.rotate(p.giro);
        if (p.voltea) ctx.scale(1, Math.cos(p.fase + p.edad * p.voltea));
        if (p.forma === "rect") { ctx.fillStyle = color; ctx.fillRect(-r / 2, -r / 3, r, r * 0.66); }
        else {
          const img = this._tenida(p.tex || "suave", color);
          if (img) ctx.drawImage(img, -r, -r, r * 2, r * 2);
          else { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(0, 0, r * 0.6, 0, TAU); ctx.fill(); }
        }
        ctx.restore();
      }
      ctx.restore();
    }

    // El nivel de efectos guardado para toda la mesa: ?efectos=poco|nada, o localStorage «mesa.efectos».
    static nivelGuardado() {
      if (typeof window === "undefined") return "todo";      // (en Node, sin página)
      try {
        const q = new URLSearchParams(window.location.search).get("efectos");
        if (q) return q === "0" ? "nada" : FACTOR[q] !== undefined ? q : "todo";
        const g = window.localStorage.getItem("mesa.efectos");
        return g && FACTOR[g] !== undefined ? g : "todo";
      } catch (e) { return "todo"; }
    }
  }

  MesaEfectos.EFECTOS = EFECTOS;
  MesaEfectos.RITMO = RITMO;
  MesaEfectos.COLORES = { FUEGO, DORADOS, VIVOS };
  MesaEfectos.azar = azar;
  return MesaEfectos;
});
