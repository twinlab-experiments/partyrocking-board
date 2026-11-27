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
// Modo libre (cargarLibre): el mundo corre desde el principio, no hay estrellas ni ayuda, y
// cada canasta (suceso "canasta") o bola perdida devuelve la bola a su sitio sin parar nada.
//
// Acciones del jugador: dibujar, poner/quitar chinchetas, borrar un dibujo concreto y
// deshacer la última acción (dibujo o chincheta).
//
// Estrellas: ★ por superar el nivel, ★★ con pocos dibujos y ★★★ con muy pocos (nivel.estrellas).
// Cuentan los dibujos hechos, menos los deshechos o borrados; los que se caen del escenario
// también cuentan, porque se usaron.
//
// Ayuda: si pasan C.ayuda.tiempo segundos en el nivel o se pierde la bola C.ayuda.perdidas veces,
// se enseña la primera solución del nivel como trazo fantasma (y se queda hasta cambiar de nivel).
//
// Sucesos (on): nivel, estado, dibujo, quitado, chincheta, victoria, perdida, ayuda, canasta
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
      this.pila = [];             // acciones para deshacer: {tipo: "dibujo", cuerpo} | {tipo: "chincheta", ch}
      this.usados = 0;            // dibujos que cuentan para las estrellas
      this.dentro = 0;            // segundos seguidos con la bola dentro de la papelera
      this.perdidaHace = null;    // segundos desde que se salió la bola
      this.tiempo = 0;            // segundos en este nivel
      this.perdidas = 0;          // bolas perdidas en este nivel
      this.conAyuda = new Set();  // niveles en los que ya se ha enseñado la ayuda
      this.libre = false;         // modo libre
      this.canastas = 0;          // canastas en el modo libre

      fisica.on("quitado", ({ cuerpo, motivo }) => {
        this.pila = this.pila.filter((a) => a.cuerpo !== cuerpo && !(a.ch && a.ch.cuerpo === cuerpo));
        if (motivo === "deshacer" || motivo === "borrar") this.usados = Math.max(0, this.usados - 1);
        this._emitir("quitado", { cuerpo, motivo });
      });
      fisica.on("desclavado", ({ ch }) => {
        this.pila = this.pila.filter((a) => a.ch !== ch);
        this._emitir("chincheta", { ch, quitada: true });
      });
    }

    on(evento, fn) { (this.oyentes[evento] = this.oyentes[evento] || []).push(fn); }
    _emitir(evento, dato) { for (const fn of this.oyentes[evento] || []) fn(dato); }

    get nivel() { return this.libre ? this.gestor.libre : this.gestor.nivel(this.indice); }

    cargarNivel(i) {
      this.libre = false;
      this.indice = Math.max(0, Math.min(this.gestor.total - 1, i));
      this._montar();
      this._cambiar("preparando");
    }

    cargarLibre() {
      if (!this.gestor.libre) return;
      this.libre = true;
      this.canastas = 0;
      this._montar();
      this._cambiar("jugando");
    }

    _montar() {
      this.fisica.cargar(this.nivel);
      this.pila = [];
      this.usados = 0;
      this.dentro = 0;
      this.perdidaHace = null;
      this.tiempo = 0;
      this.perdidas = 0;
      this._emitir("nivel", { indice: this.indice, nivel: this.nivel, libre: this.libre });
    }

    reiniciar() { if (this.libre) this.cargarLibre(); else this.cargarNivel(this.indice); }
    siguiente() { this.cargarNivel(this.libre ? this.gestor.inicial() : this.indice + 1 < this.gestor.total ? this.indice + 1 : 0); }
    hayMasNiveles() { return this.indice + 1 < this.gestor.total; }

    corriendo() { return this.estado === "jugando" || this.estado === "ganado"; }

    jugar() { if (this.estado === "preparando" || this.estado === "pausado") this._cambiar("jugando"); }
    pausar() { if (this.estado === "jugando") this._cambiar("pausado"); }
    alternar() { if (this.estado === "jugando") this.pausar(); else this.jugar(); }

    // ---------------------------------------------------------------- acciones del jugador

    // forma: lo que devuelve PBGeometria.prepararTrazo
    dibujar(forma, color) {
      const cuerpo = this.fisica.crearDibujo(forma, color);
      if (!cuerpo) return null;
      this.pila.push({ tipo: "dibujo", cuerpo });
      this.usados++;
      this._emitir("dibujo", { cuerpo });
      return cuerpo;
    }

    // Un toque sobre un dibujo: si hay chincheta ahí la quita; si no, clava una.
    alternarChincheta(p) {
      const ch = this.fisica.chinchetaEn(p);
      if (ch) { this.fisica.desclavar(ch); return "quitada"; }
      const cuerpo = this.fisica.dibujoEn(p);
      if (!cuerpo) return null;
      const nueva = this.fisica.clavar(cuerpo, p);
      this.pila.push({ tipo: "chincheta", ch: nueva });
      this._emitir("chincheta", { ch: nueva });
      return "puesta";
    }

    borrarDibujo(cuerpo) { return this.fisica.quitarDibujo(cuerpo, "borrar"); }

    // Deshace la última acción que siga existiendo (los sucesos limpian la pila).
    deshacer() {
      const a = this.pila[this.pila.length - 1];
      if (!a) return false;
      if (a.tipo === "chincheta") return this.fisica.desclavar(a.ch);
      return this.fisica.quitarDibujo(a.cuerpo, "deshacer");
    }

    // ---------------------------------------------------------------- estrellas y ayuda

    estrellasPara(usados = this.usados) {
      const e = this.nivel.estrellas || {};
      const tres = e.tres ?? 1, dos = e.dos ?? tres + 2;
      return usados <= tres ? 3 : usados <= dos ? 2 : 1;
    }

    // La ayuda es la primera solución: sus trazos y sus chinchetas (null si aún no toca).
    get trazosAyuda() {
      const s = this.nivel.soluciones;
      return !this.libre && this.conAyuda.has(this.indice) && s && s.length ? s[0].filter(Array.isArray) : null;
    }

    get chinchetasAyuda() {
      return this.trazosAyuda ? this.nivel.soluciones[0].filter((p) => p.chincheta).map((p) => p.chincheta) : [];
    }

    // Tiempo real que pasa en el nivel (lo llama el bucle del juego en cada fotograma).
    pasarTiempo(segundos) {
      if (!this.corriendo()) this.fisica.avanzarPapelera(segundos);
      if (this.estado === "ganado") return;
      this.tiempo += segundos;
      this._comprobarAyuda();
    }

    _comprobarAyuda() {
      const A = this.C.ayuda;
      if (this.libre || this.conAyuda.has(this.indice) || !(this.nivel.soluciones || []).length) return;
      if (this.tiempo >= A.tiempo || this.perdidas >= A.perdidas) {
        this.conAyuda.add(this.indice);
        this._emitir("ayuda", { trazos: this.trazosAyuda });
      }
    }

    // ---------------------------------------------------------------- simulación

    // Un paso fijo (1/60 s). El bucle del juego lo llama tantas veces como haga falta.
    actualizar() {
      if (!this.corriendo()) return;
      this.fisica.paso();
      const dt = this.C.fisica.paso / 1000;

      if (this.estado === "jugando" && this.libre) {
        // Modo libre: canasta o bola perdida, y la bola vuelve a su sitio sin parar el mundo.
        if (this.perdidaHace === null) {
          if (this.fisica.bolaEnPapelera()) this.dentro += dt; else this.dentro = 0;
          if (this.dentro >= this.C.victoria.tiempo) {
            this.dentro = 0;
            this.perdidaHace = 0;
            this.canastas++;
            this._emitir("canasta", { canastas: this.canastas });
          } else if (this.fisica.bolaFuera()) {
            this.perdidaHace = 0;
            this._emitir("perdida", {});
          }
        }
      } else if (this.estado === "jugando") {
        if (this.fisica.bolaEnPapelera()) {
          this.dentro += dt;
          if (this.dentro >= this.C.victoria.tiempo) {
            const estrellas = this.estrellasPara();
            this.gestor.completar(this.indice, estrellas);
            this._cambiar("ganado");
            this._emitir("victoria", { indice: this.indice, ultimo: !this.hayMasNiveles(), estrellas, usados: this.usados });
          }
        } else this.dentro = 0;

        if (this.perdidaHace === null && this.fisica.bolaFuera()) {
          this.perdidaHace = 0;
          this.perdidas++;
          this._emitir("perdida", {});
          this._comprobarAyuda();
        }
      }
      if (this.perdidaHace !== null) {
        this.perdidaHace += dt;
        if (this.perdidaHace >= this.C.perdida.espera) {
          this.perdidaHace = null;
          this.fisica.reiniciarBola();
          if (this.estado === "jugando" && !this.libre) this._cambiar("preparando");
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
