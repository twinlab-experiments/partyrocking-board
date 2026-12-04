// MesaPiezas: reconoce y sigue las piezas físicas a partir de los toques de la pantalla.
//
// No toca el DOM: funciona igual en el navegador (window.MesaPiezas) y en Node,
// así que se prueba sin pantalla (test/piezas.js).
//
//   plantilla(tipo)       prepara una pieza del catálogo: lados ordenados y posición de sus patas.
//   reconocer(toques, …)  busca piezas entre unos toques (en mm) de un solo instante.
//   Seguidor              lo usa mesa.js: recibe los toques de cada fotograma (en px) y
//                         devuelve sucesos (pieza puesta/movida/quitada, dedo abajo/movido/arriba…).
//
// Convenciones: coordenadas de pantalla (x a la derecha, y hacia abajo). Los ángulos van
// en grados, de 0 a 360, en el sentido de las agujas del reloj; 0 = el frente de la pieza
// mira hacia arriba de la pantalla.
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica();
  else raiz.MesaPiezas = fabrica();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const TOLERANCIA_MM = 2;   // cuánto puede desviarse cada lado medido del lado de la plantilla
  const LADO_MIN_MM = 15;
  const LADO_MAX_MM = 45;

  // ---------------------------------------------------------------- geometría

  const dist = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
  const centroide = (ps) => ({ x: (ps[0].x + ps[1].x + ps[2].x) / 3, y: (ps[0].y + ps[1].y + ps[2].y) / 3 });
  const area2 = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
  const normalizar = (g) => ((g % 360) + 360) % 360;
  const difAngulo = (a, b) => Math.abs(((a - b + 540) % 360) - 180);

  // Gira un punto θ radianes en el sentido de las agujas del reloj (con y hacia abajo).
  function rotar(p, t) {
    const c = Math.cos(t), s = Math.sin(t);
    return { x: p.x * c - p.y * s, y: p.x * s + p.y * c };
  }

  // ---------------------------------------------------------------- plantillas

  // Prepara una pieza del catálogo. Vértices: A es opuesto al lado corto (el frente),
  // B al mediano y C al largo. Las patas quedan centradas en el origen y con A hacia arriba.
  function plantilla(tipo) {
    const [a, b, c] = [...tipo.lados].sort((x, y) => x - y);
    if (!(a + b > c)) throw new Error(`La pieza ${tipo.id} no forma un triángulo: ${tipo.lados}`);
    const A = { x: 0, y: 0 }, B = { x: c, y: 0 };
    const cx = (b * b + c * c - a * a) / (2 * c);
    const C = { x: cx, y: -Math.sqrt(b * b - cx * cx) };
    const g = centroide([A, B, C]);
    let patas = [A, B, C].map((p) => ({ x: p.x - g.x, y: p.y - g.y }));
    const giroA = Math.atan2(patas[0].x, -patas[0].y); // ángulo de A medido desde "arriba"
    patas = patas.map((p) => rotar(p, -giroA));
    const radio = Math.max(...patas.map((p) => Math.hypot(p.x, p.y)));
    return { ...tipo, lados: [a, b, c], patas, radio, giro: Math.sign(area2(...patas)) };
  }

  // Comprueba las reglas del catálogo (ver catalogo.js). Devuelve la lista de problemas.
  function validarCatalogo(catalogo, tol = TOLERANCIA_MM) {
    const errores = [];
    const ids = new Set();
    const pls = [];
    for (const t of catalogo) {
      if (ids.has(t.id)) errores.push(`id repetido: ${t.id}`);
      ids.add(t.id);
      let pl;
      try { pl = plantilla(t); } catch (e) { errores.push(e.message); continue; }
      const [a, b, c] = pl.lados;
      if (a < LADO_MIN_MM || c > LADO_MAX_MM) errores.push(`${t.id}: los lados deben ir de ${LADO_MIN_MM} a ${LADO_MAX_MM} mm`);
      if (b - a < 3 || c - b < 3) errores.push(`${t.id}: los tres lados deben diferir al menos 3 mm (si no, no se sabe el frente)`);
      pls.push(pl);
    }
    for (let i = 0; i < pls.length; i++) {
      for (let j = i + 1; j < pls.length; j++) {
        const sep = Math.max(...pls[i].lados.map((l, k) => Math.abs(l - pls[j].lados[k])));
        if (sep < 2 * tol) errores.push(`${pls[i].id} y ${pls[j].id} se parecen demasiado (${sep} mm)`);
      }
    }
    return errores;
  }

  // ---------------------------------------------------------------- reconocimiento

  // Calcula dónde está y hacia dónde mira una pieza a partir de sus patas P = [A, B, C]
  // (ya ordenadas como en la plantilla). Ajuste por mínimos cuadrados del giro.
  function colocar(P, pl) {
    const g = centroide(P);
    let sc = 0, sx = 0;
    for (let i = 0; i < 3; i++) {
      const p = pl.patas[i], qx = P[i].x - g.x, qy = P[i].y - g.y;
      sc += p.x * qx + p.y * qy;
      sx += p.x * qy - p.y * qx;
    }
    return { x: g.x, y: g.y, angulo: normalizar((Math.atan2(sx, sc) * 180) / Math.PI) };
  }

  // ¿Son estos tres toques la pieza pl? Devuelve la pieza colocada o null.
  function encajar(tres, pl, tol) {
    const opuesto = [dist(tres[1], tres[2]), dist(tres[0], tres[2]), dist(tres[0], tres[1])];
    const orden = [0, 1, 2].sort((i, j) => opuesto[i] - opuesto[j]);
    const P = orden.map((i) => tres[i]);
    let error = 0;
    for (let k = 0; k < 3; k++) {
      const e = Math.abs(opuesto[orden[k]] - pl.lados[k]);
      if (e > tol) return null;
      error += e;
    }
    // Mismos lados pero al revés: sería la pieza vista en un espejo, que no puede existir.
    if (Math.sign(area2(...P)) !== pl.giro) return null;
    return { tipo: pl.id, ...colocar(P, pl), toques: P.map((t) => t.id), error };
  }

  // Busca piezas entre unos toques [{id, x, y}] en mm. Prueba todos los tríos posibles
  // y se queda con los que mejor encajan sin repetir toques.
  // Devuelve { piezas: [{tipo, x, y, angulo, toques, error}], libres: [ids] }.
  function reconocer(toques, plantillas, tol = TOLERANCIA_MM) {
    const n = toques.length;
    const cand = [];
    if (n >= 3 && plantillas.length) {
      const maxL = Math.max(...plantillas.map((p) => p.lados[2])) + tol;
      const minL = Math.min(...plantillas.map((p) => p.lados[0])) - tol;
      const vale = (p, q) => { const d = dist(p, q); return d >= minL && d <= maxL; };
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          if (!vale(toques[i], toques[j])) continue;
          for (let k = j + 1; k < n; k++) {
            if (!vale(toques[i], toques[k]) || !vale(toques[j], toques[k])) continue;
            for (const pl of plantillas) {
              const m = encajar([toques[i], toques[j], toques[k]], pl, tol);
              if (m) cand.push(m);
            }
          }
        }
      }
    }
    cand.sort((a, b) => a.error - b.error);
    const usados = new Set();
    const piezas = [];
    for (const c of cand) {
      if (c.toques.some((id) => usados.has(id))) continue;
      c.toques.forEach((id) => usados.add(id));
      piezas.push(c);
    }
    return { piezas, libres: toques.filter((t) => !usados.has(t.id)).map((t) => t.id) };
  }

  // ---------------------------------------------------------------- seguimiento en el tiempo
  //
  // Los toques reales son ruidosos: al poner una pieza las patas no llegan a la vez, una
  // pata puede perder contacto un instante y un dedo puede ser la primera pata de una pieza.
  // El Seguidor lo resuelve así:
  //   - una pieza reconocida sigue siendo ella mientras conserve sus tres toques;
  //   - si pierde alguno, queda "perdida" durante `gracia` ms; si vuelve a aparecer cerca
  //     una del mismo tipo, es la misma (mismo uid). Si no, se da por quitada;
  //   - un toque suelto no se anuncia como dedo hasta pasados `esperaDedo` ms (podría ser
  //     una pata). Si después resulta ser una pata, se manda "dedo-cancelado";
  //   - las patas que quedan de una pieza perdida nunca se toman por dedos.
  //
  // actualizar(toques, ahora) recibe TODOS los toques activos en px y devuelve una lista de
  // sucesos { tipo, pieza | dedo }, con tipo: puesta, movida, quitada, dedo-abajo,
  // dedo-movido, dedo-arriba, dedo-cancelado.
  //
  // Piezas de DOS contactos (experimental, op.parejas: un MesaParejas.Parejas de parejas.js): con los
  // toques que no son de una pieza de tres patas. Dan además los sucesos perdida y recuperada, y su
  // pieza lleva puntos: 2, eje, velocidad, parcial y dudoso. Sin op.parejas, todo sigue igual.

  class Seguidor {
    constructor(catalogo, op = {}) {
      this.plantillas = catalogo.map(plantilla);
      this.tipos = new Map(this.plantillas.map((p) => [p.id, p]));
      this.mmPorPx = op.mmPorPx || 25.4 / 96;
      this.tolerancia = op.tolerancia ?? TOLERANCIA_MM;
      this.gracia = op.gracia ?? 250;
      this.esperaDedo = op.esperaDedo ?? 90;
      this.radioReencuentro = op.radioReencuentro ?? 40; // mm
      this.piezas = new Map();   // uid -> {uid, tipo, x, y, angulo (mm), toques, vista, perdida}
      this.sueltos = new Map();  // id de toque -> {id, x, y, desde, dedo}
      this.huerfanos = new Set(); // patas que quedan de piezas perdidas
      this.siguiente = 1;
      this.parejas = op.parejas || null;
    }

    actualizar(toques, ahora) {
      const ev = [];
      const k = this.mmPorPx;
      const mm = toques.map((t) => ({ id: t.id, x: t.x * k, y: t.y * k }));
      const presente = new Map(mm.map((t) => [t.id, t]));
      const ocupados = new Set();

      // 1. Las piezas que conservan sus tres toques siguen siendo ellas.
      for (const p of this.piezas.values()) {
        if (p.perdida) continue;
        if (p.toques.every((id) => presente.has(id))) {
          p.toques.forEach((id) => ocupados.add(id));
          p.vista = ahora;
          this._mover(p, colocar(p.toques.map((id) => presente.get(id)), this.tipos.get(p.tipo)), ev);
        } else {
          p.perdida = true;
          p.toques.forEach((id) => { if (presente.has(id)) this.huerfanos.add(id); });
        }
      }

      // 2. Con los toques que quedan, piezas nuevas (o perdidas que reaparecen).
      const r = reconocer(mm.filter((t) => !ocupados.has(t.id)), this.plantillas, this.tolerancia);
      for (const c of r.piezas) {
        let p = this._perdidaCerca(c);
        if (p) {
          p.perdida = false;
          p.toques = c.toques;
          p.vista = ahora;
          this._mover(p, c, ev);
        } else {
          p = { uid: this.siguiente++, tipo: c.tipo, x: c.x, y: c.y, angulo: c.angulo, toques: c.toques, vista: ahora, perdida: false };
          this.piezas.set(p.uid, p);
          ev.push({ tipo: "puesta", pieza: this._publica(p) });
        }
        for (const id of c.toques) {
          ocupados.add(id);
          this.huerfanos.delete(id);
          const s = this.sueltos.get(id);
          if (s && s.dedo) ev.push({ tipo: "dedo-cancelado", dedo: this._dedo(s) });
          this.sueltos.delete(id);
        }
      }

      // 2b. Piezas de dos contactos, con los toques que quedan (y que no son patas de una perdida).
      if (this.parejas) {
        const r2 = this.parejas.actualizar(mm.filter((t) => !ocupados.has(t.id) && !this.huerfanos.has(t.id)), ahora);
        for (const s of r2.sucesos) {
          const pieza = this._publicaPareja(s.pieza);
          if (s.tipo === "rota") ev.push({ tipo: "quitada", pieza: { ...pieza, rota: true } });
          else ev.push({ tipo: s.tipo, pieza });
        }
        for (const id of r2.usados) {
          ocupados.add(id);
          const s = this.sueltos.get(id);
          if (s && s.dedo) ev.push({ tipo: "dedo-cancelado", dedo: this._dedo(s) });
          this.sueltos.delete(id);
        }
      }

      // 3. Las piezas perdidas demasiado tiempo se dan por quitadas.
      for (const p of [...this.piezas.values()]) {
        if (p.perdida && ahora - p.vista > this.gracia) {
          this.piezas.delete(p.uid);
          ev.push({ tipo: "quitada", pieza: this._publica(p) });
        }
      }

      // 4. Toques sueltos: dedos (con espera).
      for (const t of mm) {
        if (ocupados.has(t.id) || this.huerfanos.has(t.id)) continue;
        let s = this.sueltos.get(t.id);
        if (!s) {
          s = { id: t.id, x: t.x, y: t.y, desde: ahora, dedo: false };
          this.sueltos.set(t.id, s);
        } else if (s.x !== t.x || s.y !== t.y) {
          s.x = t.x; s.y = t.y;
          if (s.dedo) ev.push({ tipo: "dedo-movido", dedo: this._dedo(s) });
        }
        if (!s.dedo && ahora - s.desde >= this.esperaDedo) {
          s.dedo = true;
          ev.push({ tipo: "dedo-abajo", dedo: this._dedo(s) });
        }
      }
      for (const s of [...this.sueltos.values()]) {
        if (presente.has(s.id)) continue;
        // Un toque rápido que se levanta antes de la espera también es un dedo.
        if (!s.dedo) ev.push({ tipo: "dedo-abajo", dedo: this._dedo(s) });
        ev.push({ tipo: "dedo-arriba", dedo: this._dedo(s) });
        this.sueltos.delete(s.id);
      }
      for (const id of [...this.huerfanos]) if (!presente.has(id)) this.huerfanos.delete(id);

      return ev;
    }

    // Lo que hay ahora sobre la mesa (en px). Las piezas perdidas siguen dentro, con perdida: true.
    estado() {
      return {
        piezas: [...this.piezas.values()].map((p) => this._publica(p))
          .concat(this.parejas ? this.parejas.estado().map((p) => this._publicaPareja(p)) : []),
        dedos: [...this.sueltos.values()].filter((s) => s.dedo).map((s) => this._dedo(s)),
      };
    }

    _perdidaCerca(c) {
      let mejor = null, dMejor = this.radioReencuentro;
      for (const p of this.piezas.values()) {
        if (!p.perdida || p.tipo !== c.tipo) continue;
        const d = Math.hypot(p.x - c.x, p.y - c.y);
        if (d <= dMejor) { mejor = p; dMejor = d; }
      }
      return mejor;
    }

    _mover(p, pose, ev) {
      const cambio = Math.hypot(pose.x - p.x, pose.y - p.y) >= 0.3 || difAngulo(pose.angulo, p.angulo) >= 0.5;
      if (!cambio) return;
      p.x = pose.x; p.y = pose.y; p.angulo = pose.angulo;
      ev.push({ tipo: "movida", pieza: this._publica(p) });
    }

    _publica(p) {
      const t = this.tipos.get(p.tipo);
      return {
        uid: p.uid, tipo: p.tipo, nombre: t.nombre, color: t.color,
        x: p.x / this.mmPorPx, y: p.y / this.mmPorPx, angulo: p.angulo,
        xMm: p.x, yMm: p.y, perdida: p.perdida, origen: "fisica",
      };
    }

    // Una pieza de dos contactos (en mm, de parejas.js) con su posición también en px.
    _publicaPareja(p) { return { ...p, x: p.xMm / this.mmPorPx, y: p.yMm / this.mmPorPx, vx: p.vxMm / this.mmPorPx, vy: p.vyMm / this.mmPorPx }; }

    _dedo(s) {
      return { id: s.id, x: s.x / this.mmPorPx, y: s.y / this.mmPorPx };
    }
  }

  return { TOLERANCIA_MM, plantilla, validarCatalogo, reconocer, colocar, rotar, difAngulo, Seguidor };
});
