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
// Racha: platos servidos seguidos sin que nadie se vaya sin comer; desde el tercero, puntos de más.
// Hora punta (nivel.horaPunta = {desde, dura, prisa}): durante un rato llegan comensales más deprisa.
//
// Sucesos (on): nivel, estado, puntos ({mesa, receta, puntos, propina, racha, extraRacha}),
//               racha ({racha: 0} al romperse), horaPunta ({empieza: bool}), fin (resultado)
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
      this.jugadores = 2;         // cuántos cocinan (escala las estrellas: C.jugadores)

      cocina.servir = (plato, receta, mesa) => this._servir(plato, receta, mesa);
      comensales.on("seVan", ({ contentos, platos }) => {
        for (let k = 0; k < platos; k++) cocina.platoSucio();
        if (!contentos) { this.perdidos++; if (this.racha) { this.racha = 0; this._emitir("racha", { racha: 0 }); } }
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
      this.cocina.cargar({ ...n, quemar: !libre && n.quemar, ...this.ampliacion() });
      this.comensales.cargar({ ...n, abandonan: !libre && n.abandonan }, { libre });
      this.puntos = 0;
      this.servidos = 0;
      this.perdidos = 0;
      this.reloj = 0;
      this.racha = 0;
      this.mejorRacha = 0;
      this.enHoraPunta = false;
      this.tiempo = libre || !n.duracion ? null : n.duracion;
      this.resultado = null;
      this._estado("jugando");
    }

    // Con muchos jugadores, la cocina más grande (C.ampliar): huecos de más y un plato más.
    ampliacion() {
      const n = this.nivel, A = this.C.ampliar;
      if (!A || this.jugadores < A.desde) return n.huecos ? { huecos: n.huecos } : {};
      return { huecos: { ...A.huecos, ...(n.huecos || {}) }, platos: (n.platos ?? this.C.platos) + (A.platos || 0) };
    }

    _estado(e) { this.estado = e; this._emitir("estado", { estado: e }); }

    alternar() {
      if (this.estado === "jugando") this._estado("pausado");
      else if (this.estado === "pausado") this._estado("jugando");
    }

    // Puntos que vale servir un plato.
    valor(plato, receta, propina) {
      const P = this.C.puntos, r = R.RECETAS[receta.id];
      const alPunto = (plato.contenido || []).some((a) => a.punto) ? P.punto || 0 : 0;
      return r.puntos + receta.extras * P.extra + (plato.sazonado >= 1 ? P.sazonado : 0) + alPunto + Math.round(P.propina * propina);
    }

    _servir(plato, receta, mesa) {
      if (this.estado !== "jugando") return { ok: false, motivo: "pausa" };
      const r = this.comensales.servir(mesa, receta);
      if (!r.ok) return r;
      this.racha++;
      this.mejorRacha = Math.max(this.mejorRacha, this.racha);
      const extraRacha = this.extraRacha(this.racha);
      const puntos = this.valor(plato, receta, r.propina) + extraRacha;
      this.puntos += puntos;
      this.servidos++;
      const alPunto = (plato.contenido || []).some((a) => a.punto);
      this._emitir("puntos", { mesa, receta: receta.id, puntos, propina: r.propina, racha: this.racha, extraRacha, alPunto });
      if (this.nivel.objetivo && !this.tiempo && this.servidos >= this.nivel.objetivo) this._terminar();
      return { ok: true, puntos };
    }

    // Puntos para ★, ★★ y ★★★ con los jugadores que hay (de 5 en 5).
    get umbrales() {
      const f = this.C.jugadores[Math.min(4, Math.max(1, this.jugadores))] || 1;
      return (this.nivel.estrellas || []).map((u) => Math.round((u * f) / 5) * 5);
    }

    extraRacha(n) {
      const r = this.C.racha;
      return !r || n < r.desde ? 0 : Math.min(r.max, (n - r.desde + 1) * r.paso);
    }

    estrellasDe(puntos) { return this.umbrales.filter((u) => puntos >= u).length; }

    actualizar(dt = this.C.paso) {
      if (this.estado !== "jugando") return;
      this.reloj += dt;
      const hp = this.nivel.horaPunta;
      if (hp && this.tiempo !== null) {
        const dentro = this.reloj >= hp.desde && this.reloj < hp.desde + hp.dura;
        if (dentro !== this.enHoraPunta) {
          this.enHoraPunta = dentro;
          this.comensales.prisa = dentro ? hp.prisa || 2 : 1;
          if (dentro) this.comensales.proxima = Math.min(this.comensales.proxima, 1);
          this._emitir("horaPunta", { empieza: dentro });
        }
      }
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
        ok, estrellas, puntos: this.puntos, servidos: this.servidos, perdidos: this.perdidos, mejorRacha: this.mejorRacha,
        umbrales: this.umbrales, jugadores: this.jugadores,
        ultimo: siguiente >= this.niveles.total || !!this.niveles.nivel(siguiente).libre,
      };
      this._estado("terminado");
      this._emitir("fin", this.resultado);
    }
  }

  return Partida;
});
