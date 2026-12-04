// Starship Arena: las reglas de una partida (sin DOM; también en Node: test/starshiparena.js).
//
// Toda la entrada llega por OPERACIONES SEMÁNTICAS, sea una ficha en pantalla, una pieza física de
// dos o de tres contactos o un dedo (entrada.js las traduce):
//   vincularNave(j, {x, y, angulo, origen, clase})   poner la nave del jugador j (en su base)
//   moverNave(j, x, y)  orientarNave(j, angulo)        la pieza se ha movido o girado
//   perderContacto(j)  recuperarContacto(j, pose)      la mesa deja de verla / la vuelve a ver
//   activarHabilidad(j)  desvincularNave(j)
// La partida no mueve nunca las naves: son las piezas. Los golpes quitan escudo, no las empujan.
// La base de cada jugador es su hangar: allí la nave no dispara, no recibe daño, los drones no van a
// por ella y, si está averiada, se repara. Para jugar hay que salir a la arena.
//
// Estados: esperando (a que alguien ponga su nave en su base) → cuentaAtras → jugando ⇄
// entreOleadas → ganado | perdido. Sucesos (on): estado, oleada, disparo, impacto, destruido,
// recogido, averiada, reparada, super, aviso, agujero, recarga, conexion, nucleo, fin.
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica(require("./fisica.js"));
  else raiz.SAPartida = fabrica(raiz.SAFisica);
})(typeof self !== "undefined" ? self : this, function (F) {
  "use strict";

  class Partida {
    constructor(C, niveles, op = {}) {
      this.C = C;
      this.niveles = niveles;
      this.semilla = op.semilla === undefined ? (Math.random() * 1e9) | 0 : op.semilla;
      this.oyentes = {};
      this.naves = C.bases.map((b) => ({ jugador: b.jugador, base: b, vinculada: false }));
      this.cargar(0);
    }

    on(ev, fn) { (this.oyentes[ev] = this.oyentes[ev] || []).push(fn); }
    _emitir(ev, d = {}) { for (const fn of this.oyentes[ev] || []) fn(d); }

    // ---------------------------------------------------------------- partida

    cargar(i) {
      this.indice = typeof i === "number" ? Math.max(0, Math.min(this.niveles.length - 1, i)) : this.niveles.indexOf(i);
      this.nivel = typeof i === "number" ? this.niveles[this.indice] : i;
      this.r = F.azar(this.semilla + this.indice * 7919);
      this.t = 0;
      this.estado = "esperando";
      this.oleada = -1;
      this.programa = [];
      this.meteoritos = []; this.drones = []; this.disparos = []; this.energias = [];
      this.recargas = []; this.agujeros = []; this.avisos = [];
      this.nucleo = { ...this.C.nucleo, vida: this.C.nucleo.vida, golpe: -9 };
      this.puntos = 0;
      this.resultado = null;
      this.cuenta = 0; this.espera = 0;
      for (const n of this.naves) if (n.vinculada) this._reponer(n);
      this._emitir("estado", { estado: this.estado });
    }

    reiniciar() { this.cargar(this.indice); }

    jugadores() { return this.naves.filter((n) => n.vinculada).length; }

    // ---------------------------------------------------------------- operaciones semánticas

    nave(j) { return this.naves.find((n) => n.jugador === j); }

    // ¿En qué base está este punto? (para saber de quién es una pieza que se pone)
    baseEn(x, y) {
      const r = this.C.nave.radio * this.C.radioBase;
      return this.C.bases.find((b) => Math.hypot(x - b.x, y - b.y) <= r) || null;
    }

    vincularNave(j, pose, op = {}) {
      const n = this.nave(j);
      if (!n) return { ok: false, motivo: "jugador" };
      if (!op.forzar && (!this.baseEn(pose.x, pose.y) || this.baseEn(pose.x, pose.y).jugador !== j)) return { ok: false, motivo: "fuera de su base" };
      const clase = this.C.clases[op.clase] ? op.clase : "estandar";
      Object.assign(n, { vinculada: true, origen: op.origen || "ficha", clase, x: pose.x, y: pose.y, bot: false });
      n.angulo = pose.angulo === undefined ? n.base.angulo : F.norm(pose.angulo);
      this._reponer(n);
      this._emitir("conexion", { nave: n, suceso: "vinculada" });
      return { ok: true };
    }

    desvincularNave(j) {
      const n = this.nave(j);
      if (!n || !n.vinculada) return;
      n.vinculada = false;
      this._emitir("conexion", { nave: n, suceso: "desvinculada" });
    }

    moverNave(j, x, y) {
      const n = this.nave(j);
      if (!n || !n.vinculada || !n.conectada) return;
      const { ancho, alto } = this.C.mundo;
      n.x = Math.max(0, Math.min(ancho, x)); n.y = Math.max(0, Math.min(alto, y));
    }

    orientarNave(j, angulo) {
      const n = this.nave(j);
      if (n && n.vinculada && n.conectada) n.angulo = F.norm(angulo);
    }

    perderContacto(j) {
      const n = this.nave(j);
      if (!n || !n.vinculada || !n.conectada) return;
      n.conectada = false; n.desdePerdida = this.t;
      this._emitir("conexion", { nave: n, suceso: "perdida" });
    }

    // Se vuelve a ver la pieza. Vale cerca de donde se quedó la nave o en su base; si no, la nave
    // sigue esperando (sin ventajas: no se puede «teletransportar» la nave por la arena).
    recuperarContacto(j, pose) {
      const n = this.nave(j);
      if (!n || !n.vinculada) return { ok: false, motivo: "sin nave" };
      if (n.conectada) { this.moverNave(j, pose.x, pose.y); return { ok: true }; }
      const cerca = Math.hypot(pose.x - n.x, pose.y - n.y) <= this.C.nave.radio * this.C.nave.reconexion;
      const enBase = this.baseEn(pose.x, pose.y) === n.base;
      if (!cerca && !enBase) return { ok: false, motivo: "lejos" };
      n.conectada = true; n.desconectada = false;
      n.x = pose.x; n.y = pose.y;
      if (pose.angulo !== undefined) n.angulo = F.norm(pose.angulo);
      this._emitir("conexion", { nave: n, suceso: "recuperada" });
      return { ok: true };
    }

    activarHabilidad(j) {
      const n = this.nave(j);
      if (!n || !this._activa(n) || n.super < 100) return false;
      n.super = 0; n.superHasta = this.t + this.C.super.dura;
      this._emitir("super", { nave: n, habilidad: this._clase(n).habilidad });
      return true;
    }

    // ---------------------------------------------------------------- consultas

    _clase(n) { return this.C.clases[n.clase] || this.C.clases.estandar; }
    escudoMax(n) { return this.C.nave.escudo * this._clase(n).escudo; }
    // Una nave juega si está puesta, se la ve, no está averiada y la partida está en marcha.
    _activa(n) { return n.vinculada && n.conectada && !n.averiada && (this.estado === "jugando" || this.estado === "entreOleadas"); }
    activa(n) { return this._activa(n); }
    superActivo(n) { return n.superHasta > this.t; }
    enSuBase(n) { return n.vinculada && this.baseEn(n.x, n.y) === n.base; }
    radioEscudo(n) { return this.C.nave.radio * (this.superActivo(n) && this._clase(n).habilidad === "escudo" ? 2.4 : 1.08); }
    estrellas() {
      if (!this.resultado || !this.resultado.ok) return 0;
      const v = (this.nucleo.vida / this.C.nucleo.vida) * 100, [d, t] = this.C.estrellas;
      return v >= t ? 3 : v >= d ? 2 : 1;
    }
    oleadas() { return this.nivel.oleadas.length; }
    enemigos() { return [...this.meteoritos, ...this.drones]; }
    // A qué puede apuntar la asistencia de puntería de una nave (en el duelo, también a la rival).
    _blancos(n) { return this.enemigos(); }

    _reponer(n) {
      Object.assign(n, {
        conectada: true, desconectada: false, averiada: false, escudo: this.escudoMax(n), super: 0, superHasta: -1,
        golpe: -9, invulnerableHasta: 0, cadencia: 0, enBase: 0, puntos: 0, desdePerdida: 0,
      });
    }

    // ---------------------------------------------------------------- tiempo

    actualizar(dt) {
      this.t += dt;
      const C = this.C;
      if (this.estado === "esperando") {
        if (this.naves.some((n) => n.vinculada && n.conectada)) this._cambiar("cuentaAtras");
        return;
      }
      if (this.estado === "cuentaAtras") {
        this.cuenta += dt;
        if (this.cuenta >= C.cuentaAtras) { this._cambiar("jugando"); this._oleada(0); }
        this._naves(dt, false);
        return;
      }
      if (this.estado === "ganado" || this.estado === "perdido") { this._mover(dt); return; }
      if (this.estado === "entreOleadas") {
        this.espera -= dt;
        if (this.espera <= 0) { this._cambiar("jugando"); this._oleada(this.oleada + 1); }
      }
      this._programa();
      this._naves(dt, this.estado === "jugando");
      this._mover(dt);
      this._choques();
      if (this.nucleo.vida <= 0) return this._fin(false);
      if (this.estado === "jugando" && !this.programa.length && !this.meteoritos.length && !this.drones.length && !this.avisos.some((a) => a.enemigo)) {
        if (this.oleada + 1 >= this.oleadas()) return this._fin(true);
        this._cambiar("entreOleadas");
        this.espera = C.entreOleadas;
        this._emitir("oleada", { superada: this.oleada + 1, de: this.oleadas() });
      }
    }

    _cambiar(e) { this.estado = e; this._emitir("estado", { estado: e }); }

    _fin(ok) {
      this.resultado = { ok, puntos: this.puntos, vida: this.nucleo.vida };
      this._cambiar(ok ? "ganado" : "perdido");
      this.resultado.estrellas = this.estrellas();
      this._emitir("fin", this.resultado);
    }

    // Prepara lo que sale en una oleada: cuándo y desde dónde (con su aviso antes).
    _oleada(i) {
      this.oleada = i;
      const o = this.nivel.oleadas[i], f = this.C.jugadores[Math.max(1, Math.min(2, this.jugadores()))] || 1, r = this.r;
      const cuantos = (n) => (n ? Math.max(1, Math.round(n * f)) : 0);
      const lista = [];
      (o.meteoritos || []).forEach((n, k) => { for (let m = 0; m < cuantos(n); m++) lista.push({ tipo: "meteorito", tam: 3 - k }); });
      for (let m = 0; m < cuantos(o.drones); m++) lista.push({ tipo: "dron", dispara: !!o.dispara });
      for (let k = lista.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [lista[k], lista[j]] = [lista[j], lista[k]]; }
      const inicio = this.t + 1;
      this.programa = lista.map((s, k) => ({ ...s, t: inicio + k * o.intervalo }));
      const dura = lista.length * o.intervalo;
      for (let k = 0; k < (o.energia || 0); k++) this.programa.push({ tipo: "energia", t: inicio + r.e(0.2, 1) * dura });
      if (o.recarga) this.programa.push({ tipo: "recarga", t: inicio + dura * 0.3 });
      if (o.agujero) this.programa.push({ tipo: "agujero", t: inicio + dura * 0.15 });
      this.programa.sort((a, b) => a.t - b.t);
      this._emitir("oleada", { empieza: i + 1, de: this.oleadas() });
    }

    // Lo que toca salir ya: los enemigos, con su aviso (a.t: cuándo entran de verdad).
    _programa() {
      const C = this.C;
      while (this.programa.length && this.programa[0].t <= this.t) {
        const s = this.programa.shift();
        if (s.tipo === "meteorito" || s.tipo === "dron") {
          const e = this._entrada();
          const aviso = s.tipo === "dron" ? C.dron.aviso : C.meteorito.aviso;
          this.avisos.push({ ...e, enemigo: s, t: this.t + aviso, desde: this.t });
          this._emitir("aviso", { x: e.x, y: e.y, tipo: s.tipo });
        } else if (s.tipo === "energia") {
          const p = this._sitioLibre(220);
          this.energias.push({ x: p.x, y: p.y, vx: 0, vy: 0, hasta: this.t + C.energia.vida, nace: this.t });
        } else if (s.tipo === "recarga") {
          const p = this._sitioLibre(C.recarga.r + 120);
          this.recargas.push({ x: p.x, y: p.y, r: C.recarga.r, desde: this.t, hasta: this.t + C.recarga.dura });
          this._emitir("recarga", { x: p.x, y: p.y });
        } else if (s.tipo === "agujero") {
          const p = this._sitioLibre(C.agujero.r + 150);
          this.agujeros.push({ x: p.x, y: p.y, r: C.agujero.r, desde: this.t, activo: this.t + C.agujero.aviso, hasta: this.t + C.agujero.aviso + C.agujero.dura });
          this._emitir("agujero", { x: p.x, y: p.y });
        }
      }
      // los avisos que ya han cumplido: entra el enemigo
      for (const a of [...this.avisos]) {
        if (a.t > this.t) continue;
        this.avisos.splice(this.avisos.indexOf(a), 1);
        if (a.enemigo.tipo === "meteorito") this._meteorito(a.x, a.y, a.angulo, a.enemigo.tam);
        else this._dron(a.x, a.y, a.enemigo.dispara);
      }
    }

    // Un punto del borde por el que entrar, lejos de las bases, y hacia dónde (más o menos al núcleo).
    _entrada() {
      const { ancho, alto } = this.C.mundo, r = this.r, m = 30;
      let x, y;
      for (let k = 0; k < 20; k++) {
        const lado = r.de(["izq", "der", "izq", "der", "arr", "aba"]);
        if (lado === "izq" || lado === "der") { x = lado === "izq" ? m : ancho - m; y = r.e(120, alto - 120); }
        else { x = r.e(200, ancho - 200); y = lado === "arr" ? m : alto - m; }
        if (this.C.bases.every((b) => Math.hypot(b.x - x, b.y - y) > 420)) break;
      }
      const n = this.nucleo;
      const angulo = F.norm(F.angulo(n.x - x, n.y - y) + r.e(-1, 1) * this.C.meteorito.desvio);
      return { x, y, angulo };
    }

    // Un sitio dentro de la arena lejos del núcleo, de las bases y de las naves.
    _sitioLibre(lejos) {
      const { ancho, alto } = this.C.mundo, r = this.r;
      let mejor = null, dm = -1;
      for (let k = 0; k < 30; k++) {
        const p = { x: r.e(220, ancho - 220), y: r.e(200, alto - 200) };
        const obst = [this.nucleo, ...this.C.bases, ...this.naves.filter((n) => n.vinculada)];
        const d = Math.min(...obst.map((o) => Math.hypot(o.x - p.x, o.y - p.y)));
        if (d >= lejos) return p;
        if (d > dm) { dm = d; mejor = p; }
      }
      return mejor;
    }

    _meteorito(x, y, angulo, tam, op = {}) {
      const t = this.C.meteorito.tamanos[tam], v = op.v || this.r.e(...t.v), d = F.dir(angulo);
      this.meteoritos.push({ x, y, vx: d.x * v, vy: d.y * v, r: t.r, tam, vida: t.vida, giro: this.r.e(0, 360), vgiro: this.r.e(-60, 60), forma: Math.floor(this.r() * 3), golpe: -9, dentro: false });
    }

    _dron(x, y, dispara) {
      const D = this.C.dron;
      this.drones.push({ x, y, vx: 0, vy: 0, r: D.r, vida: D.vida, dispara, disparo: this.t + this.r.e(...D.disparo.cada), golpe: -9, fase: this.r.e(0, 6.28), angulo: 0 });
    }

    // ---------------------------------------------------------------- naves

    _naves(dt, combate) {
      const C = this.C, N = C.nave;
      for (const n of this.naves) {
        if (!n.vinculada) continue;
        // sin contacto mucho tiempo: desconectada (hay que volver a cogerla)
        if (!n.conectada && !n.desconectada && this.t - n.desdePerdida >= N.perdidaLarga) {
          n.desconectada = true;
          this._emitir("conexion", { nave: n, suceso: "desconectada" });
        }
        // averiada: se repara quedándose un rato en su base
        if (n.averiada) {
          const enBase = n.conectada && this.baseEn(n.x, n.y) === n.base;
          n.enBase = enBase ? n.enBase + dt : 0;
          if (n.enBase >= N.reparar) {
            n.averiada = false; n.escudo = this.escudoMax(n); n.invulnerableHasta = this.t + 1.5;
            this._emitir("reparada", { nave: n });
          }
          continue;
        }
        if (!this._activa(n)) continue;
        // estaciones de recarga
        for (const rc of this.recargas) {
          if (Math.hypot(n.x - rc.x, n.y - rc.y) > rc.r) continue;
          n.escudo = Math.min(this.escudoMax(n), n.escudo + C.recarga.escudoPorSeg * dt);
          this._cargarSuper(n, C.recarga.superPorSeg * dt);
          n.recargando = this.t;
        }
        // agujero negro: dentro se pierde escudo (no mueve la nave: es una pieza)
        for (const a of this.agujeros) {
          if (a.activo > this.t || Math.hypot(n.x - a.x, n.y - a.y) > a.r * 0.75) continue;
          this._danar(n, C.agujero.drenaje * dt, null, true);
        }
        if (!combate || this.enSuBase(n)) continue;
        // disparo automático (con la ráfaga, tres a la vez y más deprisa)
        const clase = this._clase(n), rafaga = this.superActivo(n) && clase.habilidad === "rafaga";
        n.cadencia -= dt;
        if (n.cadencia <= 0) {
          n.cadencia = N.cadencia * clase.cadencia * (rafaga ? 0.6 : 1);
          const desde = F.dir(n.angulo);
          const origen = { x: n.x + desde.x * N.radio, y: n.y + desde.y * N.radio };
          const rumbo = F.apuntar(origen, n.angulo, this._blancos(n), N.asistencia, N.alcanceAsistencia);
          for (const d of rafaga ? [-12, 0, 12] : [0]) this._disparar(n, origen, rumbo + d);
          this._emitir("disparo", { nave: n, x: origen.x, y: origen.y, angulo: rumbo, rafaga });
        }
      }
    }

    _disparar(n, p, angulo) {
      const d = F.dir(angulo), v = this.C.nave.velocidadDisparo;
      this.disparos.push({ x: p.x, y: p.y, x0: p.x, y0: p.y, vx: d.x * v, vy: d.y * v, de: n.jugador, hasta: this.t + this.C.nave.vidaDisparo, r: 9, angulo });
    }

    _cargarSuper(n, k) {
      if (this.superActivo(n)) return;
      const antes = n.super;
      n.super = Math.min(100, n.super + k);
      if (antes < 100 && n.super >= 100) {
        if (this.C.superAutomatico !== false) this.activarHabilidad(n.jugador);
        else this._emitir("super", { nave: n, lista: true });
      }
    }

    // Quita escudo a una nave (si no está protegida). Sin escudo, la nave queda averiada.
    _danar(n, cuanto, de, continuo = false) {
      if (!n.vinculada || n.averiada || this.enSuBase(n)) return false;
      if (!n.conectada && this.t - n.desdePerdida < this.C.nave.proteccion) return false;
      if (!continuo && this.t < n.invulnerableHasta) return false;
      if (this._protegida(n)) return false;
      n.escudo -= cuanto;
      if (!continuo) { n.invulnerableHasta = this.t + this.C.nave.invulnerable; n.golpe = this.t; this._emitir("impacto", { a: "nave", nave: n, x: n.x, y: n.y, de }); }
      if (n.escudo <= 0) {
        n.escudo = 0; n.averiada = true; n.superHasta = -1; n.enBase = 0;
        this._emitir("averiada", { nave: n });
      }
      return true;
    }

    // ¿La protege el escudo grande de un compañero (o el suyo)?
    _protegida(n) {
      return this.naves.some((o) => o.vinculada && this.superActivo(o) && this._clase(o).habilidad === "escudo" && this._activa(o) && Math.hypot(o.x - n.x, o.y - n.y) <= this.radioEscudo(o));
    }

    // ---------------------------------------------------------------- movimiento

    _mover(dt) {
      const C = this.C, { ancho, alto, margen } = C.mundo;
      const fuera = (o) => o.x < -margen || o.x > ancho + margen || o.y < -margen || o.y > alto + margen;
      const activos = this.agujeros.filter((a) => a.activo <= this.t);
      const tirar = (o, k = 1) => { for (const a of activos) { const f = F.campo(a, a.r * 1.6, C.agujero.atraccion * k, o); o.vx += f.x * dt; o.vy += f.y * dt; } };
      for (const d of this.disparos) { tirar(d, 1.5); d.x0 = d.x; d.y0 = d.y; d.x += d.vx * dt; d.y += d.vy * dt; }
      this.disparos = this.disparos.filter((d) => d.hasta > this.t && !fuera(d));
      for (const m of this.meteoritos) {
        tirar(m, 0.5);
        m.x += m.vx * dt; m.y += m.vy * dt; m.giro += m.vgiro * dt;
        if (!m.dentro && !fuera(m) && m.x > 0 && m.x < ancho && m.y > 0 && m.y < alto) m.dentro = true;
      }
      // los meteoritos que salen por el otro lado se van (ya no cuentan)
      this.meteoritos = this.meteoritos.filter((m) => !(m.dentro && fuera(m)));
      // drones: van hacia la nave más cercana (si la hay cerca) o al núcleo, y se quedan dando vueltas
      const D = C.dron;
      for (const d of this.drones) {
        const objetivo = this._objetivoDron(d);
        const dx = objetivo.x - d.x, dy = objetivo.y - d.y, dist = Math.hypot(dx, dy) || 1;
        // los que disparan se quedan dando vueltas a su distancia; los demás van directos (y rebotan)
        const orbita = d.dispara ? (objetivo.r || C.nave.radio) + D.orbita * 0.6 : 0;
        let ux = dx / dist, uy = dy / dist;
        if (dist < orbita) {
          const k = Math.max(0, (orbita * 0.85 - dist) / orbita);
          const tx = -uy - ux * k * 2, ty = ux - uy * k * 2, l = Math.hypot(tx, ty) || 1;
          ux = tx / l; uy = ty / l;
        }
        d.vx += (ux * D.v - d.vx) * Math.min(1, dt * 2); d.vy += (uy * D.v - d.vy) * Math.min(1, dt * 2);
        tirar(d, 0.4);
        d.x += d.vx * dt; d.y += d.vy * dt;
        d.angulo = F.angulo(dx, dy);
        d.x = Math.max(-40, Math.min(ancho + 40, d.x)); d.y = Math.max(-40, Math.min(alto + 40, d.y));
        if (d.dispara && this.t >= d.disparo && this.estado === "jugando") {
          d.disparo = this.t + this.r.e(...D.disparo.cada);
          const a = F.angulo(objetivo.x - d.x, objetivo.y - d.y), u = F.dir(a);
          this.disparos.push({ x: d.x, y: d.y, x0: d.x, y0: d.y, vx: u.x * D.disparo.v, vy: u.y * D.disparo.v, de: "enemigo", hasta: this.t + 6, r: D.disparo.r, angulo: a });
          this._emitir("disparo", { enemigo: d, x: d.x, y: d.y, angulo: a });
        }
      }
      for (const e of this.energias) { tirar(e, 0.6); e.vx *= 1 - dt; e.vy *= 1 - dt; e.x += e.vx * dt; e.y += e.vy * dt; }
      this.energias = this.energias.filter((e) => e.hasta > this.t);
      this.recargas = this.recargas.filter((r) => r.hasta > this.t);
      this.agujeros = this.agujeros.filter((a) => a.hasta > this.t);
    }

    _objetivoDron(d) {
      let mejor = this.nucleo, dm = this.C.dron.persigue;
      for (const n of this.naves) {
        if (!this._activa(n) || this.enSuBase(n)) continue;
        const dist = Math.hypot(n.x - d.x, n.y - d.y);
        if (dist < dm) { dm = dist; mejor = { x: n.x, y: n.y, r: this.C.nave.radio, nave: n }; }
      }
      return mejor;
    }

    // ---------------------------------------------------------------- choques

    _choques() {
      const C = this.C, nucleo = this.nucleo;
      // disparos de las naves contra meteoritos y drones; disparos enemigos contra naves y núcleo
      for (const d of [...this.disparos]) {
        const p0 = { x: d.x0, y: d.y0 };
        if (d.de === "enemigo") {
          const n = this.naves.find((o) => o.vinculada && !o.averiada && F.cruza(p0, d, o, this.radioEscudo(o) + d.r));
          if (n) { this._quitar(this.disparos, d); this._danar(n, C.dron.disparo.dano, "disparo"); continue; }
          if (this.naves.some((o) => this.superActivo(o) && this._clase(o).habilidad === "escudo" && F.cruza(p0, d, o, this.radioEscudo(o)))) { this._quitar(this.disparos, d); continue; }
          if (F.cruza(p0, d, nucleo, nucleo.radio)) { this._quitar(this.disparos, d); this._golpeNucleo(C.dron.disparo.nucleo, d.x, d.y); }
          continue;
        }
        const blanco = this.enemigos().find((e) => F.cruza(p0, d, e, e.r + d.r));
        if (!blanco) continue;
        this._quitar(this.disparos, d);
        blanco.vida--; blanco.golpe = this.t;
        this._emitir("impacto", { a: this.meteoritos.includes(blanco) ? "meteorito" : "dron", x: d.x, y: d.y, de: d.de });
        if (blanco.vida <= 0) this._destruir(blanco, d.de);
      }
      // naves contra meteoritos y drones (la nave pierde escudo; el meteorito se rompe; el dron rebota)
      for (const n of this.naves) {
        if (!n.vinculada || n.averiada) continue;
        const R = this.radioEscudo(n);
        for (const m of [...this.meteoritos]) {
          if (Math.hypot(m.x - n.x, m.y - n.y) > R + m.r * 0.8) continue;
          if (!n.conectada && this.t - n.desdePerdida < C.nave.proteccion) continue;
          const t = C.meteorito.tamanos[m.tam];
          if (this.superActivo(n) && this._clase(n).habilidad === "escudo") { this._destruir(m, n.jugador); continue; }
          if (this._danar(n, t.dano, "meteorito")) this._destruir(m, null);
        }
        for (const d of this.drones) {
          const dx = d.x - n.x, dy = d.y - n.y, dist = Math.hypot(dx, dy) || 1;
          if (dist > R + d.r * 0.8) continue;
          d.vx = (dx / dist) * 320; d.vy = (dy / dist) * 320;
          this._danar(n, C.dron.dano, "dron");
        }
      }
      // energía recogida
      for (const e of [...this.energias]) {
        const n = this.naves.find((o) => this._activa(o) && Math.hypot(o.x - e.x, o.y - e.y) <= C.nave.radio + C.energia.r);
        if (!n) continue;
        this._quitar(this.energias, e);
        n.escudo = Math.min(this.escudoMax(n), n.escudo + C.energia.escudo);
        this._cargarSuper(n, C.energia.super);
        this._sumar(n, C.energia.puntos);
        this._emitir("recogido", { nave: n, x: e.x, y: e.y });
      }
      // meteoritos y drones contra el núcleo
      for (const m of [...this.meteoritos]) {
        if (Math.hypot(m.x - nucleo.x, m.y - nucleo.y) > nucleo.radio + m.r * 0.8) continue;
        this._golpeNucleo(C.meteorito.tamanos[m.tam].nucleo, m.x, m.y);
        this._destruir(m, null);
      }
      for (const d of this.drones) {
        const dx = d.x - nucleo.x, dy = d.y - nucleo.y, dist = Math.hypot(dx, dy) || 1;
        if (dist > nucleo.radio + d.r * 0.8) continue;
        d.vx = (dx / dist) * 300; d.vy = (dy / dist) * 300;
        this._golpeNucleo(C.dron.nucleo, d.x, d.y);
      }
      // los meteoritos que se tragan los agujeros negros
      for (const a of this.agujeros) {
        if (a.activo > this.t) continue;
        for (const m of [...this.meteoritos]) if (Math.hypot(m.x - a.x, m.y - a.y) < a.r * 0.25) this._destruir(m, null, true);
      }
    }

    _golpeNucleo(cuanto, x, y) {
      if (this.naves.some((o) => this.superActivo(o) && this._clase(o).habilidad === "escudo" && Math.hypot(o.x - x, o.y - y) <= this.radioEscudo(o))) return;
      this.nucleo.vida = Math.max(0, this.nucleo.vida - cuanto);
      this.nucleo.golpe = this.t;
      this._emitir("nucleo", { vida: this.nucleo.vida, x, y });
    }

    // Un meteorito se parte en dos más pequeños; un dron suelta energía a veces.
    _destruir(e, jugador, tragado = false) {
      const C = this.C;
      if (this.meteoritos.includes(e)) {
        this._quitar(this.meteoritos, e);
        if (jugador) this._sumar(this.nave(jugador), C.meteorito.tamanos[e.tam].puntos);
        if (e.tam > 1 && !tragado) {
          const a = F.angulo(e.vx, e.vy);
          for (const s of [-35, 35]) this._meteorito(e.x + F.dir(a + s * 2).x * e.r * 0.4, e.y + F.dir(a + s * 2).y * e.r * 0.4, a + s, e.tam - 1);
          for (const m of this.meteoritos.slice(-2)) m.dentro = true;
        }
        this._emitir("destruido", { tipo: "meteorito", tam: e.tam, x: e.x, y: e.y, jugador, tragado });
      } else {
        this._quitar(this.drones, e);
        if (jugador) this._sumar(this.nave(jugador), C.dron.puntos);
        if (this.r() < C.energia.deDron) this.energias.push({ x: e.x, y: e.y, vx: e.vx * 0.3, vy: e.vy * 0.3, hasta: this.t + C.energia.vida, nace: this.t });
        this._emitir("destruido", { tipo: "dron", x: e.x, y: e.y, jugador });
      }
    }

    _sumar(n, p) {
      if (!n || !n.conectada) return;      // (sin contacto no se suman puntos)
      n.puntos += p; this.puntos += p;
    }

    _quitar(lista, o) { const i = lista.indexOf(o); if (i >= 0) lista.splice(i, 1); }
  }

  return Partida;
});
