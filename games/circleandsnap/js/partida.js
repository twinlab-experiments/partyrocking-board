// Circle & Snap: las reglas de una expedición (sin DOM; test/circleandsnap.js las prueba).
//
// Una expedición = un destino y sus seis misiones («Find the apple!»). Toda la entrada pasa por
// las operaciones semánticas de aquí; el dibujo, el sonido y las animaciones escuchan los sucesos.
//
//   const p = new CSPartida(C, CSEscenarios.destino("kitchen"), { semilla, nivel, hechas })
//   p.empezarTrazo(id, punto)  p.moverTrazo(id, punto)  p.terminarTrazo(id) → resultado
//   p.cancelarTrazo(id)        p.tocar(punto) → objeto o prop tocado (o null)
//   p.confirmarCaptura()       cuando la foto ha llegado al álbum: siguiente misión
//   p.pedirPista()             el botón de repetir (también sube la ayuda si hace falta)
//   p.actualizar(dt)           mueve los animales y lleva el tiempo de las pistas
//   p.on(suceso, fn)
//
// Sucesos: "mision" {palabra, n, total} · "acierto" {objeto, resultado} · "fallo" {tipo, objeto?,
// palabra} · "pista" {nivel, objeto} · "trazos:cancelados" · "captura" {palabra, n} ·
// "completada" {destino} · "toque" {objeto | prop}
//
// Sin temporizador, vidas ni penalizaciones: los fallos solo traen pistas. Mientras se confirma una
// captura no se aceptan más círculos (dos manos a la vez no hacen dos fotos de lo mismo).
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica(require("./reconocimiento.js"), require("./escenarios.js"));
  else raiz.CSPartida = fabrica(raiz.CSReconocimiento, raiz.CSEscenarios);
})(typeof self !== "undefined" ? self : this, function (R, E) {
  "use strict";

  function azar(semilla) {                       // mulberry32: la misma partida con la misma semilla
    let s = semilla >>> 0;
    return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function barajar(lista, r) {
    const a = lista.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  class Partida {
    constructor(C, destino, { semilla = Date.now() % 1e9, nivel = 1, hechas = [] } = {}) {
      this.C = C;
      this.destino = destino;
      this.nivel = nivel;                        // 1: la palabra con su dibujo · 2: solo la voz
      this.r = azar(semilla);
      this.oyentes = new Map();
      this.trazos = new Map();                   // id del puntero → {puntos, color}
      this.colores = 0;
      this.t = 0;
      this.estado = "mision";                    // mision | capturando | completada
      this.colocar();
      // las que ya están en el álbum van al final (se pueden repetir para mejorar la foto)
      const orden = barajar(destino.objetivos, this.r);
      this.misiones = orden.filter((p) => !hechas.includes(p)).concat(orden.filter((p) => hechas.includes(p)));
      this.n = 0;
      this.fallos = 0;
      this.pista = 0;
      this.tMision = 0;
    }

    on(ev, fn) { if (!this.oyentes.has(ev)) this.oyentes.set(ev, new Set()); this.oyentes.get(ev).add(fn); return () => this.oyentes.get(ev).delete(fn); }
    emitir(ev, dato) { for (const fn of this.oyentes.get(ev) || []) fn(dato); }

    // Reparte los objetos entre los sitios: primero los objetivos, los más exigentes antes; los
    // distractores solo si queda sitio. Los sitios de cada tipo, al azar.
    colocar() {
      const libres = barajar(this.destino.sitios, this.r);
      // (cada perfil del destino trae sus figuras, con su silueta; si no, las de siempre)
      const defDe = (palabra) => (this.destino.figuras && this.destino.figuras[palabra]) || E.OBJETOS[palabra];
      const poner = (palabra, objetivo) => {
        const def = defDe(palabra);
        const valen = libres.filter((s) => def.sitios.includes(s.tipo));
        if (!valen.length) return null;
        const s = valen[Math.floor(this.r() * valen.length)], k = s.escala || 1;
        libres.splice(libres.indexOf(s), 1);
        return { uid: palabra, palabra, objetivo, def, x: s.x, y: s.y, x0: s.x, y0: s.y, escala: k, sitio: s.tipo,
          dir: this.r() < 0.5 ? -1 : 1, fase: this.r() * 10, destino: s.x, pausa: this.r() * 3, reaccion: 0 };
      };
      const porExigencia = (a, b) => defDe(a).sitios.length - defDe(b).sitios.length;
      this.objetos = [];
      for (const p of this.destino.objetivos.slice().sort(porExigencia)) { const o = poner(p, true); if (o) this.objetos.push(o); }
      for (const p of barajar(this.destino.distractores, this.r)) { const o = poner(p, false); if (o) this.objetos.push(o); }
      // de atrás adelante (los de más arriba, detrás)
      this.objetos.sort((a, b) => a.y0 - b.y0);
    }

    objeto(uid) { return this.objetos.find((o) => o.uid === uid) || null; }
    get palabra() { return this.misiones[this.n] || null; }
    get objetivo() { return this.objeto(this.palabra); }
    get total() { return this.misiones.length; }

    // La silueta de un objeto donde está ahora (elipse en px del mundo).
    forma(o) {
      const f = o.def.forma, k = o.escala;
      return { x: o.x + f.x * k, y: o.y + f.y * k, rx: f.rx * k, ry: f.ry * k };
    }

    empezar() { this.tMision = 0; this.emitir("mision", { palabra: this.palabra, n: this.n, total: this.total, primera: true }); }

    // ---------------------------------------------------------------- trazos

    empezarTrazo(id, p) {
      if (this.estado !== "mision") return false;
      const color = this.C.ceras[this.colores++ % this.C.ceras.length];
      this.trazos.set(id, { puntos: [{ x: p.x, y: p.y }], color });
      return true;
    }

    moverTrazo(id, p) {
      const t = this.trazos.get(id);
      if (!t) return 0;
      const u = t.puntos[t.puntos.length - 1], d = Math.hypot(p.x - u.x, p.y - u.y);
      if (d < 3 || t.puntos.length >= this.C.trazo.maxPuntos) return 0;
      t.puntos.push({ x: p.x, y: p.y });
      return d;
    }

    cancelarTrazo(id) { return this.trazos.delete(id); }

    terminarTrazo(id) {
      const t = this.trazos.get(id);
      if (!t) return null;
      this.trazos.delete(id);
      if (this.estado !== "mision") return null;
      const candidatos = this.objetos.map((o) => ({ uid: o.uid, forma: this.forma(o) }));
      const res = R.analizar(t.puntos, candidatos, this.C);
      res.color = t.color;
      res.puntos = t.puntos;
      if (res.tipo === "corto") return res;                       // un toque: lo trata tocar()
      const palabra = this.palabra;
      if (res.tipo === "objeto" && res.uid === palabra) {
        this.estado = "capturando";
        const o = this.objeto(res.uid);
        o.reaccion = 1;
        if (this.trazos.size) { this.trazos.clear(); this.emitir("trazos:cancelados", {}); }
        this.emitir("acierto", { objeto: o, resultado: res, palabra, n: this.n });
        return res;
      }
      this.fallos++;
      const otro = res.uid ? this.objeto(res.uid) : null;
      if (otro) otro.reaccion = 1;
      this.emitir("fallo", { tipo: res.tipo === "objeto" ? "otro" : res.tipo, objeto: otro, palabra, resultado: res });
      this._subirPista(false);
      return res;
    }

    // Un toque corto: el objeto o el prop de debajo reacciona (no cuenta como intento).
    tocar(p) {
      for (let i = this.objetos.length - 1; i >= 0; i--) {
        const o = this.objetos[i], f = this.forma(o);
        if (((p.x - f.x) / f.rx) ** 2 + ((p.y - f.y) / f.ry) ** 2 <= 1) { o.reaccion = 1; this.emitir("toque", { objeto: o }); return o; }
      }
      for (const pr of this.destino.props) {
        const z = pr.zona;
        const dentro = z ? p.x >= z[0] && p.x <= z[2] && p.y >= z[1] && p.y <= z[3]
          : pr.r ? Math.hypot(p.x - pr.x, p.y - pr.y) <= pr.r : pr.ancho && p.x >= pr.x && p.x <= pr.x + pr.ancho && p.y >= pr.y && p.y <= pr.y + pr.alto;
        if (dentro) { this.emitir("toque", { prop: pr }); return pr; }
      }
      return null;
    }

    // ---------------------------------------------------------------- misiones y pistas

    confirmarCaptura() {
      if (this.estado !== "capturando") return;
      const palabra = this.palabra;
      this.emitir("captura", { palabra, n: this.n });
      this.n++;
      this.fallos = 0; this.pista = 0; this.tMision = 0;
      if (this.n >= this.misiones.length) { this.estado = "completada"; this.emitir("completada", { destino: this.destino.id }); return; }
      this.estado = "mision";
      this.emitir("mision", { palabra: this.palabra, n: this.n, total: this.total });
    }

    pedirPista() {
      if (this.estado !== "mision") return;
      this._subirPista(true);
    }

    _subirPista(pedida) {
      const P = this.C.pistas;
      let nivel = 0;
      P.fallos.forEach((f, i) => { if (this.fallos >= f) nivel = i + 1; });
      P.espera.forEach((s, i) => { if (this.tMision >= s) nivel = Math.max(nivel, i + 1); });
      if (pedida) nivel = Math.max(nivel, Math.min(3, this.pista + (this.nivel === 2 && this.pista === 0 ? 1 : 0)) || 1);
      if (nivel > this.pista || pedida) {
        this.pista = Math.max(this.pista, nivel);
        this.emitir("pista", { nivel: this.pista, objeto: this.objetivo, palabra: this.palabra, pedida });
      }
    }

    // ---------------------------------------------------------------- tiempo

    actualizar(dt) {
      this.t += dt;
      if (this.estado === "mision") {
        this.tMision += dt;
        const antes = this.pista;
        const P = this.C.pistas;
        let nivel = antes;
        P.espera.forEach((s, i) => { if (this.tMision >= s) nivel = Math.max(nivel, i + 1); });
        if (nivel > antes) { this.pista = nivel; this.emitir("pista", { nivel, objeto: this.objetivo, palabra: this.palabra, pedida: false }); }
      }
      // los animales pasean (más despacio mientras alguien dibuja; quieto el que se fotografía)
      const lento = this.trazos.size ? this.C.lentoAlDibujar : 1;
      for (const o of this.objetos) {
        if (o.reaccion > 0) o.reaccion = Math.max(0, o.reaccion - dt * 1.2);
        const m = o.def.mov;
        if (!m || (this.estado === "capturando" && o.uid === this.palabra)) continue;
        if (o.def.anim === "volar") {
          o.fase += dt * m.vel * lento;
          o.x = o.x0 + Math.sin(o.fase) * m.rx;
          o.y = o.y0 + Math.sin(o.fase * 2.1) * m.ry;
          o.dir = Math.cos(o.fase) >= 0 ? 1 : -1;
          continue;
        }
        if (o.pausa > 0) { o.pausa -= dt; o.andando = false; continue; }
        const d = o.destino - o.x;
        if (Math.abs(d) < 2) {
          o.pausa = 1.5 + this.r() * 4;
          o.destino = o.x0 + (this.r() * 2 - 1) * m.rango;
          o.andando = false;
          continue;
        }
        o.dir = Math.sign(d);
        o.andando = true;
        o.x += Math.sign(d) * Math.min(Math.abs(d), m.vel * o.escala * lento * dt);
      }
    }
  }

  Partida.azar = azar;
  Partida.barajar = barajar;
  return Partida;
});
