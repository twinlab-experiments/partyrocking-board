// Paper Ball Physics: entrada (Input Manager).
//
// Pointer Events sobre el lienzo: ratón, dedo o lápiz funcionan igual. Cada puntero dibuja su
// propio trazo, así que varios jugadores pueden dibujar a la vez en la mesa. Usa los eventos
// "coalesced" para no perder puntos cuando el ratón o el dedo van rápido.
//
// Nota para la fase de piezas físicas: este módulo lee los Pointer Events directamente para
// tener la menor latencia posible al dibujar. Cuando haya piezas, habrá que ignorar los
// toques que el Seguidor de mesa.js identifique como patas de una pieza.
(function (raiz) {
  "use strict";

  class Entrada {
    constructor(canvas, { render, dibujo, alEmpezar, alAvanzar, alTerminar }) {
      this.canvas = canvas;
      this.render = render;
      this.dibujo = dibujo;
      this.activos = new Set();
      const mundo = (e) => render.pantallaAMundo(e.clientX, e.clientY);

      canvas.addEventListener("pointerdown", (e) => {
        if (e.pointerType === "mouse" && e.button !== 0) return;
        e.preventDefault();
        alEmpezar && alEmpezar();
        const id = e.pointerId;
        if (!dibujo.empezar(id, mundo(e))) return;
        this.activos.add(id);
        try { canvas.setPointerCapture(id); } catch {}
      });

      canvas.addEventListener("pointermove", (e) => {
        if (!this.activos.has(e.pointerId)) return;
        e.preventDefault();
        const eventos = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
        let avance = 0;
        for (const ev of eventos.length ? eventos : [e]) avance += dibujo.mover(e.pointerId, mundo(ev));
        if (avance > 0 && alAvanzar) alAvanzar(avance);
      });

      const fin = (e) => {
        if (!this.activos.delete(e.pointerId)) return;
        const cuerpo = dibujo.terminar(e.pointerId);
        if (alTerminar) alTerminar(cuerpo);
      };
      canvas.addEventListener("pointerup", fin);
      canvas.addEventListener("pointercancel", (e) => { if (this.activos.delete(e.pointerId)) dibujo.cancelar(e.pointerId); });
      canvas.addEventListener("lostpointercapture", (e) => { if (this.activos.has(e.pointerId)) fin(e); });
    }

    cancelarTodo() {
      for (const id of this.activos) this.dibujo.cancelar(id);
      this.activos.clear();
    }
  }

  raiz.PBEntrada = Entrada;
})(typeof self !== "undefined" ? self : this);
