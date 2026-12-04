// Pruebas de Starship Arena (reglas, entrada y misiones), sin pantalla.
//   npm test
const assert = require("assert");
const C0 = require("../games/starshiparena/js/config.js");
const NIVELES = require("../games/starshiparena/js/niveles.js");
const Partida = require("../games/starshiparena/js/partida.js");
const Duelo = require("../games/starshiparena/js/duelo.js");
const Entrada = require("../games/starshiparena/js/entrada.js");
const F = require("../games/starshiparena/js/fisica.js");
const MP = require("../public/lib/parejas.js");
const P = require("../public/lib/piezas.js");
const CATALOGO = require("../public/lib/catalogo.js");

let pruebas = 0;
function prueba(nombre, fn) { fn(); pruebas++; console.log("  ✓ " + nombre); }
const C = JSON.parse(JSON.stringify(C0));
const [B1, B2] = C.bases;
const nueva = (i = 0, semilla = 7) => { const p = new Partida(C, NIVELES, { semilla }); p.cargar(i); return p; };
const pasos = (p, s, cada) => { for (let t = 0; t < s; t += 1 / 60) { if (cada) cada(t); p.actualizar(1 / 60); } };
// Una partida ya jugando (tras la cuenta atrás), con las naves que se digan fuera de su base.
function jugando(jug = [1], op = {}) {
  const p = nueva(op.nivel || 0, op.semilla);
  for (const j of jug) p.vincularNave(j, C.bases[j - 1]);
  pasos(p, C.cuentaAtras + 0.05);
  assert.strictEqual(p.estado, "jugando");
  // la arena vacía, para probar a mano (con algo pendiente muy lejos en el tiempo: la oleada no se acaba)
  p.programa = [{ tipo: "nada", t: 1e9 }]; p.avisos = []; p.meteoritos = []; p.drones = []; p.energias = []; p.recargas = []; p.agujeros = [];
  for (const j of jug) p.moverNave(j, 700 + j * 300, 650);
  return p;
}

// Piloto de prueba: va hacia lo que más amenaza al núcleo, se queda a distancia y lo mira; si su
// nave está averiada, vuelve a la base a repararse.
function piloto(p, dt) {
  for (const n of p.naves) {
    if (!n.vinculada) continue;
    if (n.averiada) { mover(p, n, n.base, dt); continue; }
    const ens = p.enemigos();
    if (!ens.length) continue;
    const e = ens.reduce((a, b) => (F.dist(a, p.nucleo) < F.dist(b, p.nucleo) ? a : b));
    p.orientarNave(n.jugador, F.angulo(e.x - n.x, e.y - n.y));
    mover(p, n, F.dist(e, n) > 380 ? e : { x: n.x - (e.x - n.x) * 0.1, y: n.y - (e.y - n.y) * 0.1 }, dt);
  }
}
function mover(p, n, o, dt) { const dx = o.x - n.x, dy = o.y - n.y, d = Math.hypot(dx, dy); if (d < 2) return; const v = Math.min(d, 500 * dt); p.moverNave(n.jugador, n.x + (dx / d) * v, n.y + (dy / d) * v); }
function jugarEntera(i, jug, semilla, conPiloto) {
  const p = nueva(i, semilla);
  for (const j of jug) p.vincularNave(j, C.bases[j - 1]);
  let t = 0;
  while (!p.resultado && t < 400) { if (conPiloto) piloto(p, 1 / 60); p.actualizar(1 / 60); t += 1 / 60; }
  return p;
}

console.log("Starship Arena:");

// ---------------------------------------------------------------- datos

prueba("las misiones son datos válidos: ids únicos, oleadas con enemigos e intervalos", () => {
  assert.strictEqual(new Set(NIVELES.map((n) => n.id)).size, NIVELES.length);
  for (const n of NIVELES) {
    assert.ok(n.oleadas.length >= 2, n.id);
    for (const o of n.oleadas) assert.ok(o.intervalo > 0 && ((o.meteoritos || []).some((x) => x > 0) || o.drones > 0), n.id);
  }
  assert.ok(Math.hypot(B1.x - B2.x, B1.y - B2.y) > 4 * C.nave.radio * C.radioBase, "bases separadas");
  for (const id of Object.keys(C.clasePorPieza)) assert.ok(CATALOGO.some((c) => c.id === id) && C.clases[C.clasePorPieza[id]], id);
});

