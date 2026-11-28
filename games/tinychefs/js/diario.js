// Tiny Chefs: el diario de partidas, para ajustar los niveles después de jugar en la mesa de verdad.
// Sin DOM (se prueba en Node). Escucha los sucesos de la cocina, los comensales y la partida, y al
// terminar cada partida guarda una ficha en el almacén (localStorage: `tinychefs.diario`, las
// últimas 300). diario.html las resume por nivel y las exporta.
//
//   const d = new TCDiario(localStorage);  d.seguir({ cocina, comensales, partida });
//   d.fichas() · TCDiario.resumen(fichas) · TCDiario.csv(fichas) · d.borrar()
//
// Ficha: {fecha, nivel, local, jugadores, segundos, ok, estrellas, puntos, umbrales, servidos,
//   perdidos, mejorRacha, esperas: [s] (desde que llega la mesa hasta que se sirve cada plato),
//   propinas: [0..1] (paciencia que quedaba), pedidos/servidosPor/perdidosPor: {receta: n},
//   quemados: {estación: n}, tirados, rechazos: {motivo: n}, alPunto}
// Las partidas que no se terminan (se cambia de nivel o se empieza otra vez) no se guardan.
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica(require("./locales.js"));
  else raiz.TCDiario = fabrica(raiz.TCLocales);
})(typeof self !== "undefined" ? self : this, function (L) {
  "use strict";

  const CLAVE = "tinychefs.diario", MAX = 300;
  function memoria() {
    const m = new Map();
    return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
  }
  const sumar = (o, k, n = 1) => { o[k] = (o[k] || 0) + n; };

  class Diario {
    constructor(almacen = memoria(), clave = CLAVE) { this.almacen = almacen; this.clave = clave; this.actual = null; }

    fichas() { try { return JSON.parse(this.almacen.getItem(this.clave)) || []; } catch { return []; } }
    borrar() { try { this.almacen.removeItem(this.clave); } catch {} }
    _guardar(f) {
      const lista = [...this.fichas(), f].slice(-MAX);
      try { this.almacen.setItem(this.clave, JSON.stringify(lista)); } catch {}
    }

    seguir({ cocina, comensales, partida }) {
      const empezar = () => {
        const n = partida.nivel || {};
        this.actual = n.mio || n.libre || !n.id ? null : {    // (los del editor y la cocina libre no cuentan)
          nivel: n.id, local: L ? L.de(n) : "restaurante", jugadores: partida.jugadores,
          esperas: [], propinas: [], pedidos: {}, servidosPor: {}, perdidosPor: {}, quemados: {}, tirados: 0, rechazos: {}, alPunto: 0,
          llegadas: {},
        };
      };
      partida.on("nivel", empezar);
      comensales.on("llegan", ({ mesa }) => {
        if (!this.actual) return;
        this.actual.llegadas[mesa.i] = partida.reloj;
        for (const p of mesa.pedido) sumar(this.actual.pedidos, p.receta);
      });
      comensales.on("servido", ({ mesa, receta, propina }) => {
        const a = this.actual;
        if (!a) return;
        a.esperas.push(+(partida.reloj - (a.llegadas[mesa.i] ?? partida.reloj)).toFixed(1));
        a.propinas.push(+propina.toFixed(2));
        sumar(a.servidosPor, receta);
      });
      comensales.on("seVan", ({ mesa, contentos }) => {
        if (!this.actual || contentos) return;
        for (const p of mesa.pedido) if (!p.servido) sumar(this.actual.perdidosPor, p.receta);
      });
      cocina.on("quemado", ({ est }) => { if (this.actual) sumar(this.actual.quemados, est); });
      cocina.on("tirado", () => { if (this.actual) this.actual.tirados++; });
      cocina.on("rechazo", ({ motivo }) => { if (this.actual && motivo !== "fuera") sumar(this.actual.rechazos, motivo); });
      partida.on("puntos", ({ alPunto }) => { if (this.actual && alPunto) this.actual.alPunto++; });
      partida.on("fin", (r) => {
        const a = this.actual;
        if (!a) return;
        delete a.llegadas;
        this._guardar({
          fecha: new Date().toISOString(), ...a, jugadores: r.jugadores, segundos: Math.round(partida.reloj),
          ok: r.ok, estrellas: r.estrellas, puntos: r.puntos, umbrales: r.umbrales, servidos: r.servidos, perdidos: r.perdidos, mejorRacha: r.mejorRacha,
        });
        this.actual = null;
      });
    }
  }

  // Por nivel (y cuántos juegan): partidas, estrellas y puntos medios, % de platos servidos,
  // espera media y la peor, y por partida: perdidos, quemados, tirados y platos equivocados.
  // `consejo`: una pista para ajustar el nivel (o "").
  function resumen(fichas) {
    const grupos = new Map();
    for (const f of fichas) {
      const k = f.nivel + "|" + f.jugadores;
      if (!grupos.has(k)) grupos.set(k, []);
      grupos.get(k).push(f);
    }
    const media = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
    const r1 = (x) => Math.round(x * 10) / 10;
    return [...grupos.values()].map((fs) => {
      const pedidos = fs.reduce((s, f) => s + Object.values(f.pedidos).reduce((a, b) => a + b, 0), 0);
      const servidos = fs.reduce((s, f) => s + f.servidos, 0);
      const esperas = fs.flatMap((f) => f.esperas);
      const porPartida = (fn) => r1(media(fs.map(fn)));
      const fila = {
        nivel: fs[0].nivel, local: fs[0].local, jugadores: fs[0].jugadores, partidas: fs.length,
        estrellas: r1(media(fs.map((f) => f.estrellas))), puntos: Math.round(media(fs.map((f) => f.puntos))),
        servidos: pedidos ? Math.round((100 * servidos) / pedidos) : 0,
        espera: r1(media(esperas)), esperaMax: esperas.length ? Math.max(...esperas) : 0,
        propina: Math.round(100 * media(fs.flatMap((f) => f.propinas))),
        perdidos: porPartida((f) => f.perdidos), quemados: porPartida((f) => Object.values(f.quemados).reduce((a, b) => a + b, 0)),
        tirados: porPartida((f) => f.tirados), rechazos: porPartida((f) => Object.values(f.rechazos).reduce((a, b) => a + b, 0)),
      };
      fila.consejo = fila.partidas >= 2 && fila.estrellas >= 2.8 && fila.propina > 60 ? "fácil: sube las estrellas o baja la paciencia"
        : fila.estrellas < 1 && fila.partidas >= 2 ? "difícil: baja las estrellas o da más paciencia"
        : fila.quemados >= 3 ? "se quema mucho: más tiempo de quemado en sus estaciones"
        : fila.servidos < 60 ? "se sirve poco: menos comensales o más paciencia"
        : "";
      return fila;
    }).sort((a, b) => a.nivel.localeCompare(b.nivel) || a.jugadores - b.jugadores);
  }

  // Una línea por partida, para una hoja de cálculo.
  function csv(fichas) {
    const cab = ["fecha", "nivel", "local", "jugadores", "segundos", "ok", "estrellas", "puntos", "servidos", "perdidos", "mejorRacha", "esperaMedia", "quemados", "tirados", "rechazos", "alPunto"];
    const media = (xs) => (xs.length ? (xs.reduce((a, b) => a + b, 0) / xs.length).toFixed(1) : "");
    const suma = (o) => Object.values(o || {}).reduce((a, b) => a + b, 0);
    const filas = fichas.map((f) => [f.fecha, f.nivel, f.local, f.jugadores, f.segundos, f.ok, f.estrellas, f.puntos, f.servidos, f.perdidos, f.mejorRacha, media(f.esperas), suma(f.quemados), f.tirados, suma(f.rechazos), f.alPunto].join(";"));
    return [cab.join(";"), ...filas].join("\n");
  }

  Diario.resumen = resumen;
  Diario.csv = csv;
  Diario.memoria = memoria;
  return Diario;
});
