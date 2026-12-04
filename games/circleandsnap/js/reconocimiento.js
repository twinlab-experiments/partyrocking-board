// Circle & Snap: reconocimiento de los círculos (sin DOM; test/circleandsnap.js lo prueba).
// Usa la geometría común de los trazos (public/lib/geometria.js, MesaGeometria), la de Paper Ball.
//
//   CSReconocimiento.analizar(trazo, candidatos, C)  →  resultado
//     trazo: [{x, y}] en px del mundo, tal como lo dibujó el dedo
//     candidatos: [{uid, forma: {x, y, rx, ry}}]  la silueta de cada objeto (una elipse), en el
//                 sitio donde está AL TERMINAR el trazo
//     C: CSConfig (C.trazo y C.mundo)
//
//   resultado.tipo:
//     "objeto"   {uid}: se ha rodeado un objeto (y solo uno, con bastante precisión)
//     "ambiguo"  {uids}: hay varios dentro y ninguno gana claramente → «circle just one»
//     "grande"   el círculo es enorme para lo que rodea (o para la pantalla) → «a smaller one»
//     "casi"     {uid}: un objeto queda medio dentro → «all the way around it»
//     "vacio"    dentro no hay nada
//     "abierto"  el trazo no se cierra (una línea, una C muy abierta)
//     "garabato" un zigzag o un garabato cerrado sin área
//     "corto"    demasiado corto para ser un círculo (un toque)
//   y, si se ha podido cerrar: poligono (el contorno cerrado), caja {x0, y0, x1, y1}, centro, area.
//
// Tolerante: acepta círculos irregulares, casi cerrados (un hueco de hasta ~40 % de su tamaño) y
// los que se pasan de largo y se cruzan; y un circulito dibujado ENCIMA de un objeto también lo
// elige. No aprueba rodear media pantalla: el objetivo debe ocupar una parte razonable del círculo.
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica(require("../../../public/lib/geometria.js"));
  else raiz.CSReconocimiento = fabrica(raiz.MesaGeometria);
})(typeof self !== "undefined" ? self : this, function (G) {
  "use strict";
  const TAU = Math.PI * 2;

  function caja(ps) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const p of ps) { if (p.x < x0) x0 = p.x; if (p.x > x1) x1 = p.x; if (p.y < y0) y0 = p.y; if (p.y > y1) y1 = p.y; }
    return { x0, y0, x1, y1 };
  }

  function interseccion(a, b, c, d) {
    const r = { x: b.x - a.x, y: b.y - a.y }, s = { x: d.x - c.x, y: d.y - c.y };
    const den = r.x * s.y - r.y * s.x;
    if (Math.abs(den) < 1e-9) return null;
    const t = ((c.x - a.x) * s.y - (c.y - a.y) * s.x) / den, u = ((c.x - a.x) * r.y - (c.y - a.y) * r.x) / den;
    if (t <= 0 || t >= 1 || u <= 0 || u >= 1) return null;
    return { x: a.x + t * r.x, y: a.y + t * r.y };
  }

  // Cuánto gira el trazo alrededor de su centro (en vueltas): una C da ~0,8; un círculo, 1.
  function vueltas(ps) {
    const c = ps.reduce((m, p) => ({ x: m.x + p.x / ps.length, y: m.y + p.y / ps.length }), { x: 0, y: 0 });
    let total = 0;
    for (let i = 1; i < ps.length; i++) {
      let d = Math.atan2(ps[i].y - c.y, ps[i].x - c.x) - Math.atan2(ps[i - 1].y - c.y, ps[i - 1].x - c.x);
      while (d > Math.PI) d -= TAU;
      while (d < -Math.PI) d += TAU;
      total += d;
    }
    return Math.abs(total) / TAU;
  }

  // El contorno cerrado de un trazo, o null si no se cierra:
  //   1) si se cruza consigo mismo (se ha pasado de largo), el lazo hasta el cruce;
  //   2) si no, si el final queda cerca del principio (o ha dado casi la vuelta), uniéndolos.
  function cerrar(ps, T) {
    const b = caja(ps), diag = Math.hypot(b.x1 - b.x0, b.y1 - b.y0);
    // (los primeros puntos sueltos de un cruce muy pegado al principio no forman lazo)
    for (let j = 2; j < ps.length - 1; j++) {
      for (let i = 0; i < j - 1; i++) {
        const x = interseccion(ps[i], ps[i + 1], ps[j], ps[j + 1]);
        if (!x) continue;
        const lazo = [x, ...ps.slice(i + 1, j + 1)];
        if (lazo.length >= 4 && Math.abs(G.area(lazo)) >= T.areaMin) return lazo;
      }
    }
    const hueco = G.dist(ps[0], ps[ps.length - 1]);
    if (hueco <= Math.max(T.cierreMin, T.cierre * diag)) return ps.slice();
    if (vueltas(ps) >= 0.8 && hueco <= 0.65 * diag) return ps.slice();
    return null;
  }

  // Puntos de muestra dentro de una elipse (una rejilla n × n recortada a la elipse).
  function muestras(f, n) {
    const out = [];
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const u = (i + 0.5) / n * 2 - 1, v = (j + 0.5) / n * 2 - 1;
      if (u * u + v * v <= 1) out.push({ x: f.x + u * f.rx, y: f.y + v * f.ry });
    }
    return out;
  }
  const dentroElipse = (p, f) => ((p.x - f.x) / f.rx) ** 2 + ((p.y - f.y) / f.ry) ** 2 <= 1;

  function analizar(crudo, candidatos, C) {
    const T = C.trazo;
    if (!crudo || crudo.length < 3 || G.longitud(crudo) < T.largoMin) return { tipo: "corto" };
    const lazo = cerrar(crudo, T);
    if (!lazo) return { tipo: "abierto" };
    const poligono = G.simplificar(lazo.concat([lazo[0]]), 2).slice(0, -1);
    if (poligono.length < 3) return { tipo: "garabato" };
    const area = Math.abs(G.area(poligono));
    const perimetro = G.longitud(poligono.concat([poligono[0]]));
    const base = { poligono, caja: caja(poligono), centro: G.centroide(poligono), area };
    if (area < T.areaMin) {
      // un circulito encima de un objeto lo elige igual (la intención es clara)
      const sobre = candidatos.find((c) => dentroElipse(base.centro, c.forma));
      return sobre && area >= 1200 ? { ...base, tipo: "objeto", uid: sobre.uid, encima: true } : { ...base, tipo: area < 1200 ? "garabato" : "vacio" };
    }
    if (4 * Math.PI * area / (perimetro * perimetro) < T.redondez) return { ...base, tipo: "garabato" };
    if (area > T.areaMaxFraccion * C.mundo.ancho * C.mundo.alto) return { ...base, tipo: "grande" };

    const medidas = candidatos.map((c) => {
      const ms = muestras(c.forma, T.muestras);
      const dentro = ms.filter((p) => G.dentro(p, poligono)).length;
      const areaObj = Math.PI * c.forma.rx * c.forma.ry;
      return { uid: c.uid, cobertura: ms.length ? dentro / ms.length : 0, precision: Math.min(1, areaObj / area), forma: c.forma };
    });
    const dentro = medidas.filter((m) => m.cobertura >= T.cubre).sort((a, b) => b.cobertura * b.precision - a.cobertura * a.precision);
    if (!dentro.length) {
      const medio = medidas.filter((m) => m.cobertura >= T.roza).sort((a, b) => b.cobertura - a.cobertura)[0];
      if (medio) return { ...base, tipo: "casi", uid: medio.uid };
      // un círculo pequeño trazado sobre el objeto (el objeto es más grande que el círculo)
      const sobre = medidas.find((m) => dentroElipse(base.centro, m.forma) && area <= Math.PI * m.forma.rx * m.forma.ry * 1.2 && area >= 0.15 * Math.PI * m.forma.rx * m.forma.ry);
      if (sobre) return { ...base, tipo: "objeto", uid: sobre.uid, encima: true };
      return { ...base, tipo: "vacio" };
    }
    const [mejor, segundo] = dentro;
    if (segundo && mejor.cobertura * mejor.precision < T.dominio * segundo.cobertura * segundo.precision) return { ...base, tipo: "ambiguo", uids: dentro.map((m) => m.uid) };
    if (mejor.precision < T.precisionMin) return { ...base, tipo: "grande", uid: mejor.uid };
    return { ...base, tipo: "objeto", uid: mejor.uid, cobertura: mejor.cobertura, precision: mejor.precision };
  }

  return { analizar, cerrar, vueltas, caja, muestras };
});
