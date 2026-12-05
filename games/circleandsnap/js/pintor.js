// Circle & Snap: pinta las figuras del arte (arte.js) en Canvas 2D. Usa el sprite de la fábrica si
// está cargado (MesaSprites) y, si no, pinta la figura por código una vez en un lienzo aparte y
// reutiliza ese lienzo (el dibujo por código de respaldo, ?sprites=0, es el mismo dibujo). El arte
// ilustrado (ids de ilustrado.js) solo existe como sprite, con su caja: sin sprite no se dibuja (el
// perfil ilustrado no se elige si falta; ver escenarios.js).
//
//   const P = new CSPintor(sprites)
//   P.dibujar(ctx, id, x, y, {escala, rot, voltear, alfa, oscuro, sx, sy, pivote})
//     pinta la figura con su apoyo (0, 0) en (x, y); rot en radianes alrededor del apoyo
//   P.lienzo(id) → la imagen (sprite o lienzo pintado) y su caja
(function (raiz) {
  "use strict";
  const A = raiz.CSArte;

  class Pintor {
    constructor(sprites) {
      this.sprites = sprites;
      this.cache = new Map();
    }

    // Pinta las formas planas de una figura en un contexto (con la transformación que tenga):
    // relleno (color o degradado), volumen (media luna de sombra y brillo), contorno, difuminado.
    static formas(ctx, plana) {
      const camino = (pts, dx = 0, dy = 0) => {
        ctx.moveTo(pts[0] + dx, pts[1] + dy);
        for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i] + dx, pts[i + 1] + dy);
        ctx.closePath();
      };
      const relleno = (f) => {
        if (typeof f === "string") return f;
        const g = f.t === "radial" ? ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r) : ctx.createLinearGradient(f.x0, f.y0, f.x1, f.y1);
        for (const [o, c] of f.paradas) g.addColorStop(o, c);
        return g;
      };
      for (const s of plana.formas) {
        const pts = s.pts;
        ctx.save();
        ctx.globalAlpha = s.alfa == null ? 1 : s.alfa;
        if (s.difuso) ctx.filter = `blur(${s.difuso}px)`;
        ctx.beginPath();
        if (s.linea) {
          ctx.moveTo(pts[0], pts[1]);
          for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
          if (s.cerrado) ctx.closePath();
          ctx.strokeStyle = s.color; ctx.lineWidth = s.ancho; ctx.lineCap = "round"; ctx.lineJoin = "round";
          ctx.stroke();
          ctx.restore();
          continue;
        }
        camino(pts);
        if (s.fill) { ctx.fillStyle = relleno(s.fill); ctx.fill(); }
        if (s.vol) {
          // dentro de la forma: lo que no tapa la forma movida hacia la luz es la sombra, y al revés el brillo
          const d = s.vol.d;
          ctx.save();
          ctx.clip();
          ctx.beginPath(); ctx.rect(-1e4, -1e4, 2e4, 2e4); camino(pts, -d * 0.8, -d);
          ctx.fillStyle = s.vol.sombra; ctx.globalAlpha = 0.6; ctx.fill("evenodd");
          ctx.beginPath(); ctx.rect(-1e4, -1e4, 2e4, 2e4); camino(pts, d * 0.45, d * 0.5);
          ctx.fillStyle = s.vol.luz; ctx.globalAlpha = 0.45; ctx.fill("evenodd");
          ctx.restore();
          ctx.beginPath(); camino(pts);
        }
        if (s.borde && s.bw) { ctx.strokeStyle = s.borde; ctx.lineWidth = s.bw; ctx.lineJoin = "round"; ctx.stroke(); }
        ctx.restore();
      }
    }

    // La imagen de una figura: el sprite, o la figura pintada por código (a su escala), y su caja.
    lienzo(id, oscuro = false) {
      const clave = id + (oscuro ? "|o" : "");
      if (this.cache.has(clave)) return this.cache.get(clave);
      // el arte ilustrado (ilustrado.js): solo su sprite, con su caja; sin él no hay dibujo
      const ilu = !A.figura(id) && raiz.CSIlustrado && raiz.CSIlustrado.dato(id);
      if (ilu) {
        const im = ilu.caja && this.sprites && this.sprites.imagen(id + ".png");
        if (!im) return null;
        const r = { img: im, caja: ilu.caja };
        this.cache.set(clave, r);
        return r;
      }
      const plana = A.plana(id);
      if (!plana) return null;
      let img = this.sprites && this.sprites.imagen(id + ".png");
      if (!img) {
        const [x0, y0, x1, y1] = plana.caja, k = Math.min(plana.escala, 1.5);
        const c = document.createElement("canvas");
        c.width = Math.max(1, Math.ceil((x1 - x0) * k)); c.height = Math.max(1, Math.ceil((y1 - y0) * k));
        const g = c.getContext("2d");
        g.scale(k, k); g.translate(-x0, -y0);
        Pintor.formas(g, plana);
        img = c;
      }
      if (oscuro) {                                          // (patas de detrás: un poco más oscuras)
        const c = document.createElement("canvas");
        c.width = img.width; c.height = img.height;
        const g = c.getContext("2d");
        g.drawImage(img, 0, 0);
        g.globalCompositeOperation = "source-atop";
        g.fillStyle = "rgba(40,25,15,0.22)"; g.fillRect(0, 0, c.width, c.height);
        img = c;
      }
      const r = { img, caja: plana.caja };
      this.cache.set(clave, r);
      return r;
    }

    dibujar(ctx, id, x, y, { escala = 1, rot = 0, voltear = false, alfa = 1, oscuro = false, sx = 1, sy = 1 } = {}) {
      const l = this.lienzo(id, oscuro);
      if (!l) return false;
      const [x0, y0, x1, y1] = l.caja;
      ctx.save();
      ctx.translate(x, y);
      if (rot) ctx.rotate(rot);
      ctx.scale(escala * sx * (voltear ? -1 : 1), escala * sy);
      if (alfa !== 1) ctx.globalAlpha *= alfa;
      ctx.drawImage(l.img, x0, y0, x1 - x0, y1 - y0);
      ctx.restore();
      return true;
    }

    // ¿Está cargado el sprite de este dibujo? (el ilustrado no tiene dibujo por código)
    hay(id) { return !!(this.sprites && this.sprites.imagen(id + ".png")); }

    // Vacía lo pintado (cuando llegan los sprites, para usarlos).
    vaciar() { this.cache.clear(); }
  }

  raiz.CSPintor = Pintor;
})(typeof self !== "undefined" ? self : this);
