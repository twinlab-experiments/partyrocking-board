// Tiny Chefs: adaptador de utensilios físicos (Physical Tool Input Adapter, fase 2). Preparado,
// aún sin piezas fabricadas.
//
// Escucha los sucesos de las piezas físicas de la mesa (pieza:puesta / movida / quitada, que emite
// mesa.js al reconocer las tres patas de una pieza) y los traduce a las MISMAS operaciones
// semánticas que el ratón y los dedos:
//   un utensilio de "mantener" (batidor, cuchara, esponja, molinillo) apoyado y moviéndose sobre
//   su estación                → empezarAccion … terminarAccion
//   un utensilio de "toques" (cuchillo, espátula) que se mueve sobre su estación
//                              → un toque cada `paso` px de recorrido
//
// La pantalla no sabe qué utensilio es cada pieza: lo dice MAPA (tipo de pieza del catálogo de la
// mesa → utensilio). Si una pieza no está en el MAPA, vale el utensilio ELEGIDO en la barra (un
// toque en un utensilio lo elige): identificación asistida.
//
// Pérdida de contacto: si la pantalla deja de ver la pieza, la acción sigue `espera` segundos; si
// la pieza vuelve a aparecer cerca, continúa como si nada.
//
// Patas y dedos: las patas de una pieza también llegan como Pointer Events (y la entrada las
// tomaría por dedos). Al reconocerse una pieza, los gestos recién empezados bajo ella se cancelan:
// eran sus patas. Pero si debajo hay dedos que ya se estaban usando (moviéndose o desde hace un
// rato), la "pieza" es en realidad tres dedos que han coincidido con su forma: se ignora.
(function (raiz) {
  "use strict";

  const MAPA = {
    "ficha-roja": "cuchillo",
    "ficha-amarilla": "batidor",
    "ficha-azul": "cuchara",
    "ficha-verde": "esponja",
  };

  class AdaptadorUtensilios {
    constructor({ mesa, cocina, escena, aMundo, entrada = null, mapa = MAPA, paso = 60, espera = 1.2, radio = 130, alUsar = () => {} }) {
      Object.assign(this, { cocina, escena, aMundo, entrada, mapa, paso, espera, radio, alUsar });
      this.ignoradas = new Set();   // uids de "piezas" que eran dedos
      this.C = escena.C;
      this.piezas = new Map();      // uid → {u, x, y, recorrido, est, i, accion, temporizador}
      mesa.on("pieza:puesta", (p) => this._puesta(p));
      mesa.on("pieza:movida", (p) => this._movida(p));
      mesa.on("pieza:quitada", (p) => this._quitada(p));
    }

    _utensilio(p) { return this.mapa[p.tipo] || this.escena.seleccionado || null; }

    _puesta(p) {
      if (p.origen === "pantalla") return;     // las fichas en pantalla no son utensilios
      // ¿una pieza que se perdió un momento?
      for (const [uid, e] of this.piezas) {
        if (e.temporizador && Math.hypot(e.cx - p.x, e.cy - p.y) < 120) {
          clearTimeout(e.temporizador); e.temporizador = null;
          this.piezas.delete(uid); this.piezas.set(p.uid, e);
          this._movida(p);
          return;
        }
      }
      const u = this._utensilio(p);
      if (!u) return;
      const q = this.aMundo(p.x, p.y);
      if (this.entrada) {
        const cerca = this.entrada.gestosCerca(q.x, q.y, this.radio);
        if (cerca.some((g) => g.movido || g.edad > 400)) { this.ignoradas.add(p.uid); return; }   // dedos en uso
        for (const g of cerca) this.entrada.cancelarGesto(g.id);                                  // eran sus patas
      }
      this.piezas.set(p.uid, { u, q: "mesa-" + p.uid, x: q.x, y: q.y, cx: p.x, cy: p.y, recorrido: 0, accion: false });
      this._sobre(this.piezas.get(p.uid), 0);
    }

    _movida(p) {
      if (this.ignoradas.has(p.uid)) return;
      const e = this.piezas.get(p.uid);
      if (!e) return;
      const q = this.aMundo(p.x, p.y);
      const d = Math.hypot(q.x - e.x, q.y - e.y);
      Object.assign(e, { x: q.x, y: q.y, cx: p.x, cy: p.y });
      this._sobre(e, d);
    }

    _sobre(e, d) {
      const def = this.C.utensilios[e.u];
      const dest = this.escena.destinoEn(e.x, e.y);
      const est = dest && dest.tipo === "estacion" && def.estaciones.includes(dest.est) ? dest.est : null;
      this.escena.utensiliosFisicos.set(e.u, { x: e.x, y: e.y });
      if (!est) { if (e.accion) { this.cocina.terminarAccion(e.q); e.accion = false; } return; }
      if (def.como === "toques") {
        e.recorrido += d;
        while (e.recorrido >= this.paso) { e.recorrido -= this.paso; this.alUsar(e.u, est, dest.i, this.cocina.utensilio(e.q, e.u, est, dest.i)); }
      } else if (!e.accion) {
        e.accion = this.cocina.utensilio(e.q, e.u, est, dest.i).ok;
      }
    }

    _quitada(p) {
      if (this.ignoradas.delete(p.uid)) return;
      const e = this.piezas.get(p.uid);
      if (!e) return;
      e.temporizador = setTimeout(() => {
        this.piezas.delete(p.uid);
        this.cocina.terminarAccion(e.q);
        this.escena.utensiliosFisicos.delete(e.u);
      }, this.espera * 1000);
    }
  }

  raiz.TCAdaptadorUtensilios = AdaptadorUtensilios;
  raiz.TCAdaptadorUtensilios.MAPA = MAPA;
})(typeof self !== "undefined" ? self : this);
