// Tiny Rescue: sonidos. El sintetizador, el silencio y la musiquilla son los de la plataforma
// (public/lib/sonido.js, MesaSonido); aquí, los efectos de Tiny Rescue.
//
// Cada sonido tiene un tiempo mínimo entre repeticiones: con muchos tinis a la vez no se
// convierte en ruido. También hay una musiquilla suave (pentatónica, inventada sobre la marcha).
// El navegador solo deja sonar después de un toque o una tecla: iniciar() se llama entonces.
(function (raiz) {
  "use strict";
  const CLAVE = "tinyrescue.silencio";
  const ESPERA = { globo: 0.25, pop: 0.08, charco: 0.3, sale: 0.12, salto: 0.08, aterrizar: 0.1, giro: 0.2, subir: 0.25, meta: 0.09, perdido: 0.2, chapuzon: 0.15, rebote: 0.1, portal: 0.1, pieza: 0.05 };

  class Sonido extends raiz.MesaSonido {
    constructor() { super(CLAVE, { esperas: ESPERA }); }

    // ---------------------------------------------------------------- efectos

    globo() { if (this._puede("globo")) this._tono({ f0: 400, f1: 900, dur: 0.5, vol: 0.06 }); }
    pop() { if (this._puede("pop")) { this._ruido({ dur: 0.06, vol: 0.2, f0: 2500 }); this._tono({ f0: 1200, f1: 500, dur: 0.08, vol: 0.08 }); } }
    charco() { if (this._puede("charco")) this._tono({ f0: 900, f1: 600, dur: 0.08, vol: 0.05 }); }
    baya() { if (this._puede("baya")) [1047, 1319, 1568, 2093].forEach((f, i) => this._tono({ tipo: "triangle", f0: f, dur: 0.15, vol: 0.09, retraso: i * 0.05 })); }
    sale() { if (this._puede("sale")) { this._tono({ f0: 520, f1: 880, dur: 0.12, vol: 0.12 }); } }
    salto() { if (this._puede("salto")) { this._tono({ tipo: "triangle", f0: 220, f1: 660, dur: 0.22, vol: 0.16 }); } }
    aterrizar() { if (this._puede("aterrizar")) this._ruido({ dur: 0.08, vol: 0.12, f0: 600, f1: 200 }); }
    giro() { if (this._puede("giro")) this._tono({ f0: 900, f1: 700, dur: 0.05, vol: 0.05 }); }
    subir() { if (this._puede("subir")) [700, 800, 900].forEach((f, i) => this._tono({ f0: f, dur: 0.06, vol: 0.05, retraso: i * 0.08 })); }
    meta() { if (this._puede("meta")) [784, 1047, 1319].forEach((f, i) => this._tono({ tipo: "triangle", f0: f, dur: 0.25, vol: 0.1, retraso: i * 0.06 })); }
    perdido() { if (this._puede("perdido")) this._tono({ f0: 600, f1: 1200, dur: 0.35, vol: 0.08 }); } // "plop" de burbuja hacia arriba
    chapuzon() { if (this._puede("chapuzon")) this._ruido({ dur: 0.3, vol: 0.2, f0: 900, f1: 300, q: 0.7 }); }
    rebote() { if (this._puede("rebote")) this._tono({ f0: 160, f1: 320, dur: 0.18, vol: 0.14 }); }
    portal() { if (this._puede("portal")) { this._tono({ f0: 300, f1: 1200, dur: 0.25, vol: 0.08 }); this._ruido({ dur: 0.2, vol: 0.06, f0: 3000 }); } }
    pieza() { if (this._puede("pieza")) { this._tono({ tipo: "triangle", f0: 330, f1: 220, dur: 0.1, vol: 0.18 }); this._ruido({ dur: 0.05, vol: 0.08, f0: 2000 }); } }
    quitar() { if (this._puede("pieza")) this._tono({ f0: 500, f1: 250, dur: 0.12, vol: 0.1 }); }
    no() { if (this._puede("pieza")) this._tono({ tipo: "square", f0: 180, dur: 0.12, vol: 0.05 }); }
    victoria() {
      if (!this._puede("victoria")) return;
      [523, 659, 784, 1047, 1319].forEach((f, i) => this._tono({ tipo: "triangle", f0: f, dur: 0.35, vol: 0.14, retraso: i * 0.1 }));
    }
    casi() { if (this._puede("casi")) [523, 440, 392].forEach((f, i) => this._tono({ f0: f, dur: 0.3, vol: 0.1, retraso: i * 0.14 })); }
  }

  raiz.TRSonido = Sonido;
})(typeof self !== "undefined" ? self : this);
