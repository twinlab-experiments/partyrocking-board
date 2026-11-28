// Tiny Rescue: adaptador de las piezas de la mesa (fase 2: piezas físicas).
//
// Escucha los sucesos de la plataforma (pieza:puesta / pieza:movida / pieza:quitada, que
// emite mesa.js cuando reconoce una pieza física por sus tres patas) y los traduce a las
// mismas operaciones del gestor de piezas que usa el arrastre:
//   puesta   → colocar({tipo, id: "mesa-<uid>", x, y, orient})
//   movida   → mover / rotar
//   quitada  → la pieza se queda donde estaba, marcada "sin contacto", durante `espera`
//              segundos; si vuelve a aparecer cerca (la pantalla la perdió un momento) se
//              recupera, y si no, se quita.
//
// MAPA dice qué pieza del catálogo de la mesa (public/lib/catalogo.js) hace de qué pieza del
// juego. Cuando se fabriquen las piezas de Tiny Rescue, basta con añadirlas al catálogo y aquí.
// La orientación sale del ángulo de la pieza (0 = hacia arriba de la pantalla, en grados).
(function (raiz) {
  "use strict";
  const Piezas = raiz.TRPiezas;

  const MAPA = {
    "ficha-roja": "puente",
    "ficha-azul": "rampa",
    "ficha-verde": "escalera",
    "ficha-amarilla": "barrera",
    "comodin": "trampolin",
  };

  function orientacion(tipo, angulo = 0) {
    const os = Piezas.tipo(tipo).orientaciones;
    const a = ((angulo % 360) + 360) % 360;
    if (os.includes("arriba")) return a < 30 || a > 330 ? "arriba" : a < 180 ? "der" : "izq";
    if (os.includes("der")) return a < 180 ? "der" : "izq";
    return os[0];
  }

  class AdaptadorMesa {
    constructor({ mesa, piezas, escena, mapa = MAPA, espera = 4, alCambiar = () => {} }) {
      this.piezas = piezas;
      this.escena = escena;
      this.mapa = mapa;
      this.espera = espera;
      this.alCambiar = alCambiar;
      this.perdidas = new Map();   // id → temporizador
      mesa.on("pieza:puesta", (p) => this._puesta(p));
      mesa.on("pieza:movida", (p) => this._movida(p));
      mesa.on("pieza:quitada", (p) => this._quitada(p));
    }

    _datos(p) {
      const tipo = this.mapa[p.tipo];
      if (!tipo || p.origen === "pantalla") return null; // las fichas en pantalla no son piezas del juego
      const q = this.escena.pantallaAMundo(p.x, p.y);
      return { tipo, id: "mesa-" + p.uid, x: q.x, y: q.y, orient: orientacion(tipo, p.angulo) };
    }

    _puesta(p) {
      const d = this._datos(p);
      if (!d) return;
      // ¿Es una pieza que la pantalla perdió hace un momento? Se recupera la misma.
      for (const [id, temporizador] of this.perdidas) {
        const vieja = this.piezas.pieza(id);
        if (vieja && vieja.tipo === d.tipo && Math.hypot(vieja.x - d.x, vieja.y - d.y) < 80) {
          clearTimeout(temporizador);
          this.perdidas.delete(id);
          this.piezas.conContacto(id);
          this.piezas.mover(id, d.x, d.y, d.orient);
          this.alCambiar();
          return;
        }
      }
      this.piezas.colocar(d);
      this.alCambiar();
    }

    _movida(p) {
      const d = this._datos(p);
      if (!d || !this.piezas.pieza(d.id)) return;
      this.piezas.mover(d.id, d.x, d.y, d.orient);   // si el sitio no vale, se queda donde estaba
    }

    _quitada(p) {
      const d = this._datos(p);
      if (!d || !this.piezas.pieza(d.id)) return;
      this.piezas.sinContacto(d.id);
      this.perdidas.set(d.id, setTimeout(() => {
        this.perdidas.delete(d.id);
        this.piezas.quitar(d.id);
        this.alCambiar();
      }, this.espera * 1000));
    }
  }

  raiz.TRAdaptadorMesa = AdaptadorMesa;
  raiz.TRAdaptadorMesa.MAPA = MAPA;
  raiz.TRAdaptadorMesa.orientacion = orientacion;
})(typeof self !== "undefined" ? self : this);
