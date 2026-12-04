// Starship Arena: el DUELO (sin DOM; también en Node: test/starshiparena.js).
//
// Cada jugador está en un lado estrecho de la mesa (el 1 a la izquierda, el 2 a la derecha) y su nave
// se queda en su mitad del tablero (la línea del medio, vertical, es un campo de fuerza que las naves
// no cruzan; los disparos sí). Se juega de la forma más
// sencilla: GIRAR la nave (la pieza, o apuntando con el dedo) y dispara sola. Se dispara a los
// meteoritos que vienen hacia cada nave y a la nave rival. Quien deja sin escudo al otro gana la
// ronda; gana el duelo quien gana 2 rondas. Los meteoritos llegan cada vez más a menudo (la
// «tormenta»), así que ninguna ronda se eterniza.
//
// Con un solo jugador, la otra nave la lleva el ordenador (un rival tranquilo: gira despacio y
// apunta con algo de error). Si llega otro jugador y pone su nave en esa base, se la queda.
//
// Es una Partida con otras reglas: las mismas operaciones semánticas, los mismos sucesos y lo
// mismo que dibujar (sin núcleo ni oleadas). Sucesos propios: ronda ({ganador, rondas}) y fin
// ({ok: true, ganador, rondas, puntos}).
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica(require("./partida.js"), require("./fisica.js"));
  else raiz.SADuelo = fabrica(raiz.SAPartida, raiz.SAFisica);
})(typeof self !== "undefined" ? self : this, function (Partida, F) {
  "use strict";

  const NIVEL = { id: "duelo", nombre: "Duelo", icono: "⚔️", pista: "Gira tu nave: dispara a los meteoritos y a tu rival", oleadas: [], duelo: true };

  class Duelo extends Partida {
    constructor(C, op = {}) { super(C, [NIVEL], op); }

    get duelo() { return true; }

    cargar() {
      super.cargar(0);
      this.nucleo = null;
      this.rondas = { 1: 0, 2: 0 };
      this.ronda = 1;
      this.ganadorRonda = null;
      this.intervalo = this.C.duelo.tormenta.intervalo;
      this.proximo = 0;
      this.energiaEn = { 1: 0, 2: 0 };
      this.turno = 1;
      for (const n of this.naves) if (n.bot) { n.vinculada = false; n.bot = false; }
    }

    oleadas() { return 0; }
    estrellas() { return 0; }
    enSuBase() { return false; }          // (en el duelo no hay hangar: se juega desde el sitio)
    _blancos(n) {
      const r = this.rival(n), lista = r && this._activa(r) ? [...this.meteoritos, r] : this.meteoritos;
      return lista.filter((b) => Math.hypot(b.x - n.x, b.y - n.y) <= this.C.duelo.alcanceAsistencia);
    }
    rival(n) { return this.naves.find((o) => o.jugador !== n.jugador && o.vinculada); }

    // La mitad de cada jugador (la izquierda o la derecha): la nave no pasa de la línea del medio.
    izquierda(n) { return n.base.x < this.C.mundo.ancho / 2; }
    moverNave(j, x, y) {
      const n = this.nave(j);
      if (!n || !n.vinculada || !n.conectada) return;
      const { ancho, alto } = this.C.mundo, r = this.C.nave.radio, medio = ancho / 2, m = r * this.C.duelo.margen;
      n.y = Math.max(r * 0.5, Math.min(alto - r * 0.5, y));
      n.x = this.izquierda(n) ? Math.max(r * 0.5, Math.min(medio - m, x)) : Math.max(medio + m, Math.min(ancho - r * 0.5, x));
    }

    // Los disparos llegan al otro lado, y la asistencia de puntería mira más lejos.
    _disparar(n, p, angulo) {
      super._disparar(n, p, angulo);
      this.disparos[this.disparos.length - 1].hasta = this.t + this.C.duelo.vidaDisparo;
    }

    // ---------------------------------------------------------------- tiempo

    actualizar(dt) {
      this.t += dt;
      const D = this.C.duelo;
      if (this.estado === "esperando") {
        if (this.naves.some((n) => n.vinculada && n.conectada)) { this.cuenta = 0; this._cambiar("cuentaAtras"); }
        return;
      }
      if (this.estado === "cuentaAtras") {
        this.cuenta += dt;
        if (this.cuenta >= this.C.cuentaAtras) {
          if (this.jugadores() === 1) this._ponerBot();
          this.proximo = this.t + 1;
          this._cambiar("jugando");
          this._emitir("ronda", { empieza: this.ronda, rondas: { ...this.rondas } });
        }
        return;
      }
      if (this.estado === "ganado") { this._mover(dt); return; }
      if (this.estado === "finRonda") {
        this._mover(dt);
        this.espera -= dt;
        if (this.espera <= 0) this._nuevaRonda();
        return;
      }
      this._tormenta(dt);
      this._programa();
      this._bot(dt);
      this._naves(dt, true);
      this._mover(dt);
      this._choques();
      this._finDeRonda();
    }

    _nuevaRonda() {
      this.ronda++;
      this.meteoritos = []; this.disparos = []; this.avisos = []; this.programa = []; this.energias = [];
      this.intervalo = this.C.duelo.tormenta.intervalo;
      for (const n of this.naves) if (n.vinculada) { const p = n.puntos, x = n.x, y = n.y; this._reponer(n); Object.assign(n, { puntos: p, x, y }); }
      this.cuenta = this.C.cuentaAtras - this.C.duelo.cuentaRonda;   // (una cuenta atrás más corta)
      this._cambiar("cuentaAtras");
    }

    // Los meteoritos llegan cada vez más a menudo, por turnos hacia cada nave; y la energía, por mitades.
    _tormenta(dt) {
      const D = this.C.duelo;
      this.intervalo = Math.max(D.tormenta.minimo, this.intervalo - D.tormenta.acelera * dt);
      if (this.t >= this.proximo) {
        this.proximo = this.t + this.intervalo;
        const tam = this.r() < 0.3 ? 3 : this.r() < 0.6 ? 2 : 1;
        this.programa.push({ tipo: "meteorito", tam, t: this.t });
      }
      const { ancho, alto } = this.C.mundo;
      for (const n of this.naves) {
        if (!n.vinculada) continue;
        if ((this.energiaEn[n.jugador] -= dt) > 0) continue;
        this.energiaEn[n.jugador] = D.energia;
        const izq = this.izquierda(n);
        this.energias.push({ x: izq ? this.r.e(180, ancho / 2 - 160) : this.r.e(ancho / 2 + 160, ancho - 180), y: this.r.e(160, alto - 160), vx: 0, vy: 0, hasta: this.t + this.C.energia.vida, nace: this.t });
      }
    }

    // Por dónde entra un meteorito: por el borde largo (arriba o abajo), sobre la mitad de la nave a la
    // que le toca, y hacia ella (con algo de desvío).
    _entrada() {
      const { ancho, alto } = this.C.mundo, r = this.r;
      const naves = this.naves.filter((n) => n.vinculada);
      let objetivo = naves.find((n) => n.jugador === this.turno) || naves[0];
      this.turno = this.turno === 1 ? 2 : 1;
      const izq = this.izquierda(objetivo);
      const arriba = r() < 0.5, y = arriba ? 30 : alto - 30, x = izq ? r.e(120, ancho / 2 - 90) : r.e(ancho / 2 + 90, ancho - 120);
      const angulo = F.norm(F.angulo(objetivo.x - x, objetivo.y - y) + r.e(-1, 1) * this.C.meteorito.desvio);
      return { x, y, angulo };
    }

    // ---------------------------------------------------------------- el rival del ordenador

    _ponerBot() {
      const libre = this.naves.find((n) => !n.vinculada);
      if (!libre) return;
      this.vincularNave(libre.jugador, { x: libre.base.x, y: libre.base.y }, { origen: "bot", forzar: true });
      libre.bot = true;
      libre.errorBot = 0; libre.cambioBot = 0;
      this._emitir("conexion", { nave: libre, suceso: "bot" });
    }

    // Mira al meteorito que más le amenaza (el más cercano que viene hacia su mitad) o, si no hay,
    // a la nave rival; gira despacio y con algo de error, y se desliza un poco hacia lo que mira.
    _bot(dt) {
      const B = this.C.duelo.bot;
      for (const n of this.naves) {
        if (!n.bot || !this._activa(n)) continue;
        if ((n.cambioBot -= dt) <= 0) { n.cambioBot = B.cambio; n.errorBot = this.r.e(-1, 1) * B.error; }
        const izq = this.izquierda(n), medio = this.C.mundo.ancho / 2;
        const amenazas = this.meteoritos.filter((m) => (izq ? m.x < medio + 80 : m.x > medio - 80));
        const rival = this.rival(n);
        const objetivo = amenazas.length ? amenazas.reduce((a, b) => (F.dist(a, n) < F.dist(b, n) ? a : b)) : rival && this._activa(rival) ? rival : null;
        if (!objetivo) continue;
        const querido = F.angulo(objetivo.x - n.x, objetivo.y - n.y) + n.errorBot;
        const giro = ((querido - n.angulo + 540) % 360) - 180, max = B.giro * dt;
        n.angulo = F.norm(n.angulo + Math.max(-max, Math.min(max, giro)));
        const dy = Math.max(-B.deslizar * dt, Math.min(B.deslizar * dt, Math.max(n.base.y - 260, Math.min(n.base.y + 260, objetivo.y)) - n.y));
        this.moverNave(n.jugador, n.x, n.y + dy);
      }
    }

    // ---------------------------------------------------------------- choques

    _choques() {
      const C = this.C, D = C.duelo;
      for (const d of [...this.disparos]) {
        if (d.de === "enemigo") continue;
        const p0 = { x: d.x0, y: d.y0 };
        // la nave rival (su escudo) primero
        const rival = this.naves.find((o) => o.jugador !== d.de && o.vinculada && !o.averiada && F.cruza(p0, d, o, this.radioEscudo(o) + d.r));
        if (rival) {
          this._quitar(this.disparos, d);
          if (this._danar(rival, D.danoDisparo, "disparo")) this._sumar(this.nave(d.de), 15);
          continue;
        }
        const m = this.meteoritos.find((e) => F.cruza(p0, d, e, e.r + d.r));
        if (!m) continue;
        this._quitar(this.disparos, d);
        m.vida--; m.golpe = this.t;
        this._emitir("impacto", { a: "meteorito", x: d.x, y: d.y, de: d.de });
        if (m.vida <= 0) this._destruir(m, d.de);
      }
      for (const n of this.naves) {
        if (!n.vinculada || n.averiada) continue;
        const R = this.radioEscudo(n);
        for (const m of [...this.meteoritos]) {
          if (Math.hypot(m.x - n.x, m.y - n.y) > R + m.r * 0.8) continue;
          if (this._danar(n, D.danoMeteorito * (m.tam === 1 ? 0.6 : 1), "meteorito")) this._destruir(m, null);
        }
      }
      for (const e of [...this.energias]) {
        const n = this.naves.find((o) => this._activa(o) && Math.hypot(o.x - e.x, o.y - e.y) <= C.nave.radio + C.energia.r);
        if (!n) continue;
        this._quitar(this.energias, e);
        n.escudo = Math.min(this.escudoMax(n), n.escudo + C.energia.escudo);
        this._cargarSuper(n, C.energia.super);
        this._sumar(n, C.energia.puntos);
        this._emitir("recogido", { nave: n, x: e.x, y: e.y });
      }
    }

    // Una nave sin escudo: la ronda es para la otra (si caen las dos a la vez, nadie suma).
    _finDeRonda() {
      const naves = this.naves.filter((n) => n.vinculada);
      const caidas = naves.filter((n) => n.averiada);
      if (!caidas.length) return;
      const vivas = naves.filter((n) => !n.averiada);
      const ganador = vivas.length === 1 && naves.length === 2 ? vivas[0].jugador : null;
      if (ganador) this.rondas[ganador]++;
      this.ganadorRonda = ganador;
      this._emitir("ronda", { ganador, rondas: { ...this.rondas } });
      if (ganador && this.rondas[ganador] >= this.C.duelo.rondas) {
        this.resultado = { ok: true, ganador, rondas: { ...this.rondas }, puntos: this.puntos, estrellas: 0 };
        this.tFin = this.t;
        this._cambiar("ganado");
        this._emitir("fin", this.resultado);
        return;
      }
      this.espera = this.C.duelo.finRonda;
      this._cambiar("finRonda");
    }
  }

  Duelo.NIVEL = NIVEL;
  return Duelo;
});
