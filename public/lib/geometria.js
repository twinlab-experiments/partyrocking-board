// geometria.js: geometría de los trazos dibujados con el dedo (sin DOM, sin motor de físicas).
// Pieza común: nació en Paper Ball Physics (que la usa como PBGeometria) y la usa Circle & Snap
// para reconocer los círculos. Puntos como {x, y}.
//
//   dist · longitud · area (con signo) · centroide · distSegmento · simplificar (Ramer-Douglas-
//   Peucker) · simplificarHasta · esSimple · dentro (punto en polígono) · rotar · rect ·
//   prepararTrazo (trazo crudo → punto | abierto | cerrado, con las tolerancias de cada juego)
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica();
  else raiz.MesaGeometria = raiz.PBGeometria = fabrica();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  function longitud(ps) {
    let l = 0;
    for (let i = 1; i < ps.length; i++) l += dist(ps[i - 1], ps[i]);
    return l;
  }

  // Área con signo (positiva en sentido horario con y hacia abajo).
  function area(ps) {
    let a = 0;
    for (let i = 0, j = ps.length - 1; i < ps.length; j = i++) a += (ps[j].x * ps[i].y - ps[i].x * ps[j].y);
    return a / 2;
  }

  function centroide(ps) {
    const a = area(ps);
    if (Math.abs(a) < 1e-6) {
      const s = ps.reduce((m, p) => ({ x: m.x + p.x, y: m.y + p.y }), { x: 0, y: 0 });
      return { x: s.x / ps.length, y: s.y / ps.length };
    }
    let cx = 0, cy = 0;
    for (let i = 0, j = ps.length - 1; i < ps.length; j = i++) {
      const f = ps[j].x * ps[i].y - ps[i].x * ps[j].y;
      cx += (ps[j].x + ps[i].x) * f;
      cy += (ps[j].y + ps[i].y) * f;
    }
    return { x: cx / (6 * a), y: cy / (6 * a) };
  }

  // Distancia de p al segmento ab.
  function distSegmento(p, a, b) {
    const dx = b.x - a.x, dy = b.y - a.y;
    const l2 = dx * dx + dy * dy;
    if (l2 === 0) return dist(p, a);
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2));
    return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
  }

  // Ramer-Douglas-Peucker: quita los puntos que no cambian la forma más de `eps`.
  function simplificar(ps, eps) {
    if (ps.length < 3) return ps.slice();
    let max = 0, idx = 0;
    const a = ps[0], b = ps[ps.length - 1];
    for (let i = 1; i < ps.length - 1; i++) {
      const d = distSegmento(ps[i], a, b);
      if (d > max) { max = d; idx = i; }
    }
    if (max <= eps) return [a, b];
    const izq = simplificar(ps.slice(0, idx + 1), eps);
    return izq.slice(0, -1).concat(simplificar(ps.slice(idx), eps));
  }

  // Simplifica cada vez más hasta que quedan como mucho `max` puntos.
  function simplificarHasta(ps, eps, max) {
    let r = simplificar(ps, eps);
    while (r.length > max) { eps *= 1.5; r = simplificar(ps, eps); }
    return r;
  }

  function cruzan(a, b, c, d) {
    const o = (p, q, r) => Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x));
    return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
  }

  // ¿El polígono (cerrado implícitamente) no se corta a sí mismo?
  function esSimple(ps) {
    const n = ps.length;
    for (let i = 0; i < n; i++) {
      const a = ps[i], b = ps[(i + 1) % n];
      for (let j = i + 2; j < n; j++) {
        if (i === 0 && j === n - 1) continue; // lados contiguos
        if (cruzan(a, b, ps[j], ps[(j + 1) % n])) return false;
      }
    }
    return true;
  }

  function dentro(p, ps) {
    let c = false;
    for (let i = 0, j = ps.length - 1; i < ps.length; j = i++) {
      if ((ps[i].y > p.y) !== (ps[j].y > p.y) &&
          p.x < ((ps[j].x - ps[i].x) * (p.y - ps[i].y)) / (ps[j].y - ps[i].y) + ps[i].x) c = !c;
    }
    return c;
  }

  function rotar(p, ang, centro = { x: 0, y: 0 }) {
    const c = Math.cos(ang), s = Math.sin(ang);
    const x = p.x - centro.x, y = p.y - centro.y;
    return { x: centro.x + x * c - y * s, y: centro.y + x * s + y * c };
  }

  // Rectángulo como polígono: centro (x, y), tamaño w × h, girado `ang` radianes.
  function rect(x, y, w, h, ang = 0) {
    return [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]]
      .map(([px, py]) => rotar({ x: x + px, y: y + py }, ang, { x, y }));
  }

  // Convierte un trazo crudo en la forma que se materializa:
  //   { tipo: "punto", centro } | { tipo: "abierto", puntos } | { tipo: "cerrado", puntos }
  // o null si no hay nada que dibujar.
  function prepararTrazo(crudo, op) {
    if (!crudo || !crudo.length) return null;
    const largo = longitud(crudo);
    if (largo < op.largoMin) return { tipo: "punto", centro: crudo[crudo.length - 1] };
    const cerca = dist(crudo[0], crudo[crudo.length - 1]) <= op.cierreDist;
    if (cerca && !op.bloqueado && largo > op.cierreDist * 3) {
      let ps = simplificarHasta(crudo.concat([crudo[0]]), op.simplificar, op.maxPuntos + 1).slice(0, -1);
      if (ps.length >= 3 && Math.abs(area(ps)) >= op.areaCerradaMin && esSimple(ps)) return { tipo: "cerrado", puntos: ps };
    }
    const ps = simplificarHasta(crudo, op.simplificar, op.maxPuntos);
    if (ps.length < 2 || longitud(ps) < op.largoMin) return { tipo: "punto", centro: crudo[crudo.length - 1] };
    return { tipo: "abierto", puntos: ps };
  }

  return { dist, longitud, area, centroide, distSegmento, simplificar, simplificarHasta, esSimple, dentro, rotar, rect, prepararTrazo };
});