prueba("geometría: direcciones de la mesa, choques rápidos y campos de fuerza", () => {
  const d = F.dir(90);
  assert.ok(Math.abs(d.x - 1) < 1e-9 && Math.abs(d.y) < 1e-9, "90° es a la derecha");
  assert.strictEqual(Math.round(F.angulo(0, 1)), 180);
  assert.ok(F.cruza({ x: 0, y: 0 }, { x: 1000, y: 0 }, { x: 500, y: 5 }, 10), "un disparo rapidísimo no atraviesa el blanco");
  assert.ok(!F.cruza({ x: 0, y: 0 }, { x: 1000, y: 0 }, { x: 500, y: 50 }, 10));
  const f = F.campo({ x: 0, y: 0 }, 100, 50, { x: 50, y: 0 });
  assert.ok(f.x < 0 && f.y === 0, "atrae hacia el centro");
  assert.deepStrictEqual(F.campo({ x: 0, y: 0 }, 100, 50, { x: 150, y: 0 }), { x: 0, y: 0 });
});

// ---------------------------------------------------------------- naves y entrada

prueba("dos naves independientes: cada una solo en su base, y se mueven y orientan por separado", () => {
  const p = nueva();
  assert.strictEqual(p.vincularNave(1, { x: 960, y: 540 }).ok, false, "fuera de la base no");
  assert.strictEqual(p.vincularNave(2, B1).ok, false, "en la base del otro no");
  assert.ok(p.vincularNave(1, B1).ok && p.vincularNave(2, B2).ok);
  assert.strictEqual(p.nave(1).angulo, B1.angulo, "en su base mira hacia la arena");
  p.moverNave(1, 800, 500); p.orientarNave(1, 45);
  assert.deepStrictEqual([p.nave(1).x, p.nave(1).y, p.nave(1).angulo], [800, 500, 45]);
  assert.deepStrictEqual([p.nave(2).x, p.nave(2).y, p.nave(2).angulo], [B2.x, B2.y, B2.angulo]);
  assert.strictEqual(p.jugadores(), 2);
});

prueba("la partida empieza sola al poner una nave (cuenta atrás) y se le puede unir otra después", () => {
  const p = nueva();
  pasos(p, 1);
  assert.strictEqual(p.estado, "esperando");
  p.vincularNave(1, B1);
  pasos(p, 0.1);
  assert.strictEqual(p.estado, "cuentaAtras");
  pasos(p, C.cuentaAtras);
  assert.strictEqual(p.estado, "jugando");
  assert.ok(p.vincularNave(2, B2).ok, "se une en plena partida");
});

prueba("disparo automático hacia donde mira, con asistencia de puntería; nada desde la base", () => {
  const p = jugando([1]);
  p.orientarNave(1, 90);
  pasos(p, 0.5);
  assert.ok(p.disparos.length >= 1);
  for (const d of p.disparos) { assert.ok(d.vx > 900 && Math.abs(d.vy) < 1e-6, "a la derecha"); assert.strictEqual(d.de, 1); }
  const dx = p.disparos[0].x0 - p.nave(1).x;
  assert.ok(dx >= C.nave.radio * 0.95, "sale de fuera de la pieza, no de debajo");
  // un blanco 15° desviado: los disparos van hacia él
  p.disparos = [];
  p._meteorito(p.nave(1).x + 600, p.nave(1).y - 600 * Math.tan((15 * Math.PI) / 180), 270, 1, { v: 1 });
  pasos(p, 0.4);
  const a = F.angulo(p.disparos[0].vx, p.disparos[0].vy);
  assert.ok(F.difAng(a, 90) > 10, "corregido hacia el blanco: " + a);
  // en su base no dispara
  p.disparos = []; p.meteoritos = [];
  p.moverNave(1, B1.x, B1.y);
  pasos(p, 1);
  assert.strictEqual(p.disparos.length, 0);
});

