// Circle & Snap: los números del juego (sin DOM; también en Node: test/circleandsnap.js).
// El mundo mide siempre 1920 × 1080 y se escala entero a la pantalla.
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica();
  else raiz.CSConfig = fabrica();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  return {
    mundo: { ancho: 1920, alto: 1080 },
    paso: 1 / 60,

    // Reconocimiento del círculo (en px del mundo). Generoso: la niña tiene cinco años.
    trazo: {
      largoMin: 160,          // menos que esto es un toque o un garabato corto
      cierre: 0.42,           // hueco máximo entre el principio y el final, sobre la diagonal del trazo
      cierreMin: 70,          // (y como mínimo, en px: los círculos pequeños también se aceptan abiertos)
      areaMin: 4000,          // un círculo más pequeño no rodea nada
      areaMaxFraccion: 0.3,   // rodear más de un 30 % de la pantalla no vale («rodear toda la pantalla»)
      redondez: 0.18,         // 4πA/P²: un círculo da 1, un zigzag casi 0
      cubre: 0.55,            // fracción de la silueta de un objeto que debe quedar dentro para elegirlo
      roza: 0.22,             // por debajo de cubre pero por encima de esto: «casi»; pide rodearlo entero
      precisionMin: 0.06,     // área del objeto / área del círculo: por debajo, el círculo es demasiado grande
      dominio: 1.8,           // con varios objetos dentro, el mejor debe ganar por este factor (si no, ambiguo)
      muestras: 7,            // puntos por lado al muestrear la silueta de cada objeto
      maxPuntos: 400,         // puntos guardados por trazo
    },

    // Pistas progresivas (sin temporizador ni penalizaciones: solo ayuda).
    pistas: {
      fallos: [1, 2, 3],      // tras tantos intentos fallidos, sube la pista (1: repetir, 2: señalar, 3: brillo)
      espera: [12, 24, 36],   // o tras tantos segundos sin acertar
    },

    // La foto: tiempos de la secuencia, en segundos (render y foto.js los usan).
    foto: { marco: 0.35, enfoque: 0.45, disparo: 0.3, revelar: 0.9, vuelo: 0.9, lado: 320 },

    // Mientras alguien dibuja, los animales que se mueven van más despacio (más fácil rodearlos).
    lentoAlDibujar: 0.25,

    // Colores de cera por mano (un álbum común; cada dedo con su color).
    ceras: ["#e8473f", "#2f7fd8", "#36a852", "#f29b1d", "#9b59d0"],

    // Los dos guías. Sus papeles son fijos; el aspecto es el del paquete activo de personajes
    // (los provisionales originales, o los autorizados de assets/privados/: ver personajes.js).
    guias: {
      bluey: { papel: "propone los retos", voz: "bluey", x: 150, y: 1040, escala: 1 },
      bingo: { papel: "ayuda y celebra", voz: "bingo", x: 365, y: 1050, escala: 0.82 },
    },
    guiasBuscando: 9,        // s sin rodear nada (ni hablar) antes de que los guías se pongan a pensar
    zonaGuias: { x0: 0, y0: 660, x1: 470, y1: 1080 },   // ahí no se colocan objetos
    zonaBotones: { x0: 1330, y0: 950, x1: 1920, y1: 1080 },   // (ni debajo de los botones)

    claves: { album: "circleandsnap.album", ajustes: "circleandsnap.ajustes", silencio: "circleandsnap.silencio", fotos: "circleandsnap" },
  };
});
