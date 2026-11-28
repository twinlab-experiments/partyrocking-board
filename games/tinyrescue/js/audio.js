// Tiny Rescue: sonido (Audio Manager). Todo sintetizado con WebAudio, sin ficheros.
//
// Cada sonido tiene un tiempo mínimo entre repeticiones: con muchos tinis a la vez no se
// convierte en ruido. También hay una musiquilla suave (pentatónica, inventada sobre la marcha).
// El navegador solo deja sonar después de un toque o una tecla: iniciar() se llama entonces.
(function (raiz) {
  "use strict";
  const CLAVE = "tinyrescue.silencio";
  const ESPERA = { globo: 0.25, pop: 0.08, charco: 0.3, sale: 0.12, salto: 0.08, aterrizar: 0.1, giro: 0.2, subir: 0.25, meta: 0.09, perdido: 0.2, chapuzon: 0.15, rebote: 0.1, portal: 0.1, pieza: 0.05 };

  class Sonido {
    constructor() {
      this.ctx = null;
      this.ultimo = {};
      try { this._silencio = localStorage.getItem(CLAVE) === "1"; } catch { this._silencio = false; }
    }

    get silencio() { return this._silencio; }
    set silencio(v) {
      this._silencio = !!v;
      try { localStorage.setItem(CLAVE, v ? "1" : "0"); } catch {}
      if (this.maestro) this.maestro.gain.setTargetAtTime(v ? 0 : 0.7, this.ctx.currentTime, 0.03);
    }

    iniciar() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.maestro = this.ctx.createGain();
        this.maestro.gain.value = this._silencio ? 0 : 0.7;
        this.maestro.connect(this.ctx.destination);
        const n = this.ctx.sampleRate;
        this.ruido = this.ctx.createBuffer(1, n, n);
        const d = this.ruido.getChannelData(0);
        for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
        this._musica();
      }
      if (this.ctx.state === "suspended") this.ctx.resume();
    }

    _puede(nombre) {
      if (!this.ctx || this.ctx.state !== "running" || this._silencio) return false;
      const ahora = this.ctx.currentTime;
      if (ahora - (this.ultimo[nombre] || 0) < (ESPERA[nombre] || 0)) return false;
      this.ultimo[nombre] = ahora;
      return true;
    }

    _tono({ tipo = "sine", f0, f1 = f0, dur, vol = 0.2, retraso = 0, destino = this.maestro }) {
      const t = this.ctx.currentTime + retraso;
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = tipo;
      o.frequency.setValueAtTime(f0, t);
      o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(destino); o.start(t); o.stop(t + dur + 0.02);
    }

    _ruido({ dur, vol = 0.2, f0 = 1500, f1 = f0, q = 1, retraso = 0 }) {
      const t = this.ctx.currentTime + retraso;
      const s = this.ctx.createBufferSource(); s.buffer = this.ruido;
      const fl = this.ctx.createBiquadFilter(); fl.type = "bandpass"; fl.Q.value = q;
      fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
      const g = this.ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(fl).connect(g).connect(this.maestro); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
    }

    // Musiquilla: notas sueltas de marimba sobre una pentatónica, muy bajito.
    _musica() {
      this.volMusica = this.ctx.createGain();
      this.volMusica.gain.value = 0.5;
      this.volMusica.connect(this.maestro);
      const escala = [0, 2, 4, 7, 9, 12, 14, 16];
      let proxima = this.ctx.currentTime + 0.5, paso = 0, grado = 3;
      setInterval(() => {
        if (this.ctx.state !== "running" || document.hidden) { proxima = this.ctx.currentTime + 0.2; return; }
        while (proxima < this.ctx.currentTime + 0.6) {
          if (paso % 2 === 0 || Math.random() < 0.35) {
            grado = Math.max(0, Math.min(escala.length - 1, grado + Math.round((Math.random() - 0.5) * 3)));
            const f = 392 * Math.pow(2, escala[grado] / 12);
            this._tono({ tipo: "sine", f0: f, dur: 0.5, vol: 0.05, retraso: proxima - this.ctx.currentTime, destino: this.volMusica });
          }
          if (paso % 8 === 0) this._tono({ tipo: "triangle", f0: 98 * (paso % 32 < 16 ? 1 : 1.335), dur: 1.4, vol: 0.05, retraso: proxima - this.ctx.currentTime, destino: this.volMusica });
          proxima += 0.3; paso++;
        }
      }, 120);
    }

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
    boton() { if (this.ctx && this.ctx.state === "running" && !this._silencio) this._tono({ f0: 660, f1: 880, dur: 0.06, vol: 0.07 }); }
    victoria() {
      if (!this._puede("victoria")) return;
      [523, 659, 784, 1047, 1319].forEach((f, i) => this._tono({ tipo: "triangle", f0: f, dur: 0.35, vol: 0.14, retraso: i * 0.1 }));
    }
    casi() { if (this._puede("casi")) [523, 440, 392].forEach((f, i) => this._tono({ f0: f, dur: 0.3, vol: 0.1, retraso: i * 0.14 })); }
  }

  raiz.TRSonido = Sonido;
})(typeof self !== "undefined" ? self : this);
