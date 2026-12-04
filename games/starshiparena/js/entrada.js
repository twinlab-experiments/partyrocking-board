// Starship Arena: la entrada. Traduce lo que pasa en la mesa a las operaciones semánticas de la
// partida (vincularNave, moverNave, orientarNave, perderContacto, recuperarContacto). Sin DOM (se
// prueba en Node): juego.js le pasa los sucesos de la mesa.
//
// Cuatro orígenes, las mismas operaciones:
//   ficha     una ficha en pantalla (ratón, dedo, F2): pieza:cogida/movida/soltada. Mira hacia donde
//             se mueve, y la rueda la gira. Al soltarla se queda donde está y sigue jugando.
//   pareja    una pieza física de DOS contactos (parejas.js): puesta/movida/perdida/recuperada/quitada.
//             Al ponerla en su base, su rumbo se fija hacia la arena (resuelve los 180°).
//   triangulo una pieza física de TRES patas del catálogo: el tipo dice la clase de nave y el
//             triángulo, su orientación completa.
//   dedo      (experimental, ?uncontacto=1) un solo contacto: un dedo o una pieza que solo da un
//             punto. Se vincula al bajar en una base y mira hacia donde se mueve.
//
// De quién es cada pieza: la base donde se pone (zonas de salida). Una pieza que aparece fuera de
// las bases solo sirve para recuperar una nave perdida que esté cerca, y solo si no hay duda de cuál
// es (si dos naves perdidas están casi igual de cerca, hay que volver a la base: así no se cambian
// las naves entre jugadores).
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica(require("./fisica.js"));
  else raiz.SAEntrada = fabrica(raiz.SAFisica);
})(typeof self !== "undefined" ? self : this, function (F) {
  "use strict";

  class Entrada {
    // op.aMundo(x, y) → {x, y}: de px de la pantalla al mundo (identidad en las pruebas)
    // op.fijarRumbo(uid, grados): resuelve los 180° de una pieza de dos contactos (mesa.fijarRumbo)
    constructor(partida, op = {}) {
      this.partida = partida;
      this.aMundo = op.aMundo || ((x, y) => ({ x, y }));
      this.fijarRumbo = op.fijarRumbo || (() => {});
      this.clasePorPieza = op.clasePorPieza || partida.C.clasePorPieza || {};
      this.quien = new Map();       // uid de la pieza (o id del dedo) → jugador
      this.ultima = new Map();      // jugador → {x, y} donde se orientó por el movimiento la última vez
    }

    origen(p) { return p.origen === "pantalla" ? "ficha" : p.puntos === 2 ? "pareja" : p.dedo ? "dedo" : "triangulo"; }

    // ---------------------------------------------------------------- sucesos de piezas
    // tipo: cogida | puesta | movida | perdida | recuperada | quitada | soltada | tocada

    pieza(tipo, p) {
      if (tipo === "tocada" || tipo === "soltada") return;
      const j = this.quien.get(p.uid);
      const pose = this._pose(p);
      if (tipo === "perdida") { if (j) this.partida.perderContacto(j); return; }
      if (tipo === "quitada") {
        if (!j) return;
        this.partida.perderContacto(j);
        this.quien.delete(p.uid);          // la nave se queda esperando a que vuelvan a cogerla
        return;
      }
      if (tipo === "recuperada") { if (j) this._recuperar(j, p, pose); return; }
      // cogida, puesta o movida
      if (!j) return this._vincular(p, pose);
      const n = this.partida.nave(j);
      if (p.perdida) return;
      if (!n.conectada) return this._recuperar(j, p, pose);
      this.partida.moverNave(j, pose.x, pose.y);
      this._orientar(j, p, pose);
    }

    // Un dedo suelto (modo de un contacto, experimental): como una pieza de un punto.
    dedo(tipo, d) {
      const p = { uid: "dedo-" + d.id, x: d.x, y: d.y, dedo: true };
      if (tipo === "dedo:abajo") this.pieza("puesta", p);
      else if (tipo === "dedo:movido") this.pieza("movida", p);
      else if (tipo === "dedo:arriba" || tipo === "dedo:cancelado") this.pieza("quitada", p);
    }

    // Apuntar con el dedo (o el ratón), en el duelo: un toque en la mitad de un jugador gira su nave
    // hacia ahí, si es una nave de pantalla (una pieza física la gira la propia pieza). Devuelve el
    // jugador de esa mitad (o null).
    apuntar(x, y) {
      const P = this.partida, w = this.aMundo(x, y), medio = P.C.mundo.ancho / 2;
      const n = P.naves.find((o) => (o.base.x < medio) === (w.x < medio));
      if (!n) return null;
      if (n.vinculada && n.conectada && (n.origen === "ficha" || n.origen === "dedo")) P.orientarNave(n.jugador, F.angulo(w.x - n.x, w.y - n.y));
      return n.jugador;
    }

    // ---------------------------------------------------------------- interno

    _pose(p) { return this.aMundo(p.x, p.y); }

    _vincular(p, pose) {
      const P = this.partida, base = P.baseEn(pose.x, pose.y);
      if (base) {
        const n = P.nave(base.jugador);
        const libre = !n.vinculada || !n.conectada || ![...this.quien.values()].includes(base.jugador);
        if (!libre) return;
        for (const [uid, j] of this.quien) if (j === base.jugador) this.quien.delete(uid);
        const origen = this.origen(p);
        if (n.bot) P.desvincularNave(base.jugador);      // (llega un jugador: se queda la nave del ordenador)
        const clase = origen === "triangulo" ? this.clasePorPieza[p.tipo] : (p.datos && p.datos.clase);
        // en su base, la nave mira hacia la arena (o hacia donde diga una pieza de tres patas)
        const angulo = origen === "triangulo" ? p.angulo : base.angulo;
        if (!n.vinculada) P.vincularNave(base.jugador, { x: pose.x, y: pose.y, angulo }, { origen, clase });
        else P.recuperarContacto(base.jugador, { x: pose.x, y: pose.y, angulo });
        this.quien.set(p.uid, base.jugador);
        if (origen === "pareja") this.fijarRumbo(p.uid, angulo);
        this.ultima.set(base.jugador, { x: pose.x, y: pose.y });
        return;
      }
      // fuera de las bases: solo para recuperar una nave perdida cercana, sin dudas
      const perdidas = P.naves.filter((n) => n.vinculada && !n.conectada && ![...this.quien.values()].includes(n.jugador))
        .map((n) => ({ n, d: Math.hypot(n.x - pose.x, n.y - pose.y) }))
        .filter((o) => o.d <= P.C.nave.radio * P.C.nave.reconexion)
        .sort((a, b) => a.d - b.d);
      if (!perdidas.length) return;
      if (perdidas.length > 1 && perdidas[0].d > perdidas[1].d * 0.6) return;   // duda: que vuelva a su base
      const j = perdidas[0].n.jugador;
      this.quien.set(p.uid, j);
      this._recuperar(j, p, pose);
    }

    _recuperar(j, p, pose) {
      const n = this.partida.nave(j), origen = this.origen(p);
      const angulo = origen === "triangulo" ? p.angulo : n.angulo;
      const r = this.partida.recuperarContacto(j, { x: pose.x, y: pose.y, angulo });
      if (r.ok && origen === "pareja") this.fijarRumbo(p.uid, n.angulo);   // sigue mirando hacia donde miraba
      if (r.ok) this.ultima.set(j, { x: pose.x, y: pose.y });
      return r;
    }

    // Hacia dónde mira: las piezas físicas lo dicen (la de dos, si no está «dudosa»); las fichas y
    // los dedos, hacia donde se mueven (con un poco de margen, para que no tiemble). Una ficha girada
    // con la rueda (su ángulo cambia) también.
    _orientar(j, p, pose) {
      const P = this.partida, origen = this.origen(p);
      if (origen === "triangulo" || (origen === "pareja" && !p.dudoso)) return P.orientarNave(j, p.angulo);
      if (origen === "ficha" && p.ficha && p.ficha._anguloVisto !== undefined && p.angulo !== p.ficha._anguloVisto) {
        p.ficha._anguloVisto = p.angulo;
        return P.orientarNave(j, p.angulo);
      }
      if (origen === "ficha" && p.ficha) p.ficha._anguloVisto = p.angulo;
      const u = this.ultima.get(j) || pose;
      const d = Math.hypot(pose.x - u.x, pose.y - u.y);
      if (d < 14) return;
      const n = P.nave(j), a = F.angulo(pose.x - u.x, pose.y - u.y);
      // un poco de suavizado: gira hacia el movimiento sin dar saltos
      const giro = ((a - n.angulo + 540) % 360) - 180;
      P.orientarNave(j, n.angulo + giro * 0.6);
      this.ultima.set(j, { x: pose.x, y: pose.y });
    }
  }

  return Entrada;
});
