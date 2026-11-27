// Paper Ball Physics: parámetros del juego. Todo en unidades del mundo (1920 × 1080,
// la resolución de referencia) y en pasos de simulación de 1/60 s.
// Funciona en el navegador (window.PBConfig) y en Node.
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica();
  else raiz.PBConfig = fabrica();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  return {
    mundo: { ancho: 1920, alto: 1080, margenFuera: 260 },

    fisica: {
      paso: 1000 / 60,          // ms por paso fijo
      subpasos: 2,              // cada paso se divide en 2 para que nada atraviese los trazos finos
      gravedad: 1,
      iteracionesPosicion: 10,
      iteracionesVelocidad: 8,
      velocidadMax: 32,         // u por paso: evita que algo salga disparado tras un choque raro
    },

    bola: {
      radio: 28,
      densidad: 0.0007,         // ligera, como el papel
      friccion: 0.05,
      friccionEstatica: 0.4,
      friccionAire: 0.0008,
      rebote: 0.35,
      inercia: 0.6,             // × masa × radio²: una esfera hueca de papel (Matter usa 4 veces más y rueda a cámara lenta)
    },

    dibujo: {
      inercia: 1.5,             // × la inercia real (Matter usa ×4 por estabilidad; con 1,5 vuelcan y ruedan con naturalidad)
      grosor: 12,               // grosor físico y visual de los trazos abiertos
      densidad: 0.0016,
      friccion: 0.6,
      friccionAire: 0.001,
      rebote: 0.1,
      friccionChincheta: 0.03,  // freno del giro alrededor de una chincheta, por paso (como una bisagra)
      pasoMin: 5,               // distancia mínima entre puntos mientras se dibuja
      simplificar: 2.5,         // tolerancia de Ramer-Douglas-Peucker
      maxPuntos: 40,
      largoMin: 14,             // más corto que esto: un puntito (circulito)
      radioPunto: 13,
      cierreDist: 45,           // si el final queda tan cerca del principio, es una forma cerrada
      areaCerradaMin: 1600,
      maxDibujos: 40,           // si hay más, desaparece el más antiguo
      colores: ["#e4572e", "#2e86ab", "#8e5ac8", "#f29e4c", "#3bb273", "#d64f8b"],
    },

    objeto: { densidad: 0.002, friccion: 0.6, rebote: 0.05 }, // objetos dinámicos de los niveles
    solido: { friccion: 0.7, rebote: 0.1 },                   // escenario fijo

    papelera: { ancho: 170, alto: 190, abertura: 36, grosor: 12 },

    victoria: { tiempo: 0.35 },   // segundos que la bola debe estar dentro de la papelera
    ayuda: { tiempo: 40, perdidas: 3 }, // la ayuda (una solución en lápiz fantasma) sale a los 40 s o a la 3.ª bola perdida
    toque: { borrar: 0.65, toqueMax: 0.4, mover: 12 }, // mantener pulsado un dibujo para borrarlo (s); toque corto = chincheta
    perdida: { espera: 0.9 },     // segundos antes de devolver la bola a su sitio
  };
});
