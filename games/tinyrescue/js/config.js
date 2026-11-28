// Tiny Rescue: parámetros del juego. Unidades del mundo (1600 × 1000, y hacia abajo) y segundos.
// Funciona en el navegador (window.TRConfig) y en Node.
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica();
  else raiz.TRConfig = fabrica();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  return {
    mundo: { ancho: 1600, alto: 1000, rejilla: 20, franjaUI: 90 }, // la franja de arriba la tapa la barra

    paso: 1 / 60,               // la simulación avanza a pasos fijos

    tini: {                     // los personajes ("tinis")
      ancho: 26, alto: 38,
      velocidad: 90,            // andando (u/s)
      gravedad: 1500,
      caidaMax: 900,            // velocidad máxima al caer
      subirPaso: 14,            // escalón que suben sin más
      pegarse: 10,              // al bajar una cuesta se pegan al suelo hasta aquí
      alturaMareo: 250,         // caer más que esto marea (y se van en una burbuja), salvo en el colchón
      deriva: 45,               // velocidad horizontal al caerse por un borde
      escalar: 70,              // velocidad en escaleras
      volar: 260,               // velocidad de subida en la corriente de un ventilador
      subirGlobo: 120,          // velocidad de subida con un globo
      alturaGlobo: 260,         // cuánto suben con el globo antes de soltarlo
    },

    partida: {
      intervalo: 0.7,           // segundos entre tini y tini al salir de casa
      sinNovedad: 30,           // si en este tiempo no pasa nada más que dar la vuelta, la ronda acaba
      celebrar: 0.8,            // segundos de saltito antes de entrar en la meta
      radioBaya: 34,            // un tini coge una baya si pasa así de cerca
    },
  };
});
