// Paper Ball Physics: entrada (Input Manager).
//
// Pointer Events sobre el lienzo: ratón, dedo o lápiz funcionan igual, y cada puntero va por
// su cuenta (varios jugadores a la vez en la mesa). Usa los eventos "coalesced" para no
// perder puntos cuando el ratón o el dedo van rápido.
//
//   empezar en un sitio libre        dibujar
//   toque corto sobre un dibujo      clavar una chincheta (o quitarla, si se toca la chincheta)
//   mantener pulsado un dibujo       borrarlo (un círculo enseña cuánto falta)
//   clic derecho sobre un dibujo     borrarlo al momento (atajo con ratón)
//
// Nota para la fase de piezas físicas: este módulo lee los Pointer Events directamente para
// tener la menor latencia posible al dibujar. Cuando haya piezas, habrá que ignorar los
// toques que el Seguidor de mesa.js identifique como patas de una pieza.
(function (raiz) {
  "use strict";
  const C = raiz.PBConfig;

  class Entrada {
    // acciones: { tocar(p), borrar(cuerpo), objetivoEn(p) → {cuerpo} | null,
    //             alEmpezar(), alAvanzar(avance, color), alTerminar(cuerpo) }
    constructor(canvas, { render, dibujo, acciones }) {
      this.canvas = canvas;
      this.render = render;
      this.dibujo = dibujo;
      this.acciones = acciones;
      this.activos = new Set();      // punteros que están dibujando
      this.pulsaciones = new Map();  // punteros pulsando un dibujo: {p, cuerpo, t0, movido, hecho}
      this.activa = true;            // el editor la apaga mientras se edita
      const mundo = (e) => render.pantallaAMundo(e.clientX, e.clientY);
      const T = C.toque;

      canvas.addEventListener("pointerdown", (e) => {
        if (!this.activa) return;
        if (e.pointerType === "mouse" && e.button !== 0 && e.button !== 2) return;
        // En el duelo hay dos entradas sobre el mismo lienzo: cada una atiende su mitad.
        if (render.contiene && !render.contiene(e.clientX, e.clientY)) return;
        e.preventDefault();
        acciones.alEmpezar && acciones.alEmpezar();
        const id = e.pointerId, p = mundo(e);
        const objetivo = acciones.objetivoEn(p);
        if (objetivo) {
          if (e.button === 2) { if (objetivo.cuerpo) acciones.borrar(objetivo.cuerpo); return; }
          const pulsa = { p, cuerpo: objetivo.cuerpo, t0: performance.now(), movido: false, hecho: false };
          pulsa.temporizador = setTimeout(() => {
            if (pulsa.movido || pulsa.hecho || !pulsa.cuerpo) return;
            pulsa.hecho = true;
            acciones.borrar(pulsa.cuerpo);
          }, T.borrar * 1000);
          this.pulsaciones.set(id, pulsa);
          try { canvas.setPointerCapture(id); } catch {}
          return;
        }
        if (e.button === 2) return;
        if (!dibujo.empezar(id, p)) return;
        this.activos.add(id);
        try { canvas.setPointerCapture(id); } catch {}
      });

      canvas.addEventListener("pointermove", (e) => {
        const pulsa = this.pulsaciones.get(e.pointerId);
        if (pulsa) {
          const q = mundo(e);
          if (Math.hypot(q.x - pulsa.p.x, q.y - pulsa.p.y) > T.mover) pulsa.movido = true;
          return;
        }
        if (!this.activos.has(e.pointerId)) return;
        e.preventDefault();
        const eventos = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
        let avance = 0;
        for (const ev of eventos.length ? eventos : [e]) avance += dibujo.mover(e.pointerId, mundo(ev));
        const trazo = dibujo.trazos.get(e.pointerId);
        if (avance > 0 && acciones.alAvanzar) acciones.alAvanzar(avance, trazo && trazo.color);
      });

      const fin = (e, cancelado = false) => {
        const pulsa = this.pulsaciones.get(e.pointerId);
        if (pulsa) {
          this.pulsaciones.delete(e.pointerId);
          clearTimeout(pulsa.temporizador);
          const corto = (performance.now() - pulsa.t0) / 1000 <= T.toqueMax;
          if (!cancelado && !pulsa.hecho && !pulsa.movido && corto) acciones.tocar(pulsa.p);
          return;
        }
        if (!this.activos.delete(e.pointerId)) return;
        if (cancelado) { dibujo.cancelar(e.pointerId); return; }
        const cuerpo = dibujo.terminar(e.pointerId);
        if (acciones.alTerminar) acciones.alTerminar(cuerpo);
      };
      canvas.addEventListener("pointerup", (e) => fin(e));
      canvas.addEventListener("pointercancel", (e) => fin(e, true));
      canvas.addEventListener("lostpointercapture", (e) => { if (this.activos.has(e.pointerId) || this.pulsaciones.has(e.pointerId)) fin(e); });
    }

    // Para el renderizador: el progreso (0–1) de cada "mantener pulsado para borrar".
    progresoBorrado() {
      const out = [];
      const ahora = performance.now();
      for (const p of this.pulsaciones.values()) {
        if (p.movido || p.hecho || !p.cuerpo) continue;
        const u = ((ahora - p.t0) / 1000 - 0.15) / (C.toque.borrar - 0.15);
        if (u > 0) out.push({ x: p.p.x, y: p.p.y, u: Math.min(1, u) });
      }
      return out;
    }

    cancelarTodo() {
      for (const id of this.activos) this.dibujo.cancelar(id);
      this.activos.clear();
      for (const p of this.pulsaciones.values()) clearTimeout(p.temporizador);
      this.pulsaciones.clear();
    }
  }

  raiz.PBEntrada = Entrada;
})(typeof self !== "undefined" ? self : this);
