// Circle & Snap: los guías animados con el motor de personajes (MesaPersonaje, public/lib/personaje.js).
//
// GuiaAnimada tiene la misma forma que CSPersonajes.Guia (personajes.js), así que juego.js la usa sin
// cambiar nada más:
//   new GuiaAnimada(hueco, { x, y, escala }, personaje)
//   g.poner(pose, dur, mirar, expresion)   pose: reposo | hablar | señalar | saludar | sorpresa |
//                                          alegria | celebrar | pensar | animar | andar
//   g.hablando = true/false   g.boca = 0..1 (la pone el audio)   g.mirar = {x, y}   g.atender(punto)
//   g.actualizar(dt)          g.dibujar(ctx)                     g.cabeza() → {x, y}
//   g.entrar(desde)           (anda desde fuera hasta su sitio: cambio de escenario)
//   g.on("evento", fn)        (salta, aterriza, paso: para sonidos y partículas)   g.liberar()
//
// Qué paquete lleva cada hueco (cargar): el primero que haya de
//   1. assets/privados/<hueco>/manifest.json   un paquete autorizado completo (cualquier nivel);
//   2. assets/privados/personajes.json         el contrato de siempre (nivel 1, desdeContratoPrivado);
//   3. personajes/<cachorro-c|d>/              los guías ORIGINALES: el cachorro azul y el naranja,
//                                              articulados (nivel 3: piezas con rig y cara procedural);
//   4. personajes/<zorro|liebre>/              las guías originales ilustradas de antes (nivel 1, poses),
//                                              si están sus sprites (y siempre con ?guias=ilustradas);
//   5. personajes/<cachorro-a|b>/              los cachorros provisionales originales (nivel 3).
// Sin nada de eso, o con ?motor=0 o ?sprites=0, se queda la Guia de siempre (personajes.js, dibujo por
// código). ?privados=0 se salta 1 y 2.
//
// EVENTOS: qué hace cada guía en cada momento del juego (siempre positivo, sin enfado ni
// desaprobación: un fallo anima a seguir, nunca regaña). aplicarEvento(guias, evento, datos) sirve
// para las dos clases de guía.
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica(require("../../../public/lib/personaje.js"));
  else raiz.MesaGuiaAnimada = fabrica(raiz.MesaPersonaje);
})(typeof self !== "undefined" ? self : this, function (M) {
  "use strict";

  // Los paquetes propios del juego para cada hueco (rutas relativas a la página del juego).
  const PAQUETES = {
    principal: { bluey: "personajes/cachorro-c/manifest.json", bingo: "personajes/cachorro-d/manifest.json" },
    ilustrado: { bluey: "personajes/zorro/manifest.json", bingo: "personajes/liebre/manifest.json" },
    articulado: { bluey: "personajes/cachorro-a/manifest.json", bingo: "personajes/cachorro-b/manifest.json" },
  };

  class GuiaAnimada {
    constructor(hueco, op, personaje) {
      this.hueco = hueco;
      this.p = personaje;
      this.p.x = op.x; this.p.y = op.y; this.p.escala = op.escala || 1;
      this.casa = { x: op.x, y: op.y };
      this.pose = "reposo"; this.tPose = 0; this.durPose = 0;
      this.mirar = null;
      this.atencion = null;            // lo que mira sin cambiar de pose (el dedo que dibuja)
      this.animado = true;
      this.nivel = personaje.P.nivel;
    }
    get x() { return this.p.x; } set x(v) { this.p.x = v; this.casa.x = v; }
    get y() { return this.p.y; } set y(v) { this.p.y = v; this.casa.y = v; }
    get escala() { return this.p.escala; } set escala(v) { this.p.escala = v; }
    get boca() { return this.p.boca; } set boca(v) { this.p.boca = v; }
    get hablando() { return this.p.hablando; }
    set hablando(v) {
      this.p.hablando = !!v;
      // (solo desde reposo: si está celebrando o señalando, habla sin dejar de hacerlo)
      if (v && this.p.animacion === "reposo" && !this.p._movimiento) this.p.reproducir("hablar");
      if (!v && this.p.animacion === "hablar") this.p.reproducir("reposo");
    }
    get animacion() { return this.p.animacion; }
    on(ev, fn) { return this.p.on(ev, fn); }

    // Los nombres de pose de personajes.js (y los nuevos del motor); dur 0 = hasta que se cambie.
    poner(pose, dur = 1.6, mirar = null, expresion = null) {
      pose = M.nombre(pose);
      // (andando no se para a medias: lo hace al llegar)
      if (this.p._movimiento && pose !== "andar") { this._pendiente = [pose, dur, mirar, expresion]; return this; }
      this.pose = pose; this.tPose = 0; this.durPose = dur;
      if (mirar) this.mirar = mirar;
      if (pose === "señalar" && mirar) this.p.señalar(mirar.x, mirar.y);
      else this.p.reproducir(pose === "hablar" && !this.p.hablando ? "hablar" : pose, { reiniciar: true, mantener: pose === "señalar" || pose === "pensar" });
      this.p.expresion(expresion);
      return this;
    }

    // Mira algo sin cambiar de pose (null: deja de mirarlo).
    atender(punto) { this.atencion = punto; return this; }

    // Cambio de escenario: entra andando desde fuera (a la izquierda) hasta su sitio.
    entrar(desde = 420) {
      const { x, y } = this.casa;
      this.p.x = x - desde; this.p.y = y; this.pose = "andar"; this.durPose = 0;
      this.p.expresion("alegre");
      this._pendiente = null;
      return this.p.moverA(x, y, { vel: 330 }).then(() => {
        this.pose = "reposo"; this.p.expresion(null);
        const pd = this._pendiente; this._pendiente = null;
        if (pd) this.poner(...pd);
      });
    }

    actualizar(dt) {
      this.tPose += dt;
      if (this.durPose && this.tPose > this.durPose && this.pose !== "reposo") {
        this.pose = "reposo"; this.durPose = 0; this.p.objetivo = null; this.p.expresion(null);
        this.p.reproducir(this.p.hablando ? "hablar" : "reposo");
      }
      const mira = this.atencion || (this.mirar && this.pose !== "reposo" ? this.mirar : null);
      this.p.mirar(mira ? mira.x : null, mira ? mira.y : null);
      this.p.actualizar(dt);
    }
    dibujar(ctx) { this.p.dibujar(ctx); }
    cabeza() { return this.p.cabeza(); }
    liberar() { this.p.liberar(); }
  }

  // Evento del juego → [animación, expresión, duración (s)] de cada guía.
  // bluey propone y presenta (enérgico); bingo ayuda, señala las pistas y anima (tierno).
  const EVENTOS = {
    inicio: { bluey: ["saludar", "alegre", 1.8], bingo: ["alegria", "alegre", 1.2] },          // bienvenida
    mision: { bluey: ["señalar", "alegre", 2.2], bingo: ["reposo", "alegre", 0] },             // presentar el objetivo (a la tarjeta)
    espera: { bluey: ["reposo", null, 0], bingo: ["reposo", null, 0] },
    busqueda: { bluey: ["pensar", "pensativa", 3.2], bingo: ["pensar", "pensativa", 2.6] },    // mucho rato sin rodear nada
    acierto: { bluey: ["alegria", "emocionada", 1.1], bingo: ["sorpresa", "emocionada", 0.9] },
    revelar: { bluey: ["alegria", "emocionada", 1.4], bingo: ["alegria", "emocionada", 1.4] },  // la foto revelada
    fallo: { bluey: ["reposo", "alegre", 0], bingo: ["animar", "animando", 1.6] },             // ¡otra vez! (sin regañar)
    pista: { bluey: ["animar", "animando", 1.5], bingo: ["señalar", "alegre", 3] },            // bingo señala el objetivo
    completada: { bluey: ["celebrar", "emocionada", 3.5], bingo: ["celebrar", "emocionada", 3.5] },
    cambioEscena: { bluey: ["andar", "alegre", 0], bingo: ["andar", "alegre", 0] },
    album: { bluey: ["saludar", "alegre", 1.5] },
  };
  // Para la Guia de siempre (personajes.js), lo más parecido que sabe hacer.
  const CLASICA = { pensar: "reposo", animar: "saludar", andar: "reposo", hablar: "hablar" };

  // datos: { objetivo: {x, y} (lo que se señala), dur: {bluey, bingo} (para cambiar la duración) }.
  function aplicarEvento(guias, evento, datos = {}) {
    const E = EVENTOS[evento];
    if (!E) return false;
    for (const [hueco, [anim, exp, dur]] of Object.entries(E)) {
      const g = guias[hueco];
      if (!g) continue;
      const d = datos.dur && datos.dur[hueco] != null ? datos.dur[hueco] : dur;
      const objetivo = anim === "señalar" ? datos.objetivo || null : null;
      if (anim === "señalar" && !objetivo) continue;                 // (sin a qué señalar, no se señala)
      if (evento === "cambioEscena") { if (g.entrar) g.entrar(); continue; }
      if (g.animado) g.poner(anim, d, objetivo, exp);
      else if (g.poner) g.poner(CLASICA[anim] || anim, d || 1.2, objetivo);
      else { const p = g.p || g; if (objetivo) p.señalar(objetivo.x, objetivo.y); else p.reproducir(anim, { reiniciar: true }); p.expresion(exp); }
    }
    return true;
  }

  // ---------------------------------------------------------------- carga (navegador)
  const leer = (url) => fetch(url).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  // Un personaje con su paquete y sus imágenes; null si no se puede dibujar (falta reposo, rig sin piezas…).
  function personajeDe(manifest, base) {
    if (!manifest) return Promise.resolve(null);
    const P = M.normalizar(manifest, base);
    if (!P.nivel) return Promise.resolve(null);
    const p = new M.Personaje(P);
    return p.precargar().then(() => (utilizable(p) ? p : (p.liberar(), null)), () => (p.liberar(), null));
  }
  // ¿Tiene lo mínimo cargado? reposo (nivel 1), alguna hoja (nivel 2) o todas las piezas del rig.
  function utilizable(p) {
    const P = p.P, ok = (r) => !!(r && p.imgs[r] && p.imgs[r].width);
    if (P.niveles.partes) return Object.values(P.partes).every((x) => ok(x.imagen));
    if (P.niveles.hojas) return Object.values(P.hojas).some((h) => ok(h.imagen));
    return ok(P.poses.reposo);
  }

  // Carga el paquete de cada hueco por el orden de arriba. op: { privados (bool), ilustrado (bool:
  // están los sprites de las guías ilustradas), principal (bool, por defecto true: false para ver las
  // ilustradas de antes), base ("assets/privados/") }.
  // → Promise<{ hueco: { personaje, origen: "privado" | "contrato" | "principal" | "ilustrado" | "articulado" } }>
  async function cargar(huecos, op = {}) {
    const base = op.base || "assets/privados/", out = {};
    const contrato = op.privados ? await leer(base + "personajes.json") : null;
    await Promise.all(huecos.map(async (hueco) => {
      const intentos = [];
      if (op.privados) {
        intentos.push(["privado", () => leer(base + hueco + "/manifest.json").then((m) => personajeDe(m, base + hueco + "/"))]);
        if (contrato && contrato[hueco] && contrato[hueco].poses && contrato[hueco].poses.reposo)
          intentos.push(["contrato", () => personajeDe(M.desdeContratoPrivado({ id: hueco, ...contrato[hueco] }, base), base)]);
      }
      const propio = (tipo) => { const r = PAQUETES[tipo][hueco]; if (r) intentos.push([tipo, () => leer(r).then((m) => personajeDe(m, r.replace(/[^/]*$/, "")))]); };
      if (op.principal !== false) propio("principal");
      if (op.ilustrado) propio("ilustrado");
      propio("articulado");
      for (const [origen, fn] of intentos) {
        const p = await fn().catch(() => null);
        if (p) { out[hueco] = { personaje: p, origen }; return; }
      }
    }));
    return out;
  }

  return { GuiaAnimada, EVENTOS, CLASICA, aplicarEvento, cargar, utilizable, PAQUETES };
});
