// Tiny Chefs: el comedor (Customer Manager + Order Manager). Sin DOM.
//
// Los comensales llegan a las mesas libres, piden uno o dos platos (con dibujos) y esperan con
// una paciencia que baja de verde a amarillo y a rojo. Al servirles todo, comen, se van contentos
// y dejan los platos sucios. Si se les acaba la paciencia (solo si el nivel lo dice), se van sin
// enfadarse mucho: un suspiro y ya.
//
// Estados de una mesa: libre → llegando → esperando → comiendo → marchando → libre
//
// Todo lo que es al azar (quién llega, qué pide) sale de un generador con semilla: el mismo
// nivel se juega siempre igual, y las pruebas son repetibles.
//
// Sucesos (on): llegan ({mesa}), servido ({mesa, receta, propina}), comen ({mesa}),
//               seVan ({mesa, contentos, platos}), cambio
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica(require("./config.js"));
  else raiz.TCComensales = fabrica(raiz.TCConfig);
})(typeof self !== "undefined" ? self : this, function (C) {
  "use strict";

  // Generador pseudoaleatorio con semilla (mulberry32).
  function azar(semilla) {
    let a = semilla >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const PELO = ["#3b2a20", "#6b3f22", "#c8742c", "#e8b04a", "#2d2d3a", "#8c4a2f", "#d9653b"];
  const PEINADO = ["rizos", "corto", "moño", "coleta", "gorra", "flequillo"];
  const ROPA = ["#4f8fe0", "#e65a5a", "#f2b632", "#58c27d", "#a274d6", "#f08bb0", "#3fc0c0"];
  const PIEL = ["#f6d3b5", "#e9b48f", "#c98e64", "#8f5f3f"];

  class Comensales {
    constructor(config = C) {
      this.C = config;
      this.oyentes = {};
      this.cargar({ mesas: 0 });
    }

    on(evento, fn) { (this.oyentes[evento] = this.oyentes[evento] || []).push(fn); }
    _emitir(evento, dato) { for (const fn of this.oyentes[evento] || []) fn(dato); }

    // nivel: {mesas, recetas, pesos?, llegadas: {primera, cada: [min, max]}, paciencia,
    //         platosMesa (1 o 2), abandonan, semilla}; libre: la paciencia no baja.
    cargar(nivel, { libre = false } = {}) {
      this.nivel = nivel;
      this.libre = libre;
      this.azar = azar(nivel.semilla || 7);
      const ll = nivel.llegadas || { primera: 2, cada: [8, 12] };
      this.proxima = ll.primera;
      this.abierto = true;
      this.prisa = 1;            // ritmo de llegadas (2 en la hora punta)
      this.mesas = Array.from({ length: nivel.mesas || 0 }, (_, i) => ({ i, estado: "libre", t: 0, espera: 0, clientes: [], pedido: [], paciencia: 0, max: 1 }));
      this._emitir("cambio");
    }

    cerrar() { this.abierto = false; }

    _elegir(lista) { return lista[Math.floor(this.azar() * lista.length)]; }

    _receta() {
      const rs = this.nivel.recetas, pesos = this.nivel.pesos || {};
      const total = rs.reduce((s, r) => s + (pesos[r] ?? 1), 0);
      let x = this.azar() * total;
      for (const r of rs) { x -= pesos[r] ?? 1; if (x < 0) return r; }
      return rs[rs.length - 1];
    }

    _sentar(m) {
      const n = this.azar() < 0.75 ? 2 : 1;
      m.clientes = Array.from({ length: n }, () => ({
        pelo: this._elegir(PELO), peinado: this._elegir(PEINADO), ropa: this._elegir(ROPA), piel: this._elegir(PIEL), fase: this.azar() * 6,
      }));
      const platos = Math.min(n, (this.nivel.platosMesa || 1) > 1 && this.azar() < 0.45 ? 2 : 1);
      m.pedido = Array.from({ length: platos }, () => ({ receta: this._receta(), servido: false }));
      m.max = (this.nivel.paciencia || 60) * (platos > 1 ? 1.5 : 1);
      m.paciencia = m.max;
      m.estado = "llegando"; m.t = 0; m.contentos = true;
      this._emitir("llegan", { mesa: m });
      this._emitir("cambio");
    }

    // Fracción de paciencia que queda (1 = toda).
    paciencia(m) { return m.max ? Math.max(0, m.paciencia / m.max) : 0; }

    actualizar(dt) {
      const ll = this.nivel.llegadas || { cada: [8, 12] };
      if (this.abierto && this.mesas.length) {
        this.proxima -= dt * this.prisa;
        if (this.proxima <= 0) {
          const libres = this.mesas.filter((m) => m.estado === "libre" && m.espera <= 0);
          if (libres.length) {
            this._sentar(this._elegir(libres));
            this.proxima = ll.cada[0] + this.azar() * (ll.cada[1] - ll.cada[0]);
          } else this.proxima = 0.5;
        }
      }
      for (const m of this.mesas) {
        m.t += dt;
        if (m.estado === "libre") { m.espera -= dt; continue; }
        if (m.estado === "llegando" && m.t >= 0.9) { m.estado = "esperando"; m.t = 0; this._emitir("cambio"); }
        else if (m.estado === "esperando") {
          if (!this.libre) m.paciencia -= dt;
          if (m.paciencia <= 0 && this.nivel.abandonan) this._irse(m, false);
        } else if (m.estado === "comiendo" && m.t >= this.C.comer) this._irse(m, true);
        else if (m.estado === "marchando" && m.t >= this.C.irse) {
          m.estado = "libre"; m.t = 0; m.espera = 2; m.clientes = []; m.pedido = [];
          this._emitir("cambio");
        }
      }
    }

    _irse(m, contentos) {
      m.estado = "marchando"; m.t = 0; m.contentos = contentos;
      const platos = m.pedido.filter((p) => p.servido).length;
      this._emitir("seVan", { mesa: m, contentos, platos });
      this._emitir("cambio");
    }

    // ¿Esta mesa está esperando esta receta? (para resaltarla al arrastrar un plato)
    quiere(mesa, receta) {
      const m = this.mesas[mesa];
      return !!m && !!receta && (m.estado === "esperando" || m.estado === "llegando") && m.pedido.some((p) => !p.servido && p.receta === receta);
    }

    // Servir un plato con la receta `receta` ({id, extras}) en la mesa `mesa`.
    servir(mesa, receta) {
      const m = this.mesas[mesa];
      if (!m || (m.estado !== "esperando" && m.estado !== "llegando")) return { ok: false, motivo: "nadie" };
      if (!receta) return { ok: false, motivo: "sin receta" };
      const p = m.pedido.find((q) => !q.servido && q.receta === receta.id);
      if (!p) return { ok: false, motivo: "no lo han pedido" };
      p.servido = true;
      const propina = this.paciencia(m);
      this._emitir("servido", { mesa: m, receta: receta.id, propina });
      if (m.pedido.every((q) => q.servido)) {
        m.estado = "comiendo"; m.t = 0;
        this._emitir("comen", { mesa: m });
      }
      this._emitir("cambio");
      return { ok: true, propina };
    }
  }

  Comensales.azar = azar;
  return Comensales;
});
