// Circle & Snap: el arte 2D del juego, descrito como formas (sin DOM).
//
// Cada figura (un objeto, la parte de un animal o de un personaje, un fondo) es una lista de formas
// planas con su contorno: elipses, manchas suaves (curvas que pasan por unos puntos), polígonos,
// rectángulos redondeados, trazos y arcos. La MISMA descripción la pintan:
//   - la fábrica de sprites (tools/fabrica-sprites/, motor 2d): Pillow, con suavizado, a WebP;
//   - el juego, cuando falta el sprite (?sprites=0): pintor.js, en Canvas 2D.
// Así el dibujo por código de respaldo y los sprites son el mismo dibujo.
//
//   CSArte.figura(id, caja, formas, op)   registra una figura (lo hacen arte-*.js)
//     caja = [x0, y0, x1, y1]: lo que ocupa alrededor de su punto de apoyo (0, 0), en px del mundo
//            ("auto": la calcula de sus formas)
//     op.escala: px de sprite por px del mundo (2 para lo que se amplía en las fotos)
//   CSArte.plana(id) → {caja, escala, formas: [{pts, fill, borde, bw, alfa} | {pts, linea, color, ancho, cerrado}]}
//   CSArte.ids()     CSArte.RIGS (partes y articulaciones de animales y personajes)
//
// Formas (constructores en CSArte.f): e(x, y, rx, ry, fill, op) elipse (op.rot en grados) ·
// b(pts, fill, op) mancha suave · p(pts, fill, op) polígono · r(x, y, w, h, radio, fill, op) ·
// l(pts, color, ancho, op) trazo (op.suave, op.cerrado) · a(x, y, r, a0, a1, color, ancho) arco.
// op: borde (color del contorno), bw (su grosor), alfa, difuso (px: sombras suaves), vol (false: sin
// volumen). fill puede ser un color o un degradado: CSArte.lineal(x0, y0, x1, y1, [[0, c], [1, c]]) o
// CSArte.radial(x, y, r, paradas).
//
// ESTILO de dibujo animado (se aplica al aplanar, igual en la fábrica y en el juego):
//   - contornos del tono de cada color (más oscuro), finos, en vez de una línea oscura uniforme;
//   - volumen: cada forma grande con contorno lleva una media luna de sombra abajo a la derecha y
//     un brillo arriba a la izquierda (la luz viene de arriba a la izquierda), sin tocar su silueta;
//   - degradados en cielos, paredes y suelos, y sombras difuminadas (difuso).
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) {
    module.exports = fabrica();
    for (const m of ["./arte-objetos.js", "./arte-animales.js", "./arte-personajes.js", "./arte-fondos.js"]) require(m);
  } else raiz.CSArte = fabrica();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const FIGURAS = new Map();
  const RIGS = {};

  const f = {
    e: (x, y, rx, ry, fill, op = {}) => ({ t: "e", x, y, rx, ry, fill, ...op }),
    c: (x, y, r, fill, op = {}) => ({ t: "e", x, y, rx: r, ry: r, fill, ...op }),
    b: (pts, fill, op = {}) => ({ t: "b", pts, fill, ...op }),
    p: (pts, fill, op = {}) => ({ t: "p", pts, fill, ...op }),
    r: (x, y, w, h, radio, fill, op = {}) => ({ t: "r", x, y, w, h, radio, fill, ...op }),
    l: (pts, color, ancho, op = {}) => ({ t: "l", pts, color, ancho, ...op }),
    a: (x, y, r, a0, a1, color, ancho, op = {}) => ({ t: "a", x, y, r, a0, a1, color, ancho, ...op }),
  };

  const ESTILO = { contorno: 0.42, grosor: 0.72, volumen: true };

  function figura(id, caja, formas, op = {}) {
    if (caja === undefined) return FIGURAS.get(id) || null;
    FIGURAS.set(id, { id, caja, formas, escala: op.escala || 1, notas: op.notas || "", opaca: !!op.opaca, volumen: op.volumen != null ? op.volumen : !op.opaca });
    return FIGURAS.get(id);
  }

  // Curva de Catmull-Rom por los puntos (cerrada o abierta), como lista plana [x, y, x, y…].
  function catmull(pts, cerrado, pasos = 7) {
    const n = pts.length / 2, P = (i) => {
      if (cerrado) i = (i + n) % n; else i = Math.max(0, Math.min(n - 1, i));
      return [pts[i * 2], pts[i * 2 + 1]];
    };
    const out = [];
    const tramos = cerrado ? n : n - 1;
    for (let i = 0; i < tramos; i++) {
      const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
      for (let s = 0; s < pasos; s++) {
        const t = s / pasos, t2 = t * t, t3 = t2 * t;
        for (let k = 0; k < 2; k++) {
          out.push(0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3));
        }
      }
    }
    if (!cerrado) out.push(pts[pts.length - 2], pts[pts.length - 1]);
    return out;
  }

  function elipse(x, y, rx, ry, rot = 0, n = 0) {
    n = n || Math.max(16, Math.min(72, Math.round((rx + ry) / 3)));
    const c = Math.cos((rot * Math.PI) / 180), s = Math.sin((rot * Math.PI) / 180), out = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, px = Math.cos(a) * rx, py = Math.sin(a) * ry;
      out.push(x + px * c - py * s, y + px * s + py * c);
    }
    return out;
  }

  function rectRedondo(x, y, w, h, r) {
    r = Math.max(0, Math.min(r || 0, w / 2, h / 2));
    if (!r) return [x, y, x + w, y, x + w, y + h, x, y + h];
    const out = [], esquinas = [[x + w - r, y + r, -90], [x + w - r, y + h - r, 0], [x + r, y + h - r, 90], [x + r, y + r, 180]];
    for (const [cx, cy, a0] of esquinas) for (let i = 0; i <= 5; i++) {
      const a = ((a0 + i * 18) * Math.PI) / 180;
      out.push(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
    return out;
  }

  const redondo = (v) => Math.round(v * 10) / 10;
  const colorBase = (fill) => (typeof fill === "string" ? fill : fill && fill.paradas ? fill.paradas[Math.floor(fill.paradas.length / 2)][1] : null);
  function aplanarForma(s) {
    const base = { fill: s.fill || null, borde: s.borde || null, bw: s.borde ? s.bw || 4 : 0, alfa: s.alfa == null ? 1 : s.alfa };
    if (s.difuso) base.difuso = s.difuso;
    // contorno del tono de su relleno (más oscuro y más fino): el estilo de dibujo animado
    const cb = colorBase(s.fill);
    if (base.borde && cb && s.contorno !== "propio") { base.borde = tono(cb, -ESTILO.contorno); base.bw = Math.max(1.5, base.bw * ESTILO.grosor); }
    let pts;
    switch (s.t) {
      case "e": pts = elipse(s.x, s.y, s.rx, s.ry, s.rot || 0); break;
      case "b": pts = catmull(s.pts, true); break;
      case "p": pts = s.pts.slice(); break;
      case "r": pts = rectRedondo(s.x, s.y, s.w, s.h, s.radio); break;
      case "l": return { pts: (s.suave ? catmull(s.pts, !!s.cerrado) : s.pts.slice()).map(redondo), linea: true, color: s.color, ancho: s.ancho, cerrado: !!s.cerrado, alfa: base.alfa };
      case "a": {
        const n = Math.max(6, Math.round(Math.abs(s.a1 - s.a0) / 8)), out = [];
        for (let i = 0; i <= n; i++) { const a = ((s.a0 + ((s.a1 - s.a0) * i) / n) * Math.PI) / 180; out.push(s.x + Math.cos(a) * s.r, s.y + Math.sin(a) * s.r); }
        return { pts: out.map(redondo), linea: true, color: s.color, ancho: s.ancho, cerrado: false, alfa: base.alfa };
      }
      default: throw new Error("forma desconocida " + s.t);
    }
    const out = { pts: pts.map(redondo), ...base };
    // volumen: las formas grandes con contorno (cuerpos, cabezas, comida, muebles)
    if (s.vol !== false && base.borde && cb && base.alfa >= 0.99) {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (let i = 0; i < pts.length; i += 2) { x0 = Math.min(x0, pts[i]); x1 = Math.max(x1, pts[i]); y0 = Math.min(y0, pts[i + 1]); y1 = Math.max(y1, pts[i + 1]); }
      const m = Math.min(x1 - x0, y1 - y0);
      if (m > 22 || s.vol === true) out.vol = { d: redondo(Math.max(3, Math.min(18, m * 0.13))), sombra: tono(cb, -0.2), luz: tono(cb, 0.38) };
    }
    return out;
  }
  const lineal = (x0, y0, x1, y1, paradas) => ({ t: "lineal", x0, y0, x1, y1, paradas });
  const radial = (x, y, r, paradas) => ({ t: "radial", x, y, r, paradas });

  const planas = new Map();
  function plana(id) {
    if (planas.has(id)) return planas.get(id);
    const fig = FIGURAS.get(id);
    if (!fig) return null;
    const p = { id, caja: fig.caja, escala: fig.escala, opaca: fig.opaca, notas: fig.notas, formas: fig.formas.filter(Boolean).map((s) => aplanarForma(fig.volumen || s.vol === true ? s : { ...s, vol: false })) };
    // caja "auto": lo que ocupan sus formas (con medio grosor de contorno) y 4 px de margen
    if (p.caja === "auto") {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const s of p.formas) {
        const m = (s.linea ? s.ancho : s.bw) / 2 + 4 + (s.difuso || 0) * 2;
        for (let i = 0; i < s.pts.length; i += 2) {
          x0 = Math.min(x0, s.pts[i] - m); x1 = Math.max(x1, s.pts[i] + m);
          y0 = Math.min(y0, s.pts[i + 1] - m); y1 = Math.max(y1, s.pts[i + 1] + m);
        }
      }
      p.caja = [Math.floor(x0), Math.floor(y0), Math.ceil(x1), Math.ceil(y1)];
    }
    planas.set(id, p);
    return p;
  }

  // Utilidades para el arte: aclarar / oscurecer un color #rrggbb.
  function tono(hex, k) {
    const n = parseInt(hex.slice(1), 16);
    const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)));
    return "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("");
  }
  // Mueve/escala una lista plana de puntos.
  const mover = (pts, dx, dy, k = 1) => pts.map((v, i) => (i % 2 ? v * k + dy : v * k + dx));
  // Refleja una lista de puntos en x.
  const espejo = (pts) => pts.map((v, i) => (i % 2 ? v : -v));

  return { f, figura, plana, ids: () => [...FIGURAS.keys()], RIGS, catmull, elipse, tono, mover, espejo, lineal, radial, ESTILO };
});
