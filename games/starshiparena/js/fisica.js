// Starship Arena: la geometría de la arena (sin DOM; también en Node). Lo que puede servir a otros
// juegos de piezas que se mueven por la mesa: direcciones con los ángulos de la mesa, choques
// rápidos sin que nada atraviese nada, campos de fuerza y asistencia de puntería. Si otro juego lo
// necesita, se pasa a public/lib (ver «Componentes reutilizables» en el README).
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica();
  else raiz.SAFisica = fabrica();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const RAD = Math.PI / 180;

  const norm = (g) => ((g % 360) + 360) % 360;
  const difAng = (a, b) => { const d = norm(a - b); return d > 180 ? 360 - d : d; };
  // De un ángulo de la mesa (0 = arriba, sentido horario) a un vector unitario, y al revés.
  const dir = (g) => ({ x: Math.sin(g * RAD), y: -Math.cos(g * RAD) });
  const angulo = (dx, dy) => norm(Math.atan2(dx, -dy) / RAD);
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  // ¿El segmento p0 → p1 pasa a menos de r del punto c? (choques rápidos: un disparo que en un paso
  // avanza más que el tamaño del blanco no lo atraviesa sin tocarlo)
  function cruza(p0, p1, c, r) {
    const dx = p1.x - p0.x, dy = p1.y - p0.y, l2 = dx * dx + dy * dy;
    const t = l2 ? Math.max(0, Math.min(1, ((c.x - p0.x) * dx + (c.y - p0.y) * dy) / l2)) : 0;
    return Math.hypot(p0.x + dx * t - c.x, p0.y + dy * t - c.y) <= r;
  }

  // Un campo de fuerza circular (atrae si fuerza > 0, repele si < 0): la aceleración en p, más fuerte
  // cerca del centro y nula fuera del radio.
  function campo(centro, radio, fuerza, p) {
    const dx = centro.x - p.x, dy = centro.y - p.y, d = Math.hypot(dx, dy);
    if (d >= radio || d < 1) return { x: 0, y: 0 };
    const k = (fuerza * (1 - d / radio)) / d;
    return { x: dx * k, y: dy * k };
  }

  // Asistencia de puntería: de los blancos dentro del cono (± cono grados alrededor de `rumbo`) y del
  // alcance, el ángulo hacia el más cercano. Si no hay ninguno, el rumbo tal cual.
  function apuntar(desde, rumbo, blancos, cono, alcance) {
    let mejor = null, dm = alcance;
    for (const b of blancos) {
      const d = dist(desde, b);
      if (d > dm) continue;
      const a = angulo(b.x - desde.x, b.y - desde.y);
      if (difAng(a, rumbo) <= cono) { mejor = a; dm = d; }
    }
    return mejor === null ? rumbo : mejor;
  }

  // Azar con semilla (las partidas se pueden repetir en las pruebas).
  function azar(semilla) {
    let s = semilla >>> 0 || 1;
    const r = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    r.e = (a, b) => a + (b - a) * r();
    r.de = (lista) => lista[Math.floor(r() * lista.length) % lista.length];
    return r;
  }

  return { norm, difAng, dir, angulo, dist, cruza, campo, apuntar, azar };
});