prueba("impactos: un meteorito pequeño se rompe, uno grande se parte en dos, y los puntos son de quien dispara", () => {
  const p = jugando([1, 2]);
  const n = p.nave(2);
  p.orientarNave(2, 0); p.orientarNave(1, 180);
  p._meteorito(n.x, n.y - 400, 180, 3, { v: 1 });
  const t = C.meteorito.tamanos[3];
  pasos(p, 3);
  assert.strictEqual(p.meteoritos.filter((m) => m.tam === 3).length, 0, "el grande se ha roto");
  assert.ok(n.puntos >= t.puntos, "puntos para el jugador 2: " + n.puntos);
  assert.strictEqual(p.nave(1).puntos, 0);
});

prueba("choques rápidos: un disparo que en un paso salta por encima de un meteorito pequeño le da igual", () => {
  const p = jugando([1]);
  p._meteorito(1200, 300, 0, 1, { v: 0.01 });
  p.disparos.push({ x: 1200, y: 600, x0: 1200, y0: 600, vx: 0, vy: -30000, de: 1, hasta: p.t + 1, r: 9, angulo: 0 });
  p.actualizar(1 / 60);          // avanza 500 unidades de golpe: del otro lado del meteorito
  assert.strictEqual(p.meteoritos.length, 0);
});

prueba("escudo: un golpe quita escudo (no mueve la nave), da unos instantes de invulnerabilidad y, sin escudo, la nave se avería", () => {
  const p = jugando([1]);
  const n = p.nave(1), x = n.x, y = n.y;
  p._meteorito(n.x + 40, n.y, 270, 2, { v: 1 });
  p.actualizar(1 / 60);
  assert.strictEqual(n.escudo, 100 - C.meteorito.tamanos[2].dano);
  assert.deepStrictEqual([n.x, n.y], [x, y], "la nave sigue donde está la pieza");
  p._meteorito(n.x + 40, n.y, 270, 2, { v: 1 });
  p.actualizar(1 / 60);
  assert.strictEqual(n.escudo, 100 - C.meteorito.tamanos[2].dano, "invulnerable justo después");
  n.invulnerableHasta = 0;
  p._danar(n, 1000, "prueba");
  assert.ok(n.averiada);
  p.disparos = [];
  pasos(p, 1);
  assert.strictEqual(p.disparos.length, 0, "averiada no dispara");
});

prueba("averiada: se repara quedándose en su base, y en la base no recibe daño", () => {
  const p = jugando([1]);
  const n = p.nave(1);
  p._danar(n, 1000, "prueba");
  p.moverNave(1, B1.x, B1.y);
  pasos(p, C.nave.reparar + 0.1);
  assert.ok(!n.averiada && n.escudo === 100);
  n.invulnerableHasta = 0;
  assert.strictEqual(p._danar(n, 30, "prueba"), false, "en el hangar está a salvo");
});

prueba("energía y súper: recoger energía da escudo y carga; con la carga llena llega la ráfaga (tres disparos)", () => {
  const p = jugando([1]);
  const n = p.nave(1);
  n.escudo = 50;
  p.energias.push({ x: n.x, y: n.y, vx: 0, vy: 0, hasta: p.t + 5 });
  p.actualizar(1 / 60);
  assert.strictEqual(n.escudo, 50 + C.energia.escudo);
  assert.strictEqual(n.super, C.energia.super);
  n.super = 99;
  p.energias.push({ x: n.x, y: n.y, vx: 0, vy: 0, hasta: p.t + 5 });
  p.actualizar(1 / 60);
  assert.ok(p.superActivo(n), "se activa sola (modo infantil)");
  p.disparos = []; n.cadencia = 0;
  p.actualizar(1 / 60);
  assert.strictEqual(p.disparos.length, 3);
});

prueba("clases: el escudo grande del tanque protege a su compañero (preparado para piezas de tres patas)", () => {
  const p = nueva();
  p.vincularNave(1, B1, { clase: "tanque" }); p.vincularNave(2, B2);
  pasos(p, C.cuentaAtras + 0.1);
  p.moverNave(1, 900, 600); p.moverNave(2, 1000, 600);
  p.nave(1).super = 100; p.activarHabilidad(1);
  const n2 = p.nave(2);
  assert.strictEqual(p._danar(n2, 30, "prueba"), false);
  assert.strictEqual(n2.escudo, 100);
});

