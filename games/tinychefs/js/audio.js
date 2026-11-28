// Tiny Chefs: sonidos. El sintetizador, el silencio y la musiquilla son los de la plataforma
// (public/lib/sonido.js, MesaSonido); aquí, los efectos de la cocina. Todo sintetizado.
(function (raiz) {
  "use strict";
  const ESPERA = { coger: 0.05, soltar: 0.05, no: 0.15, corte: 0.06, batir: 0.14, chisporroteo: 0.6, burbujas: 0.5, listo: 0.2, aviso: 0.4, quemado: 0.3, plato: 0.06, servido: 0.2, llegan: 0.4, contentos: 0.3, tristes: 0.3, fregar: 0.18, tirar: 0.1, voltear: 0.1, saltear: 0.1, tictac: 0.5, horno: 0.5 };

  // La musiquilla de cada nivel: otra escala y otro tempo (en la hora punta, más deprisa).
  const MUSICA = {
    "primera-ensalada": { base: 440, bajo: 110, paso: 0.3, escala: [0, 2, 4, 7, 9, 12, 14, 16] },
    hamburgueseria: { base: 392, bajo: 98, paso: 0.24, escala: [0, 3, 5, 7, 10, 12, 15, 17] },
    pizzeria: { base: 440, bajo: 110, paso: 0.25, escala: [0, 2, 4, 5, 7, 9, 11, 12] },
    pasta: { base: 349, bajo: 87, paso: 0.28, escala: [0, 2, 4, 5, 7, 9, 10, 12] },
    desayuno: { base: 523, bajo: 131, paso: 0.22, escala: [0, 2, 4, 7, 9, 12, 14, 16] },
    completo: { base: 392, bajo: 98, paso: 0.21, escala: [0, 2, 4, 7, 9, 12, 14, 16] },
    libre: { base: 466, bajo: 117, paso: 0.34, escala: [0, 2, 4, 7, 9, 12, 14, 16] },
  };
  // El carácter de cada local (locales.js): el timbre y la escala; cada nivel pone su tono y su tempo.
  const LOCAL = {
    casera: { tipo: "triangle", escala: [0, 2, 4, 7, 9, 12, 14, 16], vol: 0.045 },                 // pentatónica tranquila
    hamburgueseria: { tipo: "square", escala: [0, 3, 5, 6, 7, 10, 12, 15], vol: 0.022, paso: 0.2 }, // blues de diner
    pizzeria: { tipo: "triangle", escala: [0, 2, 4, 5, 7, 9, 11, 12], vol: 0.045, paso: 0.19 },     // mayor, ágil
    braseria: { tipo: "sine", escala: [0, 2, 3, 5, 7, 9, 10, 12], base: 330, bajo: 82, vol: 0.055, paso: 0.32 },   // dórico, cálido
    restaurante: {},
  };
  // Al servir, cada receta con su arpegio.
  const SERVIDO = {
    ensalada: [659, 784, 988, 1319], hamburguesa: [523, 659, 784, 1047], pizza: [587, 740, 880, 1175], pasta: [698, 880, 1047, 1397], tortilla: [784, 988, 1175, 1568],
    bocadillo: [587, 698, 880, 1175], crep: [880, 1047, 1319, 1760], crema: [523, 622, 784, 1047], tostadas: [659, 830, 988, 1319],
    patatas: [494, 622, 740, 988], batido: [988, 1245, 1480, 1976], perrito: [440, 554, 659, 880], tallarines: [622, 784, 932, 1245],
    chuleton: [392, 494, 587, 784], pescado: [554, 698, 831, 1109], escalivada: [466, 587, 698, 932],
  };

  class Sonido extends raiz.MesaSonido {
    constructor() { super("tinychefs.silencio", { esperas: ESPERA, musica: { base: 440, bajo: 110, paso: 0.26, vol: 0.04, tipo: "triangle" } }); }

    musicaDe(id, local) {
      // (el local manda en el timbre y la escala; el nivel, en el tono y el tempo)
      const L = LOCAL[local] || {}, N = MUSICA[id] || {};
      this._musicaNivel = { base: 440, bajo: 110, paso: 0.26, vol: 0.04, tipo: "triangle", ...N, ...L, ...(N.base && !L.base ? { base: N.base, bajo: N.bajo } : {}), ...(N.paso && !L.paso ? { paso: N.paso } : {}) };
      this.musica({ ...this._musicaNivel });
    }
    prisa(si) { const m = this._musicaNivel || {}; this.musica({ paso: (m.paso || 0.26) * (si ? 0.7 : 1) }); }
    campana() { if (this.activo) [1568, 1319, 1568, 1319].forEach((f, i) => this._tono({ tipo: "triangle", f0: f, dur: 0.25, vol: 0.08, retraso: i * 0.13 })); }
    racha(n) { if (this.activo) [0, 4, 7, 12].forEach((s, i) => this._tono({ tipo: "sine", f0: 880 * Math.pow(2, (s + Math.min(n, 8)) / 12), dur: 0.12, vol: 0.06, retraso: 0.5 + i * 0.05 })); }

    coger() { if (this._puede("coger")) this._tono({ f0: 520, f1: 760, dur: 0.07, vol: 0.08 }); }
    soltar() { if (this._puede("soltar")) { this._tono({ tipo: "triangle", f0: 300, f1: 200, dur: 0.09, vol: 0.12 }); this._ruido({ dur: 0.04, vol: 0.06, f0: 1800 }); } }
    no() { if (this._puede("no")) [330, 262].forEach((f, i) => this._tono({ tipo: "triangle", f0: f, dur: 0.12, vol: 0.07, retraso: i * 0.08 })); }
    corte() { if (this._puede("corte")) { this._ruido({ dur: 0.05, vol: 0.28, f0: 2600, f1: 900, q: 2 }); this._tono({ f0: 180, f1: 90, dur: 0.07, vol: 0.14 }); } }
    batir() { if (this._puede("batir")) this._ruido({ dur: 0.12, vol: 0.06, f0: 900, f1: 2400, q: 3 }); }
    chisporroteo() { if (this._puede("chisporroteo")) this._ruido({ dur: 0.7, vol: 0.08, f0: 5000, f1: 3500, q: 0.6, tipo: "highpass" }); }
    burbujas() { if (this._puede("burbujas")) [0, 0.12, 0.27].forEach((r) => this._tono({ f0: 300 + Math.random() * 200, f1: 700, dur: 0.08, vol: 0.05, retraso: r })); }
    horno() { if (this._puede("horno")) this._ruido({ dur: 0.5, vol: 0.08, f0: 400, f1: 900, q: 0.8 }); }
    listo() { if (this._puede("listo")) [1319, 1760].forEach((f, i) => this._tono({ f0: f, dur: 0.35, vol: 0.09, retraso: i * 0.12 })); }
    aviso() { if (this._puede("aviso")) [880, 880, 880].forEach((f, i) => this._tono({ tipo: "square", f0: f, dur: 0.05, vol: 0.03, retraso: i * 0.12 })); }
    quemado() { if (this._puede("quemado")) { this._ruido({ dur: 0.5, vol: 0.12, f0: 300, f1: 120, q: 0.7 }); this._tono({ f0: 300, f1: 150, dur: 0.4, vol: 0.06 }); } }
    plato() { if (this._puede("plato")) { this._tono({ f0: 2093, dur: 0.12, vol: 0.05 }); this._tono({ f0: 2637, dur: 0.1, vol: 0.03, retraso: 0.02 }); } }
    completo() { if (this._puede("plato")) [784, 988, 1175].forEach((f, i) => this._tono({ tipo: "triangle", f0: f, dur: 0.18, vol: 0.08, retraso: i * 0.07 })); }
    servido(receta) {
      if (!this._puede("servido")) return;
      (SERVIDO[receta] || [659, 784, 1047, 1319]).forEach((f, i) => this._tono({ tipo: "triangle", f0: f, dur: 0.22, vol: 0.11, retraso: i * 0.08 }));
      [2637, 3136].forEach((f, i) => this._tono({ f0: f, dur: 0.15, vol: 0.04, retraso: 0.35 + i * 0.06 }));   // monedas
    }
    llegan() { if (this._puede("llegan")) [988, 784].forEach((f, i) => this._tono({ f0: f, dur: 0.45, vol: 0.07, retraso: i * 0.22 })); }
    contentos() { if (this._puede("contentos")) [523, 659, 784].forEach((f, i) => this._tono({ f0: f, dur: 0.15, vol: 0.06, retraso: i * 0.06 })); }
    tristes() { if (this._puede("tristes")) this._tono({ f0: 440, f1: 330, dur: 0.5, vol: 0.06 }); }
    fregar() { if (this._puede("fregar")) this._ruido({ dur: 0.18, vol: 0.12, f0: 1200, f1: 2400, q: 1.2 }); }
    fregado() { this._tono && this.activo && [1568, 2093].forEach((f, i) => this._tono({ f0: f, dur: 0.12, vol: 0.05, retraso: i * 0.06 })); }
    tirar() { if (this._puede("tirar")) { this._ruido({ dur: 0.25, vol: 0.12, f0: 1500, f1: 300, q: 0.8 }); this._tono({ f0: 200, f1: 90, dur: 0.18, vol: 0.1, retraso: 0.12 }); } }
    voltear() { if (this._puede("voltear")) { this._tono({ tipo: "triangle", f0: 400, f1: 800, dur: 0.12, vol: 0.1 }); this.chisporroteo(); } }
    saltear() { if (this._puede("saltear")) { this._ruido({ dur: 0.2, vol: 0.09, f0: 4000, q: 0.8 }); this._tono({ tipo: "triangle", f0: 260, f1: 380, dur: 0.1, vol: 0.06 }); } }
    tictac() { if (this._puede("tictac")) this._tono({ f0: 1200, dur: 0.04, vol: 0.06 }); }
    victoria() { if (this.activo) [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => this._tono({ tipo: "triangle", f0: f, dur: 0.35, vol: 0.12, retraso: i * 0.1 })); }
    casi() { if (this.activo) [523, 440, 392].forEach((f, i) => this._tono({ f0: f, dur: 0.3, vol: 0.09, retraso: i * 0.14 })); }
  }

  raiz.TCSonido = Sonido;
})(typeof self !== "undefined" ? self : this);
