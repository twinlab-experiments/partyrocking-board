// Starship Arena: los parámetros del juego (sin DOM; también en Node).
//
// El mundo mide 1920 × 1080 unidades (como Tiny Chefs y Paper Ball) y se escala entero a la
// pantalla. Las naves miden lo que la pieza física: su radio se da en mm (radioMm) y el juego lo
// pasa a unidades del mundo con la calibración de la mesa (juego.js). En Node vale `radio`.
// Ángulos en grados, en el sentido de las agujas del reloj, 0 = hacia arriba (como la mesa).
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica();
  else raiz.SAConfig = fabrica();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  return {
    mundo: { ancho: 1920, alto: 1080, margen: 90 },
    paso: 1 / 60,                       // la simulación va a paso fijo (la imagen, a lo que dé la pantalla)

    nave: {
      radioMm: 30,                      // la base de la nave de juguete (60 mm de diámetro)
      radio: 100,                       // en unidades del mundo (juego.js lo recalcula con la calibración)
      escudo: 100,
      cadencia: 0.34,                   // s entre disparos (disparo automático)
      velocidadDisparo: 980,            // unidades/s
      vidaDisparo: 1.0,                 // s
      asistencia: 24,                   // grados: el disparo se va hacia el objetivo más cercano dentro de ese cono
      alcanceAsistencia: 900,
      invulnerable: 1.0,                // s tras un golpe
      reparar: 1.2,                     // s dentro de su base para repararse si se queda sin escudo
      perdidaLarga: 2.5,                // s sin contacto: la nave se desconecta (hay que volver a cogerla)
      proteccion: 4,                    // s que una nave desconectada no recibe daño (y luego sí)
      reconexion: 1.8,                  // × radio: hasta dónde se puede volver a coger una nave perdida
    },

    // Las bases de salida: los jugadores, enfrentados en los LADOS ESTRECHOS de la mesa (el 1 a la
    // izquierda, el 2 a la derecha), cada base mirando hacia la arena. Un poco desplazadas, cada una a
    // la izquierda de su jugador (en diagonal): así las naves no se apuntan solas al empezar.
    bases: [
      { jugador: 1, x: 190, y: 340, angulo: 90, color: "#39d6ff", nombre: "Jugador 1" },
      { jugador: 2, x: 1730, y: 740, angulo: 270, color: "#ffad54", nombre: "Jugador 2" },
    ],
    radioBase: 1.45,                    // × radio de la nave

    nucleo: { x: 960, y: 540, radio: 78, vida: 100 },

    meteorito: {
      tamanos: {
        3: { r: 72, vida: 3, v: [55, 95], dano: 20, nucleo: 20, puntos: 30 },
        2: { r: 46, vida: 2, v: [80, 130], dano: 14, nucleo: 14, puntos: 20 },
        1: { r: 28, vida: 1, v: [110, 170], dano: 8, nucleo: 8, puntos: 10 },
      },
      aviso: 1.5,                       // s de aviso (anillo ámbar en el borde) antes de entrar
      desvio: 10,                       // grados de desvío respecto al núcleo
    },
    dron: {
      r: 42, vida: 3, v: 80, dano: 16, nucleo: 10, puntos: 40,
      persigue: 650,                    // va a por una nave si está más cerca que esto; si no, al núcleo
      orbita: 230,                      // se queda a esta distancia de su objetivo
      disparo: { cada: [3.2, 5.2], v: 250, dano: 9, nucleo: 6, r: 14 },
      aviso: 1.2,
    },
    energia: { r: 30, escudo: 15, super: 28, puntos: 5, vida: 10, deDron: 0.7 },
    recarga: { r: 140, escudoPorSeg: 30, superPorSeg: 16, dura: 10 },
    agujero: { r: 170, aviso: 2.2, dura: 11, atraccion: 240, drenaje: 10 },
    super: { dura: 6 },

    // Clases de nave (datos: el MVP usa la estándar; las otras, con piezas de tres patas o ?clase=).
    clases: {
      estandar: { nombre: "Nave estelar", habilidad: "rafaga", cadencia: 1, escudo: 1, sprite: "interceptor" },
      interceptor: { nombre: "Interceptor", habilidad: "rafaga", cadencia: 0.8, escudo: 0.9, sprite: "interceptor" },
      tanque: { nombre: "Tanque espacial", habilidad: "escudo", cadencia: 1.25, escudo: 1.3, sprite: "tanque" },
    },
    // Qué clase es cada pieza de tres patas del catálogo (public/lib/catalogo.js).
    clasePorPieza: { "nave-interceptor": "interceptor", "nave-tanque": "tanque" },

    // Duelo: cada jugador en su mitad, junto a su borde; se gira y se dispara a los meteoritos que
    // se acercan y a la nave rival. Gana la ronda quien deja sin escudo al otro.
    duelo: {
      rondas: 2,                        // rondas para ganar (al mejor de 3)
      danoDisparo: 10,                  // lo que quita un disparo a la nave rival
      danoMeteorito: 18,                // y un meteorito que la alcanza
      vidaDisparo: 1.9,                 // s (los disparos cruzan toda la arena: las naves están a lo largo)
      alcanceAsistencia: 1150,          // (desde su base, la rival queda fuera: hay que girar para apuntarle)
      tormenta: { intervalo: 2.2, minimo: 0.8, acelera: 0.015 },   // s entre meteoritos (cada vez menos)
      energia: 7,                       // s entre energías en cada mitad
      margen: 0.55,                     // × radio: lo que se puede acercar a la línea del medio
      finRonda: 2.8, cuentaRonda: 1.6,
      bot: { giro: 110, error: 14, cambio: 1.2, deslizar: 140 },    // la nave del ordenador (si juega uno solo)
    },

    estrellas: [35, 70],                // vida del núcleo al acabar para ★★ y ★★★
    jugadores: { 1: 0.7, 2: 1 },        // cuántos enemigos salen según cuántos juegan
    entreOleadas: 2.6,                  // s de cartel entre oleadas
    cuentaAtras: 3,
  };
});
