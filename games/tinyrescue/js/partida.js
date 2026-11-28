// Tiny Rescue: estado de la partida (Game State Manager + Game Engine). Sin DOM.
//
// Estados:
//   preparando  se colocan piezas con calma; aún no sale nadie
//   jugando     los tinis salen de casa uno a uno y andan solos (se pueden seguir poniendo piezas)
//   pausado     todo quieto
//   terminado   ya no queda nadie por llegar: resultado con estrellas (o "¡casi!")
//
// La ronda termina cuando todos han llegado o se han perdido, o si pasa un rato sin novedades
// (tinis que solo van y vienen entre dos paredes). Reiniciar devuelve los tinis a casa y CONSERVA las piezas,
// para probar otra vez cambiando solo lo necesario.
//
// Bayas: cada nivel tiene algunas (nivel.bayas), a menudo fuera del camino más fácil. Las coge
// el primer tini que pasa por encima.
//
// Estrellas: ★ al llegar al objetivo, ★★ si llegan todos (o nivel.estrellas.dos) y ★★★ si
// además se han cogido todas las bayas. Así cada nivel tiene una solución sencilla y otra para
// expertos.
//
// Atascos: si todos los tinis que quedan solo van y vienen entre dos paredes, la ronda termina
// enseguida (y como mucho a los C.partida.sinNovedad segundos sin novedades).
//
// Sucesos (on): nivel, estado, tini ({suceso, tini}), baya ({indice, baya, tini}),
//               fin ({ok, rescatados, total, objetivo, estrellas, bayas, totalBayas})
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica(require("./config.js"), require("./criaturas.js"), require("./mundo.js"));
  else raiz.TRPartida = fabrica(raiz.TRConfig, raiz.TRCriaturas, raiz.TRMundo);
})(typeof self !== "undefined" ? self : this, function (C, Criaturas, Mundo) {
  "use strict";

  class Partida {
    constructor(mundo, piezas, niveles, config = C) {
      this.mundo = mundo;
      this.piezas = piezas;       // GestorPiezas
      this.niveles = niveles;     // GestorNiveles
      this.C = config;
      this.oyentes = {};
      this.indice = 0;
      this.estado = "preparando";
      this._vaciar();
    }

    on(evento, fn) { (this.oyentes[evento] = this.oyentes[evento] || []).push(fn); }
    _emitir(evento, dato) { for (const fn of this.oyentes[evento] || []) fn(dato); }

    get nivel() { return this.niveles.nivel(this.indice); }

    _vaciar() {
      this.tinis = [];
      this.salidos = 0;
      this.rescatados = 0;
      this.perdidos = 0;
      this.reloj = 0;
      this.proximaSalida = 0;
      this.sinNovedad = 0;
      this.bayas = new Set();     // índices de las bayas cogidas
      this.resultado = null;
    }

    cargarNivel(i) {
      this.indice = Math.max(0, Math.min(this.niveles.total - 1, i));
      this.mundo.cargar(this.nivel);
      this.piezas.cargarInventario(this.nivel.piezas);
      this._vaciar();
      this._emitir("nivel", { indice: this.indice, nivel: this.nivel });
      this._cambiar("preparando", true);
    }

    // Los tinis vuelven a casa; las piezas se quedan.
    reiniciar() { this._vaciar(); this.mundo.cerrarPuertas(); this._cambiar("preparando", true); }
    siguiente() { this.cargarNivel(this.indice + 1 < this.niveles.total ? this.indice + 1 : 0); }
    hayMas() { return this.indice + 1 < this.niveles.total; }

    jugar() {
      if (this.estado === "terminado") this.reiniciar();
      if (this.estado === "preparando" || this.estado === "pausado") this._cambiar("jugando");
    }
    pausar() { if (this.estado === "jugando") this._cambiar("pausado"); }
    alternar() { if (this.estado === "jugando") this.pausar(); else this.jugar(); }

    get total() { return this.nivel.tinis; }

    get totalBayas() { return (this.nivel.bayas || []).length; }

    estrellasPara(n, bayas = this.bayas.size) {
      const nv = this.nivel, e = nv.estrellas || {};
      const dos = e.dos ?? nv.tinis;
      if (n < nv.objetivo) return 0;
      if (n < dos) return 1;
      return bayas >= this.totalBayas ? 3 : 2;
    }

    // Un paso fijo de simulación.
    actualizar(dt = this.C.paso) {
      if (this.estado !== "jugando") return;
      const nv = this.nivel;
      this.reloj += dt;
      this.sinNovedad += dt;

      if (this.salidos < nv.tinis && this.reloj >= this.proximaSalida) {
        // Con varias casas, salen por turnos de cada una.
        const casas = Mundo.casas(nv), c = casas[this.salidos % casas.length];
        const k = Criaturas.crear(this.salidos, c.x, c.y, c.dir || 1, c.color || null);
        this.tinis.push(k);
        this.salidos++;
        this.proximaSalida = this.reloj + (nv.intervalo || this.C.partida.intervalo);
        this._emitir("tini", { suceso: "sale", tini: k });
      }

      const emitir = (suceso, tini) => {
        if (suceso === "rescatado") this.rescatados++;
        if (suceso === "perdido") this.perdidos++;
        // Dar vueltas entre dos paredes no es avanzar: cada tini cuenta sus vueltas seguidas.
        if (suceso === "giro") tini.giros = (tini.giros || 0) + 1;
        else if (suceso === "charco") { /* va con su "giro" */ }
        else { this.sinNovedad = 0; if (tini) tini.giros = 0; }
        this._emitir("tini", { suceso, tini });
      };
      for (const k of this.tinis) Criaturas.actualizar(k, this.mundo, dt, emitir, this.C);
      this.tinis = this.tinis.filter((k) => k.estado !== "fuera" && k.estado !== "rescatado");
      this._cogerBayas();

      const todosFuera = this.salidos >= nv.tinis;
      const resueltos = this.rescatados + this.perdidos >= nv.tinis;
      const activos = this.tinis.filter(Criaturas.activo);
      const atascados = activos.length > 0 && activos.every((k) => (k.giros || 0) >= 3);
      if (todosFuera && (resueltos || atascados || this.sinNovedad >= this.C.partida.sinNovedad)) this._terminar();
    }

    _cogerBayas() {
      const bs = this.nivel.bayas || [];
      if (this.bayas.size === bs.length) return;
      for (const k of this.tinis) {
        if (!Criaturas.activo(k)) continue;
        const cy = k.y - this.C.tini.alto / 2;
        bs.forEach((b, i) => {
          if (this.bayas.has(i) || Math.hypot(b.x - k.x, b.y - cy) > this.C.partida.radioBaya) return;
          this.bayas.add(i);
          this.sinNovedad = 0; k.giros = 0;
          this._emitir("baya", { indice: i, baya: b, tini: k });
        });
      }
    }

    _terminar() {
      const estrellas = this.estrellasPara(this.rescatados);
      this.resultado = { ok: estrellas > 0, rescatados: this.rescatados, total: this.nivel.tinis, objetivo: this.nivel.objetivo, estrellas,
        bayas: this.bayas.size, totalBayas: this.totalBayas };
      if (estrellas > 0) this.niveles.completar(this.indice, estrellas);
      this._cambiar("terminado");
      this._emitir("fin", { ...this.resultado, ultimo: !this.hayMas() });
    }

    _cambiar(estado, forzar = false) {
      if (this.estado === estado && !forzar) return;
      this.estado = estado;
      this._emitir("estado", { estado });
    }
  }

  return Partida;
});
