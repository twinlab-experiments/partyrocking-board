// Tiny Rescue: las operaciones del editor de niveles sobre un nivel (sin DOM).
//
// Trabaja sobre un objeto nivel con el mismo formato que niveles.js, así lo que se hace en el
// editor se puede exportar tal cual. Funciona en el navegador (window.TREditorNivel) y en Node.
//
//   nuevo()                       un nivel sencillo: dos rocas, la casa y la meta
//   roca(nivel, a, b)             una roca entre dos esquinas (si llega casi al fondo, hasta el fondo)
//   casa(nivel, p) / meta(nivel, p)  la ponen en el suelo bajo p (tocar la casa la gira)
//   baya(nivel, p)                hasta tres
//   elemento(nivel, tipo, p)      "charco" | "erizo" | "cinta" (tocar una cinta la cambia de sentido)
//   boton(nivel, p) → id          un botón; luego conectar(nivel, id, p) pone su puerta en p
//                                 (o, si p cae en una cinta, el botón le cambiará el sentido)
//   agua(nivel, p)                el nivel del agua (tocar cerca de él lo quita)
//   decorar(nivel, p)             flores, arbustos, árboles y setas, por turnos
//   borrarEn(nivel, p)            quita lo que haya en p (baya, elemento, decoración o roca)
//   inventario(nivel, tipo, ±1), tinis(nivel, ±1), objetivo(nivel, ±1), prevision(nivel), paisaje(nivel)
//   problemas(nivel)              lo que impide jugarlo ([] si está bien)
//   grabarSolucion(nivel, piezas, estrellas)  guarda las piezas con las que se ha ganado
//   simular(nivel, solucion, Clases)  juega el nivel sin dibujar → resultado (para revisar)
//   revisar(nivel, Clases)        avisos: se gana sin piezas, no tiene solución grabada…
// Las que cambian algo devuelven true si lo han cambiado (o false si no se puede).
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica(require("./config.js"), require("./piezas.js"));
  else raiz.TREditorNivel = fabrica(raiz.TRConfig, raiz.TRPiezas);
})(typeof self !== "undefined" ? self : this, function (C, Piezas) {
  "use strict";

  const { ancho: W, alto: H, rejilla: G, franjaUI } = C.mundo;
  const PAISAJES = ["pradera", "tarde", "montaña", "noche"];
  const DECORACION = ["flor", "arbusto", "flor", "arbol", "seta", "roca"];
  const PREVISION = [10, 20, 40];
  const MAX_BAYAS = 3, MAX_PIEZAS = 9, MAX_TINIS = 12;
  const ajustar = (v) => Math.round(v / G) * G;
  const limitar = (v, a, b) => Math.max(a, Math.min(b, v));

  function nuevo() {
    return {
      id: "mio-" + Date.now().toString(36),
      nombre: "Mi nivel", pista: "", paisaje: "pradera",
      casa: { x: 120, y: 700, dir: 1 }, meta: { x: 1460, y: 700 },
      terreno: [{ x: 0, y: 700, w: 660, h: H - 700 }, { x: 860, y: 700, w: W - 860, h: H - 700 }],
      agua: 930, elementos: [], tinis: 6, objetivo: 4,
      piezas: { puente: 1, trampolin: 1 }, bayas: [], prevision: 20,
      decoracion: [], soluciones: [],
    };
  }

  // La cara de arriba de la roca que hay bajo (x, y), o null si ahí no hay suelo.
  // (Se busca un poco por encima del toque, así vale tocar la hierba o justo encima.)
  function sueloEn(nivel, x, y) {
    let mejor = null;
    for (const r of nivel.terreno) {
      if (x < r.x || x > r.x + r.w || r.y < y - 60) continue;
      if (mejor === null || r.y < mejor) mejor = r.y;
    }
    return mejor;
  }

  // ¿Está (x, y) dentro de alguna roca (sin contar el borde)?
  const enRoca = (nivel, x, y) => nivel.terreno.some((r) => x > r.x + 1 && x < r.x + r.w - 1 && y > r.y + 1 && y < r.y + r.h - 1);

  function roca(nivel, a, b) {
    const x1 = limitar(ajustar(Math.min(a.x, b.x)), 0, W), x2 = limitar(ajustar(Math.max(a.x, b.x)), 0, W);
    let y1 = limitar(ajustar(Math.min(a.y, b.y)), franjaUI + 60, H), y2 = limitar(ajustar(Math.max(a.y, b.y)), 0, H);
    if (y2 >= H - 60) y2 = H;
    if (x2 - x1 < 40 || y2 - y1 < 20) return false;
    nivel.terreno.push({ x: x1, y: y1, w: x2 - x1, h: y2 - y1 });
    return true;
  }

  function casa(nivel, p) {
    const y = sueloEn(nivel, p.x, p.y);
    if (y === null) return false;
    const c = nivel.casa, x = limitar(ajustar(p.x), 60, W - 60);
    // Tocar la casa donde ya está la gira (hacia dónde salen los tinis).
    if (Math.abs(c.x - x) <= 40 && c.y === y) { c.dir = -(c.dir || 1); return true; }
    nivel.casa = { x, y, dir: c.dir || 1 };
    return true;
  }

  function meta(nivel, p) {
    const y = sueloEn(nivel, p.x, p.y);
    if (y === null) return false;
    nivel.meta = { x: limitar(ajustar(p.x), 60, W - 60), y };
    return true;
  }

  function baya(nivel, p) {
    const bs = nivel.bayas || (nivel.bayas = []);
    if (bs.length >= MAX_BAYAS || p.y < franjaUI || enRoca(nivel, p.x, p.y)) return false;
    bs.push({ x: Math.round(p.x / 4) * 4, y: Math.round(p.y / 4) * 4 });
    return true;
  }

  function idNuevo(nivel, letra) {
    const usados = new Set((nivel.elementos || []).map((e) => e.id));
    let i = 1;
    while (usados.has(letra + i)) i++;
    return letra + i;
  }

  const cintaEn = (nivel, p) => (nivel.elementos || []).find((e) => e.tipo === "cinta" && p.x >= e.x1 && p.x <= e.x2 && p.y >= e.y - 50 && p.y <= e.y + 30);

  function elemento(nivel, tipo, p) {
    const els = nivel.elementos || (nivel.elementos = []);
    if (tipo === "cinta") {
      const c = cintaEn(nivel, p);
      if (c) { c.velocidad = -c.velocidad; return true; }
    }
    const y = sueloEn(nivel, p.x, p.y);
    if (y === null) return false;
    const x = ajustar(p.x);
    if (tipo === "charco") els.push({ tipo, x1: x - 60, x2: x + 60, y });
    else if (tipo === "erizo") els.push({ tipo, x, y });
    else if (tipo === "cinta") els.push({ tipo, id: idNuevo(nivel, "c"), x1: Math.max(0, x - 200), x2: Math.min(W, x + 200), y, velocidad: 150 });
    else return false;
    return true;
  }

  // Un botón (sin puerta aún): devuelve su id, o null si ahí no hay suelo.
  function boton(nivel, p) {
    const y = sueloEn(nivel, p.x, p.y);
    if (y === null) return null;
    const id = idNuevo(nivel, "b");
    (nivel.elementos || (nivel.elementos = [])).push({ tipo: "boton", id, x: ajustar(p.x), y, abre: null });
    return id;
  }

  // Lo que abre el botón `id`: una cinta (si p cae en una) o una puerta nueva en el suelo bajo p.
  function conectar(nivel, id, p) {
    const b = (nivel.elementos || []).find((e) => e.id === id && e.tipo === "boton");
    if (!b) return false;
    const c = cintaEn(nivel, p);
    if (c) { b.abre = c.id; return true; }
    const y = sueloEn(nivel, p.x, p.y);
    if (y === null) return false;
    const pid = idNuevo(nivel, "p");
    nivel.elementos.push({ tipo: "puerta", id: pid, x: ajustar(p.x), y, alto: 160 });
    b.abre = pid;
    return true;
  }

  // Quita los botones que no abren nada (por ejemplo, si se dejó uno a medias).
  function limpiar(nivel) {
    const ids = new Set((nivel.elementos || []).map((e) => e.id));
    const antes = (nivel.elementos || []).length;
    nivel.elementos = (nivel.elementos || []).filter((e) => e.tipo !== "boton" || (e.abre && ids.has(e.abre)));
    return nivel.elementos.length !== antes;
  }

  function agua(nivel, p) {
    const y = limitar(ajustar(p.y), 500, 980);
    if (nivel.agua && Math.abs(nivel.agua - p.y) < 40) { delete nivel.agua; return true; }
    nivel.agua = y;
    return true;
  }

  function decorar(nivel, p) {
    const y = sueloEn(nivel, p.x, p.y);
    if (y === null) return false;
    const ds = nivel.decoracion || (nivel.decoracion = []);
    ds.push({ tipo: DECORACION[ds.length % DECORACION.length], x: Math.round(p.x), y });
    return true;
  }

  // Lo que hay en p: primero lo pequeño (bayas, elementos, decoración) y luego las rocas, de la
  // de encima a la de abajo. Un botón se lleva su puerta, y una puerta o una cinta, sus botones.
  function borrarEn(nivel, p) {
    const bs = nivel.bayas || [];
    const ib = bs.findIndex((b) => Math.hypot(b.x - p.x, b.y - p.y) < 40);
    if (ib >= 0) { bs.splice(ib, 1); return true; }
    const els = nivel.elementos || [];
    const toca = (e) => {
      if (e.tipo === "boton") return Math.abs(p.x - e.x) < 40 && p.y > e.y - 50 && p.y < e.y + 20;
      if (e.tipo === "puerta") return Math.abs(p.x - e.x) < 30 && p.y > e.y - e.alto - 10 && p.y < e.y + 10;
      if (e.tipo === "erizo") return Math.abs(p.x - e.x) < 40 && p.y > e.y - 60 && p.y < e.y + 20;
      if (e.tipo === "charco" || e.tipo === "cinta") return p.x >= e.x1 && p.x <= e.x2 && p.y > e.y - 50 && p.y < e.y + 30;
      return false;
    };
    const ie = els.findIndex(toca);
    if (ie >= 0) {
      const e = els[ie];
      els.splice(ie, 1);
      if (e.tipo === "boton") nivel.elementos = els.filter((o) => !(o.tipo === "puerta" && o.id === e.abre));
      else if (e.id) nivel.elementos = els.filter((o) => !(o.tipo === "boton" && o.abre === e.id));
      return true;
    }
    const ds = nivel.decoracion || [];
    const id = ds.findIndex((d) => Math.abs(d.x - p.x) < 40 && p.y > d.y - 90 && p.y < d.y + 10);
    if (id >= 0) { ds.splice(id, 1); return true; }
    for (let i = nivel.terreno.length - 1; i >= 0; i--) {
      const r = nivel.terreno[i];
      if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y - 10 && p.y <= r.y + r.h) {
        nivel.terreno.splice(i, 1);
        // la decoración que estaba encima se va con ella
        nivel.decoracion = ds.filter((d) => sueloEn(nivel, d.x, d.y) === d.y);
        return true;
      }
    }
    return false;
  }

  function inventario(nivel, tipo, delta) {
    if (!Piezas.tipo(tipo)) return false;
    const n = limitar((nivel.piezas[tipo] || 0) + delta, 0, MAX_PIEZAS);
    if (n === (nivel.piezas[tipo] || 0)) return false;
    // El inventario va en el orden del catálogo (así salen siempre igual en el panel).
    const nuevas = {};
    for (const d of Piezas.catalogo) {
      const v = d.tipo === tipo ? n : nivel.piezas[d.tipo] || 0;
      if (v > 0) nuevas[d.tipo] = v;
    }
    nivel.piezas = nuevas;
    return true;
  }

  function tinis(nivel, delta) {
    const n = limitar(nivel.tinis + delta, 1, MAX_TINIS);
    if (n === nivel.tinis) return false;
    nivel.tinis = n;
    nivel.objetivo = Math.min(nivel.objetivo, n);
    return true;
  }

  function objetivo(nivel, delta) {
    const n = limitar(nivel.objetivo + delta, 1, nivel.tinis);
    if (n === nivel.objetivo) return false;
    nivel.objetivo = n;
    return true;
  }

  function prevision(nivel) {
    const i = PREVISION.indexOf(nivel.prevision);
    nivel.prevision = PREVISION[(i + 1) % PREVISION.length];
    return true;
  }

  function paisaje(nivel) {
    nivel.paisaje = PAISAJES[(PAISAJES.indexOf(nivel.paisaje) + 1) % PAISAJES.length];
    return true;
  }

  function problemas(nivel) {
    const out = [];
    const enSuelo = (c) => sueloEn(nivel, c.x, c.y) === c.y && !enRoca(nivel, c.x, c.y - 40);
    if (!enSuelo(nivel.casa)) out.push("La casa tiene que estar en el suelo");
    if (!enSuelo(nivel.meta)) out.push("La meta tiene que estar en el suelo");
    if (Math.abs(nivel.casa.x - nivel.meta.x) < 120 && nivel.casa.y === nivel.meta.y) out.push("La meta está pegada a la casa");
    for (const e of nivel.elementos || []) {
      const x = e.x ?? (e.x1 + e.x2) / 2;
      if (sueloEn(nivel, x, e.y) !== e.y) { out.push("Hay un elemento en el aire: bórralo o ponle suelo"); break; }
    }
    if (nivel.objetivo > nivel.tinis) out.push("El objetivo es mayor que los tinis");
    return out;
  }

  // Las piezas con las que se ha ganado (como las pondría un jugador). Si dan ★★★ van primero
  // (npm test pide que la primera solución consiga ★★★); como mucho se guardan tres.
  function grabarSolucion(nivel, piezas, estrellas) {
    const sol = piezas.map((p) => {
      const d = Piezas.tipo(p.tipo), s = { tipo: p.tipo, x: p.x, y: p.y };
      if (d.orientaciones.length > 1) s.orient = p.orient;
      return s;
    });
    const clave = (s) => JSON.stringify([...s].sort((a, b) => a.x - b.x || a.y - b.y || (a.tipo < b.tipo ? -1 : 1)));
    const lista = (nivel.soluciones || []).filter((s) => clave(s) !== clave(sol));
    if (estrellas >= 3) lista.unshift(sol); else lista.push(sol);
    nivel.soluciones = lista.slice(0, 3);
    return true;
  }

  // Juega el nivel sin dibujar con esas piezas. Clases = {Mundo, GestorPiezas, GestorNiveles, Partida}
  // (en Node, los require; en el navegador, las de window).
  function simular(nivel, solucion, Clases, segundos = 120) {
    const { Mundo, GestorPiezas, GestorNiveles, Partida } = Clases;
    const mundo = new Mundo(C), piezas = new GestorPiezas(mundo, C), partida = new Partida(mundo, piezas, new GestorNiveles([nivel]), C);
    partida.cargarNivel(0);
    for (const p of solucion) piezas.colocar(p);
    partida.jugar();
    for (let i = 0; i < segundos * 60 && partida.estado === "jugando"; i++) partida.actualizar();
    return partida.resultado || { ok: false, rescatados: partida.rescatados, estrellas: 0 };
  }

  function revisar(nivel, Clases) {
    const avisos = [...problemas(nivel)];
    if (avisos.length) return avisos;
    if (!Object.keys(nivel.piezas).length) avisos.push("El inventario está vacío");
    if (simular(nivel, [], Clases).ok) avisos.push("Se gana sin poner piezas");
    if (!(nivel.soluciones || []).length) avisos.push("Aún no tiene solución: pruébalo y gánalo");
    else if (!simular(nivel, nivel.soluciones[0], Clases).ok) avisos.push("La solución grabada ya no funciona: vuelve a ganarlo");
    if ((nivel.bayas || []).length && (nivel.soluciones || []).length && simular(nivel, nivel.soluciones[0], Clases).estrellas < 3) avisos.push("Ninguna solución coge todas las bayas");
    return avisos;
  }

  return { nuevo, sueloEn, roca, casa, meta, baya, elemento, boton, conectar, limpiar, agua, decorar, borrarEn,
    inventario, tinis, objetivo, prevision, paisaje, problemas, grabarSolucion, simular, revisar, PAISAJES, MAX_BAYAS };
});
