// Paper Ball Physics: estado de la partida (Game State Manager). Sin DOM.
//
// Estados:
//   preparando  el mundo está quieto: se puede dibujar con calma. Lo que se dibuja se queda
//               donde está hasta pulsar ▶ (así nadie tiene que correr antes de que caiga la bola)
//   jugando     la simulación corre; se puede seguir dibujando y lo nuevo cae al momento
//   pausado     como preparando, pero a media partida (⏸)
//   ganado      la bola ha entrado en la papelera; la simulación sigue para la celebración
//
// Si la bola se sale del escenario, vuelve a su sitio y la partida pasa a "preparando"
// (lo dibujado se queda donde esté).
//
// Sucesos (on): nivel, estado, dibujo, quitado, victoria, perdida
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica(require("./config.js"));
  else raiz.PBPartida = fabrica(raiz.PBConfig);
})(typeof self !== "undefined" ? self : this, function (C) {
  "use strict";

  class Partida {
    constructor(fisica, gestor, config = C) {
      this.fisica = fisica;
      this.gestor = gestor;
      this.C = config;
      this.oyentes = {};
      this.indice = 0;
      this.estado = "preparando";
      this.pila = [];             // dibujos en orden, para deshacer
      this.dentro = 0;            // segundos seguidos con la bola dentro de la papelera
      this.perdidaHace = null;    // segundos desde que se salió la bola
      fisica.on("quitado", ({ cuerpo, motivo }) => {
        const i = this.pila.indexOf(cuerpo);
        if (i !== -1) this.pila.splice(i, 1);
        this._emitir("quitado", { cuerpo, motivo });
      });
    }

    on(evento, fn) { (this.oyentes[evento] = this.oyentes[evento] || []).push(fn); }
    _emitir(evento, dato) { for (const fn of this.oyentes[evento] || []) fn(dato); }

    get nivel() { return this.gestor.nivel(this.indice); }

    cargarNivel(i) {
      this.indice = Math.max(0, Math.min(this.gestor.total - 1, i));
      this.fisica.cargar(this.nivel);
      this.pila = [];
      this.dentro = 0;
      this.perdidaHace = null;
      this._emitir("nivel", { indice: this.indice, nivel: this.nivel });
      this._cambiar("preparando");
    }

    reiniciar() { this.cargarNivel(this.indice); }
    siguiente() { this.cargarNivel(this.indice + 1 < this.gestor.total ? this.indice + 1 : 0); }
    hayMasNiveles() { return this.indice + 1 < this.gestor.total; }

    corriendo() { return this.estado === "jugando" || this.estado === "ganado"; }

    jugar() { if (this.estado === "preparando" || this.estado === "pausado") this._cambiar("jugando"); }
    pausar() { if (this.estado === "jugando") this._cambiar("pausado"); }
    alternar() { if (this.estado === "jugando") this.pausar(); else this.jugar(); }

    // forma: lo que devuelve PBGeometria.prepararTrazo
    dibujar(forma, color) {
      const cuerpo = this.fisica.crearDibujo(forma, color);
      if (!cuerpo) return null;
      this.pila.push(cuerpo);
      this._emitir("dibujo", { cuerpo });
      return cuerpo;
    }

    deshacer() {
      const ultimo = this.pila[this.pila.length - 1];
      if (!ultimo) return false;
      return this.fisica.quitarDibujo(ultimo, "deshacer"); // el suceso "quitado" lo saca de la pila
    }

    // Un paso fijo (1/60 s). El bucle del juego lo llama tantas veces como haga falta.
    actualizar() {
      if (!this.corriendo()) return;
      this.fisica.paso();
      const dt = this.C.fisica.paso / 1000;

      if (this.estado === "jugando") {
        if (this.fisica.bolaEnPapelera()) {
          this.dentro += dt;
          if (this.dentro >= this.C.victoria.tiempo) {
            this.gestor.completar(this.indice);
            this._cambiar("ganado");
            this._emitir("victoria", { indice: this.indice, ultimo: !this.hayMasNiveles() });
          }
        } else this.dentro = 0;

        if (this.perdidaHace === null && this.fisica.bolaFuera()) {
          this.perdidaHace = 0;
          this._emitir("perdida", {});
        }
      }
      if (this.perdidaHace !== null) {
        this.perdidaHace += dt;
        if (this.perdidaHace >= this.C.perdida.espera) {
          this.perdidaHace = null;
          this.fisica.reiniciarBola();
          if (this.estado === "jugando") this._cambiar("preparando");
        }
      }
    }

    _cambiar(estado) {
      if (this.estado === estado && estado !== "preparando") return;
      this.estado = estado;
      this._emitir("estado", { estado });
    }
  }

  return Partida;
});
