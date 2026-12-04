// Circle & Snap: el vocabulario en inglés y todas las frases que se dicen (sin DOM).
//
// Cada frase tiene un id (el nombre de su audio: assets/voces/<id>.wav), el texto y quién la dice:
//   bluey: propone los retos, nombra y anima.   bingo: ayuda, pistas amables y celebra.
// Las frases de cada palabra se construyen con plantillas: find_apple, where_apple, found_apple,
// thats_apple, word_apple, sayit_apple. La herramienta de locuciones (tools/locuciones/) las lee
// todas de aquí (CSVocabulario.todas()) para generar los audios.
//
// Retos futuros (colores, tamaños, cantidades, posiciones): `reto` en una misión, ver frase() y
// cumple(). Las palabras ya están aquí; los escenarios aún no los usan.
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica();
  else raiz.CSVocabulario = fabrica();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  // a/an/"" (los incontables: milk, bread, cheese), y el sonido que hacen al tocarlos.
  const PALABRAS = {
    // cocina
    apple: { en: "apple", es: "manzana", art: "an", sonido: "crujir" },
    banana: { en: "banana", es: "plátano", art: "a", sonido: "boing" },
    milk: { en: "milk", es: "leche", art: "", sonido: "chapoteo" },
    bread: { en: "bread", es: "pan", art: "", sonido: "boing" },
    cheese: { en: "cheese", es: "queso", art: "", sonido: "boing" },
    spoon: { en: "spoon", es: "cuchara", art: "a", sonido: "tintineo" },
    cup: { en: "cup", es: "taza", art: "a", sonido: "tintineo" },
    carrot: { en: "carrot", es: "zanahoria", art: "a", sonido: "crujir" },
    egg: { en: "egg", es: "huevo", art: "an", sonido: "boing" },
    // granja
    cow: { en: "cow", es: "vaca", art: "a", sonido: "mu" },
    pig: { en: "pig", es: "cerdo", art: "a", sonido: "oink" },
    sheep: { en: "sheep", es: "oveja", art: "a", sonido: "bee" },
    horse: { en: "horse", es: "caballo", art: "a", sonido: "relincho" },
    chicken: { en: "chicken", es: "gallina", art: "a", sonido: "cloc" },
    duck: { en: "duck", es: "pato", art: "a", sonido: "cuac" },
    cat: { en: "cat", es: "gato", art: "a", sonido: "miau" },
    dog: { en: "dog", es: "perro", art: "a", sonido: "guau" },
    // safari
    lion: { en: "lion", es: "león", art: "a", sonido: "rugido" },
    elephant: { en: "elephant", es: "elefante", art: "an", sonido: "trompeta" },
    giraffe: { en: "giraffe", es: "jirafa", art: "a", sonido: "mmm" },
    zebra: { en: "zebra", es: "cebra", art: "a", sonido: "relincho" },
    monkey: { en: "monkey", es: "mono", art: "a", sonido: "uuaa" },
    butterfly: { en: "butterfly", es: "mariposa", art: "a", sonido: "brillo" },
    parrot: { en: "parrot", es: "loro", art: "a", sonido: "pio" },
    frog: { en: "frog", es: "rana", art: "a", sonido: "croac" },
  };

  // Retos futuros: palabras de colores, tamaños, cantidades y posiciones.
  const COLORES = { red: "#e84a3f", green: "#5cb94a", yellow: "#f5cf3a", blue: "#3f8ee8", brown: "#9a6234", white: "#ffffff" };
  const TAMANOS = { big: "big", small: "small" };
  const NUMEROS = ["zero", "one", "two", "three", "four", "five"];
  const POSICIONES = { on: "on the", under: "under the", next: "next to the" };

  // Frases sueltas (no dependen de la palabra).
  const SUELTAS = {
    hola: { quien: "bluey", texto: "Hi! Let's take some photos for our album!" },
    holaBingo: { quien: "bingo", texto: "Yay! Photo time!" },
    elige: { quien: "bluey", texto: "Where shall we go?" },
    kitchen: { quien: "bluey", texto: "Let's go to the kitchen!" },
    farm: { quien: "bluey", texto: "Let's go to the farm!" },
    safari: { quien: "bluey", texto: "Let's go on a safari!" },
    comoSeJuega: { quien: "bingo", texto: "Draw a circle around it to take a photo!" },
    vacio: { quien: "bingo", texto: "Oops! Nothing in there. Try again!" },
    abierto: { quien: "bingo", texto: "Almost! Close your circle all the way round." },
    grande: { quien: "bingo", texto: "That circle is very big! Try a smaller one." },
    ambiguo: { quien: "bingo", texto: "So many things! Circle just one." },
    casi: { quien: "bingo", texto: "Almost! Draw all the way around it." },
    mira: { quien: "bingo", texto: "Look over here!" },
    snap: { quien: "bingo", texto: "Snap!" },
    bien1: { quien: "bingo", texto: "Great job!" },
    bien2: { quien: "bingo", texto: "Wow! Beautiful photo!" },
    bien3: { quien: "bingo", texto: "Hooray!" },
    bien4: { quien: "bingo", texto: "You did it!" },
    pagina: { quien: "bluey", texto: "Our page is finished! Look at all our photos!" },
    pegatina: { quien: "bingo", texto: "A sticker for you!" },
    album: { quien: "bluey", texto: "Our photo album!" },
    adios: { quien: "bingo", texto: "See you soon!" },
  };
  const BIEN = ["bien1", "bien2", "bien3", "bien4"];

  function conArticulo(id, cap = false) {
    const p = PALABRAS[id];
    const a = p.art ? p.art + " " : "";
    const s = a + p.en;
    return cap ? s[0].toUpperCase() + s.slice(1) : s;
  }

  // Frases de una palabra (el texto que se dice y quién lo dice).
  const DE_PALABRA = {
    find: { quien: "bluey", texto: (p) => `Find the ${p.en}!` },
    where: { quien: "bluey", texto: (p) => `Where's the ${p.en}?` },
    found: { quien: "bluey", texto: (p) => `You found the ${p.en}!` },
    thats: { quien: "bingo", texto: (p, id) => `That's ${conArticulo(id)}!` },
    otra: { quien: "bluey", texto: (p) => `Can you find the ${p.en}?` },
    word: { quien: "bluey", texto: (p) => p.en[0].toUpperCase() + p.en.slice(1) + "!" },
    sayit: { quien: "bingo", texto: (p) => `Say it with me: ${p.en}!` },
  };

  function frase(id) {
    if (SUELTAS[id]) return { id, ...SUELTAS[id] };
    const i = id.indexOf("_");
    const tipo = id.slice(0, i), palabra = id.slice(i + 1);
    const plantilla = DE_PALABRA[tipo], p = PALABRAS[palabra];
    if (!plantilla || !p) return null;
    return { id, quien: plantilla.quien, texto: plantilla.texto(p, palabra) };
  }

  // Todas las frases que el juego puede decir (para generar los audios).
  function todas() {
    const out = Object.keys(SUELTAS).map(frase);
    for (const palabra of Object.keys(PALABRAS)) for (const tipo of Object.keys(DE_PALABRA)) out.push(frase(tipo + "_" + palabra));
    return out;
  }

  // ---------------------------------------------------------------- retos (preparado)
  // reto = { palabra, color?, tam?, cantidad?, posicion?: {donde, de} }
  function textoReto(r) {
    const p = PALABRAS[r.palabra];
    if (r.cantidad && r.cantidad > 1) return `Find ${NUMEROS[r.cantidad] || r.cantidad} ${p.en}s!`;
    const adj = [r.tam && TAMANOS[r.tam], r.color].filter(Boolean).join(" ");
    let s = `Find the ${adj ? adj + " " : ""}${p.en}`;
    if (r.posicion) s += ` ${POSICIONES[r.posicion.donde]} ${PALABRAS[r.posicion.de] ? PALABRAS[r.posicion.de].en : r.posicion.de}`;
    return s + "!";
  }
  // ¿Lo rodeado cumple el reto? objetos: los rodeados [{palabra, color, tam, sobre}]
  function cumple(r, objetos) {
    const ok = (o) => o.palabra === r.palabra && (!r.color || o.color === r.color) && (!r.tam || o.tam === r.tam) &&
      (!r.posicion || o[r.posicion.donde] === r.posicion.de);
    const n = objetos.filter(ok).length;
    return r.cantidad && r.cantidad > 1 ? n === r.cantidad && n === objetos.length : n === 1 && objetos.length === 1;
  }

  return { PALABRAS, SUELTAS, BIEN, COLORES, TAMANOS, NUMEROS, POSICIONES, frase, todas, conArticulo, textoReto, cumple };
});
