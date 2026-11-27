// Paper Ball Physics: motor de físicas (Physics Engine).
//
// Envuelve Matter.js y no sabe nada de pantallas ni de dibujo: funciona igual en el
// navegador (window.PBFisica) y en Node (test/paperball.js).
//
//   cargar(nivel)                monta el escenario, los objetos, la papelera y la bola
//   crearDibujo(forma, color)    convierte un trazo en un cuerpo DINÁMICO que conserva su forma
//   paso()                       avanza un paso fijo de 1/60 s (en subpasos)
//   bloqueado(a, b) / ocupado(p) para que el dibujo no atraviese nada
//   clavar(cuerpo, p) / desclavar(ch)   chinchetas: fijan un punto de un dibujo al papel
//   dibujoEn(p) / chinchetaEn(p) qué hay bajo un toque
//   on("impacto" | "quitado" | "desclavado" | "muelle" | "boton", fn)  sucesos para el sonido y los efectos
//
// Los elementos especiales (trampolines, cintas, ventiladores, botones y compuertas) están en
// elementos.js; la papelera puede moverse de lado a lado (nivel.papelera.mueve).
//
// Cada cuerpo lleva en body.plugin.pb lo que necesita el renderizador: tipo ("solido",
// "papelera", "objeto", "dibujo", "bola"), forma y puntos LOCALES (relativos a su posición
// con ángulo 0), así lo que se ve coincide siempre con lo que choca.
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) {
    module.exports = fabrica(require("../vendor/matter.min.js"), require("../vendor/decomp.min.js"),
      require("./config.js"), require("./geometria.js"), require("./elementos.js"));
  } else {
    raiz.PBFisica = fabrica(raiz.Matter, raiz.decomp, raiz.PBConfig, raiz.PBGeometria, raiz.PBElementos);
  }
})(typeof self !== "undefined" ? self : this, function (Matter, decomp, C, G, E) {
  "use strict";
  const { Engine, Composite, Bodies, Body, Query, Events, Constraint } = Matter;

  // ---------------------------------------------------------------- construcción de cuerpos

  // Divide un polígono simple (quizá cóncavo) en piezas convexas. null si no se puede.
  function piezasConvexas(puntos) {
    const poly = puntos.map((p) => [p.x, p.y]);
    decomp.makeCCW(poly);
    decomp.removeCollinearPoints(poly, 0.01);
    decomp.removeDuplicatePoints(poly, 0.5);
    if (poly.length < 3 || !decomp.isSimple(poly)) return null;
    let partes;
    try { partes = decomp.quickDecomp(poly); } catch { return null; }
    if (!partes || !partes.length) return null;
    const out = partes.map((pp) => pp.map(([x, y]) => ({ x, y }))).filter((pp) => pp.length >= 3 && Math.abs(G.area(pp)) > 3);
    return out.length ? out : null;
  }

  // Un cuerpo (estático o no) con la forma exacta de un polígono: piezas convexas
  // colocadas en su sitio y unidas en un cuerpo compuesto.
  function cuerpoPoligono(puntos, op) {
    const piezas = piezasConvexas(puntos);
    if (!piezas) return null;
    const partes = piezas.map((pz) => {
      const c = G.centroide(pz);
      return Bodies.fromVertices(c.x, c.y, [pz], { ...op });
    });
    return compuesto(partes, op);
  }

  // Un trazo abierto con grosor: un rectángulo por tramo y un círculo en cada junta.
  function cuerpoTrazo(puntos, grosor, op) {
    const partes = [];
    for (let i = 0; i < puntos.length - 1; i++) {
      const a = puntos[i], b = puntos[i + 1];
      const l = G.dist(a, b);
      if (l < 0.5) continue;
      partes.push(Bodies.rectangle((a.x + b.x) / 2, (a.y + b.y) / 2, l, grosor, { ...op, angle: Math.atan2(b.y - a.y, b.x - a.x) }));
    }
    for (let i = 0; i < puntos.length; i++) {
      // En las juntas casi rectas no hace falta círculo (menos piezas, más estable).
      if (i > 0 && i < puntos.length - 1) {
        const a = puntos[i - 1], p = puntos[i], b = puntos[i + 1];
        const giro = Math.abs(Math.atan2(b.y - p.y, b.x - p.x) - Math.atan2(p.y - a.y, p.x - a.x));
        if (Math.min(giro, 2 * Math.PI - giro) < 0.25) continue;
      }
      partes.push(Bodies.circle(puntos[i].x, puntos[i].y, grosor / 2, { ...op }, 10));
    }
    return partes.length ? compuesto(partes, op) : null;
  }

  function compuesto(partes, op) {
    if (partes.length === 1) return partes[0];
    return Body.create({ ...op, parts: partes });
  }

  // Guarda la forma en coordenadas locales (el cuerpo se acaba de crear con ángulo 0).
  function etiquetar(cuerpo, datos) {
    const o = cuerpo.position;
    const local = (ps) => ps.map((p) => ({ x: p.x - o.x, y: p.y - o.y }));
    cuerpo.plugin.pb = { ...datos, puntos: datos.puntos ? local(datos.puntos) : undefined, centro: datos.centro ? local([datos.centro])[0] : undefined };
    return cuerpo;
  }

  // Polígono de un segmento con grosor (para las paredes de la papelera).
  function segmentoGrueso(a, b, g) {
    const l = G.dist(a, b), nx = (-(b.y - a.y) / l) * (g / 2), ny = ((b.x - a.x) / l) * (g / 2);
    return [{ x: a.x + nx, y: a.y + ny }, { x: b.x + nx, y: b.y + ny }, { x: b.x - nx, y: b.y - ny }, { x: a.x - nx, y: a.y - ny }];
  }

  // ---------------------------------------------------------------- el mundo

  class Fisica {
    constructor(config = C) {
      this.C = config;
      this.engine = Engine.create({
        positionIterations: config.fisica.iteracionesPosicion,
        velocityIterations: config.fisica.iteracionesVelocidad,
        enableSleeping: false,
      });
      this.engine.gravity.y = config.fisica.gravedad;
      this.oyentes = {};
      this.siguienteId = 1;
      this._vaciar();
      Events.on(this.engine, "collisionStart", (e) => { this._impactos(e); this._contactos(e); });
      Events.on(this.engine, "collisionActive", (e) => this._contactos(e));
    }

    on(evento, fn) { (this.oyentes[evento] = this.oyentes[evento] || []).push(fn); }
    _emitir(evento, dato) { for (const fn of this.oyentes[evento] || []) fn(dato); }

    _vaciar() {
      Composite.clear(this.engine.world, false);
      this.solidos = [];
      this.papelera = null;   // {partes, x, y, interior}
      this.objetos = [];
      this.dibujos = [];
      this.chinchetas = [];   // {cuerpo, restriccion, x, y}: (x, y) es el punto fijo del papel
      this.elementos = [];    // ver elementos.js
      this.bola = null;
      this.inicioBola = null;
      this.tiempo = 0;
      this.reloj = 0;         // reloj de la papelera móvil: también corre con el mundo parado
    }

    cargar(nivel) {
      this._vaciar();
      Engine.clear(this.engine);
      const C = this.C;

      for (const s of nivel.solidos || []) {
        const cuerpo = cuerpoPoligono(s.puntos, { isStatic: true, friction: C.solido.friccion, restitution: C.solido.rebote, label: "solido" });
        if (!cuerpo) throw new Error(`Nivel ${nivel.id}: un sólido no es un polígono simple`);
        etiquetar(cuerpo, { tipo: "solido", forma: "poligono", puntos: s.puntos, color: s.color, estilo: s.estilo });
        this.solidos.push(cuerpo);
      }

      this.elementos = E.crear(this, nivel.elementos);
      this._montarPapelera(nivel.papelera);

      for (const o of nivel.objetos || []) {
        const op = { density: o.densidad || C.objeto.densidad, friction: C.objeto.friccion, restitution: C.objeto.rebote, label: "objeto" };
        let cuerpo;
        if (o.forma === "circulo") {
          cuerpo = Bodies.circle(o.x, o.y, o.r, op, 24);
          etiquetar(cuerpo, { tipo: "objeto", forma: "circulo", radio: o.r, centro: { x: o.x, y: o.y }, color: o.color });
        } else {
          cuerpo = cuerpoPoligono(o.puntos, op);
          if (!cuerpo) throw new Error(`Nivel ${nivel.id}: un objeto no es un polígono simple`);
          etiquetar(cuerpo, { tipo: "objeto", forma: "poligono", puntos: o.puntos, color: o.color });
        }
        this.objetos.push(cuerpo);
        Composite.add(this.engine.world, cuerpo);
        if (o.pivote) {
          const p = o.pivote;
          const eje = Constraint.create({ pointA: { x: p.x, y: p.y }, bodyB: cuerpo, pointB: { x: p.x - cuerpo.position.x, y: p.y - cuerpo.position.y }, stiffness: 1, length: 0 });
          cuerpo.plugin.pb.pivote = { x: p.x - cuerpo.position.x, y: p.y - cuerpo.position.y };
          Composite.add(this.engine.world, eje);
        }
      }

      const b = C.bola;
      this.inicioBola = { x: nivel.bola.x, y: nivel.bola.y };
      this.bola = Bodies.circle(nivel.bola.x, nivel.bola.y, b.radio, {
        density: b.densidad, friction: b.friccion, frictionStatic: b.friccionEstatica,
        frictionAir: b.friccionAire, restitution: b.rebote, label: "bola",
      }, 28);
      Body.setInertia(this.bola, b.inercia * this.bola.mass * b.radio * b.radio);
      this.bola.plugin.pb = { tipo: "bola", radio: b.radio };

      Composite.add(this.engine.world, [...this.solidos, ...this.elementos.flatMap((e) => e.cuerpos), ...this.papelera.partes, this.bola]);
    }

    _montarPapelera(p) {
      const { ancho: w, alto: h, abertura: ab, grosor: g } = this.C.papelera;
      const x = p.x, y = p.y; // centro de la base
      const izqA = { x: x - w / 2, y: y - g / 2 }, izqB = { x: x - w / 2 - ab, y: y - h };
      const derA = { x: x + w / 2, y: y - g / 2 }, derB = { x: x + w / 2 + ab, y: y - h };
      const op = { isStatic: true, friction: 0.5, restitution: 0.05, label: "papelera" };
      const partes = [
        Bodies.fromVertices(...centroYPuntos(segmentoGrueso(izqA, izqB, g)), op),
        Bodies.fromVertices(...centroYPuntos(segmentoGrueso(derA, derB, g)), op),
        Bodies.rectangle(x, y - g / 2, w + g, g, op),
      ];
      for (const pt of partes) pt.plugin.pb = { tipo: "papelera" };
      const r = this.C.bola.radio;
      // Dentro = por debajo del borde, con al menos media bola metida.
      const interior = [
        { x: x - w / 2 + g / 2, y: y - g }, { x: x + w / 2 - g / 2, y: y - g },
        { x: x + w / 2 + ab - g / 2, y: y - h + r * 0.6 }, { x: x - w / 2 - ab + g / 2, y: y - h + r * 0.6 },
      ];
      this.papelera = { partes, x, y, x0: x, mueve: p.mueve || null, ancho: w, alto: h, abertura: ab, grosor: g, interior };
    }

    // Papelera que va y viene: x(t) = x0 + dx · (1 − cos(2πt / periodo)) / 2. Su reloj sigue
    // aunque el mundo esté parado, así el jugador puede elegir cuándo pulsar ▶.
    avanzarPapelera(segundos) {
      if (!this.papelera || !this.papelera.mueve) return;
      this.reloj += segundos;
      this._moverPapelera();
    }

    _moverPapelera() {
      const p = this.papelera;
      if (!p || !p.mueve) return;
      const x = p.x0 + (p.mueve.dx * (1 - Math.cos((2 * Math.PI * this.reloj) / p.mueve.periodo))) / 2;
      const dx = x - p.x;
      if (Math.abs(dx) < 1e-6) return;
      for (const parte of p.partes) Body.setPosition(parte, { x: parte.position.x + dx, y: parte.position.y }, true);
      for (const q of p.interior) q.x += dx;
      p.x = x;
    }

    // Convierte un trazo preparado (ver PBGeometria.prepararTrazo) en un cuerpo dinámico.
    crearDibujo(forma, color) {
      const D = this.C.dibujo;
      const op = { density: D.densidad, friction: D.friccion, frictionAir: D.friccionAire, restitution: D.rebote, label: "dibujo" };
      let cuerpo = null, tipoForma = forma.tipo;
      if (forma.tipo === "punto") {
        cuerpo = Bodies.circle(forma.centro.x, forma.centro.y, D.radioPunto, op, 16);
      } else if (forma.tipo === "cerrado") {
        cuerpo = cuerpoPoligono(forma.puntos, op);
        // Si no se puede rellenar, se queda como contorno (trazo abierto que vuelve al principio).
        if (!cuerpo) { tipoForma = "abierto"; forma = { tipo: "abierto", puntos: forma.puntos.concat([forma.puntos[0]]) }; }
      }
      if (!cuerpo && tipoForma === "abierto") cuerpo = cuerpoTrazo(forma.puntos, D.grosor, op);
      if (!cuerpo) return null;
      Body.setInertia(cuerpo, (cuerpo.inertia / 4) * D.inercia); // Matter la cuadruplica por defecto
      etiquetar(cuerpo, {
        tipo: "dibujo", forma: tipoForma, color, id: this.siguienteId++, grosor: D.grosor,
        puntos: forma.puntos, centro: forma.centro, radio: tipoForma === "punto" ? D.radioPunto : undefined, nacido: this.tiempo,
      });
      Composite.add(this.engine.world, cuerpo);
      this.dibujos.push(cuerpo);
      while (this.dibujos.length > D.maxDibujos) this.quitarDibujo(this.dibujos[0], "limite");
      return cuerpo;
    }

    quitarDibujo(cuerpo, motivo = "quitado") {
      const i = this.dibujos.indexOf(cuerpo);
      if (i === -1) return false;
      for (const ch of this.chinchetas.filter((c) => c.cuerpo === cuerpo)) this.desclavar(ch);
      this.dibujos.splice(i, 1);
      Composite.remove(this.engine.world, cuerpo);
      this._emitir("quitado", { cuerpo, motivo });
      return true;
    }

    // ---------------------------------------------------------------- chinchetas
    //
    // Una chincheta une un punto del dibujo a un punto fijo del papel: con una, el dibujo
    // gira alrededor de ella (balancines, ruedas, compuertas); con dos, se queda quieto.

    clavar(cuerpo, p) {
      const restriccion = Constraint.create({
        pointA: { x: p.x, y: p.y }, bodyB: cuerpo,
        pointB: { x: p.x - cuerpo.position.x, y: p.y - cuerpo.position.y },
        stiffness: 1, length: 0,
      });
      Composite.add(this.engine.world, restriccion);
      const ch = { cuerpo, restriccion, x: p.x, y: p.y };
      this.chinchetas.push(ch);
      return ch;
    }

    desclavar(ch) {
      const i = this.chinchetas.indexOf(ch);
      if (i === -1) return false;
      this.chinchetas.splice(i, 1);
      Composite.remove(this.engine.world, ch.restriccion);
      this._emitir("desclavado", { ch });
      return true;
    }

    chinchetaEn(p, radio = 26) {
      let mejor = null, d = radio;
      for (const ch of this.chinchetas) {
        const dd = Math.hypot(ch.x - p.x, ch.y - p.y);
        if (dd <= d) { mejor = ch; d = dd; }
      }
      return mejor;
    }

    dibujoEn(p) { return Query.point(this.dibujos, p)[0] || null; }

    // ---------------------------------------------------------------- simulación

    paso() {
      const F = this.C.fisica;
      const dt = F.paso / F.subpasos;
      for (let i = 0; i < F.subpasos; i++) {
        for (const el of this.elementos) if (el.antes) el.antes();
        Engine.update(this.engine, dt);
        for (const el of this.elementos) if (el.despues) el.despues(F.subpasos);
        this.tiempo += F.paso / 1000 / F.subpasos;
        this.reloj += F.paso / 1000 / F.subpasos;
        this._moverPapelera();
        this._limitarVelocidades();
      }
      this._limpiarFuera();
    }

    _limitarVelocidades() {
      // Rozamiento en el eje de las chinchetas: lo clavado gira, pero no se balancea para siempre.
      const freno = 1 - this.C.dibujo.friccionChincheta / this.C.fisica.subpasos;
      for (const ch of this.chinchetas) Body.setAngularVelocity(ch.cuerpo, Body.getAngularVelocity(ch.cuerpo) * freno);
      const max = this.C.fisica.velocidadMax;
      for (const b of this.dinamicos()) {
        const v = Body.getVelocity(b);
        const s = Math.hypot(v.x, v.y);
        if (s > max) Body.setVelocity(b, { x: (v.x / s) * max, y: (v.y / s) * max });
      }
    }

    fuera(b) {
      const { ancho, alto, margenFuera: m } = this.C.mundo;
      return b.position.y > alto + m || b.position.x < -m || b.position.x > ancho + m;
    }

    _limpiarFuera() {
      for (const d of [...this.dibujos]) if (this.fuera(d)) this.quitarDibujo(d, "fuera");
      for (const o of [...this.objetos]) {
        if (!this.fuera(o)) continue;
        Composite.remove(this.engine.world, o);
        this.objetos.splice(this.objetos.indexOf(o), 1);
      }
    }

    // Lo que toca un elemento (trampolín, cinta…) se lo apunta, y el elemento actúa tras el subpaso.
    _contactos(e) {
      for (const par of e.pairs) {
        const A = par.bodyA.parent, B = par.bodyB.parent;
        const ea = A.plugin.pb && A.plugin.pb.elemento, eb = B.plugin.pb && B.plugin.pb.elemento;
        if (ea && ea.choque && !B.isStatic) ea.choque(B, par);
        if (eb && eb.choque && !A.isStatic) eb.choque(A, par);
      }
    }

    _impactos(e) {
      for (const par of e.pairs) {
        const A = par.bodyA.parent, B = par.bodyB.parent;
        if (A.isStatic && B.isStatic) continue;
        const n = par.collision.normal;
        const va = Body.getVelocity(A), vb = Body.getVelocity(B);
        const v = Math.abs((va.x - vb.x) * n.x + (va.y - vb.y) * n.y);
        if (v < 1.5) continue;
        const s = (par.collision.supports && par.collision.supports[0]) || A.position;
        const tipo = (c) => (c.plugin.pb && c.plugin.pb.tipo) || "solido";
        this._emitir("impacto", { v, x: s.x, y: s.y, a: tipo(A), b: tipo(B), masa: Math.min(A.isStatic ? Infinity : A.mass, B.isStatic ? Infinity : B.mass) });
      }
    }

    // ---------------------------------------------------------------- consultas

    dinamicos() { return [this.bola, ...this.objetos, ...this.dibujos].filter(Boolean); }
    cuerpos() {
      return [...this.solidos, ...this.elementos.flatMap((e) => e.cuerpos), ...(this.papelera ? this.papelera.partes : []), ...this.dinamicos()];
    }

    // ¿El punto está dentro de algo?
    ocupado(p) { return Query.point(this.cuerpos(), p).length > 0; }

    // ¿Ir de a hasta b atraviesa algo? (el trazo se para ahí)
    bloqueado(a, b) {
      if (this.ocupado(b)) return true;
      if (G.dist(a, b) < 0.5) return false;
      return Query.ray(this.cuerpos(), a, b, 1).length > 0;
    }

    bolaFuera() { return this.fuera(this.bola); }
    bolaEnPapelera() { return G.dentro(this.bola.position, this.papelera.interior); }

    reiniciarBola() {
      Body.setPosition(this.bola, this.inicioBola);
      Body.setVelocity(this.bola, { x: 0, y: 0 });
      Body.setAngularVelocity(this.bola, 0);
      Body.setAngle(this.bola, 0);
    }
  }

  function centroYPuntos(ps) {
    const c = G.centroide(ps);
    return [c.x, c.y, [ps]];
  }

  Fisica.piezasConvexas = piezasConvexas;
  return Fisica;
});
