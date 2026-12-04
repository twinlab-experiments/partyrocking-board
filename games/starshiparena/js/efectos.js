// Starship Arena: lo que se ve y se oye cuando pasa algo en la partida. La partida emite sucesos;
// aquí se eligen el sonido y las partículas (módulo común MesaEfectos, en render.ef). Las
// partículas salen siempre de fuera de las piezas físicas, que tapan la pantalla.
(function (raiz) {
  "use strict";
  const COLOR = { 1: "#39d6ff", 2: "#ffad54" };

  function conectar({ partida, render, sonido }) {
    const ef = (nombre, x, y, op) => { if (render.ef) render.ef.lanzar(nombre, x, y, op); };
    const R = () => partida.C.nave.radio;

    partida.on("disparo", ({ nave, enemigo, x, y, angulo, rafaga }) => {
      if (nave) { sonido.disparo(nave.jugador, rafaga); ef("destello", x, y, { tam: 14, color: COLOR[nave.jugador], vida: 0.15 }); }
      else if (enemigo) { sonido.disparoEnemigo(); ef("destello", x, y, { tam: 18, color: "#ff5fd2", vida: 0.25 }); }
      void angulo;
    });
    partida.on("impacto", ({ a, x, y, nave }) => {
      if (a === "nave") {
        sonido.golpe();
        render.onda(nave.x, nave.y, COLOR[nave.jugador], 0.8); render.sacudir(0.8); render.destellar(COLOR[nave.jugador], 0.12);
        ef("fragmentos", nave.x, nave.y, { n: 10, colores: ["#ffffff", COLOR[nave.jugador]], escala: 0.9 });
        ef("onda", nave.x, nave.y, { color: COLOR[nave.jugador], tam: R() * 1.1, hasta: R() * 1.9, grosor: 10, alfa: 0.9 });
        ef("chispas", nave.x, nave.y - R() * 1.1, { n: 10, colores: ["#ffffff", COLOR[nave.jugador]], brillo: true, escala: 1.2 });
      } else { sonido.impacto(); ef("chispas", x, y, { n: 6, colores: ["#ffffff", "#ffe27a"], brillo: true }); }
    });
    partida.on("destruido", ({ tipo, tam, x, y, tragado }) => {
      if (tragado) { ef("onda", x, y, { color: "#c58bff", tam: 10, hasta: 80, alfa: 0.6 }); return; }
      if (tipo === "meteorito") {
        sonido.roca(tam);
        render.onda(x, y, "#ffbf47", 0.4 + tam * 0.2);
        ef("fragmentos", x, y, { n: 6 + tam * 4, colores: ["#ffffff", "#ffbf47", "#c58bff"], escala: 0.8 + tam * 0.25 });
        if (tam === 3) render.sacudir(0.4);
        ef("trozos", x, y, { n: 6 + tam * 4, color: "#a69eb5", escala: 1 + tam * 0.4, fuerza: 1.2 });
        ef("polvo", x, y, { n: 4 + tam * 3, color: "#8f88a3", escala: 1.6 + tam * 0.5 });
        ef("destello", x, y, { tam: 20 + tam * 12, color: "#fff2c8" });
      } else {
        sonido.dron();
        render.onda(x, y, "#ff5fd2", 0.7);
        ef("fragmentos", x, y, { n: 16, colores: ["#ffffff", "#ff5fd2", "#c58bff"], escala: 1.1 });
        ef("chispas", x, y, { n: 18, colores: ["#ffffff", "#c58bff", "#ff9ed8"], brillo: true, escala: 1.4, fuerza: 1.3 });
        ef("estrellitas", x, y, { n: 6, colores: ["#e6d4ff", "#ffffff"] });
        ef("onda", x, y, { color: "#c58bff", tam: 20, hasta: 90 });
      }
    });
    partida.on("recogido", ({ nave, x, y }) => {
      sonido.energia();
      render.onda(x, y, "#5ee08f", 0.5);
      ef("destello", x, y, { tam: 34, color: "#b8ffd6" });
      ef("estrellitas", x, y, { n: 6, colores: ["#5ee08f", "#ffffff"], escala: 0.9 });
      ef("onda", nave.x, nave.y, { color: "#5ee08f", tam: R(), hasta: R() * 1.5, alfa: 0.6 });
    });
    partida.on("averiada", ({ nave }) => {
      sonido.averiada();
      render.onda(nave.x, nave.y, COLOR[nave.jugador], 1.6); render.sacudir(1.2); render.destellar("#ffffff", 0.2);
      ef("fragmentos", nave.x, nave.y, { n: 26, colores: ["#ffffff", COLOR[nave.jugador], "#ffbf47"], escala: 1.4, fuerza: 1.3 });
      ef("humo", nave.x, nave.y, { n: 8, color: "#5a6076", ancho: R() * 2, escala: 1.6 });
      ef("chispas", nave.x, nave.y, { n: 16, colores: ["#ffe27a", "#ff8a5a"], brillo: true, escala: 1.4 });
    });
    partida.on("reparada", ({ nave }) => {
      sonido.reparada();
      ef("purpurina", nave.x, nave.y - R(), { n: 40, fuerza: 0.6, colores: ["#ffffff", COLOR[nave.jugador], "#ffe27a"] });
      ef("onda", nave.x, nave.y, { color: COLOR[nave.jugador], tam: R(), hasta: R() * 2.2 });
    });
    partida.on("super", ({ nave }) => {
      if (!nave || !partida.superActivo(nave)) return;
      sonido.super();
      render.onda(nave.x, nave.y, "#ffe27a", 1.2); render.destellar("#ffe27a", 0.12);
      ef("onda", nave.x, nave.y, { color: "#ffe27a", tam: R(), hasta: R() * 3, grosor: 12 });
      ef("purpurina", nave.x, nave.y - R(), { n: 50, fuerza: 0.8 });
    });
    partida.on("aviso", () => sonido.aviso());
    partida.on("agujero", () => sonido.agujero());
    partida.on("recarga", ({ x, y }) => { sonido.recarga(); ef("onda", x, y, { color: "#5ee08f", tam: 20, hasta: partida.C.recarga.r, alfa: 0.7 }); });
    partida.on("nucleo", ({ x, y }) => {
      sonido.nucleo();
      const n = partida.nucleo;
      ef("chispas", x, y, { n: 10, colores: ["#ff9b8a", "#ffe27a"], brillo: true });
      ef("onda", n.x, n.y, { color: "#ff6b6b", tam: n.radio, hasta: n.radio * 1.8, alfa: 0.7 });
    });
    partida.on("oleada", ({ empieza, superada }) => {
      if (empieza) { render.inicioOleada = partida.t; sonido.oleada(); }
      if (superada) { sonido.superada(); const n = partida.nucleo; ef("purpurina", n.x, n.y, { n: 60, fuerza: 1, colores: ["#5ee08f", "#ffffff", "#b8ffd6"] }); }
    });
    partida.on("conexion", ({ nave, suceso }) => {
      if (suceso === "perdida") sonido.perdida();
      if (suceso === "vinculada" || suceso === "recuperada" || suceso === "bot") {
        sonido.conectada();
        render.onda(nave.x, nave.y, COLOR[nave.jugador], 1.4);
        ef("onda", nave.x, nave.y, { color: COLOR[nave.jugador], tam: R() * 1.1, hasta: R() * 2, alfa: 0.8 });
      }
    });
    partida.on("ronda", ({ ganador, empieza }) => {
      if (empieza) { render.inicioRonda = partida.t; sonido.oleada(); return; }
      const n = ganador && partida.nave(ganador);
      if (n) { sonido.superada(); render.onda(n.x, n.y, COLOR[ganador], 2.2); ef("purpurina", n.x, n.y - R(), { n: 60, fuerza: 1, colores: ["#ffffff", COLOR[ganador], "#ffe27a"] }); }
    });
    partida.on("fin", (r) => {
      if (r.ganador) {            // el duelo: fiesta en el lado de quien gana
        sonido.victoria();
        const n = partida.nave(r.ganador);
        render.onda(n.x, n.y, COLOR[r.ganador], 2.6); render.destellar(COLOR[r.ganador], 0.25);
        ef("fragmentos", n.x, n.y, { n: 40, colores: ["#ffffff", COLOR[r.ganador], "#ffe27a"], escala: 1.6, fuerza: 1.5 });
        ef("confeti", n.x, n.y, { n: 90, fuerza: 1.2 });
        ef("purpurina", n.x, n.y, { n: 100, fuerza: 1.3, colores: ["#ffffff", COLOR[r.ganador], "#ffe27a"] });
        return;
      }
      const n = partida.nucleo;
      if (r.ok) {
        sonido.victoria();
        ef("confeti", n.x, n.y, { n: 90, fuerza: 1.3 });
        ef("purpurina", n.x, n.y, { n: 110, fuerza: 1.4 });
        for (const b of partida.C.bases) ef("purpurina", b.x, b.y, { n: 50, fuerza: 1, colores: ["#ffffff", COLOR[b.jugador], "#ffe27a"] });
      } else {
        sonido.derrota();
        ef("humo", n.x, n.y, { n: 14, color: "#4a5068", ancho: n.radio * 2, escala: 2 });
      }
    });
  }

  raiz.SAEfectos = { conectar };
})(typeof self !== "undefined" ? self : this);
