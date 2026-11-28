// sonido.js: sintetizador de la mesa (Audio Manager compartido). Todo con WebAudio, sin ficheros.
//
//   class MiSonido extends MesaSonido {
//     constructor() { super("mijuego.silencio", { esperas: { golpe: 0.1 }, musica: {...} }); }
//     golpe() { if (this._puede("golpe")) this._tono({ f0: 300, f1: 150, dur: 0.1 }); }
//   }
//
// - Cada sonido tiene un tiempo mínimo entre repeticiones (`esperas`): con mucho jaleo no se
//   convierte en ruido.
// - Silencio guardado en localStorage con la `clave` de cada juego.
// - Una musiquilla suave opcional: notas sueltas sobre una escala pentatónica, inventada sobre
//   la marcha ({base, escala, paso, vol}; musica: false para no tenerla).
// - El navegador solo deja sonar después de un toque o una tecla: iniciar() se llama entonces.
(function (raiz) {
  "use strict";

  class MesaSonido {
    constructor(clave, { esperas = {}, musica = {} } = {}) {
      this.clave = clave;
      this.esperas = esperas;
      this.opMusica = musica;
      this.ctx = null;
      this.ultimo = {};
      try { this._silencio = localStorage.getItem(clave) === "1"; } catch { this._silencio = false; }
    }

    get silencio() { return this._silencio; }
    set silencio(v) {
      this._silencio = !!v;
      try { localStorage.setItem(this.clave, v ? "1" : "0"); } catch {}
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
        if (this.opMusica) this._musica();
      }
      if (this.ctx.state === "suspended") this.ctx.resume();
    }

    get activo() { return !!this.ctx && this.ctx.state === "running" && !this._silencio; }

    _puede(nombre) {
      if (!this.activo) return false;
      const ahora = this.ctx.currentTime;
      if (ahora - (this.ultimo[nombre] || 0) < (this.esperas[nombre] || 0)) return false;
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

    _ruido({ dur, vol = 0.2, f0 = 1500, f1 = f0, q = 1, retraso = 0, tipo = "bandpass" }) {
      const t = this.ctx.currentTime + retraso;
      const s = this.ctx.createBufferSource(); s.buffer = this.ruido;
      const fl = this.ctx.createBiquadFilter(); fl.type = tipo; fl.Q.value = q;
      fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
      const g = this.ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(fl).connect(g).connect(this.maestro); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
    }

    // Cambia la musiquilla sobre la marcha (otra escala, otro tempo…): se mezcla con lo que había.
    musica(op) { this.opMusica = { ...(this.opMusica || {}), ...op }; }

    // Musiquilla: notas sueltas de marimba sobre una pentatónica, muy bajito. Lee `opMusica` en
    // cada nota, así que `musica()` la cambia sin cortarla.
    _musica() {
      this.volMusica = this.ctx.createGain();
      this.volMusica.gain.value = 0.5;
      this.volMusica.connect(this.maestro);
      let proxima = this.ctx.currentTime + 0.5, n = 0, grado = 3;
      setInterval(() => {
        if (this.ctx.state !== "running" || document.hidden) { proxima = this.ctx.currentTime + 0.2; return; }
        const { base = 392, bajo = 98, escala = [0, 2, 4, 7, 9, 12, 14, 16], paso = 0.3, vol = 0.05, tipo = "sine" } = this.opMusica || {};
        while (proxima < this.ctx.currentTime + 0.6) {
          if (n % 2 === 0 || Math.random() < 0.35) {
            grado = Math.max(0, Math.min(escala.length - 1, grado + Math.round((Math.random() - 0.5) * 3)));
            const f = base * Math.pow(2, escala[grado] / 12);
            this._tono({ tipo, f0: f, dur: 0.5, vol, retraso: proxima - this.ctx.currentTime, destino: this.volMusica });
          }
          if (n % 8 === 0) this._tono({ tipo: "triangle", f0: bajo * (n % 32 < 16 ? 1 : 1.335), dur: 1.4, vol, retraso: proxima - this.ctx.currentTime, destino: this.volMusica });
          proxima += paso; n++;
        }
      }, 120);
    }

    // Sonidos comunes de la interfaz.
    boton() { if (this.activo) this._tono({ f0: 660, f1: 880, dur: 0.06, vol: 0.07 }); }
  }

  raiz.MesaSonido = MesaSonido;
})(typeof self !== "undefined" ? self : this);