prueba("estación de recarga y agujero negro: la recarga devuelve escudo; el agujero lo quita, pero no mueve la nave", () => {
  const p = jugando([1]);
  const n = p.nave(1);
  n.escudo = 40;
  p.recargas.push({ x: n.x, y: n.y, r: C.recarga.r, hasta: p.t + 5 });
  pasos(p, 1);
  assert.ok(n.escudo > 40 + C.recarga.escudoPorSeg * 0.9);
  p.recargas = []; n.escudo = 100;
  const x = n.x;
  p.agujeros.push({ x: n.x + 30, y: n.y, r: C.agujero.r, activo: p.t, hasta: p.t + 5 });
  p._meteorito(n.x + 300, n.y, 0, 1, { v: 1 });
  pasos(p, 1);
  assert.ok(n.escudo < 100 && n.escudo > 80, "escudo " + n.escudo);
  assert.strictEqual(n.x, x);
  assert.ok(p.meteoritos.length === 0 || p.meteoritos[0].x < n.x + 300, "el meteorito sí cae hacia el agujero");
});

prueba("pérdida de contacto: deja de disparar, conserva la posición y, si dura, se desconecta (con protección limitada)", () => {
  const p = jugando([1]);
  const n = p.nave(1), x = n.x;
  p.perderContacto(1);
  p.disparos = [];
  pasos(p, 1);
  assert.strictEqual(p.disparos.length, 0, "sin contacto no dispara");
  assert.strictEqual(n.x, x);
  assert.strictEqual(p._danar(n, 20, "prueba"), false, "protegida al principio");
  pasos(p, C.nave.perdidaLarga);
  assert.ok(n.desconectada);
  pasos(p, C.nave.proteccion);
  assert.strictEqual(p._danar(n, 20, "prueba"), true, "la protección se acaba: no hay ventaja por soltarla");
  p.moverNave(1, 100, 100);
  assert.strictEqual(n.x, x, "sin contacto, nada la mueve");
});

prueba("recuperar el contacto: cerca de donde se quedó o en su base sí; lejos no (sin teletransportes); sin puntos mientras tanto", () => {
  const p = jugando([1]);
  const n = p.nave(1);
  p.perderContacto(1);
  assert.strictEqual(p.recuperarContacto(1, { x: n.x + 700, y: n.y }).ok, false);
  assert.ok(p.recuperarContacto(1, { x: n.x + 40, y: n.y + 30 }).ok);
  p.perderContacto(1);
  assert.ok(p.recuperarContacto(1, { x: B1.x, y: B1.y }).ok, "en su base, siempre");
  p.perderContacto(1);
  const antes = p.puntos;
  p._sumar(n, 50);
  assert.strictEqual(p.puntos, antes);
});

prueba("entrada: fichas en pantalla, cada una vinculada por su base y orientada por su movimiento (y por la rueda)", () => {
  const p = nueva(), e = new Entrada(p);
  const f1 = { uid: "f1", origen: "pantalla", x: B1.x, y: B1.y, angulo: 0, ficha: {} };
  const f2 = { uid: "f2", origen: "pantalla", x: B2.x, y: B2.y, angulo: 0, ficha: {} };
  e.pieza("cogida", f1); e.pieza("cogida", f2);
  assert.ok(p.nave(1).vinculada && p.nave(2).vinculada);
  assert.strictEqual(p.nave(1).origen, "ficha");
  for (let k = 1; k <= 10; k++) e.pieza("movida", { ...f1, x: B1.x + k * 20, y: B1.y });
  assert.ok(F.difAng(p.nave(1).angulo, 90) < 20, "mira hacia donde va: " + p.nave(1).angulo);
  assert.deepStrictEqual([p.nave(2).x, p.nave(2).y], [B2.x, B2.y], "la otra no se entera");
  e.pieza("movida", { ...f1, x: B1.x + 200, y: B1.y, angulo: 45 });
  assert.strictEqual(p.nave(1).angulo, 45, "la rueda la gira");
  e.pieza("soltada", f1);
  assert.ok(p.nave(1).conectada, "una ficha suelta sigue jugando");
});

