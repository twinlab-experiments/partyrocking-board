// Paper Ball Physics: sonido (Audio Manager). Todo se sintetiza con WebAudio: no hay ficheros.
//
//   lapiz(avance)   rasgueo de cera mientras se dibuja (más fuerte cuanto más rápido)
//   materializar()  "plop" al convertirse el dibujo en objeto
//   impacto(v, …)   golpes proporcionales a la velocidad del choque (papel si es la bola)
//   papelera()      la bola cae dentro
//   victoria()      fanfarria corta
//   perdida()       la bola se ha salido
// El navegador solo deja sonar después de un toque o una tecla: iniciar() se llama entonces.
(function (raiz) {
  "use strict";
  const CLAVE = "paperball.silencio";

  class Sonido {
    constructor() {
      this.ctx = null;
      try { this._silencio = localStorage.getItem(CLAVE) === "1"; } catch { this._silencio = false; }
      this.ultimoImpacto = 0;
    }

    get silencio() { return this._silencio; }
    set silencio(v) {
      this._silencio = !!v;
      try { localStorage.setItem(CLAVE, v ? "1" : "0"); } catch {}
      if (this.maestro) this.maestro.gain.setTargetAtTime(v ? 0 : 0.8, this.ctx.currentTime, 0.02);
    }

    iniciar() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.maestro = this.ctx.createGain();
        this.maestro.gain.value = this._silencio ? 0 : 0.8;
        this.maestro.connect(this.ctx.destination);
        // Ruido blanco reutilizable
        const n = this.ctx.sampleRate * 2;
        this.ruido = this.ctx.createBuffer(1, n, this.ctx.sampleRate);
        const d = this.ruido.getChannelData(0);
        for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
        // Lápiz: ruido continuo, filtrado, con volumen que sube al dibujar
        const src = this.ctx.createBufferSource();
        src.buffer = this.ruido; src.loop = true;
        this.filtroLapiz = this.ctx.createBiquadFilter();
        this.filtroLapiz.type = "bandpass"; this.filtroLapiz.frequency.value = 3200; this.filtroLapiz.Q.value = 0.9;
        this.volLapiz = this.ctx.createGain(); this.volLapiz.gain.value = 0;
        src.connect(this.filtroLapiz).connect(this.volLapiz).connect(this.maestro);
        src.start();
      }
      if (this.ctx.state === "suspended") this.ctx.resume();
    }

    get listo() { return this.ctx && this.ctx.state === "running" && !this._silencio; }

    _tono({ tipo = "sine", f0, f1 = f0, dur, vol = 0.3, retraso = 0 }) {
      const t = this.ctx.currentTime + retraso;
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = tipo;
      o.frequency.setValueAtTime(f0, t);
      o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(this.maestro);
      o.start(t); o.stop(t + dur + 0.02);
    }

    _ruido({ dur, vol = 0.3, filtro = "bandpass", f0 = 2000, f1 = f0, q = 1, retraso = 0 }) {
      const t = this.ctx.currentTime + retraso;
      const s = this.ctx.createBufferSource();
      s.buffer = this.ruido;
      const fl = this.ctx.createBiquadFilter();
      fl.type = filtro; fl.Q.value = q;
      fl.frequency.setValueAtTime(f0, t);
      fl.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(fl).connect(g).connect(this.maestro);
      s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.02);
    }

    lapiz(avance) {
      if (!this.listo) return;
      const t = this.ctx.currentTime;
      const v = Math.min(0.22, 0.03 + avance / 120);
      this.volLapiz.gain.cancelScheduledValues(t);
      this.volLapiz.gain.setTargetAtTime(v, t, 0.015);
      this.volLapiz.gain.setTargetAtTime(0, t + 0.06, 0.05);
      this.filtroLapiz.frequency.setTargetAtTime(2600 + Math.random() * 1600, t, 0.03);
    }

    materializar() {
      if (!this.listo) return;
      this._tono({ f0: 220, f1: 620, dur: 0.12, vol: 0.22 });
      this._tono({ tipo: "triangle", f0: 880, f1: 1320, dur: 0.1, vol: 0.06, retraso: 0.04 });
      this._ruido({ dur: 0.08, vol: 0.08, f0: 4000 });
    }

    impacto(v, { bola = false, masa = 5 } = {}) {
      if (!this.listo) return;
      const ahora = this.ctx.currentTime;
      if (ahora - this.ultimoImpacto < 0.035) return;
      this.ultimoImpacto = ahora;
      const vol = Math.min(1, (v - 1.5) / 10);
      if (vol <= 0.02) return;
      if (bola) {
        // papel arrugado
        this._ruido({ dur: 0.07, vol: 0.25 * vol, filtro: "highpass", f0: 2500, q: 0.7 });
        this._ruido({ dur: 0.05, vol: 0.15 * vol, f0: 1200, retraso: 0.03 });
      } else {
        const grave = Math.max(60, 200 - Math.min(masa, 40) * 3.5);
        this._tono({ tipo: "triangle", f0: grave * 1.4, f1: grave, dur: 0.14, vol: 0.35 * vol });
        this._ruido({ dur: 0.1, vol: 0.2 * vol, filtro: "lowpass", f0: 900, f1: 300 });
      }
    }

    papelera() {
      if (!this.listo) return;
      this._ruido({ dur: 0.3, vol: 0.2, f0: 700, f1: 3500, q: 1.2 });
      this._tono({ f0: 523, dur: 0.35, vol: 0.15, retraso: 0.08 });
      this._tono({ f0: 784, dur: 0.3, vol: 0.1, retraso: 0.1 });
    }

    victoria() {
      if (!this.listo) return;
      [523, 659, 784, 1047, 1319].forEach((f, i) => this._tono({ tipo: "triangle", f0: f, dur: 0.35, vol: 0.18, retraso: 0.25 + i * 0.09 }));
      for (let i = 0; i < 8; i++) this._tono({ f0: 2000 + Math.random() * 2000, dur: 0.12, vol: 0.04, retraso: 0.7 + i * 0.06 });
    }

    perdida() {
      if (!this.listo) return;
      this._tono({ f0: 440, f1: 180, dur: 0.5, vol: 0.18 });
      this._tono({ tipo: "triangle", f0: 330, f1: 150, dur: 0.5, vol: 0.06, retraso: 0.05 });
    }

    boton() {
      if (!this.listo) return;
      this._tono({ f0: 660, f1: 880, dur: 0.06, vol: 0.08 });
    }
  }

  raiz.PBSonido = Sonido;
})(typeof self !== "undefined" ? self : this);
