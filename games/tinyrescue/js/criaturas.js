// Tiny Rescue: los tinis (Character Controller). Máquina de estados sencilla, sin DOM.
//
//   caminar    andan solos hacia `dir`; suben escalones pequeños y siguen rampas y puentes;
//              dan media vuelta contra una pared o barrera
//   caer       sin suelo bajo los pies (también tras un salto); si caen de muy alto se marean,
//              salvo sobre un colchón
//   subir/bajar  por una escalera
//   volar      en la corriente de un ventilador
//   celebrar   han llegado a la meta (un saltito) → rescatado
//   mareado    se van flotando en una burbuja (por una caída alta o al agua) → fuera
//
// Los tinis no chocan entre sí: así no se atascan ni se amontonan.
// Cada tini avisa de lo que le pasa con emitir(suceso, tini): salto, aterrizar, giro, subir,
// portal, boton, meta, rescatado, perdido, chapuzon.
// Un tini puede tener grupo (color): entonces solo entra en la meta de su color.
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica(require("./config.js"));
  else raiz.TRCriaturas = fabrica(raiz.TRConfig);
})(typeof self !== "undefined" ? self : this, function (C) {
  "use strict";

  const COLORES = ["#7cc36a", "#f29bb8", "#f7c948", "#6fb6e8", "#b48ae8", "#f59f6b"];

  // Impulso de cada orientación del trampolín: [vx, vy] (vx "null" = sigue su dirección).
  const SALTOS = { arriba: [170, -760], der: [460, -820], izq: [-460, -820] };

  // Los grupos de colores (tinis que van a la casa de su color) llevan las orejas de ese color.
  const GRUPOS = { rosa: "#f27fa8", azul: "#5aa7e6", amarillo: "#f2c230", verde: "#6cc04a" };

  function crear(n, x, y, dir, grupo = null) {
    return { id: n, x, y, dir, grupo, estado: "caminar", vx: 0, vy: 0, yMin: y, t: 0, anim: (n * 0.37) % 1, color: grupo ? GRUPOS[grupo] : COLORES[n % COLORES.length],
      escalera: null, ultimaEscalera: null, ultimaFlecha: null, ultimoPortal: null };
  }

  function actualizar(k, mundo, dt, emitir, config = C) {
    const T = config.tini, M = config.mundo;
    k.t += dt;
    k.anim += dt;
    // Solo el frente del cuerpo (en la dirección en la que se mueve): así un tini que se cae por
    // un borde no se "engancha" con la roca que deja detrás.
    const cuerpo = (x, pies, d = k.dir) => ({ x: d > 0 ? x + T.ancho / 2 - 5 : x - T.ancho / 2, y: pies - T.alto, w: 5, h: T.alto - T.subirPaso });
    const centro = () => ({ x: k.x, y: k.y - T.alto / 2 });
    const cambiar = (e) => { k.estado = e; k.t = 0; };

    // --- zonas (meta, escaleras, flechas, portales, viento)
    let viento = null;
    if (k.estado === "caminar" || k.estado === "caer" || k.estado === "volar" || k.estado === "globo") {
      const zonas = mundo.zonasEn(centro());
      let enFlecha = false, enPortal = false, enEscalera = false, enGlobo = false;
      for (const z of zonas) {
        // Cada uno a su casa: una meta de color solo deja entrar a los tinis de su color.
        if (z.clase === "meta" && (!z.color || z.color === k.grupo)) { cambiar("celebrar"); k.vx = 0; k.vy = 0; emitir("meta", k); return; }
        if (z.clase === "boton" && mundo.abrir(z.abre)) emitir("boton", k);
        if (z.clase === "viento") viento = z;
        if (z.clase === "flecha") {
          enFlecha = true;
          if (k.ultimaFlecha !== z.id && k.estado === "caminar") {
            k.ultimaFlecha = z.id;
            if (k.dir !== z.dir) { k.dir = z.dir; emitir("giro", k); }
          }
        }
        if (z.clase === "portal") {
          if (k.ultimoPortal === z.id) { enPortal = true; continue; }
          const otro = mundo.portales.get(z.id);
          if (otro) {
            k.x = otro.x; k.y = otro.y; k.yMin = k.y; k.ultimoPortal = otro.id; enPortal = true;
            if (k.estado !== "caminar") { k.vy = 0; }
            emitir("portal", k);
            return;
          }
        }
        if (z.clase === "globo") {
          enGlobo = true;
          if (k.estado === "caminar" && k.ultimoGlobo !== z.id) {
            k.ultimoGlobo = z.id;
            k.globoHasta = k.y - T.alturaGlobo;
            k.vy = 0;
            cambiar("globo");
            emitir("globo", k);
            return;
          }
        }
        if (z.clase === "escalera" && k.estado === "caminar") {
          enEscalera = enEscalera || z.id === k.ultimaEscalera;
          if (z.id !== k.ultimaEscalera) {
            if (Math.abs(k.y - z.abajo) < 8) { k.escalera = z; k.ultimaEscalera = z.id; k.x = z.cx; cambiar("subir"); emitir("subir", k); return; }
            // Arriba de una escalera que baja a un hueco: bajan por ella.
            const delante = mundo.suelo(k.x + k.dir * 30, k.y, T.subirPaso, T.pegarse, (sup) => sup.escalera === z.id);
            if (Math.abs(k.y - z.arriba) < 8 && !delante) { k.escalera = z; k.ultimaEscalera = z.id; k.x = z.cx; cambiar("bajar"); emitir("subir", k); return; }
          }
        }
      }
      if (!enFlecha) k.ultimaFlecha = null;
      if (!enPortal) k.ultimoPortal = null;
      if (!enEscalera && k.estado === "caminar") k.ultimaEscalera = null;
      if (!enGlobo && k.estado === "caminar") k.ultimoGlobo = null;
    }

    switch (k.estado) {
      case "caminar": {
        if (viento && viento.dir === "arriba") { cambiar("volar"); return; }
        let v = T.velocidad;
        if (viento) { const d = viento.dir === "der" ? 1 : -1; if (k.dir !== d) { k.dir = d; } v *= 2.6; }
        // Encima de una cinta, la cinta también los lleva (a favor van más rápido; en contra, ni avanzan).
        const cinta = mundo.velCinta(k.sobre);
        const nx = k.x + (k.dir * v + cinta) * dt;
        const avance = Math.sign(nx - k.x) || k.dir;
        if (mundo.pared(cuerpo(nx, k.y, avance))) {
          if (avance === k.dir) { k.dir = -k.dir; emitir("giro", k); }
          return;
        }
        // Charco delante (a ras de suelo, sin una pieza debajo): media vuelta, que no les gusta mojarse.
        const pie = k.x + k.dir * T.ancho / 2;
        if (!(k.sobre && k.sobre.pieza) && !mundo.charcoEn(k.x, k.y) && mundo.charcoEn(pie + k.dir * 4, k.y)) {
          const encima = mundo.suelo(pie + k.dir * 4, k.y, T.subirPaso, T.pegarse);
          if (!(encima && encima.sup.pieza)) { k.dir = -k.dir; emitir("charco", k); emitir("giro", k); return; }
        }
        const s = mundo.suelo(nx, k.y, T.subirPaso, T.pegarse);
        k.x = nx;
        if (s) {
          k.y = s.y;
          k.sobre = s.sup;
          if (s.sup.clase === "trampolin") saltar(k, s.sup.orient, emitir);
        } else {
          cambiar("caer");
          k.sobre = null;
          k.vx = k.dir * T.deriva * (viento ? 4 : 1) + cinta * 0.6;
          k.vy = 0;
          k.yMin = k.y;
        }
        return;
      }

      case "volar": {
        if (!viento || viento.dir !== "arriba") { cambiar("caer"); k.vx = k.dir * T.deriva; k.yMin = k.y; return; }
        k.vy += (-T.volar - k.vy) * Math.min(1, 6 * dt);
        const nx = k.x + k.dir * T.velocidad * 0.8 * dt;
        if (!mundo.pared(cuerpo(nx, k.y))) k.x = nx;   // contra una pared, sube pegado a ella
        let ny = k.y + k.vy * dt;
        if (k.vy > 0) { const a = mundo.aterrizaje(k.x, k.y, ny); if (a) { ny = a.y; k.vy = 0; } }  // nunca atraviesa el suelo
        if (!mundo.pared({ x: k.x - T.ancho / 2, y: ny - T.alto, w: T.ancho, h: 6 })) k.y = ny;
        k.yMin = k.y;
        return;
      }

      case "caer": {
        if (viento && viento.dir === "arriba") { cambiar("volar"); return; }
        if (viento) k.vx = (viento.dir === "der" ? 1 : -1) * 220;
        k.vy = Math.min(k.vy + T.gravedad * dt, T.caidaMax);
        let nx = k.x + k.vx * dt;
        const ny = k.y + k.vy * dt;
        if (k.vx && mundo.pared(cuerpo(nx, k.y, Math.sign(k.vx)))) { k.vx = -k.vx * 0.5; k.dir = -k.dir; nx = k.x; }
        if (k.vy < 0) {
          // techo
          if (mundo.pared({ x: nx - T.ancho / 2, y: ny - T.alto, w: T.ancho, h: 6 })) { k.vy = 0; k.x = nx; return; }
          k.x = nx; k.y = ny; k.yMin = Math.min(k.yMin, k.y);
          return;
        }
        const a = mundo.aterrizaje(nx, k.y, ny);
        if (a) {
          k.x = nx; k.y = a.y;
          const altura = a.y - k.yMin;
          if (a.sup.clase === "trampolin") { saltar(k, a.sup.orient, emitir); return; }
          if (a.sup.clase === "colchon") {
            if (k.vy > 320) { k.vy = -k.vy * 0.35; k.yMin = k.y; emitir("rebote", k); return; }
            cambiar("caminar"); k.vy = 0; emitir("aterrizar", k); return;
          }
          if (altura > T.alturaMareo) { cambiar("mareado"); k.vy = 0; emitir("perdido", k); return; }
          cambiar("caminar");
          k.vy = 0;
          k.sobre = a.sup;
          if (altura > 40) emitir("aterrizar", k);
          return;
        }
        k.x = nx; k.y = ny;
        const agua = mundo.nivel && mundo.nivel.agua;
        if (agua && k.y > agua) { cambiar("mareado"); k.vy = 0; emitir("chapuzon", k); emitir("perdido", k); return; }
        if (k.y > M.alto + 80) { cambiar("fuera"); emitir("perdido", k); }
        return;
      }

      case "globo": {
        // Sube despacio mientras avanza un poco; contra una pared, sube pegado a ella. Al llegar
        // a su altura (o al darse con un techo) suelta el globo y cae desde ahí.
        const nx = k.x + k.dir * T.velocidad * 0.6 * dt;
        if (!mundo.pared(cuerpo(nx, k.y))) k.x = nx;
        const ny = k.y - T.subirGlobo * dt;
        const techo = mundo.pared({ x: k.x - T.ancho / 2, y: ny - T.alto, w: T.ancho, h: 6 });
        if (techo || ny <= k.globoHasta) {
          cambiar("caer"); k.vy = 0; k.vx = k.dir * T.deriva; k.yMin = k.y;
          emitir("pop", k);
          return;
        }
        k.y = ny; k.yMin = k.y;
        return;
      }

      case "subir":
      case "bajar": {
        const z = k.escalera;
        k.x = z.cx;
        k.y += (k.estado === "subir" ? -1 : 1) * T.escalar * dt;
        if (k.estado === "subir" && k.y <= z.arriba) { k.y = z.arriba; cambiar("caminar"); }
        if (k.estado === "bajar" && k.y >= z.abajo) { k.y = z.abajo; cambiar("caminar"); }
        return;
      }

      case "celebrar":
        if (k.t >= config.partida.celebrar) { cambiar("rescatado"); emitir("rescatado", k); }
        return;

      case "mareado":
        // Se van flotando en una burbuja, despacito.
        k.y -= 60 * dt;
        k.x += Math.sin(k.t * 3) * 20 * dt;
        if (k.t > 2.2) cambiar("fuera");
        return;

      default:
        return;
    }
  }

  function saltar(k, orient, emitir) {
    const [vx, vy] = SALTOS[orient] || SALTOS.arriba;
    k.vx = orient === "arriba" ? k.dir * vx : vx;
    if (orient !== "arriba") k.dir = Math.sign(vx);
    k.vy = vy;
    k.estado = "caer";
    k.t = 0;
    k.yMin = k.y;
    emitir("salto", k);
  }

  const activo = (k) => k.estado !== "rescatado" && k.estado !== "fuera" && k.estado !== "mareado";

  return { crear, actualizar, activo, COLORES, GRUPOS, SALTOS };
});