prueba("entrada: piezas de dos contactos (con la mesa), con zonas de salida, rumbo fijado hacia la arena y pérdidas", () => {
  const p = nueva(), fijados = [];
  const e = new Entrada(p, { fijarRumbo: (uid, g) => fijados.push([uid, g]) });
  const d = { uid: "d1", puntos: 2, origen: "fisica", x: B2.x, y: B2.y, angulo: 180, dudoso: false };
  e.pieza("puesta", { ...d, x: 960, y: 540 });
  assert.ok(!p.nave(1).vinculada && !p.nave(2).vinculada, "fuera de las bases no es de nadie");
  e.pieza("puesta", d);
  assert.ok(p.nave(2).vinculada && p.nave(2).origen === "pareja");
  assert.deepStrictEqual(fijados, [["d1", B2.angulo]], "resuelve los 180°: hacia la arena");
  e.pieza("movida", { ...d, x: 1300, y: 700, angulo: 20 });
  assert.deepStrictEqual([p.nave(2).x, p.nave(2).y, p.nave(2).angulo], [1300, 700, 20]);
  e.pieza("perdida", { ...d, perdida: true });
  assert.ok(!p.nave(2).conectada);
  e.pieza("recuperada", { ...d, x: 1320, y: 710, angulo: 22 });
  assert.ok(p.nave(2).conectada);
  // se suelta del todo (quitada): otra pieza, con otro uid, la recupera donde estaba
  e.pieza("quitada", { ...d, x: 1320, y: 710 });
  assert.ok(!p.nave(2).conectada);
  e.pieza("puesta", { ...d, uid: "d7", x: 1330, y: 700, angulo: 200 });
  assert.ok(p.nave(2).conectada);
  assert.strictEqual(e.quien.get("d7"), 2);
  assert.deepStrictEqual(fijados[fijados.length - 1], ["d7", p.nave(2).angulo], "sigue mirando hacia donde miraba");
});

prueba("entrada: no cambia las naves entre jugadores (si hay duda de cuál es, a la base)", () => {
  const p = nueva(), e = new Entrada(p);
  const d1 = { uid: "a", puntos: 2, origen: "fisica", x: B1.x, y: B1.y, angulo: 180 };
  const d2 = { uid: "b", puntos: 2, origen: "fisica", x: B2.x, y: B2.y, angulo: 0 };
  e.pieza("puesta", d1); e.pieza("puesta", d2);
  e.pieza("movida", { ...d1, x: 900, y: 540 }); e.pieza("movida", { ...d2, x: 1020, y: 540 });
  e.pieza("quitada", d1); e.pieza("quitada", d2);
  // una pieza nueva justo en medio de las dos naves perdidas: no se sabe de quién es
  e.pieza("puesta", { uid: "c", puntos: 2, origen: "fisica", x: 960, y: 540, angulo: 0 });
  assert.ok(!e.quien.has("c"));
  assert.ok(!p.nave(1).conectada && !p.nave(2).conectada);
  // en la base del jugador 1 sí
  e.pieza("puesta", { uid: "c2", puntos: 2, origen: "fisica", x: B1.x, y: B1.y, angulo: 0 });
  assert.strictEqual(e.quien.get("c2"), 1);
  // y una pieza cerca de la nave 2 (y no de la 1, ya conectada): es la 2
  e.pieza("puesta", { uid: "c3", puntos: 2, origen: "fisica", x: 1030, y: 545, angulo: 0 });
  assert.strictEqual(e.quien.get("c3"), 2);
});

