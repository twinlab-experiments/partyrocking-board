// Tiny Chefs: cocineros de prueba. Juegan un nivel solo con las operaciones semánticas de la
// cocina (coger, soltar, tocar, mantener), como lo haría una persona tranquila. Sirven para
// comprobar que los niveles se pueden ganar (test/tinychefs.js) y para que el editor de niveles
// proponga las estrellas.
//
// Cada cocinero hace una cosa cada vez: arrastrar (ARRASTRE s), tocar (TOQUE s) o mantener, y
// espera a que se cueza lo suyo (sin aprovechar ese rato para otra cosa). Atiende primero a la mesa
// con menos paciencia. Varios cocineros a la vez se reparten los pedidos y los platos.
//
//   TCCocinero.jugar(partida, n)                  → resultado (la partida ya con su nivel cargado)
//   TCCocinero.simular(nivel, n, Clases, C)       → resultado de un nivel suelto
//   TCCocinero.estrellasSugeridas(puntos)         → [★, ★★, ★★★] a partir de lo que saca uno solo
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica(require("./config.js"), require("./recetas.js"));
  else raiz.TCCocinero = fabrica(raiz.TCConfig, raiz.TCRecetas);
})(typeof self !== "undefined" ? self : this, function (C, Recetas) {
  "use strict";

  const ARRASTRE = 1.1, TOQUE = 0.25;
  const E = (est, i) => ({ tipo: "estacion", est, i });

  function* esperar(s) { let t = 0; while (t < s) t += yield; }
  function* hasta(cond, max = 60) { let t = 0; while (!cond() && t < max) t += yield; return cond(); }

  function cocinero(p, nombre, compartido) {
    const k = p.cocina, cm = p.comensales, CC = k.C;
    const q = (s) => nombre + s;

    function* arrastrar(origen, destino) {
      yield* esperar(ARRASTRE);
      if (!k.coger(q("m"), origen)) return false;
      return k.soltar(q("m"), destino).ok;
    }

    function* hueco(est) {
      let i = -1;
      yield* hasta(() => (i = k.huecos[est].findIndex((x) => !x)) >= 0 && !(est === "horno" && k.montaje.length && compartido.horno !== nombre));
      return i;
    }

    // Lleva un componente desde la despensa por sus estaciones; devuelve dónde ha quedado.
    function* preparar(c) {
      let origen = { tipo: "despensa", ing: c.ing };
      for (const est of c.pasos) {
        let i = -1;
        for (let intento = 0; intento < 20; intento++) {
          i = yield* hueco(est);
          if (yield* arrastrar(origen, E(est, i))) break;
          i = -1;
        }
        if (i < 0) return null;
        const def = CC.estaciones[est];
        const a = k.item(est, i);
        if (def.accion === "toques") for (let n = 0; n < def.toques; n++) { yield* esperar(TOQUE); k.tocar(est, i); }
        else if (def.accion === "mantener" || def.remover) {
          k.empezarAccion(q("h"), est, i);
          yield* hasta(() => a.hecho === est);
          k.terminarAccion(q("h"));
        } else {
          while (a.hecho !== est) {
            yield* hasta(() => a.hecho === est || a.bloqueado);
            if (a.bloqueado) { yield* esperar(TOQUE); k.tocar(est, i); }
          }
        }
        origen = { tipo: "hueco", est, i };
      }
      return origen;
    }

    function* plato() {
      let i = -1;
      yield* hasta(() => {
        i = k.huecos.emplatado.findIndex((pl, j) => pl && !pl.contenido.length && !compartido.platos.has(j));
        if (i >= 0) return true;
        if (k.sucios) { k.tocar("fregadero"); }        // (cuenta como el rato de fregar)
        return false;
      }, 120);
      if (i >= 0) compartido.platos.add(i);
      return i;
    }

    function* cocinar(receta) {
      const i = yield* plato();
      if (i < 0) return null;
      for (const c of Recetas.plan(receta)) {
        if (c.montaje) {
          yield* hasta(() => !k.item("horno", 0) && !k.montaje.length && !compartido.horno, 120);
          compartido.horno = nombre;
          for (const parte of c.partes) {
            const o = yield* preparar(parte);
            if (!o) { compartido.horno = null; return null; }
            yield* arrastrar(o, E("horno"));
          }
          compartido.horno = null;
          const a = k.item("horno", 0);
          if (!a) return null;
          yield* esperar(TOQUE); k.tocar("horno");     // ¡al horno! (sin esperar a los extras)
          yield* hasta(() => a.hecho === "horno");
          yield* arrastrar({ tipo: "hueco", est: "horno", i: 0 }, E("emplatado", i));
        } else {
          const o = yield* preparar(c);
          if (!o) return null;
          yield* arrastrar(o, E("emplatado", i));
        }
      }
      return i;
    }

    function* trabajo() {
      for (;;) {
        const libres = cm.mesas.filter((m) => m.estado === "esperando" || m.estado === "llegando")
          .flatMap((m) => m.pedido.map((pd, j) => ({ m, pd, clave: m.i + "-" + j })).filter((x) => !x.pd.servido && !compartido.pedidos.has(x.clave)))
          .sort((a, b) => a.m.paciencia - b.m.paciencia);
        if (!libres.length) { yield* esperar(0.3); continue; }
        const { m, pd, clave } = libres[0];
        compartido.pedidos.add(clave);
        const i = yield* cocinar(pd.receta);
        if (i === null) { compartido.pedidos.delete(clave); compartido.platos.clear(); continue; }
        // servir: a su mesa o, si se han ido, a otra que lo quiera
        const destino = cm.quiere(m.i, pd.receta) ? m.i : cm.mesas.findIndex((x) => cm.quiere(x.i, pd.receta));
        if (destino >= 0) yield* arrastrar({ tipo: "plato", i }, { tipo: "mesa", mesa: destino });
        if (k.item("emplatado", i) && k.item("emplatado", i).contenido.length) yield* arrastrar({ tipo: "plato", i }, E("papelera"));
        compartido.platos.delete(i);
        compartido.pedidos.delete(clave);
      }
    }
    return trabajo();
  }

  // Juega la partida (con su nivel ya cargado) con `n` cocineros, como `n` jugadores.
  function jugar(p, n, segundosMax = 400) {
    p.jugadores = n;
    p.reiniciar();             // (con 3 o más, la cocina ampliada)
    const compartido = { platos: new Set(), pedidos: new Set(), horno: null };
    const cocineros = Array.from({ length: n }, (_, j) => cocinero(p, "c" + j, compartido));
    cocineros.forEach((c) => c.next());
    const dt = 1 / 60;
    for (let t = 0; t < segundosMax * 60 && p.estado === "jugando"; t++) {
      p.actualizar(dt);
      for (const c of cocineros) c.next(dt);
    }
    return p.resultado || { estrellas: 0, puntos: p.puntos, servidos: p.servidos };
  }

  // Un nivel suelto: Clases = {Cocina, Comensales, Partida, GestorNiveles}.
  function simular(nivel, n, { Cocina, Comensales, Partida, GestorNiveles }, config = C) {
    const k = new Cocina(config), cm = new Comensales(config);
    const p = new Partida(k, cm, new GestorNiveles([nivel], undefined, "simulacion"), config);
    p.cargarNivel(0);
    // sin reloj (primer nivel), como mucho 10 minutos
    return jugar(p, n, nivel.duracion ? nivel.duracion + 5 : 600);
  }

  // Estrellas a partir de lo que saca un cocinero solo (los umbrales son para dos jugadores; uno
  // solo llega a ★★★ por C.jugadores): ★ el 30 %, ★★ el 60 % y ★★★ todo, de 5 en 5.
  function estrellasSugeridas(puntos) {
    const r5 = (x) => Math.max(5, Math.round(x / 5) * 5);
    return [r5(puntos * 0.3), r5(puntos * 0.6), r5(puntos)];
  }

  return { cocinero, jugar, simular, estrellasSugeridas, ARRASTRE, TOQUE };
});
