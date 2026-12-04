// Starship Arena: sonidos, sobre el sintetizador de la plataforma (public/lib/sonido.js,
// MesaSonido). Todo sintetizado, sin ficheros; cada sonido con su tiempo mínimo entre repeticiones
// (los disparos automáticos de dos naves no se convierten en ruido) y una musiquilla espacial.
(function (raiz) {
  "use strict";
  const ESPERA = { disparo1: 0.1, disparo2: 0.1, enemigo: 0.2, impacto: 0.06, roca: 0.07, dron: 0.08, energia: 0.05, golpe: 0.2, nucleo: 0.25, aviso: 0.35, conexion: 0.2 };

  class Sonido extends raiz.MesaSonido {
    constructor() {
      // (una musiquilla de los 80: arpegios rápidos de onda cuadrada sobre una escala menor, muy bajita)
      super("starshiparena.silencio", { esperas: ESPERA, musica: { base: 220, bajo: 55, escala: [0, 3, 7, 10, 12, 15, 19, 22], paso: 0.17, vol: 0.022, tipo: "square" } });
    }

    // Cada nave suena un poco distinta (más aguda la 1, más grave la 2): se sabe de quién es el disparo.
    disparo(j, rafaga) {
      if (!this._puede("disparo" + j)) return;
      const f = j === 1 ? 1500 : 1100;
      this._tono({ tipo: "square", f0: f, f1: f * 0.45, dur: 0.07, vol: rafaga ? 0.03 : 0.022 });
    }
    disparoEnemigo() { if (this._puede("enemigo")) this._tono({ tipo: "sine", f0: 420, f1: 260, dur: 0.18, vol: 0.06 }); }
    impacto() { if (this._puede("impacto")) this._ruido({ dur: 0.05, vol: 0.08, f0: 3000, f1: 1500 }); }
    roca(tam) {
      if (!this._puede("roca")) return;
      this._ruido({ dur: 0.12 + tam * 0.06, vol: 0.12 + tam * 0.03, f0: 900 - tam * 150, f1: 120, q: 0.8 });
      this._tono({ tipo: "triangle", f0: 300 - tam * 50, f1: 80, dur: 0.15 + tam * 0.05, vol: 0.08 });
    }
    dron() {
      if (!this._puede("dron")) return;
      this._tono({ tipo: "triangle", f0: 900, f1: 200, dur: 0.25, vol: 0.1 });
      [1319, 1568].forEach((f, i) => this._tono({ f0: f, dur: 0.1, vol: 0.05, retraso: 0.08 + i * 0.05 }));
    }
    energia() { if (this._puede("energia")) [988, 1319, 1760].forEach((f, i) => this._tono({ tipo: "triangle", f0: f, dur: 0.12, vol: 0.08, retraso: i * 0.045 })); }
    golpe() { if (this._puede("golpe")) { this._ruido({ dur: 0.25, vol: 0.14, f0: 1800, f1: 300 }); this._tono({ f0: 300, f1: 140, dur: 0.2, vol: 0.08 }); } }
    nucleo() { if (this._puede("nucleo")) { this._tono({ tipo: "sawtooth", f0: 160, f1: 90, dur: 0.3, vol: 0.05 }); this._ruido({ dur: 0.2, vol: 0.08, f0: 600, f1: 200 }); } }
    averiada() { if (this.activo) [600, 450, 300, 200].forEach((f, i) => this._tono({ tipo: "triangle", f0: f, dur: 0.18, vol: 0.09, retraso: i * 0.11 })); }
    reparada() { if (this.activo) [523, 659, 784, 1047].forEach((f, i) => this._tono({ tipo: "triangle", f0: f, dur: 0.16, vol: 0.09, retraso: i * 0.07 })); }
    super() { if (this.activo) { [784, 988, 1175, 1568, 1976].forEach((f, i) => this._tono({ f0: f, dur: 0.18, vol: 0.08, retraso: i * 0.05 })); this._ruido({ dur: 0.5, vol: 0.05, f0: 5000, f1: 2000 }); } }
    aviso() { if (this._puede("aviso")) [880, 660].forEach((f, i) => this._tono({ tipo: "square", f0: f, dur: 0.09, vol: 0.035, retraso: i * 0.12 })); }
    agujero() { if (this.activo) { this._tono({ tipo: "sine", f0: 220, f1: 55, dur: 1.4, vol: 0.12 }); this._ruido({ dur: 1.2, vol: 0.06, f0: 400, f1: 80, tipo: "lowpass" }); } }
    recarga() { if (this.activo) [523, 784, 1047].forEach((f, i) => this._tono({ f0: f, dur: 0.22, vol: 0.06, retraso: i * 0.08 })); }
    conectada() { if (this._puede("conexion")) this._tono({ tipo: "triangle", f0: 440, f1: 880, dur: 0.14, vol: 0.09 }); }
    perdida() { if (this._puede("conexion")) this._tono({ tipo: "triangle", f0: 660, f1: 330, dur: 0.16, vol: 0.07 }); }
    cuenta(final) { if (this.activo) this._tono({ tipo: "square", f0: final ? 1320 : 660, dur: final ? 0.35 : 0.12, vol: 0.06 }); }
    oleada() { if (this.activo) [523, 659, 784].forEach((f, i) => this._tono({ tipo: "triangle", f0: f, dur: 0.2, vol: 0.09, retraso: i * 0.09 })); }
    superada() { if (this.activo) [659, 784, 988, 1319].forEach((f, i) => this._tono({ tipo: "triangle", f0: f, dur: 0.22, vol: 0.1, retraso: i * 0.08 })); }
    victoria() { if (this.activo) [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => this._tono({ tipo: "triangle", f0: f, dur: 0.4, vol: 0.13, retraso: i * 0.1 })); }
    derrota() { if (this.activo) [523, 466, 415, 349].forEach((f, i) => this._tono({ f0: f, dur: 0.36, vol: 0.1, retraso: i * 0.18 })); }
  }

  raiz.SASonido = Sonido;
})(typeof self !== "undefined" ? self : this);
