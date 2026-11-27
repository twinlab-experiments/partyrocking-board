// fichas.js: fichas dibujadas en la pantalla que se cogen y arrastran con el dedo o el ratón.
//
// Es la forma de jugar de la fase 1, antes de tener piezas físicas. Una ficha se comporta
// como una pieza: sale en mesa.piezas() (con origen "pantalla") y emite los mismos sucesos
// pieza:* que darán las piezas físicas. Así los juegos no cambiarán cuando lleguen.
//
//   const f = mesa.ficha({ tipo: "ficha-roja", x: 200, y: 300 });
//
// Sucesos (solo los que provoca un jugador; lo que hace el juego por código no emite nada):
//   pieza:cogida   al poner el dedo (o el ratón) encima
//   pieza:movida   mientras se arrastra o se gira
//   pieza:tocada   al soltarla sin haberla movido (un toque o un clic)
//   pieza:soltada  al soltarla. Siempre llega después de cogida: cogida y soltada van en pareja
//
// Varios jugadores pueden arrastrar fichas distintas a la vez (cada ficha sigue su propio dedo).
(function () {
  "use strict";

  let siguiente = 1;
  let encima = 10; // z-index: la última ficha cogida queda por encima de las demás
  const UMBRAL_MM = 3; // lo que hay que mover el dedo para que cuente como arrastre y no como toque

  class MesaFicha {
    // op: tipo, x, y (px, centro), angulo, tamano (mm de diámetro), contenido (texto o Element),
    //     color, nombre, arrastrable (true), girable (false), clase, capa (elemento padre), datos
    constructor(mesa, op = {}) {
      const t = mesa.tipo(op.tipo) || {};
      this.mesa = mesa;
      this.uid = "f" + siguiente++;
      this.tipo = op.tipo || "ficha";
      this.nombre = op.nombre || t.nombre || this.tipo;
      this.color = op.color || t.color || "#94a3b8";
      this.x = op.x ?? innerWidth / 2;
      this.y = op.y ?? innerHeight / 2;
      this.angulo = op.angulo || 0;
      this.tamano = op.tamano || (t.radio ? 2 * t.radio + 10 : 40);
      this.arrastrable = op.arrastrable !== false;
      this.girable = !!op.girable;
      this.datos = op.datos || {};
      this.puntero = null;

      const el = (this.el = document.createElement("div"));
      el.className = "mesa-ficha" + (op.clase ? " " + op.clase : "");
      el.dataset.ficha = this.uid;
      el.style.setProperty("--c", this.color);
      if (this.girable) el.appendChild(Object.assign(document.createElement("span"), { className: "mesa-ficha-frente" }));
      const cont = document.createElement("span");
      cont.className = "mesa-ficha-contenido";
      if (op.contenido instanceof Element) cont.appendChild(op.contenido);
      else if (op.contenido != null) cont.textContent = op.contenido;
      el.appendChild(cont);
      (op.capa || document.body).appendChild(el);
      this._entrada();
      this._pintar();
    }

    get xMm() { return this.mesa.pxAMm(this.x); }
    get yMm() { return this.mesa.pxAMm(this.y); }

    // Lo que reciben los sucesos y mesa.piezas(): la misma forma que una pieza física.
    instantanea() {
      return {
        uid: this.uid, tipo: this.tipo, nombre: this.nombre, color: this.color,
        x: this.x, y: this.y, angulo: this.angulo, xMm: this.xMm, yMm: this.yMm,
        perdida: false, origen: "pantalla", datos: this.datos, ficha: this,
      };
    }

    // Mover o quitar por código. Ojo: con piezas físicas el juego NO podrá hacerlo
    // (tendrá que pedírselo a los jugadores). Úsalo con cabeza: colocar al empezar,
    // encajar en una casilla, devolver una ficha tras un movimiento no válido…
    mover(x, y, angulo = this.angulo) {
      this.x = x; this.y = y; this.angulo = angulo;
      this._pintar();
      return this;
    }

    quitar() {
      this.el.remove();
      this.mesa._quitarFicha(this);
    }

    _emitir(tipo) { this.mesa._emitirPieza(tipo, this.instantanea()); }

    _pintar() {
      const d = this.mesa.mmAPx(this.tamano);
      const s = this.el.style;
      s.width = s.height = d + "px";
      s.margin = `${-d / 2}px 0 0 ${-d / 2}px`;
      s.fontSize = d * 0.5 + "px";
      s.transform = `translate(${this.x}px, ${this.y}px) rotate(${this.angulo}deg)`;
    }

    _entrada() {
      const el = this.el;
      el.addEventListener("pointerdown", (e) => {
        if (this.puntero !== null || (e.pointerType === "mouse" && e.button !== 0)) return;
        e.preventDefault();
        this.puntero = e.pointerId;
        try { el.setPointerCapture(e.pointerId); } catch {}
        this.inicio = { px: e.clientX, py: e.clientY, x: this.x, y: this.y };
        this.arrastrada = false;
        el.classList.add("cogida");
        el.style.zIndex = ++encima;
        this._emitir("cogida");
      });
      el.addEventListener("pointermove", (e) => {
        if (e.pointerId !== this.puntero) return;
        const dx = e.clientX - this.inicio.px, dy = e.clientY - this.inicio.py;
        if (!this.arrastrada && Math.hypot(dx, dy) < this.mesa.mmAPx(UMBRAL_MM)) return;
        this.arrastrada = true;
        if (!this.arrastrable) return;
        this.mover(this.inicio.x + dx, this.inicio.y + dy);
        this._emitir("movida");
      });
      const fin = (e) => {
        if (e.pointerId !== this.puntero) return;
        this.puntero = null;
        el.classList.remove("cogida");
        if (!this.arrastrada) this._emitir("tocada");
        this._emitir("soltada");
      };
      el.addEventListener("pointerup", fin);
      el.addEventListener("pointercancel", fin);
      // Girar con la rueda del ratón (15°, o 1° con Mayús). Con el dedo: pendiente.
      el.addEventListener("wheel", (e) => {
        if (!this.girable || this.puntero !== null) return;
        e.preventDefault();
        const a = this.angulo + Math.sign(e.deltaY) * (e.shiftKey ? 1 : 15);
        this.mover(this.x, this.y, ((a % 360) + 360) % 360);
        this._emitir("cogida");
        this._emitir("movida");
        this._emitir("soltada");
      }, { passive: false });
    }
  }

  window.MesaFicha = MesaFicha;
})();