prueba("entrada: piezas de tres patas, con su clase y su orientación completa; y el modo de un contacto", () => {
  const p = nueva(), e = new Entrada(p);
  e.pieza("puesta", { uid: 9, tipo: "nave-tanque", origen: "fisica", x: B1.x, y: B1.y, angulo: 150 });
  assert.strictEqual(p.nave(1).clase, "tanque");
  assert.strictEqual(p.nave(1).angulo, 150);
  e.pieza("movida", { uid: 9, tipo: "nave-tanque", origen: "fisica", x: 800, y: 400, angulo: 210 });
  assert.strictEqual(p.nave(1).angulo, 210);
  e.dedo("dedo:abajo", { id: "p1", x: B2.x, y: B2.y });
  assert.strictEqual(p.nave(2).origen, "dedo");
  for (let k = 1; k <= 5; k++) e.dedo("dedo:movido", { id: "p1", x: B2.x - k * 30, y: B2.y });
  assert.ok(F.difAng(p.nave(2).angulo, 270) < 45, "mira hacia donde va: " + p.nave(2).angulo);
  e.dedo("dedo:arriba", { id: "p1", x: B2.x - 150, y: B2.y });
  assert.ok(!p.nave(2).conectada);
});

prueba("de la pantalla a la partida: dos piezas de dos contactos por el Seguidor de la mesa, con sus pérdidas", () => {
  // La cadena entera sin navegador: toques en px → Seguidor (con parejas) → sucesos → entrada → partida.
  const mmPorPx = 0.275;
  const seg = new P.Seguidor(CATALOGO, { mmPorPx, parejas: new MP.Parejas(MP.TIPOS) });
  const p = nueva(), e = new Entrada(p, { fijarRumbo: (uid, g) => seg.parejas.fijarRumbo(uid, g) });
  const contactos = (x, y, g, ids) => { const r = 15 / mmPorPx, t = (g * Math.PI) / 180; return [{ id: ids[0], x: x - Math.sin(t) * r, y: y + Math.cos(t) * r }, { id: ids[1], x: x + Math.sin(t) * r, y: y - Math.cos(t) * r }]; };
  let t = 0;
  const tick = (toques) => { t += 8; for (const s of seg.actualizar(toques, t)) if (s.pieza) e.pieza(s.tipo, s.pieza); };
  // (las piezas, con su eje a lo largo de hacia donde mira su base: los 180° los resuelve la base)
  for (let k = 0; k < 30; k++) tick([...contactos(B1.x, B1.y, B1.angulo, ["a", "b"]), ...contactos(B2.x, B2.y, B2.angulo, ["c", "d"])]);
  assert.ok(p.nave(1).vinculada && p.nave(2).vinculada);
  assert.strictEqual(p.nave(1).angulo, B1.angulo, "el 1 mira hacia la arena");
  assert.strictEqual(p.nave(2).angulo, B2.angulo);
  // el 1 se mueve; el 2 suelta su pieza un momento (parpadeo) y vuelve
  for (let k = 0; k < 60; k++) tick([...contactos(B1.x + k * 5, B1.y + k * 4, B1.angulo, ["a", "b"]), ...(k > 20 && k < 40 ? [] : contactos(B2.x, B2.y, B2.angulo, k < 40 ? ["c", "d"] : ["e", "f"]))]);
  assert.ok(Math.abs(p.nave(1).x - (B1.x + 295)) < 2, "el 1 sigue a su pieza");
  assert.ok(p.nave(2).conectada, "el 2 ha vuelto");
  assert.strictEqual(p.nave(1).angulo, B1.angulo, "y ninguna ha dado la vuelta");
});

// ---------------------------------------------------------------- misiones

prueba("cada misión se gana jugando (piloto de prueba, con uno y con dos), y no sin hacer nada", () => {
  for (let i = 0; i < NIVELES.length; i++) {
    for (const jug of [[1], [1, 2]]) {
      for (const s of [1, 2, 3]) {
        const g = jugarEntera(i, jug, s, true);
        assert.ok(g.resultado && g.resultado.ok, `${NIVELES[i].id} con ${jug.length} (semilla ${s}): ${JSON.stringify(g.resultado)}`);
        assert.ok(g.estrellas() >= 2);
        const q = jugarEntera(i, jug, s, false);
        assert.ok(q.resultado && !q.resultado.ok, `${NIVELES[i].id} sin hacer nada no debe ganarse`);
      }
    }
  }
});

