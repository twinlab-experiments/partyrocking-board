// Paper Ball Physics: los niveles, como datos (sin lógica).
//
// Mundo de 1920 × 1080 (y hacia abajo). Cada nivel:
//   id, nombre, pista (texto muy corto), color (tono de su papel), mundo (0, 1 o 2)
//   bola: {x, y}                 dónde empieza la bola (radio 28)
//   papelera: {x, y}             centro de la BASE de la papelera (mide 170 de ancho y 190 de alto)
//   solidos: [{puntos, color}]   escenario fijo: polígonos simples (pueden ser cóncavos)
//   objetos: [...]               cuerpos dinámicos del nivel:
//                                  {forma: "poligono", puntos, pivote?: {x, y}, densidad?, color}
//                                  {forma: "circulo", x, y, r, densidad?, color}
//   elementos: [...]             trampolines, cintas, ventiladores, botones y compuertas
//                                (ver elementos.js)
//   papelera.mueve: {dx, periodo}  la papelera va y viene dx unidades hacia la derecha
//   decoracion: [...]            solo se dibuja: {tipo: "sol"|"luna"|"estrellas"|"nube"|"hierba"|
//                                "flecha"|"engranaje", …}
//   ayuda: [puntos]              trazo fantasma que enseña qué hacer desde el principio (opcional)
//   estrellas: {tres, dos}       cuántos dibujos como mucho para ★★★ y ★★ (por defecto 1 y 3)
//   soluciones: [[paso, …], …]   formas de resolverlo; las usan las pruebas (npm test)
//                                para comprobar que el nivel tiene solución. Cada paso es:
//                                  un trazo: lista de puntos tal como los dibujaría el jugador
//                                  {chincheta: {x, y}}: un toque para clavar un dibujo
//                                  {esperar: s}: esperar s segundos antes de pulsar ▶
//                                La primera solución es la que enseña la ayuda.
//
// Los niveles se agrupan en mundos (PBNiveles.mundos), y cada mundo tiene su papel. Aparte
// está el modo libre (PBNiveles.libre): sin objetivo, para jugar con las máquinas.
//
// Para añadir un nivel: copia uno, cámbialo y añade al menos una solución. npm test dirá
// si se resuelve con ella y si NO se resuelve sin dibujar nada.
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica(require("./geometria.js"));
  else raiz.PBNiveles = fabrica(raiz.PBGeometria);
})(typeof self !== "undefined" ? self : this, function (G) {
  "use strict";

  const P = (lista) => lista.map(([x, y]) => ({ x, y }));
  const linea = (a, b, n = 12) => Array.from({ length: n + 1 }, (_, i) => ({ x: a[0] + ((b[0] - a[0]) * i) / n, y: a[1] + ((b[1] - a[1]) * i) / n }));
  const caja = (x, y, w, h) => { const r = G.rect(x, y, w, h); return r.concat([r[0]]).flatMap((p, i, ps) => (i ? linea([ps[i - 1].x, ps[i - 1].y], [p.x, p.y], 4).slice(1) : [p])); };
  const circulo = (x, y, r, n = 20) => Array.from({ length: n + 1 }, (_, i) => ({ x: x + r * Math.cos((i / n) * 2 * Math.PI), y: y + r * Math.sin((i / n) * 2 * Math.PI) }));
  // Un polígono girado `ang` radianes alrededor de `c` (para colocar objetos inclinados).
  const girar = (ps, ang, c) => ps.map((p) => G.rotar(p, ang, c));

  // ---------------------------------------------------------------- 1. El primer dibujo
  // La bola rueda por el acantilado y cae al hueco. Un puente entre el saliente y el otro lado
  // la recoge y la lleva rodando hasta la papelera.
  const nivel1 = {
    id: "primer-dibujo",
    nombre: "El primer dibujo",
    pista: "Dibuja un puente",
    color: "#fbf3df",
    mundo: 0,
    bola: { x: 110, y: 384 },
    papelera: { x: 1480, y: 930 },
    solidos: [
      { puntos: P([[0, 400], [560, 470], [560, 1080], [0, 1080]]), color: "#a8d5a2" },
      { puntos: P([[560, 600], [612, 600], [612, 632], [560, 640]]), color: "#d9c4a0" },
      { puntos: P([[960, 610], [1380, 690], [1380, 1080], [960, 1080]]), color: "#a8d5a2" },
      { puntos: P([[1380, 930], [1590, 930], [1590, 1080], [1380, 1080]]), color: "#d9c4a0" },
      { puntos: P([[1590, 560], [1920, 540], [1920, 1080], [1590, 1080]]), color: "#a8d5a2" },
    ],
    decoracion: [
      { tipo: "sol", x: 1460, y: 280, r: 70 },
      { tipo: "nube", x: 430, y: 220, s: 1.1 },
      { tipo: "nube", x: 1150, y: 260, s: 0.8 },
      { tipo: "hierba", x: 80, y: 410 }, { tipo: "hierba", x: 300, y: 438 }, { tipo: "hierba", x: 1100, y: 636 },
      { tipo: "hierba", x: 1700, y: 553 },
    ],
    ayuda: linea([578, 585], [1000, 600], 8),
    soluciones: [
      [linea([578, 585], [1000, 600])],
      [linea([566, 470], [1000, 600])],
    ],
  };

  // ---------------------------------------------------------------- 2. El precipicio
  // La bola baja una cuesta larga y sale disparada por el precipicio: pasa por encima de la
  // papelera, cae al saliente y se va rodando fuera. Hay que ponerle una barrera.
  const nivel2 = {
    id: "precipicio",
    nombre: "El precipicio",
    pista: "¡Que no se caiga!",
    color: "#fdf0e6",
    mundo: 0,
    bola: { x: 90, y: 291 },
    papelera: { x: 1530, y: 1075 },
    solidos: [
      { puntos: P([[0, 300], [1400, 620], [1400, 1080], [0, 1080]]), color: "#f3c9a5" },
      { puntos: P([[1660, 900], [1920, 900], [1920, 1080], [1660, 1080]]), color: "#f3c9a5" },
    ],
    decoracion: [
      { tipo: "sol", x: 300, y: 140, r: 60 },
      { tipo: "nube", x: 950, y: 270, s: 1 },
      { tipo: "nube", x: 1400, y: 330, s: 0.7 },
      { tipo: "flecha", x: 1870, y: 860 },
      { tipo: "hierba", x: 400, y: 391 }, { tipo: "hierba", x: 1100, y: 551 },
    ],
    soluciones: [
      [caja(1705, 748, 70, 300)],
      [P([[1680, 895], [1690, 560], [1780, 895], [1680, 895]])],
    ],
  };

  // ---------------------------------------------------------------- 3. El empujón
  // La bola está quieta en una repisa plana. Algo tiene que darle un empujón: una piedra que
  // ruede cuesta abajo, algo que caiga encima…
  const nivel3 = {
    id: "empujon",
    nombre: "El empujón",
    pista: "Dale un empujón",
    color: "#eef4fb",
    mundo: 0,
    bola: { x: 650, y: 461 },
    papelera: { x: 1580, y: 1075 },
    solidos: [
      { puntos: P([[0, 180], [420, 490], [820, 490], [820, 560], [0, 560]]), color: "#b9d4ef" },
      { puntos: P([[700, 640], [1480, 860], [1480, 1080], [700, 1080]]), color: "#b9d4ef" },
      { puntos: P([[1690, 600], [1920, 600], [1920, 1080], [1690, 1080]]), color: "#d6c7ea" },
    ],
    decoracion: [
      { tipo: "nube", x: 330, y: 150, s: 1.2 },
      { tipo: "nube", x: 1250, y: 300, s: 0.9 },
      { tipo: "sol", x: 1640, y: 330, r: 55 },
    ],
    soluciones: [
      [circulo(110, 200, 36)],
      [caja(598, 330, 70, 70)],
    ],
  };

  // ---------------------------------------------------------------- 4. La palanca
  // La bola descansa en la cuchara de un balancín. Si algo pesado cae en el otro extremo,
  // sale volando: si cae sobre el bloque rueda a la papelera, y si va lejos la recoge el ala.
  // El brazo de la bola es largo (450) y el del peso corto (250): sale disparada más rápido.
  // La cuchara tiene pared a los dos lados para que la bola no se vaya rodando por la tabla, y
  // el hueco bajo el brazo corto deja girar la tabla unos 40°: la bola sale en diagonal.
  const pivote4 = { x: 640, y: 848 };
  const ang4 = -0.192;
  const tabla4 = girar(P([[-450, -48], [-434, -48], [-434, -9], [-368, -9], [-362, -28], [-354, -28], [-348, -9],
    [250, -9], [250, 9], [-450, 9]]).map((p) => ({ x: p.x + pivote4.x, y: p.y + pivote4.y })), ang4, pivote4);
  const bola4 = G.rotar({ x: pivote4.x - 400, y: pivote4.y - 38 }, ang4, pivote4);
  const nivel4 = {
    id: "palanca",
    nombre: "La palanca",
    pista: "¡Lánzala!",
    color: "#f7f3e3",
    mundo: 0,
    bola: bola4,
    papelera: { x: 1280, y: 1075 },
    solidos: [
      { puntos: P([[0, 940], [760, 940], [760, 1080], [0, 1080]]), color: "#c9e4b4" },
      { puntos: P([[760, 1020], [960, 1020], [960, 1080], [760, 1080]]), color: "#d9c4a0" },
      { puntos: P([[560, 940], [640, 862], [720, 940]]), color: "#d9c4a0" },
      { puntos: P([[960, 840], [1160, 872], [1160, 1080], [960, 1080]]), color: "#c9e4b4" },
      // ala de cartulina: recoge los lanzamientos largos y los lleva a la papelera
      { puntos: P([[1405, 875], [1810, 220], [1840, 236], [1432, 890]]), color: "#f6b8b8" },
    ],
    objetos: [
      { forma: "poligono", puntos: tabla4, pivote: pivote4, densidad: 0.0006, color: "#e0b27a" },
    ],
    decoracion: [
      { tipo: "sol", x: 200, y: 170, r: 65 },
      { tipo: "nube", x: 430, y: 380, s: 1 },
      { tipo: "hierba", x: 120, y: 950 }, { tipo: "hierba", x: 1050, y: 950 },
    ],
    soluciones: [
      [caja(860, 450, 120, 120)],
      [circulo(870, 420, 65)],
    ],
  };

  // ---------------------------------------------------------------- 5. El gran desafío
  // Repisa, cuesta, un hoyo sin fondo, un muro y una nube en medio. Se puede tender un
  // puente largo hasta el muro, apoyarse en la nube, rellenar el hoyo…
  const nivel5 = {
    id: "gran-desafio",
    nombre: "El gran desafío",
    pista: "¡Tú decides cómo!",
    color: "#fbefe9",
    mundo: 0,
    bola: { x: 80, y: 187 },
    papelera: { x: 1560, y: 1075 },
    solidos: [
      { puntos: P([[0, 200], [440, 290], [440, 330], [0, 330]]), color: "#f7d08a" },
      { puntos: P([[260, 560], [900, 740], [900, 1080], [260, 1080]]), color: "#b5d99c" },
      { puntos: P([[560, 440], [860, 470], [860, 500], [560, 470]]), color: "#e3e8f0", estilo: "nube" },
      { puntos: P([[1150, 520], [1310, 520], [1310, 1080], [1150, 1080]]), color: "#d6a99a" },
      { puntos: P([[1310, 860], [1470, 880], [1470, 1080], [1310, 1080]]), color: "#b5d99c" },
      { puntos: P([[1660, 560], [1920, 560], [1920, 1080], [1660, 1080]]), color: "#d6a99a" },
    ],
    decoracion: [
      { tipo: "sol", x: 1500, y: 300, r: 75 },
      { tipo: "nube", x: 620, y: 150, s: 1 },
      { tipo: "nube", x: 1300, y: 230, s: 0.8 },
      { tipo: "hierba", x: 600, y: 650 }, { tipo: "hierba", x: 1400, y: 868 },
    ],
    soluciones: [
      [linea([380, 268], [1300, 500])],
      [linea([840, 452], [1300, 505])],
    ],
  };

  // ================================================================ mundo 2: las máquinas

  // ---------------------------------------------------------------- 6. El trampolín
  // La bola baja la cuesta y se cae al hoyo. Con un puente llega al trampolín, que la lanza
  // por encima del muro; la pared del fondo la frena y cae en la papelera.
  const nivel6 = {
    id: "trampolin",
    nombre: "El trampolín",
    pista: "Llega al trampolín",
    color: "#f4f8fb",
    mundo: 1,
    bola: { x: 90, y: 271 },
    papelera: { x: 1590, y: 1075 },
    solidos: [
      { puntos: P([[0, 280], [520, 560], [520, 1080], [0, 1080]]), color: "#a8d5a2" },
      { puntos: P([[700, 640], [1240, 640], [1240, 1080], [700, 1080]]), color: "#a8d5a2" },
      { puntos: P([[1240, 560], [1310, 560], [1310, 1080], [1240, 1080]]), color: "#d6a99a" },
      { puntos: P([[1310, 990], [1480, 1010], [1480, 1080], [1310, 1080]]), color: "#d9c4a0" },
      { puntos: P([[1712, 260], [1920, 260], [1920, 1080], [1712, 1080]]), color: "#d6a99a" },
    ],
    elementos: [{ tipo: "muelle", x: 900, y: 640, ancho: 150, fuerza: 19 }],
    decoracion: [
      { tipo: "sol", x: 1480, y: 330, r: 60 },
      { tipo: "nube", x: 820, y: 260, s: 0.9 },
      { tipo: "engranaje", x: 1080, y: 330, r: 34 },
      { tipo: "hierba", x: 160, y: 366 }, { tipo: "hierba", x: 1100, y: 640 },
    ],
    soluciones: [
      [linea([470, 515], [760, 625])],
      [linea([380, 470], [800, 625])],
    ],
  };

  // ---------------------------------------------------------------- 7. La puerta
  // Una compuerta corta el camino. El botón de la repisa la abre: hay que dejarle caer algo.
  const suelo7 = (x) => 700 + (40 * (x - 600)) / 900;
  const nivel7 = {
    id: "puerta",
    nombre: "La puerta",
    pista: "Abre la puerta",
    color: "#f6f4fb",
    mundo: 1,
    bola: { x: 90, y: 291 },
    papelera: { x: 1640, y: 1075 },
    solidos: [
      { puntos: P([[0, 300], [600, 700], [1500, 740], [1500, 1080], [0, 1080]]), color: "#b9d4ef" },
      { puntos: P([[880, 430], [1120, 430], [1120, 470], [880, 470]]), color: "#d9c4a0" },
      { puntos: P([[1790, 600], [1920, 600], [1920, 1080], [1790, 1080]]), color: "#d6c7ea" },
    ],
    elementos: [
      { tipo: "boton", x: 1000, y: 430, ancho: 120, activa: "puerta" },
      { tipo: "compuerta", id: "puerta", puntos: P([[1250, 400], [1290, 400], [1290, suelo7(1290) + 6], [1250, suelo7(1250) + 6]]), mueve: { x: 0, y: -330 } },
    ],
    decoracion: [
      { tipo: "nube", x: 420, y: 230, s: 1 },
      { tipo: "engranaje", x: 1500, y: 300, r: 40 },
      { tipo: "flecha", x: 1000, y: 380 },
    ],
    soluciones: [
      [caja(1000, 300, 100, 100)],
      [circulo(1000, 330, 40)],
    ],
  };

  // ---------------------------------------------------------------- 8. El ventilador
  // La bola está quieta en la repisa. Con un empujón, el ventilador del hoyo la sostiene en
  // el aire y la lleva al otro lado.
  const nivel8 = {
    id: "ventilador",
    nombre: "El ventilador",
    pista: "El aire te ayuda",
    color: "#f3f8f4",
    mundo: 1,
    bola: { x: 650, y: 461 },
    papelera: { x: 1600, y: 1075 },
    solidos: [
      { puntos: P([[0, 180], [420, 490], [800, 490], [800, 560], [0, 560]]), color: "#b5d99c" },
      { puntos: P([[1300, 540], [1450, 548], [1450, 600], [1300, 600]]), color: "#d9c4a0" },
      { puntos: P([[1740, 380], [1920, 380], [1920, 1080], [1740, 1080]]), color: "#b5d99c" },
      { puntos: P([[760, 1040], [1300, 1040], [1300, 1080], [760, 1080]]), color: "#c9c2b8" },
    ],
    elementos: [{ tipo: "ventilador", x: 1000, y: 1040, angulo: 0.15, alcance: 660, ancho: 460, fuerza: 2 }],
    decoracion: [
      { tipo: "nube", x: 1150, y: 230, s: 1.1 },
      { tipo: "sol", x: 1620, y: 230, r: 55 },
      { tipo: "hierba", x: 600, y: 490 },
    ],
    soluciones: [
      [circulo(110, 200, 36)],
      [caja(598, 330, 70, 70)],
    ],
  };

  // ---------------------------------------------------------------- 9. La cinta
  // La cinta lleva la bola hasta el final y la deja caer al vacío. Un tobogán del saliente al
  // poste la lleva a la papelera.
  const nivel9 = {
    id: "cinta",
    nombre: "La cinta",
    pista: "Hazle un tobogán",
    color: "#fbf6ee",
    mundo: 1,
    bola: { x: 160, y: 302 },
    papelera: { x: 1500, y: 1075 },
    solidos: [
      { puntos: P([[90, 356], [770, 356], [770, 392], [90, 392]]), color: "#c9c2b8" },
      { puntos: P([[740, 560], [860, 560], [860, 600], [740, 600]]), color: "#d9c4a0" },
      { puntos: P([[1290, 800], [1360, 800], [1360, 1080], [1290, 1080]]), color: "#d9c4a0" },
      { puntos: P([[1650, 480], [1920, 480], [1920, 1080], [1650, 1080]]), color: "#f3c9a5" },
    ],
    elementos: [{ tipo: "cinta", x: 430, y: 330, ancho: 680, velocidad: 5 }],
    decoracion: [
      { tipo: "engranaje", x: 1100, y: 330, r: 46 },
      { tipo: "nube", x: 1450, y: 300, s: 0.9 },
      { tipo: "flecha", x: 1330, y: 760 },
    ],
    soluciones: [
      [linea([845, 548], [1300, 795])],
      [P([[790, 548], [852, 549], [1310, 794]])],
    ],
  };

  // ---------------------------------------------------------------- 10. Todo junto
  // Cinta, trampolín y compuerta: la bola salta hacia la papelera, pero la compuerta la para.
  // El botón de la repisa la esconde en el suelo.
  const nivel10 = {
    id: "todo-junto",
    nombre: "Todo junto",
    pista: "Pulsa el botón",
    color: "#f7f3fa",
    mundo: 1,
    bola: { x: 140, y: 272 },
    papelera: { x: 1590, y: 1075 },
    solidos: [
      { puntos: P([[70, 326], [530, 326], [530, 360], [70, 360]]), color: "#c9c2b8" },
      { puntos: P([[240, 620], [500, 620], [500, 660], [240, 660]]), color: "#d9c4a0" },
      { puntos: P([[560, 900], [1200, 900], [1200, 1080], [560, 1080]]), color: "#d6c7ea" },
      { puntos: P([[1712, 260], [1920, 260], [1920, 1080], [1712, 1080]]), color: "#d6c7ea" },
      { puntos: P([[1310, 990], [1480, 1010], [1480, 1080], [1310, 1080]]), color: "#d9c4a0" },
    ],
    elementos: [
      { tipo: "cinta", x: 300, y: 300, ancho: 460, velocidad: 4 },
      { tipo: "muelle", x: 790, y: 900, ancho: 170, angulo: 0.25, fuerza: 20 },
      { tipo: "boton", x: 370, y: 620, ancho: 120, activa: "puerta" },
      { tipo: "compuerta", id: "puerta", puntos: P([[1150, 150], [1190, 150], [1190, 900], [1150, 900]]), mueve: { x: 0, y: 760 }, velocidad: 10 },
    ],
    decoracion: [
      { tipo: "engranaje", x: 900, y: 300, r: 40 },
      { tipo: "engranaje", x: 960, y: 360, r: 26 },
      { tipo: "nube", x: 1450, y: 400, s: 0.8 },
    ],
    soluciones: [
      [caja(370, 500, 100, 100)],
      [circulo(370, 520, 45)],
    ],
  };

  // ================================================================ mundo 3: la noche

  // ---------------------------------------------------------------- 11. La papelera viajera
  // La papelera no se está quieta (ni siquiera con el mundo parado). Con el puente, la bola
  // cae desde el saliente: hay que pulsar ▶ en el momento justo.
  const nivel11 = {
    id: "viajera",
    nombre: "La papelera viajera",
    pista: "¡Espera el momento!",
    color: "#1f2a44",
    mundo: 2,
    bola: { x: 640, y: 413 },
    papelera: { x: 1380, y: 1075, mueve: { dx: 380, periodo: 6 } },
    solidos: [
      { puntos: P([[560, 420], [1000, 500], [1000, 540], [560, 540]]), color: "#3d5a80" },
      { puntos: P([[1180, 580], [1320, 590], [1320, 630], [1180, 630]]), color: "#5c4d7d" },
    ],
    decoracion: [
      { tipo: "luna", x: 300, y: 260, r: 70 },
      { tipo: "estrellas", x: 960, y: 260, w: 1700, h: 280, n: 26 },
    ],
    soluciones: [
      [linea([985, 485], [1200, 570]), { esperar: 1.25 }],
      [linea([990, 488], [1185, 568]), { esperar: 1.75 }],
    ],
  };

  // ---------------------------------------------------------------- 12. Enciende el aire
  // La bola cae a un hoyo con un ventilador apagado. El botón de arriba lo enciende, y el
  // aire la saca del hoyo hacia la papelera.
  const nivel12 = {
    id: "enciende",
    nombre: "Enciende el aire",
    pista: "Enciende el ventilador",
    color: "#22304a",
    mundo: 2,
    bola: { x: 80, y: 307 },
    papelera: { x: 1560, y: 1075 },
    solidos: [
      { puntos: P([[0, 320], [560, 640], [560, 1080], [0, 1080]]), color: "#3d5a80" },
      { puntos: P([[560, 1000], [860, 1000], [860, 1080], [560, 1080]]), color: "#2a6f6f" },
      { puntos: P([[860, 620], [1000, 620], [1340, 780], [1340, 1080], [860, 1080]]), color: "#3d5a80" },
      { puntos: P([[1740, 480], [1920, 480], [1920, 1080], [1740, 1080]]), color: "#5c4d7d" },
      { puntos: P([[1000, 300], [1200, 300], [1200, 340], [1000, 340]]), color: "#6b5b8c" },
    ],
    elementos: [
      { tipo: "ventilador", id: "aire", x: 710, y: 1000, angulo: 0.35, alcance: 560, ancho: 300, fuerza: 2.6, apagado: true },
      { tipo: "boton", x: 1100, y: 300, ancho: 120, activa: "aire" },
    ],
    decoracion: [
      { tipo: "luna", x: 1600, y: 250, r: 60 },
      { tipo: "estrellas", x: 700, y: 230, w: 1100, h: 200, n: 18 },
    ],
    soluciones: [
      [caja(1100, 200, 90, 90)],
      [circulo(1100, 220, 40)],
    ],
  };

  // ---------------------------------------------------------------- 13. Clávalo
  // La papelera está en una nube y no hay dónde apoyar un puente: hay que clavarlo al papel
  // con chinchetas (un toque sobre el dibujo).
  const nivel13 = {
    id: "clavalo",
    nombre: "Clávalo",
    pista: "Toca tu dibujo para clavarlo",
    color: "#1d2b40",
    mundo: 2,
    bola: { x: 80, y: 287 },
    papelera: { x: 1500, y: 760 },
    solidos: [
      { puntos: P([[0, 300], [560, 520], [560, 600], [0, 600]]), color: "#3d5a80" },
      { puntos: P([[1360, 760], [1640, 760], [1620, 800], [1380, 800]]), color: "#e3e8f0", estilo: "nube" },
    ],
    decoracion: [
      { tipo: "luna", x: 1000, y: 250, r: 55 },
      { tipo: "estrellas", x: 960, y: 300, w: 1800, h: 300, n: 24 },
      { tipo: "estrellas", x: 960, y: 900, w: 1800, h: 260, n: 16 },
    ],
    soluciones: [
      [linea([550, 505], [1330, 555]), { chincheta: { x: 600, y: 508 } }, { chincheta: { x: 1290, y: 552 } }],
      [linea([480, 470], [1320, 540]), { chincheta: { x: 1280, y: 537 } }],
    ],
  };

  // ---------------------------------------------------------------- 14. Viento en contra
  // Un ventilador sopla contra la bola y no la deja llegar. Algo pesado delante del
  // ventilador le tapa el aire.
  const nivel14 = {
    id: "viento",
    nombre: "Viento en contra",
    pista: "Tapa el viento",
    color: "#232c47",
    mundo: 2,
    bola: { x: 80, y: 407 },
    papelera: { x: 1520, y: 1075 },
    solidos: [
      { puntos: P([[0, 420], [700, 800], [1400, 800], [1400, 1080], [0, 1080]]), color: "#2a6f6f" },
      { puntos: P([[1640, 784], [1664, 784], [1664, 800], [1920, 800], [1920, 1080], [1640, 1080]]), color: "#5c4d7d" },
    ],
    elementos: [{ tipo: "ventilador", x: 1800, y: 760, angulo: -Math.PI / 2, alcance: 1300, ancho: 180, fuerza: 1 }],
    decoracion: [
      { tipo: "luna", x: 320, y: 230, r: 60 },
      { tipo: "estrellas", x: 1100, y: 300, w: 1400, h: 300, n: 20 },
    ],
    soluciones: [
      [caja(1710, 705, 80, 140)],
      [caja(1720, 725, 100, 100)],
    ],
  };

  // ---------------------------------------------------------------- 15. La gran máquina
  // Dos cosas que hacer: abrir la compuerta (el botón está abajo) y tender un puente hasta el
  // trampolín, que lanza la bola a la papelera.
  const nivel15 = {
    id: "gran-maquina",
    nombre: "La gran máquina",
    pista: "Botón, puente… ¡y a volar!",
    color: "#1f2742",
    mundo: 2,
    estrellas: { tres: 2, dos: 4 },
    bola: { x: 80, y: 237 },
    papelera: { x: 1660, y: 1075 },
    solidos: [
      { puntos: P([[0, 250], [500, 420], [860, 437], [860, 500], [0, 500]]), color: "#3d5a80" },
      { puntos: P([[860, 478], [905, 478], [905, 510], [860, 510]]), color: "#6b5b8c" },
      { puntos: P([[0, 900], [700, 900], [700, 1080], [0, 1080]]), color: "#2a6f6f" },
      { puntos: P([[1100, 520], [1540, 520], [1540, 1080], [1100, 1080]]), color: "#3d5a80" },
      { puntos: P([[1790, 200], [1920, 200], [1920, 1080], [1790, 1080]]), color: "#5c4d7d" },
    ],
    elementos: [
      { tipo: "compuerta", id: "puerta", puntos: P([[790, 200], [825, 200], [825, 442], [790, 442]]), mueve: { x: 0, y: -260 } },
      { tipo: "boton", x: 350, y: 900, ancho: 130, activa: "puerta" },
      { tipo: "muelle", x: 1350, y: 520, ancho: 170, angulo: 0.2, fuerza: 17 },
    ],
    decoracion: [
      { tipo: "luna", x: 1500, y: 260, r: 65 },
      { tipo: "estrellas", x: 900, y: 700, w: 1700, h: 260, n: 20 },
    ],
    soluciones: [
      [caja(350, 780, 100, 100), linea([872, 460], [1130, 512])],
      [linea([872, 460], [1130, 512]), caja(330, 750, 90, 90)],
    ],
  };

  // ================================================================ modo libre
  // Sin objetivo: el mundo corre desde el principio, hay máquinas para probar y cada canasta
  // devuelve la bola a su sitio. Para los más pequeños, o para inventar.
  const libre = {
    id: "libre",
    nombre: "Modo libre",
    pista: "¡Dibuja lo que quieras!",
    color: "#fbf3df",
    libre: true,
    bola: { x: 120, y: 330 },
    papelera: { x: 1720, y: 980 },
    solidos: [
      { puntos: P([[0, 350], [260, 380], [260, 420], [0, 420]]), color: "#f7d08a" },
      { puntos: P([[0, 980], [1920, 980], [1920, 1080], [0, 1080]]), color: "#a8d5a2" },
      { puntos: P([[1100, 600], [1360, 600], [1360, 640], [1100, 640]]), color: "#d9c4a0" },
    ],
    elementos: [
      { tipo: "muelle", x: 520, y: 980, ancho: 150, fuerza: 18 },
      { tipo: "cinta", x: 900, y: 980, ancho: 360, velocidad: 4 },
      { tipo: "ventilador", x: 1330, y: 980, alcance: 520, ancho: 180, fuerza: 1.8 },
      { tipo: "boton", x: 1230, y: 600, ancho: 110, activa: "trampilla" },
      { tipo: "compuerta", id: "trampilla", puntos: P([[1500, 700], [1530, 700], [1530, 980], [1500, 980]]), mueve: { x: 0, y: 280 } },
    ],
    decoracion: [
      { tipo: "sol", x: 1500, y: 300, r: 65 },
      { tipo: "nube", x: 700, y: 260, s: 1 },
      { tipo: "hierba", x: 300, y: 980 }, { tipo: "hierba", x: 1200, y: 980 },
    ],
    soluciones: [],
  };

  const niveles = [nivel1, nivel2, nivel3, nivel4, nivel5, nivel6, nivel7, nivel8, nivel9, nivel10,
    nivel11, nivel12, nivel13, nivel14, nivel15];
  niveles.mundos = [
    { nombre: "El cuaderno", icono: "📓", papel: "cuaderno" },
    { nombre: "Las máquinas", icono: "⚙️", papel: "cuadricula" },
    { nombre: "La noche", icono: "🌙", papel: "noche" },
  ];
  niveles.libre = libre;
  return niveles;
});
