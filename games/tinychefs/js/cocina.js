// Tiny Chefs: la cocina (Cooking Station Manager + Cooking Action Controller). Sin DOM.
//
// Guarda qué hay en cada estación, hace avanzar las transformaciones y ofrece las operaciones
// SEMÁNTICAS del juego. Cualquier entrada (ratón, dedos, y en el futuro utensilios físicos) se
// traduce a estas operaciones; la cocina no sabe nada de punteros ni de pantallas:
//
//   coger(quien, origen)            pickIngredient / collectFood      → agarre o null
//   soltar(quien, destino)          dropIngredient / serveDish        → {ok, motivo}
//   cancelar(quien)                 lo que se llevaba vuelve a su sitio
//   puedeSoltar(quien, destino)     lo mismo que soltar, sin hacerlo (para resaltar destinos)
//   tocar(est, i)                   activateStation (cortar, saltear, voltear, fregar)
//   empezarAccion(quien, est, i, u) startAction (mantener: batir, remover, fregar, sazonar)
//   terminarAccion(quien)           finishAction
//   utensilio(quien, u, est, i)     applyTool (un toque con un utensilio de "toques")
//   actualizar(dt)                  updateAction + cocciones (lo llama la partida a paso fijo)
//
// `quien` identifica cada mano (un puntero, una pieza física…): cada una lleva su propio agarre
// y su propia acción, así varios jugadores cocinan a la vez. Un mismo alimento o plato no lo
// pueden coger dos manos (el segundo coger devuelve null) y lo que se coge no sale de su sitio
// hasta que se suelta en un destino válido: nunca se duplica ni se pierde nada.
//
// Orígenes: {tipo: "despensa", ing} · {tipo: "hueco", est, i} (un alimento de una estación)
//           {tipo: "plato", i} (un plato del emplatado) · {tipo: "montaje", est} (lo montado en el
//           horno, que solo se puede tirar a la papelera)
//
// El horno: al completar el montaje espera `arranque` segundos antes de hornear; mientras, se
// pueden añadir extras, y un toque lo mete ya.
// Destinos: {tipo: "estacion", est, i?} (i: el hueco o el plato preferido) · {tipo: "mesa", mesa}
//
// Sucesos (on): cambio, transformado ({est, i, item}), corte ({est, i, item}), aviso ({est, i}),
//   quemado ({est, i, item}), plato ({i, plato, receta}), tirado ({item|plato}), fregado,
//   montaje ({est, item}), volteado ({est, i}), salteado ({est, i}), rechazo ({motivo})
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica(require("./config.js"), require("./recetas.js"), require("./locales.js"));
  else raiz.TCCocina = fabrica(raiz.TCConfig, raiz.TCRecetas, raiz.TCLocales);
})(typeof self !== "undefined" ? self : this, function (C, R, L) {
  "use strict";

  class Cocina {
    constructor(config = C) {
      this.C = config;
      this.oyentes = {};
      this.servir = () => ({ ok: false, motivo: "nadie" });   // lo pone la partida
      this.cargar({});
    }

    on(evento, fn) { (this.oyentes[evento] = this.oyentes[evento] || []).push(fn); }
    _emitir(evento, dato) { for (const fn of this.oyentes[evento] || []) fn(dato); }

    // nivel: {estaciones: [ids], ingredientes: [ids], recetas: [ids], platos, quemar, huecos: {est: n}}
    cargar(nivel) {
      const C = this.C;
      this.nivel = nivel;
      // (solo las que hay en el local del nivel: cada local tiene las suyas)
      const enLocal = L ? new Set(L.estaciones(L.de(nivel))) : null;
      this.activas = new Set((nivel.estaciones || Object.keys(C.estaciones)).filter((e) => !enLocal || enLocal.has(e)));
      this.ingredientes = new Set(nivel.ingredientes || R.despensa());
      this.recetas = nivel.recetas || Object.keys(R.RECETAS);
      this.quemar = !!nivel.quemar;
      this.huecos = {};
      // (los huecos de cada estación: los del nivel, los de su local y, si no, los de siempre)
      const huecos = { ...(L && L.huecos ? L.huecos(L.de(nivel)) : {}), ...(nivel.huecos || {}) };
      for (const [id, def] of Object.entries(C.estaciones)) this.huecos[id] = Array.from({ length: huecos[id] ?? def.huecos ?? 0 }, () => null);
      this.montaje = [];                       // lo que se está juntando en el horno
      this.montajeAgarrado = null;             // quien lleva lo montado (para tirarlo)
      this.pila = nivel.platos ?? C.platos;    // platos limpios
      this.sucios = 0;                         // platos en el fregadero
      this.fregado = 0;                        // progreso del plato que se está fregando (0..1)
      this.agarres = new Map();                // quien → agarre
      this.acciones = new Map();               // quien → {est, i, utensilio}
      this.siguienteId = 1;
      this._reponerPlatos();
      this._emitir("cambio");
    }

    activa(est) { return this.activas.has(est); }

    // ---------------------------------------------------------------- consultas

    item(est, i) { return (this.huecos[est] || [])[i] || null; }

    // Estado de un hueco, para dibujarlo: vacia · cargada · procesando · lista · quemada · bloqueada
    estadoHueco(est, i) {
      const a = this.item(est, i);
      if (est === "emplatado") return a ? (a.contenido.length ? "cargada" : "vacia") : "bloqueada";
      if (!a) return est === "horno" && this.montaje.length ? "cargada" : "vacia";
      if (a.estado === "quemado") return "quemada";
      if (a.bloqueado) return "bloqueada";
      if (a.hecho === est) return "lista";
      if (a.objetivo && a.progreso > 0) return "procesando";
      return "cargada";
    }

    // Progreso (0..1) de lo que hay en un hueco; y cuánto le queda para quemarse (0..1, 1 = ya).
    progreso(est, i) { const a = this.item(est, i); return a && a.objetivo ? a.progreso : 0; }
    quemadura(est, i) {
      const a = this.item(est, i), def = this.C.estaciones[est];
      if (!this.quemar || !a || a.hecho !== est || !def.quemar) return 0;
      return Math.min(1, a.listo / def.quemar);
    }

    // ---------------------------------------------------------------- coger y soltar

    coger(quien, origen) {
      this.cancelar(quien);
      if (!origen) return null;
      let ag = null;
      if (origen.tipo === "despensa") {
        if (!this.ingredientes.has(origen.ing)) return null;
        ag = { clase: "nuevo", item: { ing: origen.ing, estado: "crudo" }, origen };
      } else if (origen.tipo === "hueco") {
        const a = this.item(origen.est, origen.i);
        if (!a || a.agarrado || origen.est === "emplatado") return null;
        a.agarrado = quien;
        // la brasa: si se saca a tiempo, está «al punto» (y vale más en el plato)
        const def = this.C.estaciones[origen.est];
        if (def.punto && a.hecho === origen.est) a.punto = a.listo <= def.punto;
        ag = { clase: "item", item: a, origen };
      } else if (origen.tipo === "montaje") {
        if (!this.montaje.length || this.montajeAgarrado) return null;
        this.montajeAgarrado = quien;
        ag = { clase: "montaje", contenido: this.montaje, origen };
      } else if (origen.tipo === "plato") {
        const p = this.item("emplatado", origen.i);
        if (!p || p.agarrado) return null;
        p.agarrado = quien;
        ag = { clase: "plato", plato: p, origen };
      }
      if (ag) { ag.quien = quien; this.agarres.set(quien, ag); this._emitir("cambio"); }
      return ag;
    }

    agarre(quien) { return this.agarres.get(quien) || null; }

    cancelar(quien) {
      const ag = this.agarres.get(quien);
      if (!ag) return;
      this.agarres.delete(quien);
      const o = ag.item || ag.plato;
      if (o && o.agarrado === quien) o.agarrado = null;
      if (ag.clase === "montaje" && this.montajeAgarrado === quien) this.montajeAgarrado = null;
      this._emitir("cambio");
    }

    puedeSoltar(quien, destino) {
      const ag = this.agarres.get(quien);
      return !!ag && this._plan(ag, destino).ok;
    }

    soltar(quien, destino) {
      const ag = this.agarres.get(quien);
      if (!ag) return { ok: false, motivo: "nada" };
      const p = this._plan(ag, destino);
      this.cancelar(quien);                    // primero vuelve a su sitio…
      if (!p.ok) { this._emitir("rechazo", { motivo: p.motivo, ag }); return p; }
      const r = p.hacer();                     // …y luego, si vale, se mueve
      if (r && r.ok === false) { this._emitir("rechazo", { motivo: r.motivo, ag }); return r; }
      this._reponerPlatos();
      this._emitir("cambio");
      return { ok: true, ...(r || {}) };
    }

    // Comprueba un destino y prepara el cambio (sin hacerlo todavía).
    _plan(ag, d) {
      const no = (motivo) => ({ ok: false, motivo });
      if (!d) return no("fuera");
      if (d.tipo === "mesa") {
        if (ag.clase !== "plato") return no("solo platos");
        if (!ag.plato.contenido.length) return no("vacio");
        return { ok: true, hacer: () => this._servir(ag, d.mesa) };
      }
      if (d.tipo !== "estacion" || !this.activa(d.est)) return no("cerrada");
      const est = d.est, def = this.C.estaciones[est];
      const quitar = () => this._quitarDeOrigen(ag);

      if (ag.clase === "montaje") {
        if (def.accion !== "tirar") return no("montaje");
        return { ok: true, hacer: () => { const antes = this.montaje; this.montaje = []; this._emitir("tirado", { montaje: antes }); } };
      }
      if (def.accion === "tirar") {
        if (ag.clase === "plato") {
          if (!ag.plato.contenido.length) return no("vacio");
          return { ok: true, hacer: () => { const antes = ag.plato.contenido; ag.plato.contenido = []; ag.plato.sazonado = 0; this._emitir("tirado", { plato: ag.plato, contenido: antes }); } };
        }
        return { ok: true, hacer: () => { quitar(); this._emitir("tirado", { item: ag.item }); } };
      }
      if (ag.clase === "plato") return no("plato");

      const a = ag.item;
      // Mismo sitio: no pasa nada (vale, pero no se mueve).
      if (ag.clase === "item" && ag.origen.est === est && (d.i === undefined || d.i === ag.origen.i)) return { ok: true, hacer: () => {} };

      if (def.accion === "platos") {
        const orden = this._preferido(est, d.i);
        const i = orden.find((k) => { const p = this.huecos.emplatado[k]; return p && !p.agarrado && R.cabeEnPlato(p.contenido, a, this.recetas); });
        if (i === undefined) return no(orden.some((k) => this.huecos.emplatado[k]) ? "no pega" : "sin platos");
        return { ok: true, hacer: () => {
          quitar();
          const p = this.huecos.emplatado[i];
          p.contenido.push(this._limpio(a));
          const receta = R.recetaDe(p.contenido, this.recetas);
          this._emitir("plato", { i, plato: p, receta, item: a });
        } };
      }

      if (def.accion === "dejar") {
        const i = this._preferido(est, d.i).find((k) => !this.huecos[est][k]);
        if (i === undefined) return no("lleno");
        return { ok: true, hacer: () => { quitar(); this._poner(est, i, a); } };
      }

      if (def.accion === "fregar") return no("fregadero");

      // Horno con la pizza recién montada: aún se le pueden poner extras
      const h0 = def.accion === "montaje" ? this.huecos[est][0] : null;
      if (h0 && h0.espera > 0 && !h0.agarrado && h0.partes) {
        const m = R.montajeDe(est);
        if (m.extras.some(([ing, e]) => ing === a.ing && e === a.estado) && !h0.partes.includes(a.ing)) {
          return { ok: true, hacer: () => { quitar(); h0.partes.push(a.ing); this._emitir("montaje", { est, item: a, extra: true }); } };
        }
      }
      // Estaciones que transforman: ¿qué sale de este alimento aquí?
      const hasta = R.transformacion(a, est);
      if (hasta) {
        const i = this._preferido(est, d.i).find((k) => !this.huecos[est][k]) ?? -1;
        if (i < 0 || (est === "horno" && this.montaje.length)) return no("ocupada");
        return { ok: true, hacer: () => { quitar(); this._poner(est, i, a, hasta); } };
      }
      if (def.accion === "montaje" && !this.huecos[est][0] && !this.montajeAgarrado && R.cabeEnMontaje(est, this.montaje, a)) {
        return { ok: true, hacer: () => {
          quitar();
          this.montaje.push(this._limpio(a));
          const nuevo = R.completarMontaje(est, this.montaje);
          if (nuevo) {
            this.montaje = [];
            this._poner(est, 0, { ...nuevo, id: this.siguienteId++ }, R.transformacion(nuevo, est));
            this.huecos[est][0].espera = this.C.estaciones[est].arranque || 0;
          }
          this._emitir("montaje", { est, item: a, completo: !!nuevo });
        } };
      }
      return no("no se hace aqui");
    }

    // Huecos por orden de preferencia: el pedido primero.
    _preferido(est, i) {
      const n = this.huecos[est].length, orden = [...Array(n).keys()];
      return i !== undefined && i >= 0 && i < n ? [i, ...orden.filter((k) => k !== i)] : orden;
    }

    _limpio(a) { const o = { ing: a.ing, estado: a.estado }; if (a.partes) o.partes = [...a.partes]; if (a.antes) o.antes = a.antes; if (a.punto) o.punto = true; return o; }

    _poner(est, i, a, objetivo = null) {
      const nuevo = a.id ? a : { ...this._limpio(a), id: this.siguienteId++ };
      // el progreso se conserva si vuelve a la misma estación (p. ej. se sacó a medio cortar)
      if (nuevo.en !== est || nuevo.objetivo !== objetivo) { nuevo.progreso = 0; nuevo.toques = 0; nuevo.volteado = false; }
      Object.assign(nuevo, { en: est, objetivo, hecho: null, listo: 0, aviso: false, bloqueado: false, agarrado: null });
      this.huecos[est][i] = nuevo;
    }

    _quitarDeOrigen(ag) {
      if (ag.clase !== "item") return;
      const { est, i } = ag.origen;
      if (this.huecos[est][i] === ag.item) this.huecos[est][i] = null;
    }

    _servir(ag, mesa) {
      const p = ag.plato;
      const receta = R.recetaDe(p.contenido, this.recetas);
      const r = this.servir(p, receta, mesa);
      if (!r || !r.ok) return { ok: false, motivo: (r && r.motivo) || "no lo han pedido" };
      const i = ag.origen.i;
      if (this.huecos.emplatado[i] === p) this.huecos.emplatado[i] = null;
      return r;
    }

    _reponerPlatos() {
      if (!this.activa("emplatado")) return;
      this.huecos.emplatado.forEach((p, i) => {
        if (!p && this.pila > 0) { this.pila--; this.huecos.emplatado[i] = { id: this.siguienteId++, contenido: [], sazonado: 0, agarrado: null }; }
      });
    }

    // Un plato vuelve de una mesa: al fregadero (o, si no hay fregadero en el nivel, limpio a la pila).
    platoSucio() {
      if (this.activa("fregadero")) this.sucios++;
      else this.pila++;
      this._reponerPlatos();
      this._emitir("cambio");
    }

    // ---------------------------------------------------------------- tocar y mantener

    tocar(est, i) {
      if (!this.activa(est)) return { ok: false };
      const def = this.C.estaciones[est];
      if (est === "fregadero") return this._fregar(1 / def.toques);
      if (def.accion === "montaje") {     // un toque mete ya la pizza en el horno
        const a = this.huecos[est][0];
        if (a && a.espera > 0 && !a.agarrado) { a.espera = 0; this._emitir("alHorno", { est }); this._emitir("cambio"); return { ok: true }; }
        return { ok: false };
      }
      const huecos = this.huecos[est] || [];
      const orden = i !== undefined ? [i, ...[...huecos.keys()].filter((k) => k !== i)] : [...huecos.keys()];
      for (const k of orden) {
        const a = huecos[k];
        if (!a || a.agarrado || !a.objetivo || a.hecho === est) continue;
        if (def.accion === "toques") {
          a.toques++;
          a.progreso = Math.min(1, a.toques / def.toques);
          this._emitir("corte", { est, i: k, item: a });
          if (a.progreso >= 1) this._hecho(est, k, a);
          this._emitir("cambio");
          return { ok: true };
        }
        if (def.voltear && a.bloqueado) {
          a.bloqueado = false; a.volteado = true;
          this._emitir("volteado", { est, i: k });
          this._emitir("cambio");
          return { ok: true };
        }
        if (def.toque && def.accion === "coccion") {
          a.progreso = Math.min(1, a.progreso + def.toque / def.segundos);
          this._emitir("salteado", { est, i: k });
          if (a.progreso >= 1) this._hecho(est, k, a);
          return { ok: true };
        }
      }
      return { ok: false };
    }

    _fregar(cuanto) {
      if (!this.sucios) return { ok: false };
      this.fregado += cuanto;
      if (this.fregado >= 1) {
        this.fregado = 0; this.sucios--; this.pila++;
        this._reponerPlatos();
        this._emitir("fregado");
        this._emitir("cambio");
      }
      return { ok: true };
    }

    // Mantener pulsado (o un utensilio de "mantener" sobre la estación).
    empezarAccion(quien, est, i, utensilio = null) {
      if (!this.activa(est)) return false;
      const def = this.C.estaciones[est];
      const vale = def.accion === "mantener" || def.remover || def.accion === "fregar" || (def.sazonar && utensilio === "molinillo");
      if (!vale) return false;
      this.acciones.set(quien, { est, i, utensilio });
      return true;
    }
    terminarAccion(quien) { this.acciones.delete(quien); }
    accion(quien) { return this.acciones.get(quien) || null; }
    // ¿Alguien está haciendo algo en esta estación? (para animarla)
    ocupada(est) { for (const a of this.acciones.values()) if (a.est === est) return true; return false; }

    // Un utensilio: si es de toques, un toque; si es de mantener, hay que usar empezarAccion.
    utensilio(quien, u, est, i) {
      const def = this.C.utensilios[u];
      if (!def || !def.estaciones.includes(est)) return { ok: false };
      return def.como === "toques" ? this.tocar(est, i) : { ok: this.empezarAccion(quien, est, i, u) };
    }

    // ---------------------------------------------------------------- tiempo

    actualizar(dt) {
      // lo que se hace manteniendo pulsado
      const manos = (est) => [...this.acciones.values()].filter((a) => a.est === est && a.utensilio !== "molinillo").length;
      const S = this.C.estaciones;

      for (const est of Object.keys(S).filter((e) => S[e].accion === "mantener")) {
        const n = manos(est);
        if (!n) continue;
        this.huecos[est].forEach((a, k) => {
          if (!a || a.agarrado || !a.objetivo || a.hecho === est) return;
          a.progreso = Math.min(1, a.progreso + (dt * n) / S[est].segundos);
          if (a.progreso >= 1) this._hecho(est, k, a);
        });
      }
      if (manos("fregadero")) this._fregar((dt * manos("fregadero")) / S.fregadero.segundos);
      // sazonar con el molinillo el plato que tiene debajo
      for (const a of this.acciones.values()) {
        if (a.utensilio !== "molinillo") continue;
        const p = this.huecos.emplatado[a.i ?? 0];
        if (p && p.contenido.length && p.sazonado < 1) {
          p.sazonado = Math.min(1, p.sazonado + dt / S.emplatado.sazonar);
          if (p.sazonado >= 1) this._emitir("sazonado", { i: a.i ?? 0, plato: p });
        }
      }

      // cocciones (sartén, olla, parrilla, horno, tostadora, freidora, brasa): avanzan solas
      for (const est of Object.keys(S).filter((e) => S[e].accion === "coccion" || S[e].accion === "montaje")) {
        if (!this.activa(est)) continue;
        const def = S[est], factor = def.remover && manos(est) ? def.remover : 1;
        this.huecos[est].forEach((a, k) => {
          if (!a || a.agarrado) return;
          if (a.objetivo && a.hecho !== est) {
            if (a.bloqueado) return;
            if (a.espera > 0) { a.espera = Math.max(0, a.espera - dt); if (!a.espera) this._emitir("alHorno", { est }); return; }
            a.progreso = Math.min(1, a.progreso + (dt * factor) / def.segundos);
            if (def.voltear && !a.volteado && a.progreso >= def.voltear) { a.progreso = def.voltear; a.bloqueado = true; this._emitir("voltear", { est, i: k }); this._emitir("cambio"); return; }
            if (a.progreso >= 1) this._hecho(est, k, a);
          } else if (a.hecho === est && this.quemar && def.quemar && a.estado !== "quemado") {
            a.listo += dt;
            if (!a.aviso && a.listo > def.quemar * 0.5) { a.aviso = true; this._emitir("aviso", { est, i: k }); }
            if (a.listo >= def.quemar) {
              a.antes = a.estado; a.estado = "quemado"; a.hecho = null; a.objetivo = null;
              this._emitir("quemado", { est, i: k, item: a });
              this._emitir("cambio");
            }
          }
        });
      }
    }

    _hecho(est, i, a) {
      a.estado = a.objetivo;
      a.progreso = 1;
      a.hecho = est;
      a.listo = 0;
      this._emitir("transformado", { est, i, item: a });
      this._emitir("cambio");
    }

    // Todo lo que hay a la vista (para comprobar en las pruebas que no se duplica nada).
    inventario() {
      const items = [];
      for (const [est, hs] of Object.entries(this.huecos)) for (const a of hs) if (a && est !== "emplatado") items.push(a);
      return { items, montaje: [...this.montaje], platos: this.huecos.emplatado.filter(Boolean), pila: this.pila, sucios: this.sucios };
    }
  }

  return Cocina;
});
