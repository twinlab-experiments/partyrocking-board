// Circle & Snap: datos para revisar la calibración del perfil ilustrado sobre su fondo (lo pinta
// superponer.py): los sitios, los props (sus zonas de toque), las zonas de los guías y los botones
// y el reparto de objetos con varias semillas (posición, escala, caja del sprite y silueta).
//   node tools/fabrica-sprites/juegos/circleandsnap/superponer.js > salida/circleandsnap/superponer.json
const path = require("path");
const J = path.join(__dirname, "..", "..", "..", "..", "games", "circleandsnap", "js");
const C = require(path.join(J, "config.js"));
const E = require(path.join(J, "escenarios.js"));
const P = require(path.join(J, "partida.js"));
const IL = require(path.join(J, "ilustrado.js"));

const SEMILLAS = [1, 2, 3, 4, 5, 6];
const salida = { zonas: { guias: C.zonaGuias, botones: C.zonaBotones }, guias: C.guias, sprites: IL.SPRITES, destinos: {} };
for (const d0 of E.DESTINOS) {
  const d = E.destino(d0.id, "ilustrado");
  salida.destinos[d0.id] = {
    fondo: d.fondo, sitios: d.sitios, props: d.props,
    repartos: SEMILLAS.map((semilla) => {
      const p = new P(C, d, { semilla });
      return p.objetos.map((o) => ({ palabra: o.palabra, x: o.x, y: o.y, escala: o.escala, fig: o.def.fig, forma: p.forma(o), objetivo: o.objetivo }));
    }),
  };
}
process.stdout.write(JSON.stringify(salida));