prueba("puntuación, final y reinicio: se pierde si el núcleo se queda sin energía; reiniciar lo deja como al principio", () => {
  const q = jugarEntera(1, [1, 2], 4, false);
  assert.strictEqual(q.estado, "perdido");
  assert.strictEqual(q.nucleo.vida, 0);
  q.reiniciar();
  assert.strictEqual(q.estado, "esperando");
  assert.strictEqual(q.nucleo.vida, C.nucleo.vida);
  assert.strictEqual(q.puntos, 0);
  assert.ok(q.nave(1).vinculada && q.nave(1).escudo === 100, "las naves siguen puestas");
  const g = jugarEntera(0, [1, 2], 4, true);
  assert.ok(g.puntos > 0 && g.puntos === g.nave(1).puntos + g.nave(2).puntos);
});

// ---------------------------------------------------------------- duelo

const duelo = (jug = [1, 2], semilla = 5) => { const p = new Duelo(C, { semilla }); for (const j of jug) p.vincularNave(j, C.bases[j - 1]); pasos(p, C.cuentaAtras + 0.05); return p; };
// Quien juega bien: gira hacia el meteorito que se le acerca o, si no hay, hacia su rival.
function apuntador(p, j) {
  const n = p.nave(j);
  if (!p.activa(n)) return;
  const izq = n.base.x < C.mundo.ancho / 2;
  const am = p.meteoritos.filter((m) => (izq ? m.x < C.mundo.ancho / 2 + 80 : m.x > C.mundo.ancho / 2 - 80)), r = p.rival(n);
  const o = am.length ? am.reduce((a, b) => (F.dist(a, n) < F.dist(b, n) ? a : b)) : r;
  if (o) p.orientarNave(j, F.angulo(o.x - n.x, o.y - n.y));
}

prueba("duelo: los jugadores en los lados estrechos; cada nave se queda en su mitad (la línea del medio no se cruza), y se dispara desde cualquier sitio", () => {
  const p = duelo();
  assert.strictEqual(p.estado, "jugando");
  assert.ok(B1.x < 300 && B2.x > C.mundo.ancho - 300, "las bases, junto a los lados estrechos");
  p.moverNave(1, 1500, 500); p.moverNave(2, 300, 500);
  assert.ok(p.nave(1).x < C.mundo.ancho / 2 && p.nave(2).x > C.mundo.ancho / 2, "cada una en su mitad");
  p.moverNave(1, B1.x, B1.y); p.disparos = [];
  pasos(p, 0.5);
  assert.ok(p.disparos.some((d) => d.de === 1), "en el duelo no hay hangar: dispara desde su base");
});

prueba("duelo: los disparos dan a la nave rival (escudo y puntos) y a los meteoritos; los meteoritos van hacia las naves", () => {
  const p = duelo();
  p.programa = []; p.meteoritos = []; p.proximo = 1e9; p.energias = []; p.energiaEn = { 1: 1e9, 2: 1e9 };
  const n1 = p.nave(1), n2 = p.nave(2);
  p.moverNave(1, 700, 540); p.moverNave(2, 1250, 540);
  p.orientarNave(1, 90); p.orientarNave(2, 0);
  pasos(p, 1);
  assert.ok(n2.escudo < 100, "el rival ha recibido: " + n2.escudo);
  assert.ok(n1.puntos > 0 && n2.puntos === 0);
  // los meteoritos entran por un lado, a la altura de la mitad de la nave a la que le toca, y hacia ella
  for (let k = 0; k < 6; k++) {
    const e = p._entrada(), j = p.turno === 1 ? 2 : 1, n = p.nave(j);
    assert.ok((e.x < C.mundo.ancho / 2) === (n.base.x < C.mundo.ancho / 2), "por la mitad de su objetivo");
    assert.ok(F.difAng(e.angulo, F.angulo(n.x - e.x, n.y - e.y)) <= C.meteorito.desvio + 0.01);
  }
});

