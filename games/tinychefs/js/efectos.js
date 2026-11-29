// Tiny Chefs: efectos (sonidos, partículas y animaciones) de lo que pasa en la cocina, el comedor
// y la partida. La lógica emite sucesos; aquí se decide cómo se ven y cómo suenan.
//
//   TCEfectos.conectar({ cocina, comensales, partida, escena, sonido })
//   TCEfectos.entrada(escena, sonido, cocina) → los `eventos` para TCEntrada
(function (raiz) {
  "use strict";
  const R = raiz.TCRecetas;

  function conectar({ cocina, comensales, partida, escena, sonido, C }) {
    // (las zonas de la escena: con muchos jugadores algunas estaciones tienen más huecos)
    const hueco = (est, i = 0) => { const z = escena.Z.estaciones[est]; const h = z.huecos[i] || z.huecos[0]; return { x: h[0], y: h[1] }; };
    const color = (a) => (R.INGREDIENTES[a.ing] || {}).color || "#fff";

    cocina.on("corte", ({ est, i, item }) => {
      sonido.corte();
      escena.golpe(est, "golpe", i);
      const p = hueco(est, i);
      escena.trozos(p.x, p.y - 10, color(item), 6);
    });
    cocina.on("transformado", ({ est, i, item }) => {
      const p = hueco(est, i);
      sonido.listo();
      escena.chispas(p.x, p.y - 20, 12);
      if (est === "olla") escena.vapor(p.x, p.y - 30, 4);
      if (est === "horno") { escena.vapor(p.x, p.y - 30, 3); sonido.horno(); }
    });
    cocina.on("voltear", ({ est, i }) => { sonido.aviso(); });
    cocina.on("volteado", ({ est, i }) => {
      sonido.voltear(); escena.golpe(est + i, "voltear"); const p = hueco(est, i); escena.chispas(p.x, p.y, 6, "#ffcf8a");
      if (est === "parrilla" || est === "brasa") { escena.efecto("llamarada", p.x, p.y + 20, { escala: 0.7, n: 10 }); escena.efecto("ascuas", p.x, p.y, { n: 8, ancho: 70 }); }
    });
    cocina.on("salteado", ({ est, i }) => { sonido.saltear(); escena.golpe(est, "saltear"); const p = hueco(est, i); escena.trozos(p.x, p.y - 20, "#ffd27a", 3); });
    cocina.on("aviso", () => sonido.aviso());
    cocina.on("quemado", ({ est, i }) => {
      const q = hueco(est, i);
      escena.efecto("llamarada", q.x, q.y + 10, { escala: 0.8 });
      escena.efecto("humo", q.x, q.y - 20, { n: 8, color: "#3c3c3c", ancho: 70, escala: 1.2 });
      sonido.quemado(); const p = q; if (!escena.ef) for (let k = 0; k < 6; k++) escena.particula({ tipo: "humo", x: p.x + (Math.random() - 0.5) * 60, y: p.y - 10, vx: (Math.random() - 0.5) * 30, vy: -70, color: "rgba(60,60,60,0.6)", tam: 18, vida: 2 }); });
    cocina.on("montaje", ({ est, completo, extra }) => { sonido.soltar(); const p = hueco(est); escena.chispas(p.x, p.y, completo || extra ? 14 : 5); if (extra) sonido.completo(); });
    cocina.on("alHorno", ({ est }) => { sonido.horno(); const p = hueco(est); escena.chispas(p.x, p.y - 30, 10, "#ffd27a"); escena.vapor(p.x, p.y - 40, 2); });
    cocina.on("plato", ({ i, receta }) => {
      const p = hueco("emplatado", i);
      if (receta) { sonido.completo(); escena.chispas(p.x, p.y - 20, 18); }
      else { sonido.plato(); escena.chispas(p.x, p.y - 10, 4); }
    });
    cocina.on("sazonado", ({ i }) => { const p = hueco("emplatado", i); escena.chispas(p.x, p.y - 30, 10, "#e5d4ff"); sonido.completo(); });
    cocina.on("tirado", () => { sonido.tirar(); const p = hueco("papelera"); escena.trozos(p.x, p.y - 30, "#7cc88b", 6); });
    cocina.on("fregado", () => { sonido.fregado(); const p = hueco("fregadero"); escena.gotas(p.x, p.y - 20, 10); escena.chispas(C.zonas.platosLimpios.x + 64, C.zonas.platosLimpios.y - 10, 6); });

    comensales.on("llegan", ({ mesa }) => { sonido.llegan(); const [x, y] = C.zonas.mesas[mesa.i]; escena.chispas(x, y - 40, 8, "#ffffff"); });
    comensales.on("seVan", ({ mesa, contentos }) => {
      const [x, y] = C.zonas.mesas[mesa.i];
      if (contentos) { sonido.contentos(); escena.corazones(x, y - 60, 4); }
      else { sonido.tristes(); escena.particula({ tipo: "humo", x, y: y - 80, vy: -30, color: "rgba(150,160,175,0.6)", tam: 24, vida: 1.6 }); }
    });
    partida.on("puntos", ({ mesa, puntos, receta, racha, extraRacha, alPunto }) => {
      const [x, y] = C.zonas.mesas[mesa];
      sonido.servido(receta);
      if (alPunto) escena.texto(x, y - 156, "¡Al punto!", "#e8a21e");
      if (extraRacha) { escena.texto(x, y - 190, `¡Racha ×${racha}!`, "#b46ef0"); sonido.racha(racha); escena.efecto("purpurina", x, y - 60, { n: 50, fuerza: 0.7 }); }
      if (alPunto) escena.efecto("destello", x, y - 120, { tam: 40 });
      escena.confeti(x, y - 40, 36);
      escena.corazones(x, y - 50, 3);
      escena.texto(x, y - 120, "+" + puntos);
    });
  }

  // Hora punta (y la música del nivel).
  function musica({ partida, escena, sonido }) {
    partida.on("nivel", ({ nivel }) => sonido.musicaDe(nivel.id, raiz.TCLocales ? raiz.TCLocales.de(nivel) : "restaurante"));
    partida.on("horaPunta", ({ empieza }) => {
      sonido.prisa(empieza);
      if (empieza) { escena.anunciar("¡Hora punta!"); sonido.campana(); }
    });
  }

  // Lo que se ve y se oye al usar la entrada (ratón o dedos).
  const entrada = (escena, sonido, cocina) => ({
    empezar: () => sonido.iniciar(),
    coger: () => sonido.coger(),
    soltar: (r, ag, destino, x, y) => {
      if (r.ok) {
        if (destino && destino.tipo === "estacion" && (destino.est === "sarten" || destino.est === "parrilla")) sonido.chisporroteo();
        else if (destino && destino.est === "olla") sonido.burbujas();
        else if (!destino || destino.est !== "papelera") sonido.soltar();
        if (ag && ag.clase !== "plato") escena.particula({ tipo: "vapor", x, y, vy: -20, color: "rgba(255,255,255,0.8)", tam: 14, vida: 0.5 });
        return;
      }
      if (r.motivo === "fuera" || r.motivo === "nada") return;   // se suelta en el suelo: vuelve sin más
      sonido.no();
      if (destino && destino.tipo === "estacion") escena.golpe(destino.est, "no");
      if (destino && destino.tipo === "mesa") escena.mesaNo.set(destino.mesa, escena.t);
    },
    tocar: (est, i, r, mantener) => {
      if (est === "emplatado") return;          // los platos se arrastran: un toque no es un error
      if (est === "fregadero" && r.ok) { sonido.fregar(); escena.golpe("fregadero", "golpe"); const h = escena.Z.estaciones.fregadero.huecos[0]; escena.gotas(h[0], h[1], 4); }
      else if (!r.ok && !mantener && cocina.item(est, i)) escena.golpe(est, "no");
    },
    utensilio: (u, est) => { if (est === "fregadero") sonido.fregar(); else if (u === "batidor") sonido.batir(); },
    // en el modo de dos lados, girado hacia quien lo ha tocado (por la mitad de la mesa en que está)
    recetario: (b) => { escena.recetario = { ...b, t: escena.t, girar: escena.dosLados && b.y < escena.Z.alto / 2 }; sonido.coger(); },
    elegir: (u) => { escena.seleccionado = escena.seleccionado === u ? null : u; sonido.boton(); },
  });

  raiz.TCEfectos = { conectar, entrada, musica };
})(typeof self !== "undefined" ? self : this);
