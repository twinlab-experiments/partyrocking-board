// Tiny Rescue: efectos (sonidos y partículas) de lo que pasa en la partida y al arrastrar.
// Los comparten el juego normal (juego.js) y la carrera para dos (carrera.js), que tiene una
// partida y una escena por cada lado de la mesa.
//
//   TREfectos.conectar({ partida, piezas, mundo, escena, sonido })
//   TREfectos.arrastre(escena, sonido) → los `eventos` para TRArrastre
(function (raiz) {
  "use strict";

  function conectar({ partida, piezas, mundo, escena, sonido }) {
    partida.on("baya", ({ baya }) => {
      sonido.baya();
      escena.chispas(baya.x, baya.y, 12);
      escena.polvo(baya.x, baya.y, "#b46ef0", 10, 0.8);
    });

    partida.on("tini", ({ suceso, tini: k }) => {
      if (suceso === "sale") { sonido.sale(); escena.polvo(k.x, k.y - 20, "#fff6d0", 6, 0.6); }
      else if (suceso === "salto") {
        sonido.salto();
        const p = piezas.piezaEn(k.x, k.y + 4, 4);
        if (p) escena.golpes.set(p.id, performance.now() / 1000);
        escena.polvo(k.x, k.y, "#ffffff", 5, 0.5);
      }
      else if (suceso === "aterrizar") { sonido.aterrizar(); escena.polvo(k.x, k.y, "#f3e6d8", 5, 0.6); escena.aterrizaje(k.x, k.y); }
      else if (suceso === "rebote") { sonido.rebote(); escena.chispas(k.x, k.y - 10, 4); }
      else if (suceso === "giro") sonido.giro();
      else if (suceso === "subir") sonido.subir();
      else if (suceso === "portal") { sonido.portal(); escena.chispas(k.x, k.y - 30, 8); }
      else if (suceso === "boton") { sonido.boton(); sonido.portal(); escena.chispas(k.x, k.y - 10, 10); }
      else if (suceso === "globo") sonido.globo();
      else if (suceso === "pop") { sonido.pop(); escena.chispas(k.x, k.y - 100, 6); escena.polvo(k.x, k.y - 104, k.color, 8, 0.8); }
      else if (suceso === "charco") { sonido.charco(); escena.polvo(k.x + k.dir * 16, k.y - 4, "#a9dcfa", 4, 0.4); }
      else if (suceso === "meta") { sonido.meta(); escena.llegada(k.x, k.y, k.color); }
      else if (suceso === "chapuzon") { sonido.chapuzon(); escena.salpicar(k.x, mundo.nivel.agua); }
      else if (suceso === "perdido") sonido.perdido();
    });
  }

  const arrastre = (escena, sonido) => ({
    coger: () => sonido.iniciar(),
    colocada: (p) => { sonido.pieza(); escena.polvo(p.x, p.y - 6, "#ffffff", 10, 0.8); },
    movida: (p) => { sonido.pieza(); escena.polvo(p.x, p.y - 6, "#ffffff", 6, 0.6); },
    rotada: (p) => { sonido.pieza(); escena.chispas(p.x, p.y - 30, 5); },
    quitada: (p) => { sonido.quitar(); if (p) escena.polvo(p.x, p.y - 20, "#e9d8f5", 14, 1); },
    invalida: () => sonido.no(),
  });

  raiz.TREfectos = { conectar, arrastre };
})(typeof self !== "undefined" ? self : this);
