// MesaParejas: piezas físicas de DOS contactos (fase 2, experimental).
//
// Una pieza de dos puntos tiene en la base dos patas conductoras a una distancia fija (p. ej.
// 30 mm). Con la Lenovo T24D-4t, la pantalla solo las ve mientras alguien sujeta la pieza (la mano
// cierra el circuito) y a ratos pierde una de las dos. Este módulo las reconoce y las sigue en el
// tiempo, sin DOM (se prueba en Node: test/parejas.js), y lo usa el Seguidor de piezas.js:
//
//   reconocimiento   dos toques libres a la distancia de un tipo (± tolerancia) son una pieza
//                    CANDIDATA; si esa distancia se mantiene `confirmar` ms, es una pieza (puesta).
//                    Dos dedos rara vez mantienen la distancia: si se aleja de la tolerancia
//                    durante la candidatura, o más del doble después, no es una pieza (se rompe).
//   pose             centro, eje (0–180°, los dos contactos no dicen cuál es el frente), rumbo
//                    (0–360°, el frente elegido), velocidad (mm/s) y su dirección.
//   ambigüedad 180°  el rumbo es el del eje o el opuesto: se elige el más cercano al anterior
//                    (continuidad). Al ponerla, el juego lo fija con fijarRumbo() (p. ej. su zona de
//                    salida). Tras una pérdida larga queda «dudoso» y se corrige con la dirección del
//                    movimiento (la pieza suele ir hacia delante), o con fijarRumbo().
//   parcial          si falta un contacto, se sigue con el otro (el centro, a la misma distancia y
//                    con el mismo giro); el contacto que vuelve cerca de donde debía se reengancha.
//   pérdida          sin contactos, la pieza queda «perdida» con su última pose; si reaparece una
//                    pareja cerca (o un contacto, si ha sido una pérdida breve), es la misma (mismo
//                    uid). Tras `olvido` ms sin verse, se da por quitada.
//   identidades      al recuperar, se reparte primero lo más cercano a la posición prevista
//                    (con su velocidad), sin que una pareja recupere dos piezas.
//
// Unidades: mm y ms; ángulos en grados, en el sentido de las agujas del reloj, 0 = hacia arriba
// de la pantalla (como piezas.js).
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica();
  else raiz.MesaParejas = fabrica();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  // Los tipos por defecto: la nave experimental de 30 mm. `eje`: "largo" si los dos contactos van
  // de la cola a la punta (el rumbo es el eje) o "ancho" si van de ala a ala (el rumbo es el eje + 90°).
  const TIPOS = [
    { id: "pareja-30", nombre: "Pieza de dos puntos (30 mm)", color: "#39d6ff", mm: 30, tol: 3, eje: "largo" },
  ];
  const OPCIONES = {
    confirmar: 100,       // ms que la distancia debe mantenerse para aceptar una pieza nueva
    olvido: 4000,         // ms sin ningún contacto antes de darla por quitada
    breve: 600,           // hasta aquí, una pérdida es «breve»: un solo contacto basta para recuperarla
    radioReencuentro: 60, // mm: hasta dónde puede reaparecer una pieza perdida
    radioContacto: 10,    // mm: cuánto puede desviarse un contacto que vuelve de donde se le espera
    dudoso: 1500,         // ms que el rumbo se puede corregir con el movimiento tras una pérdida larga
    vMovimiento: 60,      // mm/s a partir de los que la dirección del movimiento cuenta
    suavizado: 0.35,      // de la velocidad (0–1: más alto, más nervioso)
  };

  const norm = (g) => ((g % 360) + 360) % 360;
  const difAng = (a, b) => { const d = norm(a - b); return d > 180 ? 360 - d : d; };
  const grados = (dx, dy) => norm((Math.atan2(dx, -dy) * 180) / Math.PI);   // 0 = arriba, sentido horario
  const dist = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);

  // Lee los tipos guardados por el Detector (localStorage «mesa.parejas»), o los de por defecto.
  function tiposGuardados(almacen) {
    try {
      const s = almacen && almacen.getItem("mesa.parejas");
      const t = s && JSON.parse(s);
      if (Array.isArray(t) && t.length && t.every((x) => x.id && x.mm > 0)) return t.map((x) => ({ tol: 3, eje: "largo", ...x }));
    } catch (e) { /* sin almacén o mal guardado: los de por defecto */ }
    return TIPOS.map((t) => ({ ...t }));
  }

  class Parejas {
    constructor(tipos = TIPOS, op = {}) {
      this.tipos = tipos.map((t) => ({ tol: 3, eje: "largo", ...t }));
      Object.assign(this, OPCIONES, op);
      this.piezas = new Map();      // uid -> pieza (también las candidatas, con candidata: true)
      this.siguiente = 1;
      this.prefijo = op.prefijo || "d";   // los uid: "d1", "d2"… (no chocan con los de piezas.js)
    }

    // toques: los toques libres de este instante [{id, x, y}] en mm. Devuelve
    // { sucesos: [{tipo, pieza}], usados: Set de ids de toque que son de piezas (no son dedos) }.
    // Sucesos: puesta, movida, perdida, recuperada, quitada, rota (era una candidata o dos dedos).
    actualizar(toques, ahora) {
      const ev = [];
      const usados = new Set();
      const presente = new Map(toques.map((t) => [t.id, t]));

      // 1. Las piezas con algún contacto presente.
      for (const p of this.piezas.values()) {
        const a = p.a && presente.get(p.a.id), b = p.b && presente.get(p.b.id);
        if (a && b) {
          const d = dist(a, b), t = this._tipo(p);
          if (Math.abs(d - t.mm) > t.tol * (p.candidata ? 1 : 2)) { this._romper(p, ev); continue; }
          p.a = { ...a }; p.b = { ...b };
          usados.add(a.id); usados.add(b.id);
          this._pose(p, ahora, ev);
        } else if (a || b) {
          if (p.candidata) { this._romper(p, ev); continue; }
          const c = a || b;
          if (a) { p.a = { ...a }; p.b = null; } else { p.b = { ...b }; p.a = null; }
          usados.add(c.id);
          this._pose(p, ahora, ev);
        } else if (p.candidata) {
          this._romper(p, ev);
        } else if (!p.perdida) {
          p.a = p.b = null;
          p.perdida = true; p.desdePerdida = ahora;
          p.vx = p.vy = 0;
          ev.push({ tipo: "perdida", pieza: this._publica(p) });
        }
      }

      // 2. Contactos que vuelven a una pieza parcial (cerca de donde se le espera).
      let libres = toques.filter((t) => !usados.has(t.id));
      for (const p of this.piezas.values()) {
        if (p.perdida || p.candidata || (p.a && p.b) || !(p.a || p.b)) continue;
        const esperado = this._contactoEsperado(p);
        const t = this._masCerca(libres, esperado, this.radioContacto + this._tipo(p).tol);
        if (!t) continue;
        if (p.a) p.b = { ...t }; else p.a = { ...t };
        usados.add(t.id);
        libres = libres.filter((x) => x !== t);
        this._pose(p, ahora, ev);
      }

      // 3. Parejas entre los toques libres.
      const parejas = [];
      for (let i = 0; i < libres.length; i++) {
        for (let j = i + 1; j < libres.length; j++) {
          const d = dist(libres[i], libres[j]);
          for (const t of this.tipos) {
            const e = Math.abs(d - t.mm);
            if (e <= t.tol) parejas.push({ a: libres[i], b: libres[j], tipo: t, error: e, x: (libres[i].x + libres[j].x) / 2, y: (libres[i].y + libres[j].y) / 2 });
          }
        }
      }
      // 3a. Primero, las que recuperan una pieza perdida: lo más cercano a donde se la espera, sin repetir.
      const perdidas = [...this.piezas.values()].filter((p) => p.perdida);
      const opciones = [];
      for (const par of parejas) for (const p of perdidas) {
        if (p.tipo !== par.tipo.id) continue;
        const d = Math.hypot(par.x - p.x, par.y - p.y);
        if (d <= this.radioReencuentro) opciones.push({ par, p, d });
      }
      opciones.sort((u, v) => u.d - v.d || u.par.error - v.par.error);
      const tomados = new Set(), recuperadas = new Set();
      for (const o of opciones) {
        if (recuperadas.has(o.p.uid) || tomados.has(o.par.a.id) || tomados.has(o.par.b.id)) continue;
        tomados.add(o.par.a.id); tomados.add(o.par.b.id); recuperadas.add(o.p.uid);
        this._recuperar(o.p, { ...o.par.a }, { ...o.par.b }, ahora, ev);
      }
      // 3b. Las demás parejas son candidatas a pieza nueva (las de menos error primero).
      parejas.sort((u, v) => u.error - v.error);
      for (const par of parejas) {
        if (tomados.has(par.a.id) || tomados.has(par.b.id)) continue;
        tomados.add(par.a.id); tomados.add(par.b.id);
        const p = { uid: this.prefijo + this.siguiente++, tipo: par.tipo.id, a: { ...par.a }, b: { ...par.b }, candidata: true, desde: ahora,
          x: par.x, y: par.y, vx: 0, vy: 0, rumbo: null, perdida: false, dudoso: true, vista: ahora };
        this.piezas.set(p.uid, p);
        this._pose(p, ahora, ev);
      }
      for (const id of tomados) usados.add(id);
      libres = libres.filter((t) => !tomados.has(t.id));

      // 3c. Una pérdida breve se recupera con un solo contacto, si cae donde estaba uno de los dos.
      for (const p of perdidas) {
        if (recuperadas.has(p.uid) || ahora - p.desdePerdida > this.breve) continue;
        for (const lado of ["a", "b"]) {
          const t = this._masCerca(libres, p.ultimo[lado], this.radioContacto);
          if (!t) continue;
          libres = libres.filter((x) => x !== t);
          usados.add(t.id); recuperadas.add(p.uid);
          this._recuperar(p, lado === "a" ? { ...t } : null, lado === "b" ? { ...t } : null, ahora, ev);
          break;
        }
      }

      // 4. Candidatas que han mantenido la distancia: piezas. Perdidas demasiado tiempo: quitadas.
      for (const p of [...this.piezas.values()]) {
        if (p.candidata && ahora - p.desde >= this.confirmar) {
          p.candidata = false;
          if (p.rumbo === null) p.rumbo = this._candidatosRumbo(p)[0];
          ev.push({ tipo: "puesta", pieza: this._publica(p) });
        } else if (p.perdida && ahora - p.desdePerdida > this.olvido) {
          this.piezas.delete(p.uid);
          ev.push({ tipo: "quitada", pieza: this._publica(p) });
        }
      }
      return { sucesos: ev, usados };
    }

    // El juego fija hacia dónde mira la pieza (resuelve los 180°): se elige, de los dos sentidos del
    // eje, el más cercano a `grados`. Sirve al ponerla en una zona de salida o para darle la vuelta.
    fijarRumbo(uid, gradosQuerido) {
      const p = this.piezas.get(uid);
      if (!p) return null;
      const c = this._candidatosRumbo(p);
      p.rumbo = c.length ? c.reduce((m, r) => (difAng(r, gradosQuerido) < difAng(m, gradosQuerido) ? r : m)) : norm(gradosQuerido);
      p.dudoso = false;
      return this._publica(p);
    }

    // Da la vuelta al rumbo (180°): por si el juego o el jugador ven que va al revés.
    voltear(uid) { const p = this.piezas.get(uid); if (p && p.rumbo !== null) { p.rumbo = norm(p.rumbo + 180); p.dudoso = false; } return p ? this._publica(p) : null; }

    estado() { return [...this.piezas.values()].filter((p) => !p.candidata).map((p) => this._publica(p)); }

    // ---------------------------------------------------------------- interno

    _tipo(p) { return this.tipos.find((t) => t.id === p.tipo) || this.tipos[0]; }

    // Los dos sentidos posibles del rumbo con los contactos de ahora (o el que había, si falta uno).
    _candidatosRumbo(p) {
      if (!(p.a && p.b)) return p.rumbo === null ? [] : [p.rumbo, norm(p.rumbo + 180)];
      const r = norm(grados(p.b.x - p.a.x, p.b.y - p.a.y) + (this._tipo(p).eje === "ancho" ? 90 : 0));
      return [r, norm(r + 180)];
    }

    _pose(p, ahora, ev) {
      const t = this._tipo(p);
      let x, y;
      if (p.a && p.b) {
        x = (p.a.x + p.b.x) / 2; y = (p.a.y + p.b.y) / 2;
        p.eje = norm(grados(p.b.x - p.a.x, p.b.y - p.a.y)) % 180;
        // Lo que hay que sumar a un contacto para llegar al centro (sirve si luego falta uno).
        p.offA = { x: x - p.a.x, y: y - p.a.y }; p.offB = { x: x - p.b.x, y: y - p.b.y };
        p.ultimo = { a: { x: p.a.x, y: p.a.y }, b: { x: p.b.x, y: p.b.y } };
        const c = this._candidatosRumbo(p);
        if (p.rumbo === null) p.rumbo = c[0];
        else p.rumbo = difAng(c[0], p.rumbo) <= difAng(c[1], p.rumbo) ? c[0] : c[1];   // continuidad
      } else {
        const c = p.a || p.b, off = p.a ? p.offA : p.offB;
        if (!off) return;
        x = c.x + off.x; y = c.y + off.y;
        if (p.a) p.ultimo.a = { x: p.a.x, y: p.a.y }; else p.ultimo.b = { x: p.b.x, y: p.b.y };
      }
      const dt = Math.max(1, ahora - (p.vista || ahora)) / 1000;
      const vx = (x - p.x) / dt, vy = (y - p.y) / dt, k = this.suavizado;
      p.vx = p.vx * (1 - k) + vx * k; p.vy = p.vy * (1 - k) + vy * k;
      const cambio = Math.hypot(x - p.x, y - p.y) >= 0.2 || p._rumboAntes !== p.rumbo;
      p.x = x; p.y = y; p.vista = ahora;
      // Rumbo dudoso (pieza nueva sin fijar o recuperada tras una pérdida larga): manda el movimiento.
      if (p.dudoso && !p.candidata) {
        const v = Math.hypot(p.vx, p.vy);
        if (v >= this.vMovimiento && p.a && p.b) {
          const mov = grados(p.vx, p.vy), c = this._candidatosRumbo(p);
          p.rumbo = difAng(c[0], mov) <= difAng(c[1], mov) ? c[0] : c[1];
          p.dudoso = false;
        } else if (ahora - (p.dudosoDesde || p.desde) > this.dudoso) p.dudoso = false;
      }
      p.parcial = !(p.a && p.b);
      if (cambio && !p.candidata) ev.push({ tipo: "movida", pieza: this._publica(p) });
      p._rumboAntes = p.rumbo;
    }

    _recuperar(p, a, b, ahora, ev) {
      const larga = ahora - p.desdePerdida > this.breve;
      p.a = a; p.b = b; p.perdida = false;
      p.vista = ahora; p.vx = p.vy = 0;
      if (larga) { p.dudoso = true; p.dudosoDesde = ahora; }
      // Con un solo contacto, el centro sale de donde estaba ese contacto respecto al centro.
      if (!(a && b)) { p.offA = { x: p.x - p.ultimo.a.x, y: p.y - p.ultimo.a.y }; p.offB = { x: p.x - p.ultimo.b.x, y: p.y - p.ultimo.b.y }; }
      ev.push({ tipo: "recuperada", pieza: this._publica(p) });
      this._pose(p, ahora, ev);
    }

    _romper(p, ev) {
      this.piezas.delete(p.uid);
      if (!p.candidata) ev.push({ tipo: "rota", pieza: this._publica(p) });
    }

    _contactoEsperado(p) {
      const off = p.a ? p.offB : p.offA;
      return { x: p.x - off.x, y: p.y - off.y };
    }

    _masCerca(lista, punto, radio) {
      let mejor = null, dm = radio;
      for (const t of lista) { const d = dist(t, punto); if (d <= dm) { mejor = t; dm = d; } }
      return mejor;
    }

    _publica(p) {
      const t = this._tipo(p);
      return {
        uid: p.uid, tipo: p.tipo, nombre: t.nombre, color: t.color, puntos: 2,
        xMm: p.x, yMm: p.y, angulo: p.rumbo === null ? 0 : p.rumbo, eje: p.eje || 0,
        vxMm: p.vx || 0, vyMm: p.vy || 0, velocidad: Math.hypot(p.vx || 0, p.vy || 0),
        perdida: !!p.perdida, parcial: !!p.parcial && !p.perdida, dudoso: !!p.dudoso,
        contactos: (p.a ? 1 : 0) + (p.b ? 1 : 0), origen: "fisica",
      };
    }
  }

  return { TIPOS, OPCIONES, Parejas, tiposGuardados, difAng, grados };
});
