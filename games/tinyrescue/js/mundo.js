// Tiny Rescue: colisiones (Physics and Collision System). Sin DOM.
//
// No hay cuerpos rígidos: el mundo es un conjunto de
//   superficies  segmentos por donde se anda (se pisan desde arriba; pueden estar inclinados)
//   paredes      rectángulos que no se atraviesan
//   zonas        rectángulos con efecto (escalera, viento, flecha, portal, meta, botón)
// que salen del terreno del nivel (rectángulos de roca con hierba encima), de sus elementos
// (botones y puertas) y de las piezas.
//
// Un nivel puede tener varias casas y metas de colores (nivel.casas / nivel.metas); si solo
// tiene una, va en nivel.casa / nivel.meta. Mundo.casas(nivel) y Mundo.metas(nivel) dan la lista.
//
// Elementos (nivel.elementos):
//   {tipo: "boton", id, x, y, abre}   cuando un tini lo pisa, abre la puerta `abre` (y se queda abierta)
//   {tipo: "puerta", id, x, y, alto}  una pared de 30 de ancho con su base en (x, y), hasta que se abre
//   {tipo: "cinta", id, x1, x2, y, velocidad}  cinta transportadora (u/s, + hacia la derecha); si un
//                                     botón la "abre", cambia de sentido
//   {tipo: "charco", x1, x2, y}       a los tinis no les gusta mojarse: se dan la vuelta (salvo que
//                                     vayan por encima de una pieza, como un puente)
//   {tipo: "erizo", x, y}             un erizo dormido: corta el paso (hay que saltarlo o subirlo)
// Así el movimiento de los tinis es estable y predecible, y estas mismas reglas se pueden
// llevar a Unity tal cual.
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica(require("./config.js"), require("./piezas.js"));
  else raiz.TRMundo = fabrica(raiz.TRConfig, raiz.TRPiezas);
})(typeof self !== "undefined" ? self : this, function (C, Piezas) {
  "use strict";

  const dentroRect = (p, r, m = 0) => p.x > r.x + m && p.x < r.x + r.w - m && p.y > r.y + m && p.y < r.y + r.h - m;
  const solapan = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  const alturaEn = (s, x) => (s.x2 === s.x1 ? s.y1 : s.y1 + ((s.y2 - s.y1) * (x - s.x1)) / (s.x2 - s.x1));

  class Mundo {
    constructor(config = C) {
      this.C = config;
      this.nivel = null;
      this.terreno = [];
      this.fijas = { superficies: [], paredes: [], zonas: [] };
      this.dePiezas = { superficies: [], paredes: [], zonas: [] };
      this.portales = new Map(); // id del portal → portal pareja
    }

    cargar(nivel) {
      this.nivel = nivel;
      const { ancho: W } = this.C.mundo;
      this.terreno = nivel.terreno.map((r) => ({ ...r }));
      const els = nivel.elementos || [];
      this.puertas = els.filter((e) => e.tipo === "puerta").map((e) => ({ ...e, pared: { x: e.x - 15, y: e.y - e.alto, w: 30, h: e.alto, puerta: e.id } }));
      this.abiertas = new Set();
      const erizos = els.filter((e) => e.tipo === "erizo").map((e) => ({ x: e.x - 28, y: e.y - 46, w: 56, h: 46, erizo: true }));
      this.fijas = {
        superficies: [
          ...this.terreno.map((r) => ({ x1: r.x, y1: r.y, x2: r.x + r.w, y2: r.y, clase: "suelo" })),
          ...els.filter((e) => e.tipo === "cinta").map((e) => ({ x1: e.x1, y1: e.y, x2: e.x2, y2: e.y, clase: "cinta", cinta: e })),
          ...erizos.map((r) => ({ x1: r.x, y1: r.y, x2: r.x + r.w, y2: r.y, clase: "suelo" })),
        ],
        // Los bordes del mundo son paredes: nadie se sale andando por los lados.
        paredes: [...this.terreno, ...erizos, { x: -200, y: -2000, w: 200, h: 5000 }, { x: W, y: -2000, w: 200, h: 5000 }],
        zonas: [
          ...Mundo.metas(nivel).map((m) => ({ clase: "meta", color: m.color || null, x: m.x - 34, y: m.y - 70, w: 68, h: 70 })),
          ...els.filter((e) => e.tipo === "boton").map((e) => ({ clase: "boton", id: e.id, abre: e.abre, x: e.x - 30, y: e.y - 50, w: 60, h: 50 })),
          ...els.filter((e) => e.tipo === "charco").map((e) => ({ clase: "charco", x: e.x1, y: e.y - 14, w: e.x2 - e.x1, h: 16, suelo: e.y })),
        ],
      };
      this.ponerPiezas([]);
    }

    // Velocidad de una cinta (u/s): cambia de sentido si su botón está pisado.
    velCinta(sup) {
      const c = sup && sup.cinta;
      if (!c) return 0;
      return c.id && this.abiertas.has(c.id) ? -c.velocidad : c.velocidad;
    }

    // ¿Hay un charco en (x, pies)? (a ras de suelo)
    charcoEn(x, pies) {
      return this.fijas.zonas.some((z) => z.clase === "charco" && x > z.x && x < z.x + z.w && Math.abs(pies - z.suelo) < 6);
    }

    // Puertas: se abren al pisar su botón y vuelven a cerrarse al reiniciar.
    abrir(id) { if (this.abiertas.has(id)) return false; this.abiertas.add(id); return true; }
    cerrarPuertas() { this.abiertas = new Set(); }
    get puertasCerradas() { return this.puertas.filter((p) => !this.abiertas.has(p.id)).map((p) => p.pared); }

    // Vuelve a montar las colisiones de las piezas (cada vez que se pone, mueve, gira o quita una).
    ponerPiezas(piezas) {
      const d = { superficies: [], paredes: [], zonas: [] };
      for (const p of piezas) {
        const f = Piezas.tipo(p.tipo).forma(p);
        d.superficies.push(...f.superficies.map((s) => ({ ...s, pieza: p })));
        d.paredes.push(...f.paredes.map((r) => ({ ...r, pieza: p })));
        d.zonas.push(...f.zonas.map((z) => ({ ...z, pieza: p })));
      }
      this.dePiezas = d;
      // Portales: se emparejan en el orden en que se pusieron (1.º con 2.º, 3.º con 4.º…).
      this.portales = new Map();
      const ps = piezas.filter((p) => p.tipo === "portal");
      for (let i = 0; i + 1 < ps.length; i += 2) { this.portales.set(ps[i].id, ps[i + 1]); this.portales.set(ps[i + 1].id, ps[i]); }
    }

    get superficies() { return this.fijas.superficies.concat(this.dePiezas.superficies); }
    get paredes() { return this.fijas.paredes.concat(this.dePiezas.paredes, this.puertasCerradas); }
    get zonas() { return this.fijas.zonas.concat(this.dePiezas.zonas); }

    // El suelo bajo x, entre `arriba` unidades por encima de los pies y `abajo` por debajo.
    // Si hay varios, el más alto (así se sube una rampa paso a paso).
    suelo(x, pies, arriba, abajo, excluir = null) {
      let mejor = null;
      for (const s of this.superficies) {
        if (x < s.x1 || x > s.x2 || (excluir && excluir(s))) continue;
        const y = alturaEn(s, x);
        if (y < pies - arriba || y > pies + abajo) continue;
        // si empatan, mejor una pieza (un puente sobre un charco) o una cinta que el suelo de debajo
        const prioridad = (q) => (q.pieza ? 2 : q.clase === "cinta" ? 1 : 0);
        if (!mejor || y < mejor.y - 0.01 || (Math.abs(y - mejor.y) <= 0.01 && prioridad(s) > prioridad(mejor.sup))) mejor = { y, sup: s };
      }
      return mejor;
    }

    // Al caer de y0 a y1: la primera superficie que se cruza (o null).
    aterrizaje(x, y0, y1) {
      let mejor = null;
      for (const s of this.superficies) {
        if (x < s.x1 || x > s.x2) continue;
        const y = alturaEn(s, x);
        if (y < y0 - 0.01 || y > y1) continue;
        if (!mejor || y < mejor.y) mejor = { y, sup: s };
      }
      return mejor;
    }

    // ¿Una caja choca con alguna pared?
    pared(caja) {
      for (const r of this.paredes) if (solapan(caja, r)) return r;
      return null;
    }

    zonasEn(p) { return this.zonas.filter((z) => dentroRect(p, z)); }

    // ¿El punto está metido en la roca (o en una pared de pieza)? Para validar colocaciones.
    enSolido(p, margen = 2, idIgnorado = null) {
      return this.terreno.some((r) => dentroRect(p, r, margen)) || this.puertas.some((d) => dentroRect(p, d.pared, margen)) ||
        this.fijas.paredes.some((r) => r.erizo && dentroRect(p, r, margen)) ||
        this.dePiezas.paredes.some((r) => r.pieza.id !== idIgnorado && dentroRect(p, r, margen));
    }

    dentroDelMundo(p) {
      const { ancho, alto, franjaUI } = this.C.mundo;
      return p.x >= 0 && p.x <= ancho && p.y >= franjaUI && p.y <= alto;
    }
  }

  Mundo.casas = (n) => n.casas || [n.casa];
  Mundo.metas = (n) => n.metas || [n.meta];
  Mundo.solapan = solapan;
  Mundo.alturaEn = alturaEn;
  return Mundo;
});
