// Paper Ball Physics: las operaciones del editor de niveles sobre un nivel (sin DOM).
//
// Trabaja sobre un objeto nivel con el mismo formato que niveles.js, así lo que se hace en el
// editor se puede exportar tal cual. Funciona en el navegador (window.PBEditorNivel) y en Node.
//
//   nuevo(mundo)                 un nivel vacío con suelo, bola y papelera
//   suelo(nivel, puntos)         un sólido a mano alzada (se simplifica y se cierra)
//   bloque(nivel, a, b)          un sólido rectangular entre dos esquinas
//   bola(nivel, p) / papelera(nivel, p)
//   maquina(nivel, tipo, p)      "muelle" | "cinta" | "ventilador" | "boton" (con su compuerta)
//   borrarEn(nivel, p)           quita lo que haya en p (sólido o máquina)
//   cambiarMundo(nivel)          papel siguiente: cuaderno → cuadrícula → noche
//   problemas(nivel)             lo que impide jugarlo ([] si está bien)
// Todas devuelven true si han cambiado algo.
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica(require("./geometria.js"), require("./config.js"));
  else raiz.PBEditorNivel = fabrica(raiz.PBGeometria, raiz.PBConfig);
})(typeof self !== "undefined" ? self : this, function (G, C) {
  "use strict";

  const REJILLA = 10;
  const papeles = [
    { color: "#fbf3df", solidos: ["#a8d5a2", "#d9c4a0", "#b9d4ef", "#f3c9a5", "#d6c7ea", "#d6a99a"] },
    { color: "#f4f8fb", solidos: ["#b9d4ef", "#d6c7ea", "#a8d5a2", "#d9c4a0", "#c9c2b8", "#f3c9a5"] },
    { color: "#1f2a44", solidos: ["#3d5a80", "#5c4d7d", "#2a6f6f", "#6b5b8c"] },
  ];
  const ajustar = (v) => Math.round(v / REJILLA) * REJILLA;
  const punto = (p) => ({ x: ajustar(p.x), y: ajustar(p.y) });
  const { ancho: W, alto: H } = C.mundo;

  function nuevo(mundo = 0) {
    return {
      id: "mio-" + Date.now().toString(36),
      nombre: "Mi nivel",
      pista: "",
      mundo,
      color: papeles[mundo].color,
      bola: { x: 150, y: 330 },
      papelera: { x: 1600, y: 1075 },
      solidos: [
        { puntos: G.rect(250, 395, 500, 50).map(punto), color: papeles[mundo].solidos[1] },
        { puntos: [{ x: 0, y: 1000 }, { x: 1400, y: 1000 }, { x: 1400, y: 1080 }, { x: 0, y: 1080 }], color: papeles[mundo].solidos[0] },
      ],
      elementos: [],
      decoracion: [],
      soluciones: [],
    };
  }

  function colorNuevo(nivel) {
    const lista = papeles[nivel.mundo || 0].solidos;
    return lista[nivel.solidos.length % lista.length];
  }

  // Un sólido a mano alzada: se simplifica, se cierra y tiene que ser un polígono simple.
  function suelo(nivel, crudo) {
    if (crudo.length < 3) return false;
    let ps = G.simplificarHasta(crudo.map((p) => ({ x: Math.max(0, Math.min(W, p.x)), y: Math.max(0, Math.min(H, p.y)) })), 6, 30);
    if (ps.length > 3 && G.dist(ps[0], ps[ps.length - 1]) < 30) ps = ps.slice(0, -1);
    ps = ps.map(punto).filter((p, i, l) => i === 0 || G.dist(p, l[i - 1]) > 0);
    if (ps.length < 3 || Math.abs(G.area(ps)) < 1500 || !G.esSimple(ps)) return false;
    nivel.solidos.push({ puntos: ps, color: colorNuevo(nivel) });
    return true;
  }

  function bloque(nivel, a, b) {
    a = punto(a); b = punto(b);
    const w = Math.abs(b.x - a.x), h = Math.abs(b.y - a.y);
    if (w < 20 || h < 20) return false;
    nivel.solidos.push({ puntos: G.rect((a.x + b.x) / 2, (a.y + b.y) / 2, w, h), color: colorNuevo(nivel) });
    return true;
  }

  function bola(nivel, p) { nivel.bola = punto(p); return true; }
  function papelera(nivel, p) { nivel.papelera = { x: ajustar(p.x), y: Math.min(H, ajustar(p.y)) }; return true; }

  function maquina(nivel, tipo, p) {
    p = punto(p);
    const els = nivel.elementos || (nivel.elementos = []);
    if (tipo === "muelle") els.push({ tipo, x: p.x, y: p.y, ancho: 150, fuerza: 18 });
    else if (tipo === "cinta") els.push({ tipo, x: p.x, y: p.y, ancho: 400, velocidad: 4 });
    else if (tipo === "ventilador") els.push({ tipo, x: p.x, y: p.y, alcance: 500, ancho: 180, fuerza: 1.8 });
    else if (tipo === "boton") {
      // El botón y su compuerta, un poco a la derecha. La compuerta sube al pulsarlo.
      const id = "puerta-" + els.length;
      els.push({ tipo: "boton", x: p.x, y: p.y, ancho: 110, activa: id });
      const gx = Math.min(W - 40, p.x + 300);
      els.push({ tipo: "compuerta", id, puntos: G.rect(gx, p.y - 130, 36, 260), mueve: { x: 0, y: -280 } });
    } else return false;
    return true;
  }

  // Lo que hay en p: primero las máquinas (son pequeñas), luego los sólidos de arriba abajo.
  function borrarEn(nivel, p) {
    const els = nivel.elementos || [];
    for (let i = els.length - 1; i >= 0; i--) {
      const e = els[i];
      const centro = e.puntos ? G.centroide(e.puntos) : { x: e.x, y: e.y - 10 };
      const radio = e.tipo === "cinta" ? e.ancho / 2 : 70;
      if ((e.puntos && G.dentro(p, e.puntos)) || G.dist(centro, p) < radio) {
        els.splice(i, 1);
        // Un botón se lleva su compuerta, y al revés.
        const pareja = e.tipo === "boton" ? els.findIndex((o) => o.id === e.activa) : e.tipo === "compuerta" ? els.findIndex((o) => o.activa === e.id) : -1;
        if (pareja >= 0) els.splice(pareja, 1);
        return true;
      }
    }
    for (let i = nivel.solidos.length - 1; i >= 0; i--) {
      if (G.dentro(p, nivel.solidos[i].puntos)) { nivel.solidos.splice(i, 1); return true; }
    }
    return false;
  }

  function cambiarMundo(nivel) {
    const antes = papeles[nivel.mundo || 0];
    nivel.mundo = ((nivel.mundo || 0) + 1) % papeles.length;
    const ahora = papeles[nivel.mundo];
    nivel.color = ahora.color;
    nivel.solidos.forEach((s, i) => {
      const k = antes.solidos.indexOf(s.color);
      s.color = ahora.solidos[(k >= 0 ? k : i) % ahora.solidos.length];
    });
    return true;
  }

  function problemas(nivel) {
    const out = [];
    const b = nivel.bola, r = C.bola.radio;
    if (nivel.solidos.some((s) => G.dentro(b, s.puntos))) out.push("La bola está dentro de un sólido");
    const p = nivel.papelera;
    if (G.dentro({ x: b.x, y: b.y }, [{ x: p.x - 121, y: p.y - 190 }, { x: p.x + 121, y: p.y - 190 }, { x: p.x + 85, y: p.y }, { x: p.x - 85, y: p.y }])) out.push("La bola empieza dentro de la papelera");
    if (b.x < r || b.x > W - r || b.y > H - r) out.push("La bola está fuera del papel");
    return out;
  }

  return { nuevo, suelo, bloque, bola, papelera, maquina, borrarEn, cambiarMundo, problemas, papeles, REJILLA };
});
