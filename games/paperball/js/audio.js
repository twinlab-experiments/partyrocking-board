// Paper Ball Physics: sonido (Audio Manager). Todo se sintetiza con WebAudio: no hay ficheros.
//
//   lapiz(avance, color)  rasgueo de cera mientras se dibuja (cada color suena un poco distinto)
//   materializar(color)   "plop" al convertirse el dibujo en objeto, con la nota de su color
//   impacto(v, …)         golpes proporcionales a la velocidad del choque (papel si es la bola)
//   papelera()            la bola cae dentro
//   victoria() / canasta()  fanfarria corta / más corta (modo libre)
//   perdida()             la bola se ha salido
//   muelle(), interruptor()  trampolín y botón de los niveles
//   mundo(papel)          cambia la música según el mundo
//
// Modos (botón 🔊 y tecla M): "todo" (efectos y música), "efectos" y "nada".
// La música es una melodía suave que se inventa sobre la marcha con una escala pentatónica.
// El navegador solo deja sonar después de un toque o una tecla: iniciar() se llama entonces.
(function (raiz) {
  "use strict";
  const CLAVE = "paperball.sonido";
  const MODOS = ["todo", "efectos", "nada"];

  // Una nota por color de cera (pentatónica de do): cada jugador "suena" distinto.
  const NOTAS_CERA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];

  // Música de cada mundo: escala (semitonos sobre la tónica), tónica, tempo y timbre.
  const MUSICAS = {
    cuaderno: { escala: [0, 2, 4, 7, 9], tonica: 60, tempo: 96, timbre: "triangle" },
    cuadricula: { escala: [0, 2, 5, 7, 10], tonica: 62, tempo: 108, timbre: "square" },
    noche: { escala: [0, 3, 5, 7, 10], tonica: 57, tempo: 76, timbre: "sine" },
  };
  const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

  class Sonido {
    constructor(colores = []) {
      this.ctx = null;
      this.colores = colores;
      let modo = null;
      try {
        modo = localStorage.getItem(CLAVE);
        if (!modo && localStorage.getItem("paperball.silencio") === "1") modo = "nada";
      } catch {}
      this._modo = MODOS.includes(modo) ? modo : "todo";
      this.ultimoImpacto = 0;
      this.musica = MUSICAS.cuaderno;
    }

    get modo() { return this._modo; }
    set modo(m) {
      this._modo = MODOS.includes(m) ? m : "todo";
      try { localStorage.setItem(CLAVE, this._modo); } catch {}
      if (!this.ctx) return;
      const t = this.ctx.currentTime;
      this.maestro.gain.setTargetAtTime(this._modo === "nada" ? 0 : 0.8, t, 0.02);
      this.volMusica.gain.setTargetAtTime(this._modo === "todo" ? 1 : 0, t, 0.3);
    }
    siguienteModo() { this.modo = MODOS[(MODOS.indexOf(this._modo) + 1) % MODOS.length]; return this._modo; }
    get silencio() { return this._modo === "nada"; }

    iniciar() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.maestro = this.ctx.createGain();
        this.maestro.gain.value = this.silencio ? 0 : 0.8;
        this.maestro.connect(this.ctx.destination);
        this.volMusica = this.ctx.createGain();
        this.volMusica.gain.value = this._modo === "todo" ? 1 : 0;
        this.volMusica.connect(this.maestro);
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
        this._arrancarMusica();
      }
      if (this.ctx.state === "suspended") this.ctx.resume();
    }

    get listo() { return this.ctx && this.ctx.state === "running" && !this.silencio; }

    _tono({ tipo = "sine", f0, f1 = f0, dur, vol = 0.3, retraso = 0, destino = this.maestro }) {
      const t = this.ctx.currentTime + retraso;
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = tipo;
      o.frequency.setValueAtTime(f0, t);
      o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(destino);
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

    _indiceColor(color) { return Math.max(0, this.colores.indexOf(color)); }

    // ---------------------------------------------------------------- música

    mundo(papel) { this.musica = MUSICAS[papel] || MUSICAS.cuaderno; }

    // Un programador sencillo: cada 100 ms agenda las notas del siguiente medio segundo.
    _arrancarMusica() {
      this.pasoMusica = 0;
      this.proximaNota = this.ctx.currentTime + 0.3;
      this.frase = null;
      setInterval(() => this._agendar(), 100);
    }

    _agendar() {
      if (!this.ctx || this.ctx.state !== "running" || this._modo !== "todo" || document.hidden) {
        if (this.ctx) this.proximaNota = this.ctx.currentTime + 0.1;
        return;
      }
      const M = this.musica, corchea = 60 / M.tempo / 2;
      while (this.proximaNota < this.ctx.currentTime + 0.5) {
        const k = this.pasoMusica % 16;
        // Cada frase (16 corcheas) se inventa una vez y se repite dos veces: suena a canción.
        if (k === 0 && (!this.frase || this.pasoMusica % 32 === 0)) this.frase = this._inventarFrase(M);
        const nota = this.frase[k];
        const retraso = this.proximaNota - this.ctx.currentTime;
        if (nota !== null) this._tono({ tipo: M.timbre, f0: hz(nota), dur: corchea * 1.8, vol: M.timbre === "square" ? 0.025 : 0.06, retraso, destino: this.volMusica });
        if (k % 8 === 0) {
          const bajo = M.tonica - 24 + (this.pasoMusica % 64 < 32 ? 0 : M.escala[3]);
          this._tono({ tipo: "sine", f0: hz(bajo), dur: corchea * 6, vol: 0.07, retraso, destino: this.volMusica });
        }
        this.proximaNota += corchea;
        this.pasoMusica++;
      }
    }

    _inventarFrase(M) {
      const notas = [];
      let grado = 2;
      for (let i = 0; i < 16; i++) {
        if (i % 2 === 1 && Math.random() < 0.55) { notas.push(null); continue; }
        grado = Math.max(0, Math.min(9, grado + Math.round((Math.random() - 0.5) * 3)));
        if (i === 15) grado = 0;
        notas.push(M.tonica + 12 * Math.floor(grado / 5) + M.escala[grado % 5]);
      }
      return notas;
    }

    // ---------------------------------------------------------------- efectos

    lapiz(avance, color) {
      if (!this.listo) return;
      const t = this.ctx.currentTime;
      const v = Math.min(0.22, 0.03 + avance / 120);
      this.volLapiz.gain.cancelScheduledValues(t);
      this.volLapiz.gain.setTargetAtTime(v, t, 0.015);
      this.volLapiz.gain.setTargetAtTime(0, t + 0.06, 0.05);
      // Cada color tiene su "grano": de grave (rojo) a agudo (rosa).
      const base = 2000 + this._indiceColor(color) * 380;
      this.filtroLapiz.frequency.setTargetAtTime(base + Math.random() * 1200, t, 0.03);
    }

    materializar(color) {
      if (!this.listo) return;
      const nota = NOTAS_CERA[this._indiceColor(color) % NOTAS_CERA.length];
      this._tono({ f0: nota / 2.4, f1: nota / 2, dur: 0.12, vol: 0.2 });
      this._tono({ tipo: "triangle", f0: nota, dur: 0.22, vol: 0.09, retraso: 0.03 });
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

    canasta() {
      if (!this.listo) return;
      [784, 1047, 1319].forEach((f, i) => this._tono({ tipo: "triangle", f0: f, dur: 0.25, vol: 0.14, retraso: 0.15 + i * 0.08 }));
    }

    perdida() {
      if (!this.listo) return;
      this._tono({ f0: 440, f1: 180, dur: 0.5, vol: 0.18 });
      this._tono({ tipo: "triangle", f0: 330, f1: 150, dur: 0.5, vol: 0.06, retraso: 0.05 });
    }

    muelle() {
      if (!this.listo) return;
      // ¡Boing!: un tono que sube con vibrato.
      const t = this.ctx.currentTime;
      const o = this.ctx.createOscillator(), g = this.ctx.createGain(), lfo = this.ctx.createOscillator(), lg = this.ctx.createGain();
      o.type = "triangle";
      o.frequency.setValueAtTime(160, t);
      o.frequency.exponentialRampToValueAtTime(520, t + 0.25);
      lfo.frequency.value = 28; lg.gain.value = 30;
      lfo.connect(lg).connect(o.frequency);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.22, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
      o.connect(g).connect(this.maestro);
      o.start(t); lfo.start(t); o.stop(t + 0.4); lfo.stop(t + 0.4);
    }

    interruptor() {
      if (!this.listo) return;
      this._ruido({ dur: 0.04, vol: 0.25, f0: 2500 });
      [880, 1175].forEach((f, i) => this._tono({ f0: f, dur: 0.2, vol: 0.12, retraso: 0.05 + i * 0.1 }));
      this._ruido({ dur: 0.6, vol: 0.06, f0: 400, f1: 1200, retraso: 0.15 }); // la compuerta se desliza
    }

    chincheta(quitada) {
      if (!this.listo) return;
      if (quitada) { this._tono({ tipo: "triangle", f0: 700, f1: 1100, dur: 0.07, vol: 0.12 }); return; }
      this._tono({ tipo: "triangle", f0: 1400, f1: 500, dur: 0.06, vol: 0.2 });
      this._ruido({ dur: 0.04, vol: 0.15, f0: 3000 });
    }

    borrar() {
      if (!this.listo) return;
      this._ruido({ dur: 0.35, vol: 0.18, f0: 3000, f1: 400, q: 0.8 });
    }

    ayuda() {
      if (!this.listo) return;
      [784, 988, 1175].forEach((f, i) => this._tono({ f0: f, dur: 0.4, vol: 0.08, retraso: i * 0.12 }));
    }

    boton() {
      if (!this.listo) return;
      this._tono({ f0: 660, f1: 880, dur: 0.06, vol: 0.08 });
    }
  }

  raiz.PBSonido = Sonido;
})(typeof self !== "undefined" ? self : this);
