// Tiny Chefs: la escena (Canvas 2D). Dibuja la cocina vista desde arriba, en 2.5D: el fondo
// fijo (suelo, paredes, despensa, muebles, comedor) se pinta una vez en una caché y cada
// fotograma se dibuja encima lo que cambia (alimentos, fuegos, vapor, comensales, partículas,
// lo que se arrastra y los destinos resaltados).
//
// El escenario mide siempre 1920 × 1080 (C.zonas); el lienzo se escala para llenar la pantalla.
// La escena también da la geometría (dónde está cada casilla, utensilio y mesa) a la entrada.
//
// Aquí: geometría, efectos, el bucle de cada fotograma, arrastres, destinos y partículas. El resto
// de métodos van en escena-fondo.js, escena-cocina.js y escena-comedor.js (mismo objeto).
(function (raiz) {
  "use strict";
  const D = raiz.TCDibujo, R = raiz.TCRecetas;
  const { rr, circulo, elipse, sombra, TAU, hash } = D;

  const COLOR_UTENSILIO = { cuchillo: "#86cc62", batidor: "#f7d15c", espatula: "#f6a463", cuchara: "#6fcfc4", molinillo: "#b590e0", esponja: "#79bff0" };
  // El bocadillo del pedido: encima de su mesa y sin pisar la de arriba (las mesas van cada 236 px).
  const BOCADILLO = { dy: 118, w1: 132, w2: 236, h: 96 };
  const ICONO = { tabla: "cuchillo", bol: "batidor", sarten: "fuego", olla: "gota", horno: "fuego", parrilla: "fuego", fregadero: "gota",
    tostadora: "fuego", freidora: "fuego", batidora: "batidor", amasar: "rodillo", brasa: "fuego" };

  class Escena {
    // capaFondo: un lienzo debajo de `canvas` para el fondo fijo (se pinta solo cuando cambia, y
    // así no hay que copiarlo en cada fotograma: en 4K es lo que más cuesta). Sin ella, se copia.
    constructor(canvas, { cocina, comensales, partida, C, capaFondo = null }) {
      this.canvas = canvas;
      this.capaFondo = capaFondo;
      this.ctx = canvas.getContext("2d");
      Object.assign(this, { cocina, comensales, partida, C });
      this.Z = C.zonas;
      this.particulas = [];           // (sin el módulo común de efectos: las partículas de siempre)
      // Efectos (fuego, humo, vapor, chispas, purpurina…): el módulo común public/lib/efectos.js,
      // con las nubes, el destello y el corazón renderizados de Tiny Chefs como texturas.
      const ME = raiz.MesaEfectos;
      this.ef = ME ? new ME({ max: 900, imagen: (tex, color) => this._texturaEfecto(tex, color) }) : null;
      this.textos = [];
      this.anim = {};                 // est → {golpe, saltear, voltear, no}
      this.arrastres = [];            // [{ag, x, y, destino, valido}] (lo pone la entrada)
      this.utensiliosEnUso = new Map(); // u → {x, y} (arrastrados con el dedo; los pone la entrada)
      this.utensiliosFisicos = new Map(); // u → {x, y} (piezas físicas; los pone utensilios-mesa.js)
      this.destinos = new Set();      // claves de destinos válidos para lo que se arrastra
      this.seleccionado = null;       // utensilio elegido (para piezas físicas sin identificar)
      this.mesaNo = new Map();        // mesa → t del último plato rechazado
      this.t = 0;
      this.claveFondo = "";
    }

    // Las zonas con los huecos que tiene ahora cada estación (más huecos con muchos jugadores).

    // (y las estaciones del local del nivel: cada local pone las suyas en las casillas de la cocina)
    ajustarHuecos() {
      const L = raiz.TCLocales, local = L ? L.de(this.partida && this.partida.nivel) : "restaurante";
      const clave = local + ":" + Object.entries(this.cocina.huecos).map(([id, h]) => id + h.length).join();
      if (clave === this._claveHuecos) return;
      this._claveHuecos = clave;
      const base = L ? L.zonas(this.C, local) : this.C.zonas, est = {};
      for (const [id, z] of Object.entries(base.estaciones)) {
        const n = (this.cocina.huecos[id] || []).length;
        est[id] = z.variantes && z.variantes[n] ? { ...z, huecos: z.variantes[n] } : z;
      }
      this.Z = { ...base, estaciones: est };
      this.claveFondo = "";
    }

    // calidad (0,5..1): la resolución interna del lienzo; la baja juego.js si no llega a 60 fps
    redimensionar(escala = this.escala, calidad = this.calidad || 1) {
      this.escala = escala; this.calidad = calidad;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.k = Math.max(0.5, escala * dpr * calidad);
      const W = Math.round(this.Z.ancho * this.k), H = Math.round(this.Z.alto * this.k);
      if (this.canvas.width !== W || this.canvas.height !== H) { this.canvas.width = W; this.canvas.height = H; }
      this.claveFondo = "";
    }

    // ---------------------------------------------------------------- geometría

    celdaDespensa(i) {
      const d = this.Z.despensa, pad = 14, cab = 0;
      const w = (d.w - pad * 3) / d.columnas, h = (d.h - pad * (d.filas + 1) - cab) / d.filas;
      const c = i % d.columnas, f = Math.floor(i / d.columnas);
      return { x: d.x + pad + c * (w + pad), y: d.y + cab + pad + f * (h + pad), w, h };
    }
    // Los ingredientes del nivel, en el orden de la despensa (caben 12: 2 × 6).
    despensa() {
      const d = this.Z.despensa;
      return R.despensa().filter((i) => this.cocina.ingredientes.has(i)).slice(0, d.columnas * d.filas);
    }

    rectUtensilio(u) {
      const z = this.Z.utensilios, n = z.orden.length, gap = 12, w = (z.w - 24 - gap * (n - 1)) / n;
      const i = z.orden.indexOf(u);
      return { x: z.x + 12 + i * (w + gap), y: z.y + 14, w, h: z.h - 28 };
    }

    rectMesa(i) { const [x, y] = this.Z.mesas[i]; return { x: x - 185, y: y - 170, w: 370, h: 236 }; }

    dentro(r, x, y, margen = 0) { return x >= r.x - margen && x <= r.x + r.w + margen && y >= r.y - margen && y <= r.y + r.h + margen; }

    _huecoCercano(est, x, y) {
      const hs = this.Z.estaciones[est].huecos;
      let mejor = 0, d = Infinity;
      hs.forEach(([hx, hy], i) => { const e = Math.hypot(hx - x, hy - y); if (e < d) { d = e; mejor = i; } });
      return mejor;
    }

    // ¿Dónde se soltaría algo en (x, y)? {tipo: "estacion", est, i} | {tipo: "mesa", mesa} | null

    destinoEn(x, y) {
      const Z = this.Z;
      for (let i = 0; i < this.comensales.mesas.length; i++) if (this.dentro(this.rectMesa(i), x, y)) return { tipo: "mesa", mesa: i };
      for (const [est, z] of Object.entries(Z.estaciones)) if (this.dentro(z, x, y, 10)) return { tipo: "estacion", est, i: this._huecoCercano(est, x, y) };
      if (this.dentro(Z.utensilios, x, y) || this.dentro(Z.despensa, x, y)) return null;
      return null;
    }

    // ¿Qué hay en (x, y) para empezar un gesto? {tipo: "utensilio", u} | {tipo: "despensa", ing} |
    // {tipo: "estacion", est, i, origen} (origen: lo que se puede coger ahí, si hay algo)

    origenEn(x, y) {
      const Z = this.Z;
      for (const u of Z.utensilios.orden) if (this.dentro(this.rectUtensilio(u), x, y)) return { tipo: "utensilio", u };
      if (this.dentro(Z.despensa, x, y, 8)) {
        const ings = this.despensa();
        for (let i = 0; i < ings.length; i++) if (this.dentro(this.celdaDespensa(i), x, y, 6)) return { tipo: "despensa", ing: ings[i] };
        return null;
      }
      // la pila de platos limpios es parte del emplatado (se ve junto al fregadero)
      for (const [est, z] of Object.entries(Z.estaciones)) {
        if (!this.dentro(z, x, y, 6)) continue;
        const i = this._huecoCercano(est, x, y);
        let origen = null;
        if (est === "emplatado") { if (this.cocina.item(est, i)) origen = { tipo: "plato", i }; }
        else if (est === "horno" && !this.cocina.item(est, i) && this.cocina.montaje.length) origen = { tipo: "montaje", est };
        else if (this.cocina.item(est, i)) origen = { tipo: "hueco", est, i };
        return { tipo: "estacion", est, i, origen };
      }
      return null;
    }

    asientos(i, n) {
      const [x, y] = this.Z.mesas[i];
      return n === 1 ? [[x - 124, y - 4, 1]] : [[x - 124, y - 4, 1], [x + 124, y - 4, -1]];
    }

    // ---------------------------------------------------------------- efectos (los llama efectos.js)

    golpe(est, tipo, i) { const a = (this.anim[est] = this.anim[est] || {}); a[tipo] = this.t; if (i !== undefined) a.i = i; }

    // Una partícula suelta ({tipo, x, y, color, tam…}): con el módulo común, su efecto parecido.
    particula(p) {
      if (this.ef) {
        const m = PARECIDO[p.tipo];
        if (m) { const [color, alfa] = colorYAlfa(p.color); this.ef.lanzar(m[0], p.x, p.y, { n: 1, color, alfa, escala: (p.tam || m[1]) / m[1], capa: p.capa }); }
        return;
      }
      if (this.particulas.length < 500) this.particulas.push({ vida: 1, edad: 0, vx: 0, vy: 0, g: 0, giro: 0, ...p });
    }
    // Un efecto del módulo común (si está): una ráfaga, o uno que sigue mientras se llame cada fotograma.
    efecto(nombre, x, y, op) { if (this.ef) this.ef.lanzar(nombre, x, y, op); }
    seguir(clave, nombre, x, y, op) { if (this.ef) this.ef.seguir(clave, nombre, x, y, op); }
    limpiarEfectos() { this.particulas = []; if (this.ef) this.ef.vaciar(); }
    _texturaEfecto(tex, color) {
      const S = raiz.TCSprites;
      if (!S) return null;
      if (tex.startsWith("humo")) return S.tenida(`effects/nube-${tex.slice(4)}.png`, color);
      if (tex === "destello") return S.tenida("effects/destello.png", color);
      if (tex === "corazon") return S.imagen("effects/corazon.png");
      return null;
    }

    trozos(x, y, color, n = 8) {
      if (this.ef) return this.efecto("trozos", x, y, { n, color });
      for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = 80 + Math.random() * 160; this.particula({ tipo: "trozo", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, g: 600, color, tam: 4 + Math.random() * 4, vida: 0.6 + Math.random() * 0.3, giro: Math.random() * 6 }); }
    }

    chispas(x, y, n = 10, color = "#fff4b0") {
      if (this.ef) return this.efecto("chispas", x, y, { n, color });
      for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = 60 + Math.random() * 150; this.particula({ tipo: "chispa", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, color, tam: 5 + Math.random() * 6, vida: 0.6 + Math.random() * 0.4 }); }
    }

    vapor(x, y, n = 1, color = "rgba(255,255,255,0.7)") {
      if (this.ef) { const [c, alfa] = colorYAlfa(color); return this.efecto("vapor", x, y, { n, color: c, alfa: alfa * 0.8, ancho: 40 }); }
      for (let i = 0; i < n; i++) this.particula({ tipo: "vapor", x: x + (Math.random() - 0.5) * 40, y, vx: (Math.random() - 0.5) * 20, vy: -40 - Math.random() * 30, color, tam: 10 + Math.random() * 10, vida: 1.4 + Math.random() * 0.6 });
    }

    gotas(x, y, n = 8) {
      if (this.ef) return this.efecto("gotas", x, y, { n });
      for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2, v = 120 + Math.random() * 140; this.particula({ tipo: "gota", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 700, color: "#8fd3ff", tam: 3 + Math.random() * 3, vida: 0.6 }); }
    }

    confeti(x, y, n = 40) {
      const cs = ["#ff6b6b", "#ffd166", "#6bd66b", "#5ab0ff", "#c38bff", "#ff9ed8"];
      if (this.ef) return this.efecto("confeti", x, y, { n, colores: cs, fuerza: 0.75 });
      for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4, v = 200 + Math.random() * 380; this.particula({ tipo: "confeti", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 520, color: cs[i % cs.length], tam: 6 + Math.random() * 6, vida: 1.6 + Math.random() * 0.8, giro: Math.random() * 10 }); }
    }

    corazones(x, y, n = 3) {
      if (this.ef) return this.efecto("corazones", x, y, { n });
      for (let i = 0; i < n; i++) this.particula({ tipo: "corazon", x: x + (Math.random() - 0.5) * 60, y, vx: (Math.random() - 0.5) * 30, vy: -60 - Math.random() * 40, color: "#ff6b8a", tam: 14 + Math.random() * 8, vida: 1.4 });
    }
    texto(x, y, texto, color = "#ffb020") { this.textos.push({ x, y, texto, color, edad: 0, vida: 1.6 }); }

    // ---------------------------------------------------------------- cada fotograma

    frame(t, dt) {
      this.t = t;
      if (this.ef) this.ef.actualizar(dt);
      this.ajustarHuecos();
      const ctx = this.ctx;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const fondo = this._fondo();
      if (this.capaFondo) ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      else ctx.drawImage(fondo, 0, 0);
      ctx.setTransform(this.k, 0, 0, this.k, 0, 0);

      this._destinos(ctx, false);
      this._dinamico(ctx, t, dt);
      this._comedor(ctx, t);
      this._utensilios(ctx, t);
      this._destinos(ctx, true);
      if (this.guia() && !this.arrastres.length && !this.recetario && this.partida.estado === "jugando") this._guia(ctx, t);
      this._particulas(ctx, dt);
      this._recetario(ctx, t);
      this._anuncio(ctx, t);
      this._arrastres(ctx, t);
      this._textos(ctx, dt);
    }

    // Lo que hay en cada estación, con su transformación a la vista.

    // ---------------------------------------------------------------- arrastres y destinos

    // Estaciones y mesas donde se puede soltar lo que se arrastra: un brillo verde que respira;
    // la que está debajo del dedo, más fuerte (y roja si ahí no vale).

    _destinos(ctx, encima) {
      if (!this.arrastres.length) return;
      const t = this.t;
      const marcar = (r, fuerte, mal) => {
        ctx.save();
        ctx.strokeStyle = mal ? "rgba(255,110,90,0.95)" : fuerte ? "rgba(140,255,110,1)" : `rgba(140,240,110,${0.55 + Math.sin(t * 6) * 0.25})`;
        ctx.lineWidth = fuerte || mal ? 8 : 5; ctx.shadowColor = mal ? "#ff7a6a" : "#9cff7a"; ctx.shadowBlur = fuerte ? 26 : 14;
        if (!fuerte && !mal) ctx.setLineDash([18, 10]);
        rr(ctx, r.x - 6, r.y - 6, r.w + 12, r.h + 12, 22); ctx.stroke();
        ctx.restore();
      };
      for (const clave of this.destinos) {
        const r = this._rectDestino(clave);
        if (!r) continue;
        const debajo = this.arrastres.some((a) => a.destino && this._clave(a.destino) === clave);
        if (debajo === encima) marcar(r, debajo, false);
      }
      if (encima) for (const a of this.arrastres) if (a.destino && !a.valido) { const r = this._rectDestino(this._clave(a.destino)); if (r) marcar(r, false, true); }
    }

    _clave(d) { return d.tipo === "mesa" ? "mesa:" + d.mesa : "est:" + d.est; }

    _rectDestino(clave) {
      const [tipo, id] = clave.split(":");
      if (tipo === "mesa") return this.rectMesa(+id);
      const z = this.Z.estaciones[id];
      return z ? { x: z.x, y: z.y, w: z.w, h: z.h } : null;
    }

    _arrastres(ctx, t) {
      for (const a of this.arrastres) {
        const ag = a.ag;
        ctx.save();
        sombra(ctx, a.x + 18, a.y + 50, 54, 14, 0.25);
        ctx.translate(0, -10);
        if (ag.clase === "plato") D.plato(ctx, ag.plato.contenido, a.x, a.y, 1.15, this.cocina.recetas);
        else if (ag.clase === "montaje") D.comida(ctx, { ing: "pizza", estado: "crudo", partes: ag.contenido.map((m) => m.ing) }, a.x, a.y, 1.1);
        else if (ag.clase === "utensilio") D.utensilio(ctx, ag.u, a.x, a.y, 1.3, -0.6 + Math.sin(t * 20) * (a.moviendo ? 0.15 : 0));
        else D.comida(ctx, ag.item, a.x, a.y, 1.15);
        ctx.restore();
      }
      // utensilios en uso (arrastrados hasta una estación)
      for (const [u, p] of this.utensiliosFisicos) {
        if (this.arrastres.some((a) => a.ag.clase === "utensilio" && a.ag.u === u)) continue;
        D.utensilio(ctx, u, p.x, p.y, 1.3);
      }
    }

    // ---------------------------------------------------------------- partículas y textos

    _particulas(ctx, dt) {
      if (this.ef) { this.ef.dibujar(ctx); return; }
      const vivas = [];
      for (const p of this.particulas) {
        p.edad += dt;
        if (p.edad >= p.vida) continue;
        vivas.push(p);
        p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        const f = 1 - p.edad / p.vida;
        ctx.save(); ctx.globalAlpha = Math.min(1, f * 1.5); ctx.fillStyle = p.color;
        if (this._particulaSprite(ctx, p, f)) { ctx.restore(); continue; }
        if (p.tipo === "vapor" || p.tipo === "humo") { const r = p.tam * (1 + (1 - f) * 1.5); ctx.globalAlpha = f * 0.8; circulo(ctx, p.x, p.y, r); ctx.fill(); }
        else if (p.tipo === "chispa") { ctx.translate(p.x, p.y); ctx.rotate(p.edad * 4); const r = p.tam * f; ctx.beginPath(); for (let i = 0; i < 8; i++) { const rr2 = i % 2 ? r * 0.35 : r; ctx.lineTo(Math.cos((i * Math.PI) / 4) * rr2, Math.sin((i * Math.PI) / 4) * rr2); } ctx.fill(); }
        else if (p.tipo === "confeti" || p.tipo === "trozo") { ctx.translate(p.x, p.y); ctx.rotate(p.giro * p.edad * 3); ctx.fillRect(-p.tam / 2, -p.tam / 3, p.tam, p.tam * 0.66); }
        else if (p.tipo === "corazon") { ctx.translate(p.x, p.y); const s = p.tam / 20; ctx.scale(s, s); ctx.beginPath(); ctx.moveTo(0, 6); ctx.bezierCurveTo(-14, -4, -8, -16, 0, -8); ctx.bezierCurveTo(8, -16, 14, -4, 0, 6); ctx.fill(); }
        else { circulo(ctx, p.x, p.y, p.tam); ctx.fill(); }
        ctx.restore();
      }
      this.particulas = vivas;
    }

    // Con sprites: el vapor y el humo son nubecitas (teñidas de su color), las chispas destellos y
    // los corazones, corazones. La animación (tamaño, giro, opacidad) es la misma que la del dibujo.
    _particulaSprite(ctx, p, f) {
      const S = raiz.TCSprites;
      if (!S || !S.imagen("effects/nube-1.png")) return false;
      if (p.tipo === "vapor" || p.tipo === "humo") {
        if (!p.variante) p.variante = 1 + Math.floor(Math.random() * 3);
        const img = S.tenida(`effects/nube-${p.variante}.png`, p.color);
        if (!img) return false;
        const r = p.tam * (1 + (1 - f) * 1.5) * 1.5;
        ctx.globalAlpha = f * (p.tipo === "vapor" ? 0.45 : 0.6);
        ctx.drawImage(img, p.x - r, p.y - r, r * 2, r * 2);
        return true;
      }
      if (p.tipo === "chispa") {
        const img = S.tenida("effects/destello.png", p.color);
        if (!img) return false;
        const r = p.tam * f * 1.6;
        ctx.translate(p.x, p.y); ctx.rotate(p.edad * 4);
        ctx.drawImage(img, -r, -r, r * 2, r * 2);
        return true;
      }
      if (p.tipo === "corazon") {
        const img = S.imagen("effects/corazon.png");
        if (!img) return false;
        const r = p.tam * 0.75;
        ctx.drawImage(img, p.x - r, p.y - r, r * 2, r * 2);
        return true;
      }
      return false;
    }

    _textos(ctx, dt) {
      this.textos = this.textos.filter((x) => (x.edad += dt) < x.vida);
      for (const x of this.textos) {
        const f = x.edad / x.vida;
        ctx.save();
        ctx.globalAlpha = Math.min(1, (1 - f) * 2);
        ctx.font = "900 44px 'Trebuchet MS', 'Segoe UI', sans-serif"; ctx.textAlign = "center";
        ctx.lineWidth = 8; ctx.strokeStyle = "#fff"; ctx.fillStyle = x.color;
        const y = x.y - f * 70, s = 1 + Math.max(0, 0.3 - x.edad) * 2;
        ctx.translate(x.x, y); ctx.scale(s, s);
        ctx.strokeText(x.texto, 0, 0); ctx.fillText(x.texto, 0, 0);
        ctx.restore();
      }
    }
  }

  // Las partículas sueltas de siempre → el efecto común parecido (y el tamaño que tenían por defecto).
  const PARECIDO = { humo: ["humo", 13], vapor: ["vapor", 13], chispa: ["chispas", 8], gota: ["gotas", 3.5], trozo: ["trozos", 4.5], confeti: ["confeti", 9], corazon: ["corazones", 15] };
  function colorYAlfa(c = "#ffffff") {
    const m = /rgba?\(([^)]+)\)/.exec(c);
    if (!m) return [c, undefined];
    const v = m[1].split(",").map(Number);
    return [`rgb(${v[0]},${v[1]},${v[2]})`, v.length > 3 ? v[3] : undefined];
  }

  Object.assign(Escena, { COLOR_UTENSILIO, ICONO, BOCADILLO });
  raiz.TCEscena = Escena;
})(typeof self !== "undefined" ? self : this);
