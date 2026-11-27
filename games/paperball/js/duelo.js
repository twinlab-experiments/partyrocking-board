// Paper Ball Physics: modo duelo (navegador). Se abre con ?modo=duelo.
//
// Dos jugadores, uno a cada lado de la mesa. La pantalla se parte en dos mitades: cada una es
// un mundo completo (PBLado) con el mismo nivel, orientado hacia su jugador (la de arriba, girada
// 180°). Cada jugador tiene sus botones junto a la raya del centro, a su derecha: estuche,
// 📓 (volver), ↶, ↺ y ▶.
// Gana la ronda quien mete antes su bola en la papelera; el primero en ganar 3 rondas es el
// campeón. Los niveles están en niveles-duelo.js (mundos de 1920 × 540).
(function (raiz) {
  "use strict";
  const PARA_GANAR = 3;

  function arrancar() {
    const C = raiz.PBConfig;
    const N = raiz.PBNivelesDuelo;
    // Mundo bajo y sin ayuda (sería chivarse).
    const CD = { ...C, mundo: { ...C.mundo, ...N.mundo }, ayuda: { tiempo: Infinity, perdidas: Infinity } };
    document.body.classList.add("duelo");

    const mesa = new Mesa();
    const sonido = new PBSonido(C.dibujo.colores);
    const canvas = document.getElementById("lienzo");

    function tamLienzo() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(window.innerWidth * dpr);
      canvas.height = Math.round(window.innerHeight * dpr);
      canvas.style.width = window.innerWidth + "px";
      canvas.style.height = window.innerHeight + "px";
    }
    tamLienzo();

    const raya = document.createElement("div");
    raya.className = "raya-duelo";
    document.body.appendChild(raya);

    const icono = (d) => `<svg viewBox="0 0 48 48" fill="none" stroke="#4a4036" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
    const ICONOS = {
      jugar: '<path d="M14 9 L36 24 L14 39 Z" fill="#7cc47f"/>',
      pausa: '<path d="M16 11 V37 M32 11 V37" stroke-width="7"/>',
      deshacer: '<path d="M18 14 L9 22 L18 30"/><path d="M10 22 H28 C35 22 39 27 39 32 C39 37 35 40 29 40 H22"/>',
      reiniciar: '<path d="M37 21 A14 14 0 1 0 35 33"/><path d="M38 10 V21 H27"/>',
      siguiente: '<path d="M10 24 H36 M26 13 L37 24 L26 35"/>',
    };

    let ronda = 0, decidida = false, campeon = null;

    const jugadores = [{ id: "abajo", arriba: false }, { id: "arriba", arriba: true }].map((j) => {
      const vista = () => {
        const h = window.innerHeight / 2;
        return { x: 0, y: j.arriba ? 0 : h, w: window.innerWidth, h, girado: j.arriba };
      };
      j.lado = PBLado.crear({ canvas, sonido, niveles: N, config: CD, vista, alCambiar: () => pintar(j) });
      j.puntos = 0;
      crearPanel(j);
      j.lado.partida.on("estado", () => pintar(j));
      j.lado.partida.on("victoria", () => ganaRonda(j));
      return j;
    });
    const otro = (j) => jugadores[1 - jugadores.indexOf(j)];

    // ---------------------------------------------------------------- paneles de cada jugador

    function boton(clase, html, titulo, fn) {
      const b = document.createElement("div");
      b.className = "boton " + clase;
      b.innerHTML = html;
      b.title = titulo;
      mesa.alTocar(b, () => { sonido.iniciar(); sonido.boton(); fn(); });
      return b;
    }

    function crearPanel(j) {
      const { partida, dibujo, entrada } = j.lado;
      const panel = document.createElement("div");
      panel.className = "panel-duelo " + j.id;

      const estuche = document.createElement("div");
      estuche.className = "estuche-mini";
      const ceras = [null, ...C.dibujo.colores].map((color) => {
        const c = document.createElement("div");
        c.className = "cera" + (color ? "" : " arcoiris");
        if (color) c.style.background = color;
        mesa.alTocar(c, () => {
          sonido.iniciar();
          dibujo.colorElegido = color;
          for (const k of ceras) k.classList.toggle("elegida", k === c);
        });
        estuche.appendChild(c);
        return c;
      });
      ceras[0].classList.add("elegida");

      const centro = document.createElement("div");
      centro.className = "centro";
      j.marcador = document.createElement("div");
      j.marcador.className = "marcador";
      j.pista = document.createElement("div");
      j.pista.className = "pista-duelo";
      centro.append(j.marcador, j.pista);

      const botones = document.createElement("div");
      botones.className = "botones";
      j.bDeshacer = boton("", icono(ICONOS.deshacer), "Deshacer", () => partida.deshacer());
      const bReiniciar = boton("", icono(ICONOS.reiniciar), "Borrar mis dibujos", () => {
        entrada.cancelarTodo();
        partida.reiniciar();
      });
      j.bJugar = boton("grande", "", "¡Adelante! / Pausa", () => { if (!decidida) partida.alternar(); });
      const bSalir = boton("", '<span class="emoji">📓</span>', "Volver al juego normal", () => { location.search = ""; });
      botones.append(bSalir, j.bDeshacer, bReiniciar, j.bJugar);

      // A la izquierda no va nada: ahí suele empezar la bola.
      const derecha = document.createElement("div");
      derecha.className = "derecha";
      derecha.append(estuche, botones);
      panel.append(document.createElement("div"), centro, derecha);
      document.body.appendChild(panel);

      // Resultado de la ronda, en la mitad de este jugador.
      j.resultado = document.createElement("div");
      j.resultado.className = "resultado-duelo " + j.id;
      j.resultado.innerHTML = '<div class="tarjeta"><h1></h1><div class="estrellas"></div></div>';
      j.resultado.querySelector(".tarjeta").appendChild(boton("grande siguiente", icono(ICONOS.siguiente), "Siguiente ronda", siguienteRonda));
      document.body.appendChild(j.resultado);
    }

    function pintar(j) {
      const e = j.lado.partida.estado;
      j.bJugar.innerHTML = icono(e === "jugando" || e === "ganado" ? ICONOS.pausa : ICONOS.jugar);
      j.bJugar.classList.toggle("latido", (e === "preparando" || e === "pausado") && !decidida);
      j.bDeshacer.classList.toggle("apagado", !j.lado.partida.pila.length);
      j.marcador.innerHTML = Array.from({ length: PARA_GANAR }, (_, k) => `<span class="${k < j.puntos ? "ganada" : ""}">★</span>`).join("");
      j.pista.textContent = j.lado.partida.nivel.pista || "";
    }

    // ---------------------------------------------------------------- rondas

    function cargarRonda(i) {
      ronda = i;
      decidida = false;
      for (const j of jugadores) {
        j.lado.entrada.cancelarTodo();
        j.lado.partida.cargarNivel(i % N.length);
        j.resultado.classList.remove("visible");
        pintar(j);
      }
      const papel = (N.mundos[N[ronda % N.length].mundo || 0] || {}).papel;
      sonido.mundo(papel);
    }

    function ganaRonda(j) {
      if (decidida) return;
      decidida = true;
      j.puntos++;
      const o = otro(j);
      if (o.lado.partida.estado === "jugando") o.lado.partida.pausar();
      const p = j.lado.fisica.papelera;
      j.lado.render.confeti(p.x, p.y - p.alto, 90);
      j.lado.render.texto("¡Bien!", p.x, p.y - p.alto - 40, "#e4572e");
      sonido.victoria();
      campeon = j.puntos >= PARA_GANAR ? j : null;
      setTimeout(() => {
        mostrar(j, campeon ? "¡Campeón!" : "¡Ronda para ti!", true);
        mostrar(o, campeon ? "¡La próxima!" : "¡Casi!", false);
      }, 900);
      for (const k of jugadores) pintar(k);
    }

    function mostrar(j, titulo, gana) {
      j.resultado.querySelector("h1").textContent = titulo;
      j.resultado.querySelector(".estrellas").innerHTML = Array.from({ length: PARA_GANAR }, (_, k) => `<span class="${k < j.puntos ? "ganada" : "vacia"}">★</span>`).join("");
      j.resultado.classList.toggle("gana", gana);
      j.resultado.classList.add("visible");
    }

    function siguienteRonda() {
      if (!decidida) return;
      if (campeon) { for (const j of jugadores) j.puntos = 0; campeon = null; }
      cargarRonda(ronda + 1);
    }

    // ---------------------------------------------------------------- bucle

    window.addEventListener("resize", () => { tamLienzo(); for (const j of jugadores) j.lado.render.redimensionar(); });
    window.addEventListener("keydown", (e) => { sonido.iniciar(); if (e.key === "m" || e.key === "M") sonido.siguienteModo(); });

    let ultimo = performance.now();
    function bucle(t) {
      const dt = Math.min(100, t - ultimo);
      ultimo = t;
      for (const j of jugadores) j.lado.avanzar(t, dt);
      requestAnimationFrame(bucle);
    }

    cargarRonda(0);
    requestAnimationFrame(bucle);

    // Para depurar y para las pruebas en el navegador.
    raiz.paperball = { duelo: { jugadores, cargarRonda, get ronda() { return ronda; }, get decidida() { return decidida; } }, sonido, mesa };
  }

  raiz.PBDuelo = { arrancar };
})(typeof self !== "undefined" ? self : this);
