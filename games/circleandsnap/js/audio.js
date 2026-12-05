// Circle & Snap: voces, música y sonidos, sobre el sintetizador común (public/lib/sonido.js).
//
// VOCES. Cada frase (vocabulario.js) suena, por orden de preferencia:
//   1) su audio local, assets/voces/<id>.wav (lista en assets/voces/manifest.json): grabaciones
//      autorizadas o las locuciones generadas con tools/locuciones/ (fuera de Git);
//   2) la voz del sistema del navegador (speechSynthesis), sin internet: solo voces locales,
//      prefiriendo inglés de Australia, luego de Reino Unido y luego cualquiera en inglés, y cada
//      guía con su tono (indicado en la interfaz: «voz del sistema»);
//   3) en silencio, con el bocadillo de texto y el tiempo que tardaría en decirse.
// Las frases van en cola, nunca se pisan, y la música baja mientras se habla. La boca de quien
// habla se abre con el volumen real del audio (o, con la voz del sistema, a golpes de sílaba).
//
// MÚSICA original: un secuenciador sencillo con acordes, una melodía inventada con semilla para
// cada destino (sin copiar ninguna canción) y percusión suave. Cada destino tiene su estilo.
//
// Volúmenes separados (música, voces, efectos) y silencio guardado (circleandsnap.silencio).
(function (raiz) {
  "use strict";
  const V = raiz.CSVocabulario;

  // Estilos de música: tempo, tonalidad (Hz de la tónica), escala, acordes (grados), instrumento.
  const ESTILOS = {
    menu: { bpm: 96, tonica: 261.63, prog: [0, 5, 3, 4], inst: "cajita", perc: false, semilla: 11 },
    kitchen: { bpm: 112, tonica: 293.66, prog: [0, 3, 4, 0, 5, 3, 1, 4], inst: "pizz", perc: true, semilla: 23 },
    farm: { bpm: 120, tonica: 392.0, prog: [0, 3, 0, 4, 0, 3, 4, 0], inst: "banjo", perc: true, semilla: 37 },
    safari: { bpm: 100, tonica: 349.23, prog: [0, 5, 3, 4, 0, 5, 1, 4], inst: "marimba", perc: true, semilla: 51 },
    album: { bpm: 88, tonica: 261.63, prog: [0, 3, 5, 4], inst: "cajita", perc: false, semilla: 71 },
  };
  const MAYOR = [0, 2, 4, 5, 7, 9, 11];

  class Sonido extends raiz.MesaSonido {
    constructor() {
      super("circleandsnap.silencio", { musica: false, esperas: { cera: 0.07, toque: 0.12, pop: 0.06 } });
      this.cola = [];
      this.actual = null;               // {frase, fin, quien}
      this.buffers = new Map();
      this.listaVoces = null;           // ids con audio local (manifest)
      this.estilo = "menu";
      this.vozSistema = null;           // las voces del navegador elegidas
      this.modoVoz = "silencio";        // "audio" | "sistema" | "silencio" (lo que suena ahora)
      this.alHablar = null;             // (quien, frase) → avisa al juego (los guías)
      this.alCallar = null;
      this.nivelBoca = 0;
    }

    iniciar() {
      const primera = !this.ctx;
      super.iniciar();
      if (!this.ctx || !primera) return;
      this.mezcla = { musica: this.ctx.createGain(), voz: this.ctx.createGain() };
      this.mezcla.musica.gain.value = 0.55;
      this.mezcla.voz.gain.value = 1;
      this.mezcla.musica.connect(this.maestro);
      this.analizador = this.ctx.createAnalyser();
      this.analizador.fftSize = 512;
      this.mezcla.voz.connect(this.analizador);
      this.mezcla.voz.connect(this.maestro);
      this._muestras = new Float32Array(this.analizador.fftSize);
      this._secuenciador();
    }

    // ---------------------------------------------------------------- voces

    cargarVoces(base = "assets/voces/") {
      this.baseVoces = base;
      if (typeof fetch === "undefined") return Promise.resolve();
      return fetch(base + "manifest.json").then((r) => (r.ok ? r.json() : [])).then((l) => { this.listaVoces = new Set(Array.isArray(l) ? l : []); }).catch(() => { this.listaVoces = new Set(); });
    }
    tieneAudio(id) { return !!(this.listaVoces && this.listaVoces.has(id)); }

    _buffer(id) {
      if (!this.ctx || !this.tieneAudio(id)) return Promise.resolve(null);
      if (!this.buffers.has(id)) {
        this.buffers.set(id, fetch(this.baseVoces + id + ".wav").then((r) => r.arrayBuffer()).then((b) => this.ctx.decodeAudioData(b)).catch(() => null));
      }
      return this.buffers.get(id);
    }
    precargar(ids) { for (const id of ids) this._buffer(id); }

    // Elige las voces del sistema (solo locales: sin internet).
    _elegirVoces() {
      if (typeof speechSynthesis === "undefined") return null;
      const todas = speechSynthesis.getVoices().filter((v) => /^en/i.test(v.lang) && v.localService !== false);
      if (!todas.length) return null;
      const pref = (re) => todas.filter((v) => re.test(v.lang));
      const lista = [...pref(/en-AU/i), ...pref(/en-GB/i), ...pref(/en-NZ|en-IE/i), ...todas];
      const mujer = lista.find((v) => /female|zira|catherine|karen|hazel|susan|libby|natasha/i.test(v.name)) || lista[0];
      return { bluey: mujer, bingo: mujer, lista };
    }

    // Dice una frase (id de vocabulario.js) después de las que haya en cola. → promesa al terminar.
    decir(id) {
      const frase = V.frase(id);
      if (!frase) return Promise.resolve();
      return new Promise((ok) => {
        this.cola.push({ frase, ok });
        if (!this.actual) this._siguiente();
      });
    }
    callarTodo() {
      for (const c of this.cola) c.ok();
      this.cola = [];
      if (this.actual) this._fin();
      if (typeof speechSynthesis !== "undefined") try { speechSynthesis.cancel(); } catch {}
    }
    get hablando() { return !!this.actual; }

    _siguiente() {
      const item = this.cola.shift();
      if (!item) { this._duck(false); return; }
      const { frase } = item;
      this.actual = { frase, ok: item.ok, quien: frase.quien, inicio: performance.now() };
      this._duck(true);
      if (this.alHablar) this.alHablar(frase.quien, frase);
      const sinAudio = () => {
        // voz del sistema (offline) o, si no hay, el tiempo que tardaría
        const voces = this.vozSistema || (this.vozSistema = this._elegirVoces());
        if (voces && !this.silencio && typeof SpeechSynthesisUtterance !== "undefined") {
          this.modoVoz = "sistema";
          const u = new SpeechSynthesisUtterance(frase.texto);
          u.voice = voces[frase.quien]; u.lang = u.voice.lang;
          u.pitch = frase.quien === "bingo" ? 1.75 : 1.4;
          u.rate = frase.quien === "bingo" ? 0.95 : 0.9;
          u.onboundary = () => { this.golpe = performance.now(); };
          let hecho = false;
          const fin = () => { if (!hecho) { hecho = true; this._fin(); } };
          u.onend = fin; u.onerror = fin;
          setTimeout(fin, 1500 + frase.texto.length * 140);      // (por si el navegador no avisa)
          try { speechSynthesis.speak(u); } catch { fin(); }
          return;
        }
        this.modoVoz = "silencio";
        setTimeout(() => this._fin(), 700 + frase.texto.length * 55);
      };
      this._buffer(frase.id).then((buf) => {
        if (this.actual == null || this.actual.frase !== frase) return;
        if (!buf || !this.ctx || this.silencio) return sinAudio();
        this.modoVoz = "audio";
        const s = this.ctx.createBufferSource();
        s.buffer = buf; s.connect(this.mezcla.voz); s.onended = () => this._fin();
        this.actual.fuente = s;
        s.start();
      });
    }

    _fin() {
      const a = this.actual;
      if (!a) return;
      this.actual = null;
      try { a.fuente && a.fuente.stop(); } catch {}
      if (this.alCallar) this.alCallar(a.quien, a.frase);
      a.ok();
      setTimeout(() => { if (!this.actual) this._siguiente(); }, 140);
    }

    // Apertura de la boca de quien habla ahora (0–1).
    boca(quien) {
      if (!this.actual || this.actual.quien !== quien) return 0;
      if (this.modoVoz === "audio" && this.analizador) {
        this.analizador.getFloatTimeDomainData(this._muestras);
        let s = 0;
        for (const v of this._muestras) s += v * v;
        const rms = Math.sqrt(s / this._muestras.length);
        this.nivelBoca += (Math.min(1, rms * 7) - this.nivelBoca) * 0.5;
        return this.nivelBoca;
      }
      // sílabas aproximadas (unas 5 por segundo)
      const t = (performance.now() - this.actual.inicio) / 1000;
      return Math.max(0, Math.sin(t * 15) * 0.5 + 0.45) * (this.golpe && performance.now() - this.golpe < 300 ? 1 : 0.85);
    }

    _duck(on) {
      if (!this.mezcla) return;
      this.mezcla.musica.gain.setTargetAtTime(on ? 0.16 : 0.55, this.ctx.currentTime, on ? 0.08 : 0.5);
    }

    // ---------------------------------------------------------------- música

    musicaDe(estilo) { if (ESTILOS[estilo]) { this.estilo = estilo; this._compas = 0; } }

    _nota({ f, dur, tipo = "triangle", vol = 0.05, t, ataque = 0.005, filtro = 0, destino }) {
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = tipo; o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + ataque); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      let fin = g;
      if (filtro) { const fl = this.ctx.createBiquadFilter(); fl.type = "lowpass"; fl.frequency.value = filtro; g.connect(fl); fin = fl; }
      o.connect(g); fin.connect(destino || this.mezcla.musica);
      o.start(t); o.stop(t + dur + 0.05);
    }

    _instrumento(inst, f, t, vol) {
      switch (inst) {
        case "pizz": this._nota({ f, dur: 0.28, tipo: "triangle", vol, t }); this._nota({ f: f * 2, dur: 0.12, tipo: "sine", vol: vol * 0.3, t }); break;
        case "banjo": this._nota({ f, dur: 0.3, tipo: "sawtooth", vol: vol * 0.55, t, filtro: 2400 }); this._nota({ f: f * 2, dur: 0.1, tipo: "triangle", vol: vol * 0.3, t }); break;
        case "marimba": this._nota({ f, dur: 0.45, tipo: "sine", vol, t }); this._nota({ f: f * 4, dur: 0.08, tipo: "sine", vol: vol * 0.25, t }); break;
        default: this._nota({ f: f * 2, dur: 0.7, tipo: "sine", vol: vol * 0.8, t }); this._nota({ f: f * 4, dur: 0.25, tipo: "triangle", vol: vol * 0.12, t });
      }
    }

    // Una frase musical de 8 corcheas por compás, inventada con la semilla del estilo: notas del
    // acorde en las partes fuertes, de la escala en las débiles, algún silencio; la frase A se repite
    // con variaciones (A A' B A').
    _frase(E, semilla, acorde) {
      let s = semilla >>> 0;
      const r = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
      const notas = [];
      let g = acorde;
      for (let i = 0; i < 8; i++) {
        if (i % 2 && r() < 0.3) { notas.push(null); continue; }
        if (i % 2 === 0) g = acorde + [0, 2, 4][Math.floor(r() * 3)] + (r() < 0.2 ? 7 : 0);
        else g += r() < 0.5 ? 1 : -1;
        notas.push(g);
      }
      return notas;
    }

    _secuenciador() {
      let proxima = this.ctx.currentTime + 0.3;
      this._compas = 0;
      let paso = 0;
      setInterval(() => {
        if (this.ctx.state !== "running" || document.hidden) { proxima = this.ctx.currentTime + 0.2; return; }
        const E = ESTILOS[this.estilo];
        const corchea = 60 / E.bpm / 2;
        while (proxima < this.ctx.currentTime + 0.5) {
          const compas = Math.floor(paso / 8), i = paso % 8;
          const grado = E.prog[compas % E.prog.length];
          const seccion = Math.floor(compas / 4) % 4;                 // A A' B A'
          const semilla = E.semilla * 31 + (seccion === 2 ? 1000 + compas % 4 : compas % 4) + (seccion === 1 || seccion === 3 ? (i > 5 ? 7 : 0) : 0);
          const melodia = this._frase(E, semilla, grado);
          const n = melodia[i];
          const fGrado = (gr, oct = 0) => E.tonica * Math.pow(2, (MAYOR[((gr % 7) + 7) % 7] + 12 * (Math.floor(gr / 7) + oct)) / 12);
          if (n != null) this._instrumento(E.inst, fGrado(n), proxima, 0.045);
          if (i === 0 || i === 4) this._nota({ f: fGrado(grado + (i === 4 ? 4 : 0), -2), dur: corchea * 3.5, tipo: "triangle", vol: 0.06, t: proxima });
          if (i === 2 || i === 6) for (const k of [0, 2, 4]) this._nota({ f: fGrado(grado + k, -1), dur: corchea * 1.2, tipo: "sine", vol: 0.018, t: proxima });
          if (E.perc) {
            if (i === 0 || i === 4) this._golpe(proxima, 90, 0.08);
            if (i % 2 === 1) this._shaker(proxima, 0.025);
          }
          proxima += corchea; paso++;
        }
      }, 100);
    }
    _golpe(t, f, vol) {
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.frequency.setValueAtTime(f * 1.8, t); o.frequency.exponentialRampToValueAtTime(f * 0.6, t + 0.12);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
      o.connect(g).connect(this.mezcla.musica); o.start(t); o.stop(t + 0.2);
    }
    _shaker(t, vol) {
      const s = this.ctx.createBufferSource(); s.buffer = this.ruido;
      const fl = this.ctx.createBiquadFilter(); fl.type = "highpass"; fl.frequency.value = 6000;
      const g = this.ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
      s.connect(fl).connect(g).connect(this.mezcla.musica); s.start(t, Math.random() * 0.5); s.stop(t + 0.07);
    }

    // ---------------------------------------------------------------- efectos

    cera() { if (this._puede("cera")) this._ruido({ dur: 0.06, vol: 0.05, f0: 2600 + Math.random() * 900, q: 1.4 }); }
    enfoque() { if (this.activo) { this._tono({ f0: 1760, dur: 0.06, vol: 0.05 }); this._tono({ f0: 2093, dur: 0.07, vol: 0.05, retraso: 0.09 }); } }
    obturador() {
      if (!this.activo) return;
      this._ruido({ dur: 0.035, vol: 0.35, f0: 5000, q: 0.7, tipo: "highpass" });
      this._ruido({ dur: 0.06, vol: 0.25, f0: 2500, q: 1, retraso: 0.07 });
      this._tono({ tipo: "square", f0: 180, f1: 90, dur: 0.05, vol: 0.05, retraso: 0.02 });
    }
    revelar() { if (this.activo) this._ruido({ dur: 0.55, vol: 0.05, f0: 500, f1: 1400, q: 3 }); }
    vuelo() { if (this.activo) this._ruido({ dur: 0.6, vol: 0.06, f0: 600, f1: 2600, q: 0.8 }); }
    pegar() { if (this.activo) { this._tono({ f0: 520, f1: 900, dur: 0.1, vol: 0.12 }); this._tono({ tipo: "triangle", f0: 1320, dur: 0.12, vol: 0.06, retraso: 0.08 }); } }
    pop() { if (this._puede("pop")) this._tono({ f0: 300 + Math.random() * 300, f1: 900, dur: 0.08, vol: 0.08 }); }
    mal() { if (this.activo) { this._tono({ tipo: "triangle", f0: 440, f1: 330, dur: 0.18, vol: 0.07 }); this._tono({ tipo: "triangle", f0: 392, f1: 300, dur: 0.2, vol: 0.06, retraso: 0.14 }); } }
    pista() { if (this.activo) [1319, 1568, 2093].forEach((f, i) => this._tono({ f0: f, dur: 0.18, vol: 0.04, retraso: i * 0.07 })); }
    pagina() { if (this.activo) { this._ruido({ dur: 0.25, vol: 0.08, f0: 1200, f1: 3500, q: 0.6 }); } }
    fiesta() {
      if (!this.activo) return;
      [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => this._tono({ tipo: "triangle", f0: f, dur: 0.22, vol: 0.1, retraso: i * 0.11 }));
      for (let i = 0; i < 6; i++) this._ruido({ dur: 0.08, vol: 0.06, f0: 3000 + i * 300, q: 2, retraso: 0.8 + i * 0.07 });
    }
    // Los de los guías, colgados de los eventos de sus animaciones (guias.js: salta, aterriza, paso).
    brinco() { if (this._puede("brinco")) this._tono({ tipo: "triangle", f0: 420, f1: 880, dur: 0.12, vol: 0.05 }); }
    aterriza() { if (this._puede("aterriza")) { this._ruido({ dur: 0.07, vol: 0.06, f0: 260, q: 1.2 }); this._tono({ f0: 140, f1: 90, dur: 0.08, vol: 0.06 }); } }
    paso() { if (this._puede("paso")) this._ruido({ dur: 0.04, vol: 0.03, f0: 900 + Math.random() * 300, q: 1.5 }); }
    puerta() { if (this.activo) { this._tono({ tipo: "sawtooth", f0: 220, f1: 330, dur: 0.25, vol: 0.025 }); this._ruido({ dur: 0.08, vol: 0.08, f0: 400, retraso: 0.22 }); } }
    burbujas() { if (this.activo) for (let i = 0; i < 5; i++) this._tono({ f0: 300 + Math.random() * 500, f1: 900, dur: 0.06, vol: 0.05, retraso: i * 0.08 }); }
    tictac() { if (this.activo) for (let i = 0; i < 4; i++) this._tono({ tipo: "square", f0: i % 2 ? 1800 : 1500, dur: 0.02, vol: 0.04, retraso: i * 0.35 }); }
    hojas() { if (this.activo) this._ruido({ dur: 0.4, vol: 0.05, f0: 3000, f1: 1500, q: 0.7 }); }
    viento() { if (this.activo) this._ruido({ dur: 1.0, vol: 0.06, f0: 500, f1: 900, q: 0.5 }); }
    brillo() { if (this.activo) [1568, 1976, 2349, 3136].forEach((f, i) => this._tono({ f0: f, dur: 0.15, vol: 0.035, retraso: i * 0.06 })); }

    // Animales y cosas al tocarlas (sintetizados: caricaturas, no grabaciones).
    voz(sonido) {
      if (!this.activo || !this._puede("toque")) return;
      const T = (o) => this._tono(o), N = (o) => this._ruido(o);
      switch (sonido) {
        case "mu": T({ tipo: "sawtooth", f0: 140, f1: 110, dur: 0.9, vol: 0.06 }); T({ tipo: "sine", f0: 280, f1: 220, dur: 0.9, vol: 0.05 }); break;
        case "oink": for (let i = 0; i < 2; i++) { T({ tipo: "square", f0: 260, f1: 180, dur: 0.12, vol: 0.05, retraso: i * 0.18 }); N({ dur: 0.1, vol: 0.05, f0: 700, q: 4, retraso: i * 0.18 }); } break;
        case "bee": for (let i = 0; i < 6; i++) T({ tipo: "sawtooth", f0: 330 + (i % 2) * 20, f1: 320, dur: 0.1, vol: 0.04, retraso: i * 0.08 }); break;
        case "relincho": for (let i = 0; i < 7; i++) T({ tipo: "triangle", f0: 700 - i * 50 + (i % 2) * 120, dur: 0.08, vol: 0.06, retraso: i * 0.07 }); break;
        case "cloc": for (let i = 0; i < 4; i++) T({ tipo: "square", f0: 600 + (i === 3 ? 300 : 0), f1: 420, dur: 0.06, vol: 0.05, retraso: i * 0.12 }); break;
        case "cuac": for (let i = 0; i < 2; i++) { T({ tipo: "sawtooth", f0: 520, f1: 380, dur: 0.14, vol: 0.05, retraso: i * 0.22 }); N({ dur: 0.12, vol: 0.04, f0: 1200, q: 5, retraso: i * 0.22 }); } break;
        case "miau": T({ tipo: "triangle", f0: 600, f1: 900, dur: 0.18, vol: 0.06 }); T({ tipo: "triangle", f0: 900, f1: 500, dur: 0.35, vol: 0.06, retraso: 0.17 }); break;
        case "guau": for (let i = 0; i < 2; i++) { T({ tipo: "square", f0: 300, f1: 200, dur: 0.1, vol: 0.06, retraso: i * 0.2 }); N({ dur: 0.08, vol: 0.06, f0: 900, q: 2, retraso: i * 0.2 }); } break;
        case "rugido": N({ dur: 0.9, vol: 0.1, f0: 300, f1: 140, q: 0.8, tipo: "lowpass" }); T({ tipo: "sawtooth", f0: 110, f1: 80, dur: 0.9, vol: 0.05 }); break;
        case "trompeta": T({ tipo: "sawtooth", f0: 420, f1: 620, dur: 0.6, vol: 0.06 }); T({ tipo: "square", f0: 840, f1: 1240, dur: 0.5, vol: 0.02 }); break;
        case "mmm": T({ tipo: "sine", f0: 180, f1: 160, dur: 0.6, vol: 0.08 }); break;
        case "uuaa": [500, 700, 900, 1200].forEach((f, i) => T({ tipo: "sine", f0: f, f1: f * 1.4, dur: 0.14, vol: 0.06, retraso: i * 0.13 })); break;
        case "pio": [2200, 2600, 2400].forEach((f, i) => T({ f0: f, f1: f * 1.2, dur: 0.07, vol: 0.05, retraso: i * 0.09 })); break;
        case "croac": for (let i = 0; i < 2; i++) { T({ tipo: "square", f0: 160, f1: 120, dur: 0.12, vol: 0.05, retraso: i * 0.2 }); N({ dur: 0.1, vol: 0.05, f0: 500, q: 6, retraso: i * 0.2 }); } break;
        case "crujir": for (let i = 0; i < 3; i++) N({ dur: 0.05, vol: 0.12, f0: 2500, q: 1.5, retraso: i * 0.05 }); break;
        case "tintineo": [2637, 3136].forEach((f, i) => T({ f0: f, dur: 0.25, vol: 0.05, retraso: i * 0.06 })); break;
        case "chapoteo": N({ dur: 0.25, vol: 0.08, f0: 900, f1: 300, q: 2 }); break;
        case "brillo": this.brillo(); break;
        default: T({ f0: 300, f1: 600, dur: 0.15, vol: 0.08 });          // boing
      }
    }
  }

  Sonido.ESTILOS = ESTILOS;
  raiz.CSSonido = Sonido;
})(typeof self !== "undefined" ? self : this);
