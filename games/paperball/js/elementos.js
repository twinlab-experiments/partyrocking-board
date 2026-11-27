// Paper Ball Physics: elementos especiales de los niveles (sin DOM).
//
// Cada elemento es un objeto con sus cuerpos de Matter y lo que hace en cada subpaso:
//
//   muelle       {x, y, ancho?, angulo?, fuerza?}
//                Trampolín. (x, y) es el centro de su cara; lanza lo que cae encima hacia
//                fuera de la cara con la velocidad `fuerza` (u por paso).
//   cinta        {x, y, ancho, velocidad?}
//                Cinta transportadora. (x, y) es el centro de su cara de arriba; arrastra lo
//                que está encima a `velocidad` u por paso (+ hacia la derecha).
//   ventilador   {x, y, angulo?, alcance?, ancho?, fuerza?, apagado?}
//                Sopla en un rectángulo de `alcance` × `ancho` delante de él. `fuerza` es la
//                aceleración que da a la bola, en "gravedades" (1,5 la levanta). A lo demás lo
//                empuja según lo que abulta de frente al aire y lo que pesa, como el aire de
//                verdad: una línea larga y fina vuela; una caja maciza apenas se mueve. Lejos
//                sopla menos, y lo que se pone delante lo tapa.
//   boton        {x, y, ancho?, activa: id}
//                Interruptor en el suelo ((x, y) es el suelo bajo su centro). Si algo se
//                apoya encima, activa el elemento `activa` y se queda activado.
//   compuerta    {id, puntos, mueve: {x, y}, velocidad?}
//                Un sólido que, al activarse, se desliza `mueve` y deja paso.
//
// El ángulo va en radianes: 0 es la cara (o el soplo) hacia arriba; positivo, girando como las
// agujas del reloj. Un elemento con `id` puede ser el objetivo de un botón (compuertas y
// ventiladores apagados).
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) {
    module.exports = fabrica(require("../vendor/matter.min.js"), require("./geometria.js"));
  } else {
    raiz.PBElementos = fabrica(raiz.Matter, raiz.PBGeometria);
  }
})(typeof self !== "undefined" ? self : this, function (Matter, G) {
  "use strict";
  const { Bodies, Body, Query } = Matter;

  // Vector "hacia fuera" de un ángulo (0 = arriba) y su perpendicular (hacia la derecha).
  const normal = (a) => ({ x: Math.sin(a), y: -Math.cos(a) });
  const perpendicular = (a) => ({ x: Math.cos(a), y: Math.sin(a) });

  function etiqueta(cuerpo, el) {
    cuerpo.plugin.pb = { tipo: el.tipo, elemento: el };
    return cuerpo;
  }

  // Rectángulo estático con una cara en (x, y): la cara mira hacia `angulo` y el cuerpo queda detrás.
  function bloque(x, y, ancho, alto, angulo, op) {
    const n = normal(angulo);
    return Bodies.rectangle(x - (n.x * alto) / 2, y - (n.y * alto) / 2, ancho, alto, { ...op, isStatic: true, angle: angulo });
  }

  const TIPOS = {
    muelle(d, f) {
      const el = { tipo: "muelle", d, ancho: d.ancho || 140, angulo: d.angulo || 0, fuerza: d.fuerza || 22, ultimo: -1, enCola: new Map() };
      el.n = normal(el.angulo);
      el.cuerpo = etiqueta(bloque(d.x, d.y, el.ancho, 22, el.angulo, { friction: 0.4, restitution: 0, label: "muelle" }), el);
      el.cuerpos = [el.cuerpo];
      el.choque = (otro) => { if (!el.enCola.has(otro.id)) el.enCola.set(otro.id, otro); };
      el.recarga = new Map();   // id → tiempo: cada cuerpo rebota una vez por contacto
      el.despues = () => {
        for (const c of el.enCola.values()) {
          if ((el.recarga.get(c.id) || -1) > f.tiempo) continue;
          const v = Body.getVelocity(c);
          const vn = v.x * el.n.x + v.y * el.n.y;
          if (vn >= el.fuerza) continue;
          Body.setVelocity(c, { x: v.x + el.n.x * (el.fuerza - vn), y: v.y + el.n.y * (el.fuerza - vn) });
          el.recarga.set(c.id, f.tiempo + 0.15);
          el.ultimo = f.tiempo;
          f._emitir("muelle", { x: d.x, y: d.y, cuerpo: c });
        }
        el.enCola.clear();
      };
      return el;
    },

    cinta(d) {
      const el = { tipo: "cinta", d, ancho: d.ancho, velocidad: d.velocidad ?? 4, enCola: new Map() };
      el.cuerpo = etiqueta(bloque(d.x, d.y, el.ancho, 26, 0, { friction: 0.9, restitution: 0, label: "cinta" }), el);
      el.cuerpos = [el.cuerpo];
      el.choque = (otro) => { el.enCola.set(otro.id, otro); };
      el.despues = () => {
        for (const c of el.enCola.values()) {
          if (c.position.y > d.y) continue;      // solo lo que está encima
          const v = Body.getVelocity(c);
          Body.setVelocity(c, { x: v.x + (el.velocidad - v.x) * 0.25, y: v.y });
        }
        el.enCola.clear();
      };
      return el;
    },

    ventilador(d, f) {
      const el = { tipo: "ventilador", d, id: d.id, angulo: d.angulo || 0, alcance: d.alcance || 500, ancho: d.ancho || 140,
        fuerza: d.fuerza ?? 1.6, encendido: !d.apagado };
      el.n = normal(el.angulo);
      el.p = perpendicular(el.angulo);
      el.cuerpo = etiqueta(bloque(d.x, d.y, el.ancho, 46, el.angulo, { friction: 0.5, restitution: 0.05, label: "ventilador" }), el);
      el.cuerpos = [el.cuerpo];
      el.activar = () => { el.encendido = true; };
      // Fuerza = la que lleva la bola × (lo que abulta de frente / el diámetro de la bola).
      el.antes = () => {
        if (!el.encendido) return;
        const g = f.engine.gravity.scale, bola = f.bola;
        const porAncho = (g * bola.mass) / (2 * bola.circleRadius);
        const todos = f.cuerpos();
        for (const c of f.dinamicos()) {
          const rx = c.position.x - d.x, ry = c.position.y - d.y;
          const u = rx * el.n.x + ry * el.n.y, w = rx * el.p.x + ry * el.p.y;
          if (u < 0 || u > el.alcance || Math.abs(w) > el.ancho / 2) continue;
          // Lo que se pone delante tapa el aire (una pared dibujada hace de escudo).
          const desde = { x: d.x + el.p.x * w + el.n.x * 4, y: d.y + el.p.y * w + el.n.y * 4 };
          // (Lo que ya contiene el punto de salida, como el suelo bajo un ventilador inclinado, no cuenta.)
          const tapan = todos.filter((o) => o !== c && o !== el.cuerpo && !Query.point([o], desde).length);
          if (Query.ray(tapan, desde, c.position, 2).length) continue;
          let a = Infinity, b = -Infinity;
          for (const v of c.vertices) { const q = v.x * el.p.x + v.y * el.p.y; if (q < a) a = q; if (q > b) b = q; }
          const k = el.fuerza * (1 - (0.6 * u) / el.alcance) * porAncho * (b - a);
          Body.applyForce(c, c.position, { x: el.n.x * k, y: el.n.y * k });
        }
      };
      return el;
    },

    boton(d, f) {
      const el = { tipo: "boton", d, ancho: d.ancho || 110, activa: d.activa, pulsado: false };
      el.cuerpo = etiqueta(bloque(d.x, d.y - 12, el.ancho, 12, 0, { friction: 0.7, label: "boton" }), el);
      el.cuerpos = [el.cuerpo];
      // Zona justo encima del botón (no está en el mundo: solo sirve para preguntar).
      el.zona = Bodies.rectangle(d.x, d.y - 12 - 9, el.ancho - 16, 18, { isStatic: true });
      el.despues = () => {
        if (el.pulsado) return;
        if (Query.collides(el.zona, f.dinamicos()).length) {
          el.pulsado = true;
          const objetivo = f.elementos.find((o) => o.id === el.activa);
          if (objetivo && objetivo.activar) objetivo.activar();
          f._emitir("boton", { x: d.x, y: d.y, el });
        }
      };
      return el;
    },

    compuerta(d) {
      const el = { tipo: "compuerta", d, id: d.id, mueve: d.mueve || { x: 0, y: -300 }, velocidad: d.velocidad || 6, abierta: false, hecho: 0 };
      const c = G.centroide(d.puntos);
      el.cuerpo = Bodies.fromVertices(c.x, c.y, [d.puntos], { isStatic: true, friction: 0.7, restitution: 0.05, label: "compuerta" });
      // Puntos locales para dibujarla donde esté.
      el.puntos = d.puntos.map((p) => ({ x: p.x - el.cuerpo.position.x, y: p.y - el.cuerpo.position.y }));
      el.inicio = { x: el.cuerpo.position.x, y: el.cuerpo.position.y };
      etiqueta(el.cuerpo, el);
      el.cuerpos = [el.cuerpo];
      el.activar = () => { el.abierta = true; };
      el.despues = (sub) => {
        if (!el.abierta || el.hecho >= 1) return;
        const largo = Math.hypot(el.mueve.x, el.mueve.y) || 1;
        el.hecho = Math.min(1, el.hecho + el.velocidad / sub / largo);
        Body.setPosition(el.cuerpo, { x: el.inicio.x + el.mueve.x * el.hecho, y: el.inicio.y + el.mueve.y * el.hecho }, true);
      };
      return el;
    },
  };

  function crear(fisica, lista) {
    return (lista || []).map((d) => {
      const fab = TIPOS[d.tipo];
      if (!fab) throw new Error(`Elemento desconocido: ${d.tipo}`);
      return fab(d, fisica);
    });
  }

  return { crear, tipos: Object.keys(TIPOS), normal };
});
