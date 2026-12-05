// Adaptador de MesaPersonaje para Circle & Snap (preparado; el juego NO lo usa todavía).
//
// GuiaAnimada tiene la misma forma que CSPersonajes.Guia (games/circleandsnap/js/personajes.js):
//   new GuiaAnimada(hueco, { x, y, escala }, personaje)
//   g.poner(pose, dur, mirar)   pose: reposo | hablar | señalar | saludar | sorpresa | alegria | celebrar
//   g.hablando = true/false     g.boca = 0..1 (la pone el audio)     g.mirar = {x, y}
//   g.actualizar(dt)            g.dibujar(ctx, pintor)                g.cabeza() → {x, y}
// así que juego.js podría usarla sin cambiar nada más: los mismos nombres de pose, la misma vuelta
// a reposo al acabar la duración y la cabeza para el bocadillo. Con un paquete autorizado por partes
// (o con cualquier paquete del nivel 1, como el contrato de assets/privados/personajes.json) los
// guías moverían brazos, piernas, cola y cara en vez de solo la imagen entera.
//
// EVENTOS: qué hace cada guía en cada momento del juego (propuesta; siempre positivo, sin enfado ni
// desaprobación: un fallo anima a seguir, nunca regaña). aplicarEvento(guias, evento, datos).
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica(require("../runtime/personaje.js"));
  else raiz.MesaGuiaAnimada = fabrica(raiz.MesaPersonaje);
})(typeof self !== "undefined" ? self : this, function (M) {
  "use strict";

  class GuiaAnimada {
    constructor(hueco, op, personaje) {
      this.hueco = hueco;
      this.p = personaje;
      this.p.x = op.x; this.p.y = op.y; this.p.escala = op.escala || 1;
      this.pose = "reposo"; this.tPose = 0; this.durPose = 0;
      this.mirar = null;
    }
    get x() { return this.p.x; } set x(v) { this.p.x = v; }
    get y() { return this.p.y; } set y(v) { this.p.y = v; }
    get escala() { return this.p.escala; } set escala(v) { this.p.escala = v; }
    get boca() { return this.p.boca; } set boca(v) { this.p.boca = v; }
    get hablando() { return this.p.hablando; }
    set hablando(v) {
      this.p.hablando = !!v;
      if (v && this.p.animacion === "reposo") this.p.reproducir("hablar");
      if (!v && this.p.animacion === "hablar") this.p.reproducir("reposo");
    }

    // Los nombres de pose de personajes.js; dur 0 = hasta que se cambie.
    poner(pose, dur = 1.6, mirar = null) {
      this.pose = pose; this.tPose = 0; this.durPose = dur;
      if (mirar) this.mirar = mirar;
      if (pose === "señalar" && mirar) this.p.señalar(mirar.x, mirar.y);
      else this.p.reproducir(pose, { reiniciar: true, mantener: pose === "señalar" || pose === "pensar" });
      this.p.expresion(null);
    }

    actualizar(dt) {
      this.tPose += dt;
      if (this.durPose && this.tPose > this.durPose && this.pose !== "reposo") { this.pose = "reposo"; this.durPose = 0; this.p.objetivo = null; this.p.reproducir(this.p.hablando ? "hablar" : "reposo"); }
      this.p.mirar(this.mirar && this.pose !== "reposo" ? this.mirar.x : null, this.mirar ? this.mirar.y : null);
      this.p.actualizar(dt);
    }
    dibujar(ctx) { this.p.dibujar(ctx); }
    cabeza() { return this.p.cabeza(); }
  }

  // Evento del juego → animación y expresión de cada guía (bluey propone y señala; bingo ayuda y celebra).
  const EVENTOS = {
    inicio: { bluey: ["alegria", "alegre"], bingo: ["animar", "animando"] },
    instrucciones: { bluey: ["hablar", "hablando"], bingo: ["reposo", "alegre"] },
    mision: { bluey: ["señalar", "pensativa"], bingo: ["reposo", "alegre"] },          // presentar el objetivo
    espera: { bluey: ["reposo", "neutra"], bingo: ["reposo", "neutra"] },
    busqueda: { bluey: ["pensar", "pensativa"], bingo: ["pensar", "pensativa"] },     // mientras busca
    acierto: { bluey: ["alegria", "emocionada"], bingo: ["alegria", "emocionada"] },
    fallo: { bluey: ["reposo", "alegre"], bingo: ["animar", "animando"] },             // ¡a por otra! (sin regañar)
    pista: { bluey: ["señalar", "pensativa"], bingo: ["animar", "animando"] },
    completada: { bluey: ["celebrar", "emocionada"], bingo: ["celebrar", "emocionada"] },
    cambioEscena: { bluey: ["andar", "alegre"], bingo: ["andar", "alegre"] },
  };
  function aplicarEvento(guias, evento, datos = {}) {
    const E = EVENTOS[evento];
    if (!E) return false;
    for (const [hueco, [anim, exp]] of Object.entries(E)) {
      const g = guias[hueco];
      if (!g) continue;
      const p = g.p || g;
      if (anim === "señalar" && datos.objetivo) p.señalar(datos.objetivo.x, datos.objetivo.y);
      else p.reproducir(anim, { reiniciar: true });
      p.expresion(exp);
    }
    return true;
  }

  return { GuiaAnimada, EVENTOS, aplicarEvento };
});
