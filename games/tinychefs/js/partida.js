// Tiny Chefs: la partida (Game State Manager + Score Manager). Sin DOM.
//
// Une la cocina y el comedor: cuando un plato llega a una mesa que lo ha pedido, suma puntos
// (receta + extras + sazonado + propina por rapidez); cuando los comensales se van, sus platos
// vuelven sucios al fregadero. Lleva el reloj, los puntos y las estrellas.
//
// Estados: jugando · pausado · terminado
//
// Modos:
//   restaurante  (los niveles) reloj, paciencia, se puede quemar la comida, de 1 a 3 estrellas
//   libre        (nivel.libre) sin reloj, sin prisas, nada se quema y nadie se va: a experimentar
// Un nivel sin `duracion` termina al servir `objetivo` platos (el primero, para aprender).
//
// Sucesos (on): nivel, estado, puntos ({mesa, receta, puntos, propina}), fin (resultado)
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica(require("./config.js"), require("./recetas.js"));
  else raiz.TCPartida = fabrica(raiz.TCConfig, raiz.TCRecetas);
})(typeof self !== "undefined" ? self : this, function (C, R) {
  "use strict";

  class Partida {
    constructor(cocina, comensales, niveles, config = C) {
      this.cocina = cocina;
      this.comensales = comensales;
      this.niveles = niveles;     // MesaGestorNiveles
      this.C = config;
      this.oyentes = {};
      this.indice = 0;
      this.estado = "jugando";

      cocina.servir = (plato, receta, mesa) => this._servir(plato, receta, mesa);
      comensales.on("seVan", ({ contentos, platos }) => {
        for (let k = 0; k < platos; k++) cocina.platoSucio();
        if (!contentos) this.perdidos++;
      });
    }

    on(evento, fn) { (this.oyentes[evento] = this.oyentes[evento] || []).push(fn); }
    _emitir(evento, dato) { for (const fn of this.oyentes[evento] || []) fn(dato); }

    get nivel() { return this.niveles.nivel(this.indice); }
    get libre() { return !!this.nivel.libre; }

    cargarNivel(i) {
      this.indice = Math.max(0, Math.min(this.niveles.total - 1, i));
      this._empezar();
      this._emitir("nivel", { indice: this.indice, nivel: this.nivel });
    }

    reiniciar() { this._empezar(); this._emitir("nivel", { indice: this.indice, nivel: this.nivel }); }

    siguiente() {
      const i = this.indice + 1;
      if (i < this.niveles.total && !this.niveles.nivel(i).libre) this.cargarNivel(i);
      else this.cargarNivel(this.indice);
    }

    _empezar() {
      const n = this.nivel, libre = !!n.libre;
      this.cocina.cargar({ ...n, quemar: !libre && n.quemar });
      this.comensales.cargar({ ...n, abandonan: !libre && n.abandonan }, { libre });
      this.puntos = 0;
      this.servidos = 0;
      this.perdidos = 0;
      this.reloj = 0;
      this.tiempo = libre || !n.duracion ? null : n.duracion;
      this.resultado = null;
      this._estado("jugando");
    }

    _estado(e) { this.estado = e; this._emitir("estado", { estado: e }); }

    alternar() {
      if (this.estado === "jugando") this._estado("pausado");
      else if (this.estado === "pausado") this._estado("jugando");
    }

    // Puntos que vale servir un plato.
    valor(plato, receta, propina) {
      const P = this.C.puntos, r = R.RECETAS[receta.id];
      return r.puntos + receta.extras * P.extra + (plato.sazonado >= 1 ? P.sazonado : 0) + Math.round(P.propina * propina);
    }

    _servir(plato, receta, mesa) {
      if (this.estado !== "jugando") return { ok: false, motivo: "pausa" };
      const r = this.comensales.servir(mesa, receta);
      if (!r.ok) return r;
      const puntos = this.valor(plato, receta, r.propina);
      this.puntos += puntos;
      this.servidos++;
      this._emitir("puntos", { mesa, receta: receta.id, puntos, propina: r.propina });
      if (this.nivel.objetivo && !this.tiempo && this.servidos >= this.nivel.objetivo) this._terminar();
      return { ok: true, puntos };
    }

    estrellasDe(puntos) {
      const e = this.nivel.estrellas || [];
      return e.filter((u) => puntos >= u).length;
    }

    actualizar(dt = this.C.paso) {
      if (this.estado !== "jugando") return;
      this.reloj += dt;
      this.cocina.actualizar(dt);
      this.comensales.actualizar(dt);
      if (this.tiempo !== null) {
        this.tiempo = Math.max(0, this.tiempo - dt);
        if (this.tiempo <= 0) this._terminar();
      }
    }

    _terminar() {
      if (this.estado === "terminado") return;
      this.comensales.cerrar();
      const estrellas = this.estrellasDe(this.puntos);
      const ok = estrellas > 0;
      if (ok) this.niveles.completar(this.indice, estrellas);
      const siguiente = this.indice + 1;
      this.resultado = {
        ok, estrellas, puntos: this.puntos, servidos: this.servidos, perdidos: this.perdidos,
        umbrales: this.nivel.estrellas || [],
        ultimo: siguiente >= this.niveles.total || !!this.niveles.nivel(siguiente).libre,
      };
      this._estado("terminado");
      this._emitir("fin", this.resultado);
    }
  }

  return Partida;
});
