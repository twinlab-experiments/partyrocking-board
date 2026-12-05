// Circle & Snap: el dibujo (Canvas 2D). El mundo mide 1920 × 1080 y se escala entero a la pantalla.
// Pinta la escena (fondo en caché, props que se mueven, objetos y animales animados por capas),
// los trazos de cera, las pistas, el mapa de destinos, el álbum y la portada. La foto y su
// animación están en foto.js; los guías, en personajes.js.
//
// Dos estilos, nunca mezclados en una escena (el perfil del destino de la partida, escenarios.js):
//   clásico    el dibujo por código (arte-*.js) o sus sprites; animales por piezas (CSArte.RIGS);
//   ilustrado  el arte de producción (ilustrado.js): fondo pintado, dibujos enteros con una
//              animación ligera (botar, respirar, una pose a ratos) y props calibrados encima.
// La portada, el mapa y el álbum usan su ilustración si está cargada y, si no, su dibujo de siempre;
// los textos, las zonas de toque y los estados los pone siempre el juego.
(function (raiz) {
  "use strict";
  const A = raiz.CSArte, E = raiz.CSEscenarios, V = raiz.CSVocabulario;
  const TAU = Math.PI * 2;
  const LETRA = "'Comic Sans MS', 'Chalkboard SE', 'Segoe Print', 'Trebuchet MS', cursive";
  const TITULO = "'Arial Rounded MT Bold', 'Trebuchet MS', 'Segoe UI', sans-serif";
  const facil = (u) => 1 - Math.pow(1 - Math.max(0, Math.min(1, u)), 3);

  class Render {
    constructor(canvas, { pintor, C, sprites }) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.pintor = pintor;
      this.sprites = sprites;
      this.C = C;
      this.fondos = new Map();
      this.fotos = new Map();          // dataURL → Image (miniaturas del álbum)
      this.props = {};                 // estado de los props (puerta abierta, giro…)
      this.zonas = [];                 // zonas tocables del mapa y del álbum (mundo)
      this.redimensionar();
      addEventListener("resize", () => this.redimensionar());
    }

    redimensionar() {
      const dpr = Math.min(2, window.devicePixelRatio || 1), W = innerWidth, H = innerHeight;
      this.canvas.width = Math.round(W * dpr); this.canvas.height = Math.round(H * dpr);
      this.canvas.style.width = W + "px"; this.canvas.style.height = H + "px";
      const k = Math.min(W / this.C.mundo.ancho, H / this.C.mundo.alto);
      this.vista = { dpr, k, ox: (W - this.C.mundo.ancho * k) / 2, oy: (H - this.C.mundo.alto * k) / 2, W, H };
    }

    // De la pantalla (px de CSS) al mundo, con la vista girada 180° si hace falta.
    aMundo(cx, cy, girada = false) {
      const r = this.canvas.getBoundingClientRect(), v = this.vista;
      let x = cx - r.left, y = cy - r.top;
      if (girada) { x = r.width - x; y = r.height - y; }
      return { x: (x - v.ox) / v.k, y: (y - v.oy) / v.k };
    }
    aPantalla(x, y) { const v = this.vista; return { x: v.ox + x * v.k, y: v.oy + y * v.k }; }

    empezar() {
      const c = this.ctx, v = this.vista;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.fillStyle = "#3a2c22"; c.fillRect(0, 0, this.canvas.width, this.canvas.height);
      c.setTransform(v.dpr * v.k, 0, 0, v.dpr * v.k, v.dpr * v.ox, v.dpr * v.oy);
      c.save();
      c.beginPath(); c.rect(0, 0, this.C.mundo.ancho, this.C.mundo.alto); c.clip();
      return c;
    }
    terminar() { this.ctx.restore(); }

    // El fondo de un destino, en un lienzo, una vez. codigo: el del perfil clásico, pintado siempre
    // por código (el sprite fondos/<id> es el ilustrado); si no, el sprite (o, si faltara, el código).
    fondo(id, codigo = false) {
      const clave = id + (codigo ? "|codigo" : "");
      if (this.fondos.has(clave)) return this.fondos.get(clave);
      let c = codigo ? null : this.sprites.imagen(id + ".png");
      if (!c) {
        c = document.createElement("canvas"); c.width = 1920; c.height = 1080;
        const g = c.getContext("2d");
        raiz.CSPintor.formas(g, A.plana(id));
      }
      this.fondos.set(clave, c);
      return c;
    }
    // Una ilustración de pantalla completa (portada, mapa) o null si no está.
    pantalla(id) { return this.sprites.imagen(id + ".png") || null; }
    // Un sprite ilustrado con su caja (o null): para dibujarlo con pintor.dibujar.
    hay(id) { return this.pintor.hay(id); }
    olvidarFondos() { this.fondos.clear(); }

    imagenFoto(url) {
      if (!url) return null;
      let im = this.fotos.get(url);
      if (!im) { im = new Image(); im.src = url; this.fotos.set(url, im); }
      return im.complete && im.naturalWidth ? im : null;
    }

    // ================================================================ escena

    prop(id) { return (this.props[id] = this.props[id] || { abre: 0, objetivo: 0, gira: 0, toque: 0, vel: 1 }); }
    tocarProp(pr) {
      const s = this.prop(pr.id);
      s.toque = 1;
      if (pr.tipo === "puerta" || pr.tipo === "placa") { s.objetivo = 1; s.cerrarEn = 2.6; }
      if (pr.tipo === "molino" || pr.tipo === "aspas") s.vel = 6;
      if (pr.tipo === "hojas") s.cae = 0;
    }
    actualizarProps(dt) {
      for (const s of Object.values(this.props)) {
        s.toque = Math.max(0, s.toque - dt * 1.5);
        if (s.cerrarEn != null) { s.cerrarEn -= dt; if (s.cerrarEn <= 0) { s.objetivo = 0; s.cerrarEn = null; } }
        s.abre += (s.objetivo - s.abre) * Math.min(1, dt * 6);
        s.vel += (1 - s.vel) * Math.min(1, dt * 0.8);
        s.gira += dt * 0.8 * s.vel;
        if (s.cae != null) { s.cae += dt; if (s.cae > 2.4) s.cae = null; }
      }
    }

    // La escena entera. limpia: sin pistas ni marcas (para la foto).
    // El perfil (clásico o ilustrado) es el del destino de la partida: fondo, props y figuras juntos.
    escena(c, partida, { t, limpia = false, pista = 0, efectos = null } = {}) {
      const d = partida.destino, ilu = d.perfil === "ilustrado";
      this.perfil = ilu ? "ilustrado" : "clasico";
      c.drawImage(this.fondo(d.fondo, !ilu), 0, 0, 1920, 1080);
      const prop = (pr, delante) => (ilu ? this._propIlustrado(c, pr, t, delante) : this._prop(c, pr, t, delante));
      for (const pr of d.props) prop(pr, false);
      if (efectos && !limpia) efectos.dibujar(c, "abajo");
      const objetivo = partida.objetivo;
      for (const o of partida.objetos) {
        if (!limpia && pista >= 3 && o === objetivo) this._brillo(c, partida.forma(o), t);
        this._sombra(c, o);
      }
      for (const o of partida.objetos) { if (ilu) this.objetoIlustrado(c, o, t); else this.objeto(c, o, t); }
      for (const pr of d.props) prop(pr, true);
    }

    _brillo(c, f, t) {
      const r = Math.max(f.rx, f.ry) * (1.35 + Math.sin(t * 4) * 0.08);
      const g = c.createRadialGradient(f.x, f.y, r * 0.3, f.x, f.y, r);
      g.addColorStop(0, "rgba(255,246,170,0.55)"); g.addColorStop(0.7, "rgba(255,230,120,0.25)"); g.addColorStop(1, "rgba(255,230,120,0)");
      c.fillStyle = g; c.beginPath(); c.arc(f.x, f.y, r, 0, TAU); c.fill();
    }

    _sombra(c, o) {
      const an = o.def.animIlustrada || o.def.anim;
      if (an === "volar" || an === "colgar" || an === "nadar") return;
      const k = o.escala, salto = o.reaccion > 0 ? Math.sin(o.reaccion * Math.PI) : 0;
      c.fillStyle = "rgba(70,45,25,0.16)";
      c.beginPath(); c.ellipse(o.x, o.y + 2, o.def.ancho * 0.42 * k * (1 - salto * 0.2), 10 * k, 0, 0, TAU); c.fill();
    }

    // Un objeto o animal, con su animación (sin cambiar su silueta para el círculo).
    objeto(c, o, t) {
      const P = this.pintor, R = A.RIGS[o.palabra], k = o.escala, ph = o.fase;
      const reac = o.reaccion > 0 ? Math.sin(o.reaccion * Math.PI) : 0;
      c.save();
      c.translate(o.x, o.y - reac * 26 * k);
      c.scale(k * o.dir * (1 + reac * 0.06), k * (1 - reac * 0.04));
      const an = o.def.anim;
      const parpadea = ((t + ph * 3.7) % 4.3) < 0.13;
      const parpados = (ojos, piel) => {
        if (!parpadea || !ojos) return;
        c.fillStyle = piel;
        for (const [x, y, r] of ojos) { c.beginPath(); c.ellipse(x, y, r + 1.5, r + 1.5, 0, 0, TAU); c.fill(); c.strokeStyle = "#3a302a"; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x - r, y); c.lineTo(x + r, y); c.stroke(); }
      };
      if (an === "cuadrupedo" && R) {
        const paso = o.andando ? Math.sin(t * 9 + ph) * 0.38 : 0;
        const bote = o.andando ? -Math.abs(Math.sin(t * 9 + ph)) * 3 : Math.sin(t * 2 + ph) * 1.2;
        const id = "objetos/" + o.palabra;
        // patas de detrás (más oscuras), las de delante, el cuerpo y la cabeza
        const pata = (x, i, oscuro) => P.dibujar(c, id + "-pata", x, R.cadera, { rot: (i % 2 ? -paso : paso) * (oscuro ? -1 : 1), oscuro });
        R.patas.forEach(([x, lejos], i) => { if (lejos) pata(x, i, true); });
        R.patas.forEach(([x, lejos], i) => { if (!lejos) pata(x, i, false); });
        c.translate(0, bote);
        P.dibujar(c, id, 0, 0);
        const pasta = o.andando || o.reaccion > 0 ? 0 : Math.pow(Math.max(0, Math.sin(t * 0.33 + ph)), 6) * 0.55;
        const rotCabeza = pasta - reac * 0.3 + Math.sin(t * 1.4 + ph) * 0.04;
        c.save();
        c.translate(R.cabeza[0], R.cabeza[1]); c.rotate(rotCabeza);
        P.dibujar(c, id + "-cabeza", 0, 0);
        parpados(R.ojos, R.piel);
        c.restore();
      } else {
        const id = "objetos/" + o.palabra;
        switch (an) {
          case "ave": {
            const pica = o.andando ? 0 : Math.pow(Math.max(0, Math.sin(t * 1.2 + ph)), 10) * 0.6;
            c.translate(0, o.andando ? -Math.abs(Math.sin(t * 10 + ph)) * 4 : 0);
            c.rotate(pica);
            P.dibujar(c, id, 0, 0); parpados(R && R.ojos, R && R.piel);
            break;
          }
          case "nadar": {
            c.translate(0, Math.sin(t * 2 + ph) * 3); c.rotate(Math.sin(t * 1.5 + ph) * 0.05);
            P.dibujar(c, id, 0, 0); parpados(R && R.ojos, R && R.piel);
            c.rotate(-Math.sin(t * 1.5 + ph) * 0.05);
            c.fillStyle = "rgba(108,195,232,0.92)";
            c.beginPath(); c.ellipse(0, 0, 82, 14, 0, 0, TAU); c.fill();
            c.strokeStyle = "rgba(255,255,255,0.7)"; c.lineWidth = 3;
            for (let i = 0; i < 2; i++) { const r = 50 + ((t * 20 + i * 30) % 60); c.globalAlpha = 1 - ((t * 20 + i * 30) % 60) / 60; c.beginPath(); c.ellipse(0, 0, r, r * 0.18, 0, 0, TAU); c.stroke(); }
            c.globalAlpha = 1;
            break;
          }
          case "colgar": {
            const [gx, gy] = R.agarre;
            c.strokeStyle = "#5a8a3a"; c.lineWidth = 7; c.lineCap = "round";
            c.beginPath(); c.moveTo(gx, gy); c.quadraticCurveTo(gx + 14, gy - 80, gx, -(o.y - 300) / k); c.stroke();
            c.translate(gx, gy); c.rotate(Math.sin(t * 1.7 + ph) * 0.13 + reac * 0.2); c.translate(-gx, -gy);
            P.dibujar(c, id, 0, 0); parpados(R.ojos, R.piel);
            break;
          }
          case "volar": {
            const aleteo = 0.3 + 0.7 * Math.abs(Math.cos(t * 13 + ph));
            c.translate(0, -50); c.scale(aleteo, 1); c.translate(0, 50);
            P.dibujar(c, id, 0, 0);
            break;
          }
          case "posado": {
            c.rotate(Math.sin(t * 0.9 + ph) * 0.04 - reac * 0.1);
            P.dibujar(c, id, 0, 0); parpados(R.ojos, R.piel);
            break;
          }
          case "rana": {
            const salto = ((t + ph) % 5.5) < 0.45 ? Math.sin((((t + ph) % 5.5) / 0.45) * Math.PI) : 0;
            c.translate(0, -salto * 40); c.scale(1 - salto * 0.08, 1 + salto * 0.12);
            P.dibujar(c, id, 0, 0); parpados(R.ojos, R.piel);
            break;
          }
          default: {                                           // comida y cacharros
            const vaiven = Math.pow(Math.max(0, Math.sin(t * 0.7 + ph)), 12);
            c.rotate(Math.sin(t * 9) * 0.05 * vaiven + Math.sin(o.reaccion * 18) * 0.08 * reac);
            P.dibujar(c, id, 0, 0);
          }
        }
      }
      c.restore();
    }

    // Un dibujo ilustrado entero con una animación ligera, sin deformarlo (respira, bota al andar,
    // se inclina) y, a ratos, su pose (pastar, picotear, levantar la pata, aletear, saltar). Su silueta
    // para el círculo es la de su dibujo (escenarios.js), y no cambia con la animación.
    objetoIlustrado(c, o, t) {
      const P = this.pintor, def = o.def, k = o.escala, ph = o.fase;
      const reac = o.reaccion > 0 ? Math.sin(o.reaccion * Math.PI) : 0;
      const ciclo = (v, p = 6) => Math.pow(Math.max(0, Math.sin(v)), p);
      let pose = false;
      c.save();
      c.translate(o.x, o.y - reac * 22 * k);
      c.scale(k * o.dir, k);
      switch (def.animIlustrada) {
        case "cuadrupedo": {
          if (o.andando) { c.translate(0, -Math.abs(Math.sin(t * 9 + ph)) * 4); c.rotate(Math.sin(t * 9 + ph) * 0.02); }
          else { c.scale(1, 1 + Math.sin(t * 2 + ph) * 0.012); pose = o.reaccion > 0 || ciclo(t * 0.33 + ph) > 0.3; }
          break;
        }
        case "ave": {
          if (o.andando) c.translate(0, -Math.abs(Math.sin(t * 10 + ph)) * 5);
          else pose = ciclo(t * 1.2 + ph, 10) > 0.3;
          break;
        }
        case "nadar": {
          c.translate(0, Math.sin(t * 2 + ph) * 3); c.rotate(Math.sin(t * 1.5 + ph) * 0.04);
          pose = o.reaccion > 0 || ciclo(t * 0.4 + ph, 8) > 0.5;
          break;
        }
        case "volar": {
          c.translate(0, Math.sin(t * 3 + ph) * 4);
          pose = Math.sin(t * 13 + ph) > 0.2;            // (abre y cierra las alas: sus dos dibujos)
          break;
        }
        case "posado": case "sentado": {
          c.rotate(Math.sin(t * 0.9 + ph) * 0.025 - reac * 0.06);
          c.scale(1, 1 + Math.sin(t * 2.2 + ph) * 0.01);
          pose = o.reaccion > 0 || ciclo(t * 0.37 + ph, 8) > 0.4;
          break;
        }
        case "rana": {
          const u = (t + ph) % 5.5, salto = u < 0.45 ? Math.sin((u / 0.45) * Math.PI) : 0;
          c.translate(0, -salto * 40);
          pose = salto > 0.05 || o.reaccion > 0;
          break;
        }
        default: {                                           // comida y cacharros
          const vaiven = ciclo(t * 0.7 + ph, 12);
          c.rotate(Math.sin(t * 9) * 0.05 * vaiven + Math.sin(o.reaccion * 18) * 0.08 * reac);
        }
      }
      const fig = pose && def.pose && P.hay(def.pose) ? def.pose : def.fig;
      P.dibujar(c, fig, 0, 0);
      if (def.animIlustrada === "nadar" && P.hay("ilustrado/props/farm-ondas")) {
        const u = (t * 0.5 + ph) % 1;
        P.dibujar(c, "ilustrado/props/farm-ondas", 0, -4, { escala: 0.75 + u * 0.5, alfa: 0.9 * (1 - u) });
        P.dibujar(c, "ilustrado/props/farm-ondas", 0, -4, { escala: 0.7, alfa: 0.8 });
      }
      c.restore();
    }

    // Los props del perfil ilustrado: lo que se mueve encima del fondo pintado, alineado con él.
    _propIlustrado(c, pr, t, delante) {
      const s = this.prop(pr.id), P = this.pintor;
      const centro = pr.zona ? [(pr.zona[0] + pr.zona[2]) / 2, (pr.zona[1] + pr.zona[3]) / 2] : [pr.x, pr.y];
      // (lo que se toca y está pintado en el fondo: un brillo suave que se apaga)
      const destello = () => {
        if (s.toque <= 0.01) return;
        const r = pr.r ? pr.r * 1.6 : Math.max(pr.zona[2] - pr.zona[0], pr.zona[3] - pr.zona[1]) * 0.6;
        const g = c.createRadialGradient(centro[0], centro[1], 0, centro[0], centro[1], r);
        g.addColorStop(0, `rgba(255,248,210,${0.45 * s.toque})`); g.addColorStop(1, "rgba(255,248,210,0)");
        c.fillStyle = g; c.beginPath(); c.arc(centro[0], centro[1], r, 0, TAU); c.fill();
      };
      if (delante) return;
      switch (pr.tipo) {
        case "placa": {                                     // la nevera: su placa abierta, fundida
          const m = raiz.CSIlustrado.dato(pr.fig), img = this.sprites.imagen(pr.fig + ".png");
          if (!m || !img || s.abre < 0.01) return;
          c.save(); c.globalAlpha = Math.min(1, s.abre * 1.2);
          c.drawImage(img, m.x, m.y, m.ancho, m.alto);
          c.globalAlpha = 0.3 * s.abre; c.fillStyle = "#fffbe0"; c.fillRect(m.x + 10, m.y + 10, m.ancho - 20, m.alto - 20);
          c.restore();
          return;
        }
        case "olla": {
          const tiembla = Math.sin(t * 23) * (0.006 + s.toque * 0.05);
          P.dibujar(c, pr.fig, pr.x, pr.y, { rot: tiembla });
          for (let i = 0; i < 2; i++) {                       // el vapor sube y se deshace
            const u = (t * 0.35 + i * 0.5) % 1;
            P.dibujar(c, pr.vapor, pr.x - 6 + Math.sin(t + i * 2) * 6, pr.y - 95 - u * 70, { escala: 0.55 + u * 0.35 + s.toque * 0.3, alfa: 0.7 * Math.sin(u * Math.PI) });
          }
          return;
        }
        case "colgante":
          P.dibujar(c, pr.fig, pr.x, pr.y, { rot: Math.sin(t * 1.3) * 0.04 + Math.sin(t * 20) * 0.12 * s.toque });
          return;
        case "ventana": {                                   // de vez en cuando pasa un pájaro
          const [x0, y0, x1, y1] = pr.zona, u = (t * 0.1) % 1;
          if (u > 0.45) return;
          c.save(); c.beginPath(); c.rect(x0 + 8, y0 + 8, x1 - x0 - 16, y1 - y0 - 16); c.clip();
          this._pajaro(c, x0 - 20 + (u / 0.45) * (x1 - x0 + 40), y0 + 60 - Math.sin(u * 20) * 14, t, 0.8);
          c.restore();
          return;
        }
        case "aspas":
          P.dibujar(c, pr.fig, pr.x, pr.y, { rot: s.gira });
          return;
        case "brillo": {                                    // el sol pintado: late un poco y brilla al tocarlo
          const r = pr.r * (1.5 + Math.sin(t * 1.6) * 0.08 + s.toque * 0.6);
          const g = c.createRadialGradient(pr.x, pr.y, pr.r * 0.6, pr.x, pr.y, r);
          g.addColorStop(0, `rgba(255,250,200,${0.28 + 0.3 * s.toque})`); g.addColorStop(1, "rgba(255,250,200,0)");
          c.fillStyle = g; c.beginPath(); c.arc(pr.x, pr.y, r, 0, TAU); c.fill();
          return;
        }
        case "pintado":
          destello();
          return;
        case "nubes":
          for (let i = 0; i < 2; i++) P.dibujar(c, pr.fig, ((t * (7 + i * 4) + i * 1100) % 2400) - 240, 120 + i * 70, { escala: 0.8 + i * 0.25, alfa: 0.85 });
          return;
        case "matas":
          pr.matas.forEach(([x, y], i) => P.dibujar(c, pr.fig, x, y, { rot: Math.sin(t * 1.6 + i * 1.7) * 0.06 }));
          return;
        case "hojas": {                                     // al tocar la acacia caen unas hojas
          destello();
          if (s.cae == null) return;
          const u = s.cae / 2.4;
          P.dibujar(c, pr.fig, pr.x + Math.sin(s.cae * 3) * 30, pr.y + u * 330, { rot: Math.sin(s.cae * 2) * 0.4, alfa: Math.min(1, (1 - u) * 2), escala: 0.9 });
          return;
        }
        case "ondas":
          for (let i = 0; i < 2; i++) {
            const u = (t * 0.3 + i * 0.5) % 1;
            P.dibujar(c, pr.fig, pr.x, pr.y, { escala: 0.6 + u * 0.6 + s.toque * 0.2, alfa: 0.8 * Math.sin(u * Math.PI) });
          }
          return;
        default:
      }
    }

    _prop(c, pr, t, delante) {
      const s = this.prop(pr.id), P = this.pintor;
      switch (pr.tipo) {
        case "cielo": {
          if (delante) return;
          c.save();
          c.beginPath(); c.roundRect(1058, 126, 284, 256, 8); c.clip();
          const g = c.createLinearGradient(0, 126, 0, 382); g.addColorStop(0, "#8fd3ff"); g.addColorStop(1, "#d6f0ff");
          c.fillStyle = g; c.fillRect(1058, 126, 284, 256);
          c.fillStyle = "#ffe27a"; c.beginPath(); c.arc(1290, 170, 30, 0, TAU); c.fill();
          for (let i = 0; i < 3; i++) this._nube(c, 1040 + ((t * 14 + i * 150) % 420), 200 + i * 50, 0.55 + i * 0.1);
          // un pájaro de vez en cuando
          const u = (t * 0.12) % 1;
          if (u < 0.5) this._pajaro(c, 1040 + u * 2 * 330, 250 - Math.sin(u * 8) * 20, t, 0.8);
          c.fillStyle = "#f7f3ea"; c.fillRect(1196, 126, 8, 256); c.fillRect(1058, 250, 284, 8);
          c.restore();
          return;
        }
        case "reloj": {
          if (delante) return;
          const tiembla = Math.sin(t * 40) * 0.08 * s.toque;
          c.save(); c.translate(pr.x, pr.y); c.rotate(tiembla);
          c.fillStyle = "#ffffff"; c.strokeStyle = "#c08552"; c.lineWidth = 8;
          c.beginPath(); c.arc(0, 0, pr.r, 0, TAU); c.fill(); c.stroke();
          c.fillStyle = "#7a4a24";
          for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; c.beginPath(); c.arc(Math.cos(a) * (pr.r - 12), Math.sin(a) * (pr.r - 12), i % 3 ? 2.5 : 4, 0, TAU); c.fill(); }
          c.strokeStyle = "#4a3426"; c.lineCap = "round";
          const mano = (ang, l, w) => { c.lineWidth = w; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.sin(ang) * l, -Math.cos(ang) * l); c.stroke(); };
          mano(t * 0.02 + 1, pr.r * 0.5, 5); mano(t * 0.2, pr.r * 0.72, 4);
          c.strokeStyle = "#e8463c"; mano(Math.floor(t) * (TAU / 60), pr.r * 0.78, 2);
          c.fillStyle = "#4a3426"; c.beginPath(); c.arc(0, 0, 5, 0, TAU); c.fill();
          c.restore();
          return;
        }
        case "puerta": {
          if (delante) return;
          const ab = s.abre;
          if (ab > 0.02) {                                    // luz de dentro
            c.fillStyle = `rgba(255,250,210,${0.35 * ab})`;
            c.fillRect(pr.x, pr.y, pr.ancho, pr.alto);
          }
          P.dibujar(c, pr.fig, pr.x, pr.y, { sx: 1 - 0.82 * ab });
          return;
        }
        case "vapor": {
          if (delante) return;
          // (hierve: la olla tiembla un poco, y mucho cuando se toca)
          const tiembla = Math.sin(t * 23) * (0.006 + s.toque * 0.05);
          P.dibujar(c, pr.fig, pr.x, pr.y, { rot: tiembla, sy: 1 + Math.max(0, Math.sin(t * 7)) * 0.01 });
          return;
        }
        case "planta": {
          if (delante) return;
          P.dibujar(c, pr.fig, pr.x, pr.y, { rot: Math.sin(t * 1.3) * 0.03 + Math.sin(t * 20) * 0.1 * s.toque });
          return;
        }
        case "molino": {
          if (delante) return;
          P.dibujar(c, "props/farm-aspas", pr.x, pr.y, { rot: s.gira });
          return;
        }
        case "sol": {
          if (delante) return;
          c.save(); c.translate(pr.x, pr.y);
          c.rotate(t * 0.15);
          c.fillStyle = "#ffd34d";
          for (let i = 0; i < 12; i++) { c.rotate(TAU / 12); c.beginPath(); c.moveTo(-10, -pr.r - 6); c.lineTo(10, -pr.r - 6); c.lineTo(0, -pr.r - 34 - Math.sin(t * 3 + i) * 6 - s.toque * 20); c.closePath(); c.fill(); }
          c.restore();
          c.fillStyle = "#ffe27a"; c.strokeStyle = "#f2b33a"; c.lineWidth = 6;
          c.beginPath(); c.arc(pr.x, pr.y, pr.r * (1 + s.toque * 0.1), 0, TAU); c.fill(); c.stroke();
          c.fillStyle = "#c97a2a";
          c.beginPath(); c.arc(pr.x - pr.r * 0.3, pr.y - pr.r * 0.1, 5, 0, TAU); c.arc(pr.x + pr.r * 0.3, pr.y - pr.r * 0.1, 5, 0, TAU); c.fill();
          c.strokeStyle = "#c97a2a"; c.lineWidth = 4; c.beginPath(); c.arc(pr.x, pr.y + pr.r * 0.05, pr.r * 0.35, 0.2, Math.PI - 0.2); c.stroke();
          return;
        }
        case "nubes": {
          if (delante) return;
          for (let i = 0; i < 4; i++) this._nube(c, ((t * (8 + i * 3) + i * 560) % 2300) - 200, 80 + (i % 2) * 90 + i * 12, 1 + (i % 2) * 0.4);
          if ((t * 0.07) % 1 < 0.4) { const u = ((t * 0.07) % 1) / 0.4; this._pajaro(c, -60 + u * 2100, 220 + Math.sin(u * 9) * 30, t, 1.2); this._pajaro(c, -100 + u * 2100, 250 + Math.sin(u * 9 + 1) * 30, t + 0.3, 1); }
          return;
        }
        case "hierba": {
          if (!delante) return;
          c.strokeStyle = "#c9a548"; c.lineCap = "round"; c.lineWidth = 6;
          for (let i = 0; i < 26; i++) {
            const x = 480 + i * 56, y = 1080, h = 34 + (i % 3) * 12, mece = Math.sin(t * 1.6 + i * 0.7) * 6;
            c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + mece * 0.4, y - h / 2, x + mece, y - h); c.stroke();
            c.beginPath(); c.moveTo(x + 10, y); c.quadraticCurveTo(x + 12 + mece * 0.4, y - h / 3, x + 16 + mece, y - h * 0.7); c.stroke();
          }
          return;
        }
        default:
      }
    }

    _nube(c, x, y, k) {
      c.fillStyle = "rgba(255,255,255,0.92)";
      c.beginPath();
      for (const [dx, dy, r] of [[0, 0, 30], [32, -12, 36], [66, 0, 28], [34, 10, 30]]) { c.moveTo(x + dx * k + r * k, y + dy * k); c.arc(x + dx * k, y + dy * k, r * k, 0, TAU); }
      c.fill();
    }
    _pajaro(c, x, y, t, k) {
      const a = Math.sin(t * 10) * 8 * k;
      c.strokeStyle = "#4a4a5a"; c.lineWidth = 3; c.lineCap = "round";
      c.beginPath(); c.moveTo(x - 12 * k, y - a); c.quadraticCurveTo(x - 5 * k, y - 4 * k, x, y); c.quadraticCurveTo(x + 5 * k, y - 4 * k, x + 12 * k, y - a); c.stroke();
    }

    // ================================================================ trazos de cera

    // Un trazo de cera: un trazo principal y dos más finos temblando un poco, con su grano.
    cera(c, pts, color, alfa = 1, ancho = 13) {
      if (!pts || pts.length < 2) return;
      c.save();
      c.lineCap = "round"; c.lineJoin = "round";
      c.globalAlpha = alfa * 0.9;
      c.strokeStyle = color; c.lineWidth = ancho;
      c.beginPath(); c.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) c.lineTo(pts[i].x, pts[i].y);
      c.stroke();
      for (const [dx, dy, w, a] of [[1.8, -1.2, ancho * 0.35, 0.35], [-1.5, 1.6, ancho * 0.25, 0.3]]) {
        c.globalAlpha = alfa * a; c.lineWidth = w; c.strokeStyle = "#ffffff";
        c.beginPath();
        for (let i = 0; i < pts.length; i++) { const j = ((i * 7919) % 13) / 13 - 0.5; const x = pts[i].x + dx + j * 2, y = pts[i].y + dy - j * 2; if (i) c.lineTo(x, y); else c.moveTo(x, y); }
        c.stroke();
      }
      c.restore();
    }

    // ================================================================ ayudas en la escena

    // El dibujo entero de una palabra con su apoyo en (0, 0), en el estilo que toca (ilustrado si
    // es el de la escena o del álbum ilustrado y está su sprite). → lo que mide, para encajarlo.
    _dimsEntera(palabra, ilustrada) {
      const fig = "ilustrado/objetos/" + palabra, m = ilustrada && this.hay(fig) && raiz.CSIlustrado.dato(fig);
      if (m) return { ancho: m.visible[0], alto: m.visible[1], fig };
      const def = E.OBJETOS[palabra];
      return { ancho: def.ancho, alto: def.alto, fig: null };
    }
    _entera(c, palabra, dims) {
      if (dims.fig) { this.pintor.dibujar(c, dims.fig, 0, 0); return; }
      const def = E.OBJETOS[palabra], R = A.RIGS[palabra];
      if (R && R.tipo === "cuadrupedo") {
        for (const [px] of R.patas) this.pintor.dibujar(c, def.fig + "-pata", px, R.cadera, {});
        this.pintor.dibujar(c, def.fig, 0, 0);
        this.pintor.dibujar(c, def.fig + "-cabeza", R.cabeza[0], R.cabeza[1]);
      } else if (A.plana(def.fig)) this.pintor.dibujar(c, def.fig, 0, 0);
    }

    // La tarjeta de la misión (nivel 1, o desde la pista 2): el dibujo de lo que hay que buscar.
    tarjeta(c, palabra, t, aparece) {
      if (!palabra || aparece <= 0) return;
      const u = facil(aparece), x = 960, y = 100 + (1 - u) * -160, w = 250, h = 190;
      c.save();
      c.translate(x, y); c.rotate(Math.sin(t * 1.5) * 0.02);
      c.fillStyle = "rgba(60,40,20,0.2)"; c.beginPath(); c.roundRect(-w / 2 + 6, 8, w, h, 26); c.fill();
      c.fillStyle = "#fffaf0"; c.strokeStyle = "#e8a23a"; c.lineWidth = 7;
      c.beginPath(); c.roundRect(-w / 2, 0, w, h, 26); c.fill(); c.stroke();
      // (los animales por partes: la tarjeta lleva su dibujo entero, del estilo de la escena)
      const dims = this._dimsEntera(palabra, this.perfil === "ilustrado"), k = Math.min(150 / dims.ancho, 110 / dims.alto);
      const latido = 1 + Math.sin(t * 3) * 0.04;
      c.save(); c.translate(0, 140); c.scale(k * latido, k * latido);
      this._entera(c, palabra, dims);
      c.restore();
      c.fillStyle = "#7a4a1e"; c.font = `bold 34px ${LETRA}`; c.textAlign = "center";
      c.fillText(V.PALABRAS[palabra].en, 0, h - 14);
      c.restore();
    }

    // El bocadillo de lo que se dice (para quien acompaña; la niña lo oye). Encima de los guías,
    // en la pared de la izquierda (ahí no hay objetos), en varias líneas si hace falta.
    bocadillo(c, guia, texto, aparece) {
      if (!texto || aparece <= 0) return;
      const u = facil(aparece);
      c.save();
      c.font = `bold 34px ${LETRA}`;
      const ancho = 400, lineas = [];
      for (const palabra of texto.split(" ")) {
        const ultima = lineas[lineas.length - 1];
        if (ultima && c.measureText(ultima + " " + palabra).width < ancho) lineas[lineas.length - 1] = ultima + " " + palabra;
        else lineas.push(palabra);
      }
      const w = Math.min(ancho, Math.max(...lineas.map((l) => c.measureText(l).width))) + 56, h = 34 + lineas.length * 44;
      const cab = guia.cabeza(), x = 24, y = Math.min(cab.y - 140, 660) - h - (1 - u) * 20;
      c.globalAlpha = u;
      c.fillStyle = "#ffffff"; c.strokeStyle = "#4a3426"; c.lineWidth = 5;
      c.beginPath(); c.roundRect(x, y, w, h, 30); c.fill(); c.stroke();
      const px = Math.max(x + 40, Math.min(x + w - 60, cab.x - 10));
      c.beginPath(); c.moveTo(px, y + h - 3); c.lineTo(px + 6, y + h + 34); c.lineTo(px + 40, y + h - 3); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(px, y + h); c.lineTo(px + 6, y + h + 34); c.lineTo(px + 40, y + h); c.stroke();
      c.fillStyle = "#4a3426"; c.textAlign = "left"; c.textBaseline = "middle";
      lineas.forEach((l, i) => c.fillText(l, x + 28, y + 40 + i * 44));
      c.restore();
    }

    // ================================================================ mapa

    mapa(c, op) {
      const img = this.pantalla("pantallas/mapa");
      if (img) { this._mapaIlustrado(c, img, op); return; }
      this._mapaClasico(c, op);
    }

    // El mapa ilustrado: la casa (cocina), el granero (granja) y la sabana (safari) están pintados;
    // encima, el nombre y las fotos hechas de cada uno, y su zona de toque sobre su dibujo.
    _mapaIlustrado(c, img, { album, t, destinos, nuevo }) {
      c.drawImage(img, 0, 0, 1920, 1080);
      this.zonas = [];
      for (const d of destinos) {
        const S = Render.MAPA[d.id];
        if (!S) continue;
        const [x0, y0, x1, y1] = S.zona, [ex, ey] = S.etiqueta;
        // un brillo detrás de lo pintado: el destino recién desbloqueado late más
        const late = nuevo === d.id ? 0.35 + Math.sin(t * 4) * 0.15 : 0.12 + Math.sin(t * 1.4 + ex) * 0.05;
        const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, r = Math.max(x1 - x0, y1 - y0) * 0.6;
        const g = c.createRadialGradient(cx, cy, r * 0.3, cx, cy, r);
        g.addColorStop(0, `rgba(255,250,215,${late})`); g.addColorStop(1, "rgba(255,250,215,0)");
        c.fillStyle = g; c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.fill();
        // el cartel: nombre y seis puntos (las fotos hechas)
        const w = 310, h = 104, k = nuevo === d.id ? 1 + Math.sin(t * 4) * 0.03 : 1;
        c.save(); c.translate(ex, ey); c.scale(k, k);
        c.fillStyle = "rgba(60,40,20,0.25)"; c.beginPath(); c.roundRect(-w / 2 + 5, -h / 2 + 7, w, h, 26); c.fill();
        c.fillStyle = "#fffaf0"; c.strokeStyle = d.color; c.lineWidth = 7;
        c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 26); c.fill(); c.stroke();
        c.fillStyle = "#4a3426"; c.font = `bold 42px ${TITULO}`; c.textAlign = "center"; c.textBaseline = "alphabetic";
        c.fillText(d.nombre, 0, 4);
        const hechas = album.hechas(d.id).length;
        for (let i = 0; i < 6; i++) {
          c.fillStyle = i < hechas ? "#f2b33a" : "#e6dccb";
          c.beginPath(); c.arc(-75 + i * 30, 30, 10, 0, TAU); c.fill();
        }
        c.restore();
        if (album.completa(d.id)) this.pegatina(c, "medalla", ex + w / 2 - 10, ey - h / 2 - 8, 1, 0.2, d.color);
        // (se entra tocando el dibujo o su cartel)
        this.zonas.push({ tipo: "destino", id: d.id, x0, y0, x1, y1 });
        this.zonas.push({ tipo: "destino", id: d.id, x0: ex - w / 2, y0: ey - h / 2, x1: ex + w / 2, y1: ey + h / 2 });
      }
      // el título, sobre la hierba
      c.textAlign = "center"; c.lineJoin = "round";
      c.font = `bold 66px ${TITULO}`; c.lineWidth = 14; c.strokeStyle = "#fffaf0";
      c.strokeText("Where shall we go?", 940, 790); c.fillStyle = "#7a4a1e"; c.fillText("Where shall we go?", 940, 790);
      c.font = `30px ${LETRA}`; c.lineWidth = 8; c.strokeText("¿Adónde vamos?", 940, 838); c.fillStyle = "#a0703f"; c.fillText("¿Adónde vamos?", 940, 838);
      // el álbum
      this.libro(c, 1135, 958, 1 + Math.sin(t * 2) * 0.02, album.total());
      this.zonas.push({ tipo: "album", x0: 990, y0: 870, x1: 1285, y1: 1050 });
    }

    _mapaClasico(c, { album, t, destinos, nuevo }) {
      this._papel(c, "#f7ecd2", "#efdfbd");
      this.zonas = [];
      c.fillStyle = "#7a4a1e"; c.textAlign = "center"; c.font = `bold 64px ${TITULO}`;
      c.fillText("Where shall we go?", 1100, 110);
      c.font = `30px ${LETRA}`; c.fillStyle = "#a0703f";
      c.fillText("¿Adónde vamos?", 1100, 155);
      const sitios = [[700, 470, -3], [1230, 330, 2], [1580, 640, -2]];
      // camino de puntos
      c.strokeStyle = "#c9a26e"; c.lineWidth = 10; c.setLineDash([2, 26]); c.lineCap = "round";
      c.beginPath(); c.moveTo(1000, 900); c.bezierCurveTo(820, 800, 640, 760, 700, 600); c.bezierCurveTo(820, 440, 1030, 470, 1230, 420); c.bezierCurveTo(1450, 380, 1500, 560, 1580, 700); c.stroke();
      c.setLineDash([]);
      destinos.forEach((d, i) => {
        const [x, y, g] = sitios[i], w = 480, h = 300;
        const pulso = nuevo === d.id ? 1 + Math.sin(t * 4) * 0.03 : 1 + Math.sin(t * 1.2 + i) * 0.008;
        c.save(); c.translate(x, y); c.rotate((g * Math.PI) / 180); c.scale(pulso, pulso);
        c.fillStyle = "rgba(70,45,25,0.22)"; c.fillRect(-w / 2 + 10, -h / 2 + 12, w, h + 100);
        c.fillStyle = "#ffffff"; c.fillRect(-w / 2, -h / 2, w, h + 100);
        c.drawImage(this.fondo(d.fondo), -w / 2 + 16, -h / 2 + 16, w - 32, h - 32);
        c.fillStyle = d.color; c.fillRect(-w / 2, h / 2 - 6, w, 8);
        c.fillStyle = "#4a3426"; c.font = `bold 44px ${TITULO}`; c.textAlign = "center";
        c.fillText(d.nombre, 0, h / 2 + 48);
        // las fotos hechas: seis puntos
        const hechas = album.hechas(d.id).length;
        for (let k = 0; k < 6; k++) {
          c.fillStyle = k < hechas ? "#f2b33a" : "#e6dccb";
          c.beginPath(); c.arc(-75 + k * 30, h / 2 + 80, 10, 0, TAU); c.fill();
        }
        if (album.completa(d.id)) this.pegatina(c, "medalla", w / 2 - 30, -h / 2 + 20, 1.1, 0.2, d.color);
        c.restore();
        this.zonas.push({ tipo: "destino", id: d.id, x0: x - w / 2, y0: y - h / 2, x1: x + w / 2, y1: y + h / 2 + 100 });
      });
      // el álbum (abajo a la derecha)
      this.libro(c, 1080, 880, 1 + Math.sin(t * 2) * 0.02, album.total());
      this.zonas.push({ tipo: "album", x0: 960, y0: 780, x1: 1210, y1: 990 });
    }

    // Un libro-álbum pequeño (botón del mapa y destino de las fotos): la tapa ilustrada si está.
    libro(c, x, y, k = 1, n = 0) {
      if (this.hay("ilustrado/ui/album-tapa")) {
        c.save(); c.translate(x, y); c.scale(k, k); c.rotate(-0.06);
        c.fillStyle = "rgba(70,45,25,0.25)"; c.beginPath(); c.roundRect(-136, -84, 290, 190, 20); c.fill();
        this.pintor.dibujar(c, "ilustrado/ui/album-tapa", 0, 0, { escala: 0.55 });
        c.fillStyle = "#4a3426"; c.textAlign = "center"; c.textBaseline = "alphabetic";
        c.font = `bold 32px ${TITULO}`; c.fillText("ALBUM", 6, 20);
        c.font = `26px ${LETRA}`; c.fillText("📷 " + n, 6, 52);
        c.restore();
        return;
      }
      c.save(); c.translate(x, y); c.scale(k, k); c.rotate(-0.08);
      c.fillStyle = "rgba(70,45,25,0.25)"; c.beginPath(); c.roundRect(-96, -66, 200, 150, 16); c.fill();
      c.fillStyle = "#e85d4a"; c.strokeStyle = "#7a2a22"; c.lineWidth = 6;
      c.beginPath(); c.roundRect(-104, -78, 200, 150, 16); c.fill(); c.stroke();
      c.fillStyle = "#c94a3a"; c.fillRect(-104, -78, 26, 150);
      c.fillStyle = "#fffaf0"; c.beginPath(); c.roundRect(-58, -52, 128, 96, 8); c.fill();
      c.fillStyle = "#4a3426"; c.font = `bold 30px ${TITULO}`; c.textAlign = "center"; c.fillText("ALBUM", 6, 4);
      c.font = `26px ${LETRA}`; c.fillText("📷 " + n, 6, 36);
      c.restore();
    }

    // ================================================================ álbum

    album(c, op) {
      if (this.hay("ilustrado/ui/album-pagina")) { this._albumIlustrado(c, op); return; }
      this._albumClasico(c, op);
    }

    // Las pestañas de los destinos (comunes a los dos estilos).
    _pestanas(c, destinos, destino) {
      destinos.forEach((x, i) => {
        const px = 360 + i * 300, sel = x.id === destino;
        c.fillStyle = sel ? x.color : "#e8d9bd"; c.strokeStyle = "#7a4a1e"; c.lineWidth = 4;
        c.beginPath(); c.roundRect(px, sel ? 22 : 36, 270, 90, 20); c.fill(); c.stroke();
        c.fillStyle = "#4a3426"; c.font = `bold 34px ${TITULO}`; c.textAlign = "center";
        c.fillText(x.nombre, px + 135, sel ? 80 : 92);
        this.zonas.push({ tipo: "pestaña", id: x.id, x0: px, y0: 20, x1: px + 270, y1: 120 });
      });
    }

    // El álbum ilustrado: la doble página pintada y, encima, las fotos (capturas de la escena real)
    // en marcos ilustrados (uno por destino), las pegatinas y el título.
    _albumIlustrado(c, { album, destino, destinos, t, tocada, giro }) {
      this._papel(c, "#c99a6b", "#bf8f60");
      this.zonas = [];
      const d = destinos.find((x) => x.id === destino);
      this._pestanas(c, destinos, destino);
      const u = giro == null ? 1 : facil(giro);
      c.save();
      c.translate(960, 575); c.scale(0.92 + 0.08 * u, 1); c.globalAlpha = 0.4 + 0.6 * u;
      c.fillStyle = "rgba(60,40,20,0.3)"; c.beginPath(); c.roundRect(-870, -370, 1750, 780, 40); c.fill();
      this.pintor.dibujar(c, "ilustrado/ui/album-pagina", 0, 0);
      c.restore();
      if (!d) return;
      c.fillStyle = "#7a4a1e"; c.font = `bold 52px ${TITULO}`; c.textAlign = "center";
      c.fillText(d.nombre, 545, 262);
      const sello = Render.SELLO[d.id];
      if (sello) this.pegatina(c, sello, 815, 238, 0.7, 0.12);
      const MARGEN = [[190, 615], [900, 615], [1020, 615], [1790, 615], [190, 905], [900, 905], [1020, 905], [1790, 905]];
      let m = 0;
      for (const s of album.pegatinas(d.id)) {
        const [sx, sy] = s.tipo === "medalla" ? [1700, 262] : MARGEN[m++ % MARGEN.length];
        this.pegatina(c, s.tipo, sx, sy, s.tipo === "medalla" ? 1.3 : 0.7, (s.giro * Math.PI) / 180, d.color);
      }
      const huecos = [[345, 440], [735, 440], [540, 752], [1185, 440], [1575, 440], [1380, 752]], E_ = 0.86;
      d.objetivos.forEach((palabra, i) => {
        const [x, y] = huecos[i], f = album.foto(d.id, palabra);
        const tq = tocada && tocada.palabra === palabra ? tocada.u : 0;
        this.polaroid(c, x, y, { url: f && f.url, palabra, giro: ((f ? f.giro : 0) * Math.PI) / 180 + Math.sin(tq * 20) * 0.06 * tq, escala: (E_ + tq * 0.08) * u, vacia: !f, t, marco: Render.MARCO[d.id] });
        this.zonas.push({ tipo: "foto", palabra, destino: d.id, hecha: !!f, x0: x - 150 * E_, y0: y - 175 * E_, x1: x + 150 * E_, y1: y + 175 * E_ });
      });
    }

    _albumClasico(c, { album, destino, destinos, t, tocada, giro }) {
      this._papel(c, "#c99a6b", "#bf8f60");
      this.zonas = [];
      const d = destinos.find((x) => x.id === destino);
      this._pestanas(c, destinos, destino);
      // el libro abierto (gira al pasar de página)
      const u = giro == null ? 1 : facil(giro);
      c.save();
      c.translate(960, 575); c.scale(0.92 + 0.08 * u, 1);
      c.globalAlpha = 0.4 + 0.6 * u;
      c.fillStyle = "rgba(60,40,20,0.3)"; c.beginPath(); c.roundRect(-830, -440 + 14, 1680, 880, 30); c.fill();
      c.fillStyle = "#7a3a2a"; c.beginPath(); c.roundRect(-850, -450, 1700, 880, 30); c.fill();
      for (const lado of [-1, 1]) {
        c.fillStyle = "#fffaf0"; c.beginPath(); c.roundRect(lado < 0 ? -820 : 10, -420, 810, 820, 18); c.fill();
      }
      const g = c.createLinearGradient(-60, 0, 60, 0); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(0.5, "rgba(80,50,30,0.25)"); g.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = g; c.fillRect(-60, -420, 120, 820);
      c.restore();
      if (!d) return;
      // título y pegatinas
      c.fillStyle = "#7a4a1e"; c.font = `bold 52px ${TITULO}`; c.textAlign = "center";
      c.fillText(d.nombre, 545, 245);
      const MARGEN = [[200, 250], [890, 250], [200, 960], [890, 960], [1030, 960], [1760, 960], [1030, 250], [1180, 240]];
      let m = 0;
      for (const s of album.pegatinas(d.id)) {
        const [sx, sy] = s.tipo === "medalla" ? [1610, 250] : MARGEN[m++ % MARGEN.length];
        this.pegatina(c, s.tipo, sx, sy, s.tipo === "medalla" ? 1.5 : 0.8, (s.giro * Math.PI) / 180, d.color);
      }
      // seis huecos (tres por página)
      const huecos = [[330, 455], [760, 455], [545, 790], [1180, 455], [1610, 455], [1395, 790]];
      d.objetivos.forEach((palabra, i) => {
        const [x, y] = huecos[i], f = album.foto(d.id, palabra);
        const tq = tocada && tocada.palabra === palabra ? tocada.u : 0;
        this.polaroid(c, x, y, { url: f && f.url, palabra, giro: ((f ? f.giro : 0) * Math.PI) / 180 + Math.sin(tq * 20) * 0.06 * tq, escala: (0.92 + tq * 0.08) * u, vacia: !f, t });
        this.zonas.push({ tipo: "foto", palabra, destino: d.id, hecha: !!f, x0: x - 150, y0: y - 175, x1: x + 150, y1: y + 175 });
      });
    }

    // Una foto instantánea (el marco blanco, la imagen y la palabra). vacia: el hueco por rellenar.
    polaroid(c, x, y, { url = null, imagen = null, palabra, giro = 0, escala = 1, vacia = false, revela = 1, t = 0, marco = null }) {
      const W = 290, H = 340, L = 250;
      if (marco && !this.hay(marco)) marco = null;
      c.save(); c.translate(x, y); c.rotate(giro); c.scale(escala, escala);
      if (vacia) {
        c.strokeStyle = "#d8c6a6"; c.lineWidth = 5; c.setLineDash([16, 12]);
        c.beginPath(); c.roundRect(-W / 2, -H / 2, W, H, 14); c.stroke(); c.setLineDash([]);
        if (E.OBJETOS[palabra]) {
          const dims = this._dimsEntera(palabra, !!marco), k = Math.min(170 / dims.ancho, 170 / dims.alto);
          c.save(); c.globalAlpha = 0.13; c.translate(0, -H / 2 + 20 + L / 2 + (dims.alto * k) / 2); c.scale(k, k);
          this._entera(c, palabra, dims);
          c.restore();
        }
        c.fillStyle = "#c9b48e"; c.font = `bold 60px ${LETRA}`; c.textAlign = "center"; c.fillText("?", 0, 140);
        c.restore();
        return;
      }
      c.fillStyle = "rgba(50,30,15,0.28)"; c.fillRect(-W / 2 + 8, -H / 2 + 10, W, H);
      c.fillStyle = "#ffffff"; c.fillRect(-W / 2, -H / 2, W, H);
      const img = imagen || this.imagenFoto(url);
      if (img) c.drawImage(img, -L / 2, -H / 2 + 20, L, L);
      else { c.fillStyle = "#e8e2d6"; c.fillRect(-L / 2, -H / 2 + 20, L, L); }
      if (revela < 1) { c.fillStyle = `rgba(250,248,240,${1 - revela})`; c.fillRect(-L / 2, -H / 2 + 20, L, L); }
      c.strokeStyle = "rgba(0,0,0,0.08)"; c.lineWidth = 2; c.strokeRect(-L / 2, -H / 2 + 20, L, L);
      if (marco) this.nueve(c, marco, -W / 2 - 6, -H / 2 - 6, W + 12, H + 12);
      c.fillStyle = "#4a3426"; c.font = `bold 40px ${LETRA}`; c.textAlign = "center";
      if (palabra) c.fillText(V.PALABRAS[palabra].en, 0, H / 2 - 22);
      // una cinta adhesiva arriba
      c.fillStyle = "rgba(255,236,170,0.75)"; c.save(); c.translate(0, -H / 2); c.rotate(-0.06); c.fillRect(-50, -16, 100, 32); c.restore();
      c.restore();
    }

    // Un marco ilustrado estirado a (x, y, w, h) por nueve trozos: las esquinas no se deforman.
    nueve(c, id, x, y, w, h) {
      const m = raiz.CSIlustrado.dato(id), img = this.sprites.imagen(id + ".png");
      if (!m || !img || !m.nueve) return false;
      const [l, a, r, b] = m.nueve, e = m.escala || 1, W = img.width, H = img.height;
      const L = l / e, A_ = a / e, R = r / e, B = b / e;
      const xs = [[0, l, x, L], [l, W - l - r, x + L, w - L - R], [W - r, r, x + w - R, R]];
      const ys = [[0, a, y, A_], [a, H - a - b, y + A_, h - A_ - B], [H - b, b, y + h - B, B]];
      for (const [sx, sw, dx, dw] of xs) for (const [sy, sh, dy, dh] of ys) {
        if (sw > 0 && sh > 0 && dw > 0 && dh > 0) c.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
      }
      return true;
    }

    // Pegatinas: la estrella y la medalla ilustradas si están; las demás, dibujadas (corazón, sol,
    // flor, arcoíris, huella) y las de los destinos (cocina, granja, safari) si están.
    pegatina(c, tipo, x, y, k = 1, giro = 0, color = "#f2b33a") {
      const id = "ilustrado/ui/pegatina-" + tipo;
      if (this.hay(id)) { this.pintor.dibujar(c, id, x, y, { rot: giro, escala: k * 0.78 }); return; }
      c.save(); c.translate(x, y); c.rotate(giro); c.scale(k, k);
      c.lineJoin = "round";
      const borde = () => { c.lineWidth = 10; c.strokeStyle = "#ffffff"; c.stroke(); c.lineWidth = 3; c.strokeStyle = "rgba(74,52,38,0.6)"; c.stroke(); };
      c.beginPath();
      switch (tipo) {
        case "estrella": for (let i = 0; i < 10; i++) { const r = i % 2 ? 18 : 40, a = (i / 10) * TAU - Math.PI / 2; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); borde(); c.fillStyle = "#ffd34d"; c.fill(); break;
        case "corazon": c.moveTo(0, 30); c.bezierCurveTo(-50, -4, -26, -42, 0, -18); c.bezierCurveTo(26, -42, 50, -4, 0, 30); borde(); c.fillStyle = "#ff7a9a"; c.fill(); break;
        case "sol": c.arc(0, 0, 26, 0, TAU); borde(); c.fillStyle = "#ffcf3a"; c.fill(); c.fillStyle = "#f29b1d"; for (let i = 0; i < 8; i++) { c.save(); c.rotate((i / 8) * TAU); c.fillRect(-4, -42, 8, 12); c.restore(); } break;
        case "flor": for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; c.moveTo(Math.cos(a) * 20 + 16, Math.sin(a) * 20); c.arc(Math.cos(a) * 20, Math.sin(a) * 20, 16, 0, TAU); } borde(); c.fillStyle = "#c38bff"; c.fill(); c.fillStyle = "#ffd34d"; c.beginPath(); c.arc(0, 0, 12, 0, TAU); c.fill(); break;
        case "arcoiris": ["#e84a3f", "#f29b1d", "#ffd34d", "#5cb94a", "#3f8ee8"].forEach((col, i) => { c.beginPath(); c.lineWidth = 9; c.strokeStyle = col; c.arc(0, 18, 44 - i * 8, Math.PI, 0); c.stroke(); }); break;
        case "huella": c.ellipse(0, 10, 22, 18, 0, 0, TAU); for (const [dx, dy] of [[-24, -18], [-8, -30], [10, -30], [26, -18]]) { c.moveTo(dx + 9, dy); c.arc(dx, dy, 9, 0, TAU); } borde(); c.fillStyle = "#8a5a3a"; c.fill(); break;
        case "medalla":
          c.fillStyle = "#e85d4a"; c.beginPath(); c.moveTo(-26, 0); c.lineTo(-36, 70); c.lineTo(-14, 58); c.lineTo(-4, 76); c.lineTo(0, 10); c.fill();
          c.fillStyle = "#3f8ee8"; c.beginPath(); c.moveTo(26, 0); c.lineTo(36, 70); c.lineTo(14, 58); c.lineTo(4, 76); c.lineTo(0, 10); c.fill();
          c.beginPath(); c.arc(0, 0, 40, 0, TAU); borde(); c.fillStyle = "#ffd34d"; c.fill();
          c.beginPath(); c.arc(0, 0, 28, 0, TAU); c.fillStyle = color; c.fill();
          c.fillStyle = "#ffffff"; c.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 8 : 18, a = (i / 10) * TAU - Math.PI / 2; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill();
          break;
        default:
      }
      c.restore();
    }

    // ================================================================ portada

    portada(c, t) {
      const img = this.pantalla("pantallas/portada");
      if (img) { this._portadaIlustrada(c, img, t); return; }
      this._portadaClasica(c, t);
    }

    // La portada ilustrada: la habitación pintada; el título, la cámara y el botón los pone el juego.
    _portadaIlustrada(c, img, t) {
      c.drawImage(img, 0, 0, 1920, 1080);
      const X = 930;
      if (this.hay("ilustrado/ui/pegatina-camara")) this.pintor.dibujar(c, "ilustrado/ui/pegatina-camara", X, 190 + Math.sin(t * 2) * 8, { escala: 1.5, rot: Math.sin(t * 1.3) * 0.04 });
      c.textAlign = "center"; c.lineJoin = "round";
      c.font = `bold 120px ${TITULO}`; c.lineWidth = 18; c.strokeStyle = "#ffffff";
      c.strokeText("Circle & Snap", X, 400); c.fillStyle = "#e8573f"; c.fillText("Circle & Snap", X, 400);
      c.font = `bold 54px ${LETRA}`; c.lineWidth = 10; c.strokeText("My Little Photo Album", X, 485); c.fillStyle = "#7a4a1e"; c.fillText("My Little Photo Album", X, 485);
      this._botonJugar(c, X, 830, t);
      this.zonas = [{ tipo: "jugar", x0: 0, y0: 0, x1: 1920, y1: 1080 }];
    }

    _botonJugar(c, x, y, t) {
      const k = 1 + Math.sin(t * 3) * 0.05;
      c.save(); c.translate(x, y); c.scale(k, k);
      c.fillStyle = "rgba(60,40,20,0.25)"; c.beginPath(); c.arc(6, 10, 78, 0, TAU); c.fill();
      c.fillStyle = "#5cb94a"; c.strokeStyle = "#2f6b2a"; c.lineWidth = 8; c.beginPath(); c.arc(0, 0, 78, 0, TAU); c.fill(); c.stroke();
      c.fillStyle = "#ffffff"; c.beginPath(); c.moveTo(-22, -36); c.lineTo(38, 0); c.lineTo(-22, 36); c.closePath(); c.fill();
      c.restore();
    }

    _portadaClasica(c, t) {
      this._papel(c, "#ffe9c2", "#ffdca6");
      // rayos suaves
      c.save(); c.translate(1150, 470); c.rotate(t * 0.05);
      for (let i = 0; i < 16; i++) { c.rotate(TAU / 16); c.fillStyle = i % 2 ? "rgba(255,255,255,0.35)" : "rgba(255,210,140,0.35)"; c.beginPath(); c.moveTo(0, 0); c.lineTo(-90, -1200); c.lineTo(90, -1200); c.fill(); }
      c.restore();
      // la cámara
      c.save(); c.translate(1150, 360 + Math.sin(t * 2) * 8); c.rotate(Math.sin(t * 1.3) * 0.03);
      c.fillStyle = "rgba(60,40,20,0.25)"; c.beginPath(); c.roundRect(-190, -100, 400, 250, 40); c.fill();
      c.fillStyle = "#3f8ee8"; c.strokeStyle = "#1f4f8a"; c.lineWidth = 8;
      c.beginPath(); c.roundRect(-200, -120, 400, 250, 40); c.fill(); c.stroke();
      c.fillStyle = "#ffcf3a"; c.beginPath(); c.roundRect(-150, -160, 110, 50, 14); c.fill(); c.stroke();
      c.fillStyle = "#e8463c"; c.beginPath(); c.arc(140, -130, 22, 0, TAU); c.fill(); c.stroke();
      c.fillStyle = "#ffffff"; c.beginPath(); c.arc(0, 10, 96, 0, TAU); c.fill(); c.stroke();
      c.fillStyle = "#2f3a4a"; c.beginPath(); c.arc(0, 10, 66, 0, TAU); c.fill();
      c.fillStyle = "#6fb8ff"; c.beginPath(); c.arc(0, 10, 40, 0, TAU); c.fill();
      c.fillStyle = "#ffffff"; c.beginPath(); c.arc(-16, -8, 13, 0, TAU); c.fill();
      c.restore();
      c.textAlign = "center";
      c.font = `bold 120px ${TITULO}`; c.lineWidth = 18; c.strokeStyle = "#ffffff"; c.lineJoin = "round";
      c.strokeText("Circle & Snap", 1150, 690); c.fillStyle = "#e8573f"; c.fillText("Circle & Snap", 1150, 690);
      c.font = `bold 54px ${LETRA}`; c.fillStyle = "#7a4a1e"; c.fillText("My Little Photo Album", 1150, 770);
      this._botonJugar(c, 1150, 900, t);
      this.zonas = [{ tipo: "jugar", x0: 0, y0: 0, x1: 1920, y1: 1080 }];
    }

    _papel(c, base, puntos) {
      c.fillStyle = base; c.fillRect(0, 0, 1920, 1080);
      c.fillStyle = puntos;
      for (let i = 0; i < 160; i++) { c.beginPath(); c.arc((i * 787) % 1920, (i * 383) % 1080, 3 + (i % 4), 0, TAU); c.fill(); }
    }

    // Transición entre pantallas: un círculo de papel que se cierra y se abre (u: 0 → 1 → 0).
    transicion(c, u) {
      if (u <= 0) return;
      const r = Math.hypot(960, 540) * (1 - facil(u));
      c.save();
      c.fillStyle = "#fff3dc";
      c.beginPath(); c.rect(0, 0, 1920, 1080); c.arc(960, 540, Math.max(0, r), 0, TAU, true); c.fill("evenodd");
      c.restore();
    }

    zonaEn(p) { return this.zonas.slice().reverse().find((z) => p.x >= z.x0 && p.x <= z.x1 && p.y >= z.y0 && p.y <= z.y1) || null; }
  }

  // El mapa ilustrado (pantallas/mapa, 1672 × 941 → 1920 × 1080): la zona de toque de cada destino
  // sobre su dibujo (casa, granero y molino, acacia y charca) y dónde va su cartel.
  Render.MAPA = {
    kitchen: { zona: [10, 150, 540, 600], etiqueta: [610, 655] },
    farm: { zona: [680, 30, 1300, 515], etiqueta: [990, 568] },
    safari: { zona: [1320, 140, 1890, 580], etiqueta: [1600, 628] },
  };
  Render.MARCO = { kitchen: "ilustrado/ui/marco-amarillo", farm: "ilustrado/ui/marco-turquesa", safari: "ilustrado/ui/marco-estrellas" };
  Render.SELLO = { kitchen: "cocina", farm: "granja", safari: "safari" };
  Render.LETRA = LETRA;
  Render.TITULO = TITULO;
  Render.facil = facil;
  raiz.CSRender = Render;
})(typeof self !== "undefined" ? self : this);