prueba("duelo: rondas: quien deja sin escudo al otro gana la ronda; la siguiente empieza con los escudos llenos; a las 2, gana el duelo", () => {
  const p = duelo();
  const rondas = [];
  p.on("ronda", (e) => { if (!e.empieza) rondas.push(e.ganador); });
  p._danar(p.nave(2), 1000, "prueba");
  pasos(p, 0.05);
  assert.deepStrictEqual(rondas, [1]);
  assert.strictEqual(p.estado, "finRonda");
  pasos(p, C.duelo.finRonda + C.duelo.cuentaRonda + 0.2);
  assert.strictEqual(p.estado, "jugando");
  assert.strictEqual(p.ronda, 2);
  assert.ok(p.nave(2).escudo === 100 && !p.nave(2).averiada);
  p.nave(2).invulnerableHasta = 0;
  p._danar(p.nave(2), 1000, "prueba");
  pasos(p, 0.05);
  assert.strictEqual(p.estado, "ganado");
  assert.strictEqual(p.resultado.ganador, 1);
  assert.deepStrictEqual(p.resultado.rondas, { 1: 2, 2: 0 });
  p.reiniciar();
  assert.deepStrictEqual(p.rondas, { 1: 0, 2: 0 });
});

prueba("duelo: con un solo jugador, la otra nave la lleva el ordenador; si llega otro jugador a esa base, se la queda", () => {
  const p = duelo([2]);
  assert.ok(p.nave(1).vinculada && p.nave(1).bot && p.nave(1).origen === "bot");
  const e = new Entrada(p);
  e.pieza("puesta", { uid: "d9", puntos: 2, origen: "fisica", x: B1.x, y: B1.y, angulo: 180 });
  assert.ok(!p.nave(1).bot && p.nave(1).origen === "pareja");
});

prueba("duelo: tocar tu mitad gira tu nave hacia ahí (fichas y dedos); las piezas físicas las gira la pieza", () => {
  const p = duelo(), e = new Entrada(p);
  p.nave(1).origen = "ficha"; p.nave(2).origen = "pareja";
  assert.strictEqual(e.apuntar(B1.x + 300, B1.y), 1);
  assert.strictEqual(Math.round(p.nave(1).angulo), 90);
  const antes = p.nave(2).angulo;
  assert.strictEqual(e.apuntar(B2.x - 300, B2.y), 2);
  assert.strictEqual(p.nave(2).angulo, antes);
});

prueba("duelo: siempre termina; sin hacer nada gana el ordenador, y girando hacia los meteoritos y el rival se le gana", () => {
  for (const s of [1, 2, 3]) {
    const q = new Duelo(C, { semilla: s }); q.vincularNave(2, B2);
    let t = 0; while (!q.resultado && t < 300) { q.actualizar(1 / 60); t += 1 / 60; }
    assert.ok(q.resultado && q.resultado.ganador === 1, "sin hacer nada (semilla " + s + ")");
    const g = new Duelo(C, { semilla: s }); g.vincularNave(2, B2);
    t = 0; while (!g.resultado && t < 300) { apuntador(g, 2); g.actualizar(1 / 60); t += 1 / 60; }
    assert.ok(g.resultado && g.resultado.ganador === 2, "girando bien (semilla " + s + ")");
  }
  const dos = new Duelo(C, { semilla: 4 }); dos.vincularNave(1, B1); dos.vincularNave(2, B2);
  let t = 0; while (!dos.resultado && t < 300) { apuntador(dos, 1); apuntador(dos, 2); dos.actualizar(1 / 60); t += 1 / 60; }
  assert.ok(dos.resultado, "dos jugadores: también termina");
});

prueba("sprites: manifest, transparencia, tamaños y licencias (tools/fabrica-sprites)", () => {
  const { validar } = require("../tools/fabrica-sprites/validar-assets.js");
  assert.deepStrictEqual(validar("starshiparena"), []);
});

prueba("la misma semilla da la misma partida", () => {
  const a = jugarEntera(2, [1, 2], 9, true), b = jugarEntera(2, [1, 2], 9, true);
  assert.deepStrictEqual([a.puntos, a.nucleo.vida, a.t], [b.puntos, b.nucleo.vida, b.t]);
});

console.log(`  ${pruebas} pruebas correctas`);
