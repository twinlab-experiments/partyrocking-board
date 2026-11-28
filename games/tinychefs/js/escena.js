// Tiny Chefs: la escena (Canvas 2D). Dibuja la cocina vista desde arriba, en 2.5D: el fondo
// fijo (suelo, paredes, despensa, muebles, comedor) se pinta una vez en una caché y cada
// fotograma se dibuja encima lo que cambia (alimentos, fuegos, vapor, comensales, partículas,
// lo que se arrastra y los destinos resaltados).
//
// El escenario mide siempre 1920 × 1080 (C.zonas); el lienzo se escala para llenar la pantalla.
// La escena también da la geometría (dónde está cada casilla, utensilio y mesa) a la entrada.
(function (raiz) {
  "use strict";
  const D = raiz.TCDibujo, R = raiz.TCRecetas;
  const { rr, circulo, elipse, sombra, TAU, hash } = D;

  const COLOR_UTENSILIO = { cuchillo: "#86cc62", batidor: "#f7d15c", espatula: "#f6a463", cuchara: "#6fcfc4", molinillo: "#b590e0", esponja: "#79bff0" };
  const ICONO = { tabla: "cuchillo", bol: "batidor", sarten: "fuego", olla: "gota", horno: "fuego", parrilla: "fuego", fregadero: "gota" };

  class Escena {
    constructor(canvas, { cocina, comensales, partida, C }) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      Object.assign(this, { cocina, comensales, partida, C });
      this.Z = C.zonas;
      this.particulas = [];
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

    redimensionar(escala) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.k = escala * dpr;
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
    despensa() { return R.despensa(); }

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

    golpe(est, tipo) { (this.anim[est] = this.anim[est] || {})[tipo] = this.t; }

    particula(p) { if (this.particulas.length < 500) this.particulas.push({ vida: 1, edad: 0, vx: 0, vy: 0, g: 0, giro: 0, ...p }); }

    trozos(x, y, color, n = 8) {
      for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = 80 + Math.random() * 160; this.particula({ tipo: "trozo", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, g: 600, color, tam: 4 + Math.random() * 4, vida: 0.6 + Math.random() * 0.3, giro: Math.random() * 6 }); }
    }
    chispas(x, y, n = 10, color = "#fff4b0") {
      for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = 60 + Math.random() * 150; this.particula({ tipo: "chispa", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, color, tam: 5 + Math.random() * 6, vida: 0.6 + Math.random() * 0.4 }); }
    }
    vapor(x, y, n = 1, color = "rgba(255,255,255,0.7)") {
      for (let i = 0; i < n; i++) this.particula({ tipo: "vapor", x: x + (Math.random() - 0.5) * 40, y, vx: (Math.random() - 0.5) * 20, vy: -40 - Math.random() * 30, color, tam: 10 + Math.random() * 10, vida: 1.4 + Math.random() * 0.6 });
    }
    gotas(x, y, n = 8) {
      for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2, v = 120 + Math.random() * 140; this.particula({ tipo: "gota", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 700, color: "#8fd3ff", tam: 3 + Math.random() * 3, vida: 0.6 }); }
    }
    confeti(x, y, n = 40) {
      const cs = ["#ff6b6b", "#ffd166", "#6bd66b", "#5ab0ff", "#c38bff", "#ff9ed8"];
      for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4, v = 200 + Math.random() * 380; this.particula({ tipo: "confeti", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 520, color: cs[i % cs.length], tam: 6 + Math.random() * 6, vida: 1.6 + Math.random() * 0.8, giro: Math.random() * 10 }); }
    }
    corazones(x, y, n = 3) {
      for (let i = 0; i < n; i++) this.particula({ tipo: "corazon", x: x + (Math.random() - 0.5) * 60, y, vx: (Math.random() - 0.5) * 30, vy: -60 - Math.random() * 40, color: "#ff6b8a", tam: 14 + Math.random() * 8, vida: 1.4 });
    }
    texto(x, y, texto, color = "#ffb020") { this.textos.push({ x, y, texto, color, edad: 0, vida: 1.6 }); }

    // ---------------------------------------------------------------- fondo (caché)

    _fondo() {
      const clave = [this.k, [...this.cocina.activas].sort().join(","), [...this.cocina.ingredientes].sort().join(","), this.comensales.mesas.length].join("|");
      if (clave === this.claveFondo) return this.cache;
      this.claveFondo = clave;
      const c = this.cache || (this.cache = document.createElement("canvas"));
      c.width = this.canvas.width; c.height = this.canvas.height;
      const ctx = c.getContext("2d");
      ctx.setTransform(this.k, 0, 0, this.k, 0, 0);
      this._pintarFondo(ctx);
      return c;
    }

    _pintarFondo(ctx) {
      const Z = this.Z;
      // suelo de la cocina: baldosas claras
      ctx.fillStyle = "#d9d6cf"; ctx.fillRect(0, 0, Z.ancho, Z.alto);
      for (let y = 90; y < Z.alto; y += 64) for (let x = 320; x < 1360; x += 64) {
        ctx.fillStyle = ((x / 64 + y / 64) | 0) % 2 ? "#e4e1da" : "#dcd8d0";
        rr(ctx, x + 2, y + 2, 60, 60, 6); ctx.fill();
      }
      // pared del fondo y toldo
      const gp = ctx.createLinearGradient(0, 0, 0, 120);
      gp.addColorStop(0, "#f3e2c8"); gp.addColorStop(1, "#ead3b2");
      ctx.fillStyle = gp; ctx.fillRect(320, 0, 1040, 112);
      ctx.fillStyle = "#c98c52"; ctx.fillRect(320, 104, 1040, 10);
      for (let x = 330; x < 1350; x += 70) { ctx.fillStyle = "rgba(160,110,60,0.18)"; ctx.fillRect(x, 0, 3, 104); }
      this._toldo(ctx, 330, 0, 1010);

      // comedor: tarima de madera
      ctx.fillStyle = "#e3ad78"; ctx.fillRect(1360, 0, 560, Z.alto);
      for (let x = 1360, k = 0; x < 1920; x += 46, k++) {
        ctx.fillStyle = ["#e8b483", "#dfa66f", "#e6b07d", "#dba26b"][k % 4]; ctx.fillRect(x, 0, 44, Z.alto);
        ctx.fillStyle = "rgba(140,80,35,0.25)"; ctx.fillRect(x + 44, 0, 2, Z.alto);
        for (let y = (k * 137) % 260; y < Z.alto; y += 260) { ctx.fillStyle = "rgba(140,80,35,0.25)"; ctx.fillRect(x, y, 44, 2); }
      }
      // barra que separa cocina y comedor
      this._bloque(ctx, 1338, 0, 26, Z.alto, 0, "#c98a4e", "#a86a34", 6);
      // macetas a la derecha y pizarra
      for (const y of [330, 620, 900]) this._maceta(ctx, 1892, y, 1);
      this._pizarra(ctx, 1838, 60);
      this._planta(ctx, 1380, 1040, 1.1);

      // despensa
      this._despensa(ctx);
      // zonas del comedor y mesas
      for (let i = 0; i < Z.mesas.length; i++) this._mesa(ctx, i, i < this.comensales.mesas.length);

      // estaciones
      for (const [id, z] of Object.entries(Z.estaciones)) {
        const f = this["_e_" + id];
        if (f) f.call(this, ctx, z);
      }
      this._platosLimpiosBase(ctx);
      this._barraUtensilios(ctx);
      // estaciones cerradas: tapadas con un paño y un candado
      for (const [id, z] of Object.entries(Z.estaciones)) if (!this.cocina.activa(id)) this._cerrada(ctx, z);
      // plantas colgando en las esquinas
      this._planta(ctx, 300, 120, 1, true);
      this._planta(ctx, 1350, 70, 0.9, true);
    }

    _toldo(ctx, x, y, w) {
      const n = Math.round(w / 56), a = w / n;
      for (let i = 0; i < n; i++) {
        ctx.fillStyle = i % 2 ? "#fff3ea" : "#e0574a";
        ctx.beginPath(); ctx.moveTo(x + i * a, y); ctx.lineTo(x + (i + 1) * a, y); ctx.lineTo(x + (i + 1) * a, y + 40);
        ctx.arc(x + i * a + a / 2, y + 40, a / 2, 0, Math.PI); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = "rgba(0,0,0,0.08)"; ctx.fillRect(x, y + 36, w, 4);
    }

    // Un bloque en 2.5D: cara de arriba y frente (alto px), con sombra suave debajo.
    _bloque(ctx, x, y, w, h, alto, arriba, frente, r = 14) {
      ctx.save();
      ctx.shadowColor = "rgba(70,40,20,0.25)"; ctx.shadowBlur = 16; ctx.shadowOffsetY = 8;
      ctx.fillStyle = frente; rr(ctx, x, y, w, h, r); ctx.fill();
      ctx.restore();
      ctx.fillStyle = arriba; rr(ctx, x, y, w, h - alto, r); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.18)"; rr(ctx, x + 4, y + 3, w - 8, 6, 3); ctx.fill();
    }

    _madera(ctx, x, y, w, h, alto = 22) {
      this._bloque(ctx, x, y, w, h, alto, "#eab06a", "#bf7a3d", 16);
      ctx.strokeStyle = "rgba(160,95,40,0.25)"; ctx.lineWidth = 2;
      for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.moveTo(x + 14, y + k * (h - alto) / 4); ctx.lineTo(x + w - 14, y + k * (h - alto) / 4 + 3); ctx.stroke(); }
      // patas
      ctx.fillStyle = "#a9672f"; rr(ctx, x + 14, y + h - 4, 16, 10, 3); ctx.fill(); rr(ctx, x + w - 30, y + h - 4, 16, 10, 3); ctx.fill();
    }

    _acero(ctx, x, y, w, h, alto = 22) {
      this._bloque(ctx, x, y, w, h, alto, "#c9d0d6", "#8d979f", 14);
      const g = ctx.createLinearGradient(x, y, x + w, y + h);
      g.addColorStop(0, "rgba(255,255,255,0.35)"); g.addColorStop(0.5, "rgba(255,255,255,0)"); g.addColorStop(1, "rgba(255,255,255,0.2)");
      ctx.fillStyle = g; rr(ctx, x + 6, y + 6, w - 12, h - alto - 12, 10); ctx.fill();
    }

    _fogon(ctx, cx, cy) {
      ctx.fillStyle = "#3a3f48"; rr(ctx, cx - 100, cy - 76, 200, 152, 14); ctx.fill();
      ctx.fillStyle = "#2a2e35"; circulo(ctx, cx, cy, 66); ctx.fill();
      ctx.strokeStyle = "#555c66"; ctx.lineWidth = 4;
      for (const r of [44, 60]) { circulo(ctx, cx, cy, r); ctx.stroke(); }
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * 30, cy + Math.sin(a) * 30); ctx.lineTo(cx + Math.cos(a) * 70, cy + Math.sin(a) * 70); ctx.stroke(); }
      ctx.fillStyle = "#dfe4e9"; for (const dx of [-80, 80]) { circulo(ctx, cx + dx, cy + 58, 8); ctx.fill(); }
    }

    _e_tabla(ctx, z) {
      this._madera(ctx, z.x, z.y, z.w, z.h);
      const [cx, cy] = z.huecos[0];
      sombra(ctx, cx, cy + 66, 120, 18, 0.25);
      ctx.fillStyle = "#c07d3d"; rr(ctx, cx - 118, cy - 70 + 8, 236, 148, 22); ctx.fill();
      const g = ctx.createLinearGradient(0, cy - 70, 0, cy + 70);
      g.addColorStop(0, "#f2c88f"); g.addColorStop(1, "#dca266");
      ctx.fillStyle = g; rr(ctx, cx - 118, cy - 74, 236, 146, 22); ctx.fill();
      ctx.strokeStyle = "rgba(170,105,50,0.3)"; ctx.lineWidth = 2;
      for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.moveTo(cx - 100, cy - 50 + k * 24); ctx.bezierCurveTo(cx - 30, cy - 46 + k * 24, cx + 30, cy - 56 + k * 24, cx + 100, cy - 50 + k * 24); ctx.stroke(); }
      ctx.fillStyle = "#c58a4c"; elipse(ctx, cx + 96, cy - 50, 9, 7); ctx.fill();
    }

    _e_bol(ctx, z) {
      this._madera(ctx, z.x, z.y, z.w, z.h);
      const [cx, cy] = z.huecos[0];
      sombra(ctx, cx, cy + 62, 110, 18, 0.3);
      const g = ctx.createLinearGradient(cx - 100, 0, cx + 100, 0);
      g.addColorStop(0, "#9fc8e8"); g.addColorStop(0.5, "#d9ecfa"); g.addColorStop(1, "#8fbadd");
      ctx.fillStyle = g; elipse(ctx, cx, cy + 6, 104, 70); ctx.fill();
      ctx.fillStyle = "#f6fbff"; elipse(ctx, cx, cy, 98, 64); ctx.fill();
      const gi = ctx.createRadialGradient(cx - 20, cy - 20, 10, cx, cy + 6, 90);
      gi.addColorStop(0, "#ffffff"); gi.addColorStop(1, "#cfe2f1");
      ctx.fillStyle = gi; elipse(ctx, cx, cy + 4, 86, 54); ctx.fill();
    }

    _e_encimera(ctx, z) {
      this._bloque(ctx, z.x, z.y, z.w, z.h, 22, "#f1ece4", "#c5b9a8", 16);
      ctx.strokeStyle = "rgba(170,150,130,0.35)"; ctx.lineWidth = 2;
      for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(z.x + 20 + k * 70, z.y + 20); ctx.bezierCurveTo(z.x + 60 + k * 70, z.y + 80, z.x + 10 + k * 70, z.y + 120, z.x + 50 + k * 70, z.y + 170); ctx.stroke(); }
      for (const [x, y] of z.huecos) { ctx.fillStyle = "rgba(150,130,110,0.12)"; elipse(ctx, x, y + 10, 40, 30); ctx.fill(); }
    }

    _e_sarten(ctx, z) {
      this._madera(ctx, z.x, z.y, z.w, z.h);
      const [cx, cy] = z.huecos[0];
      this._fogon(ctx, cx + 4, cy);
      sombra(ctx, cx, cy + 50, 100, 20, 0.35);
      ctx.save(); ctx.translate(cx, cy);
      ctx.fillStyle = "#2b2b30"; rr(ctx, 60, 30, 92, 22, 10); ctx.fill();
      ctx.fillStyle = "#3d3d44"; ctx.save(); ctx.rotate(0.45); rr(ctx, 64, -12, 92, 22, 10); ctx.fill(); ctx.restore();
      ctx.restore();
    }

    _e_olla(ctx, z) {
      this._madera(ctx, z.x, z.y, z.w, z.h);
      const [cx, cy] = z.huecos[0];
      this._fogon(ctx, cx + 4, cy);
    }

    _e_emplatado(ctx, z) {
      this._acero(ctx, z.x, z.y, z.w, z.h);
      for (const [x, y] of z.huecos) { ctx.fillStyle = "rgba(90,100,110,0.15)"; elipse(ctx, x, y + 6, 60, 54); ctx.fill(); }
    }

    _e_horno(ctx, z) {
      const cx = z.x + z.w / 2;
      // chimenea
      ctx.fillStyle = "#6a6f78"; rr(ctx, cx - 64, z.y - 4, 30, 60, 6); ctx.fill();
      ctx.fillStyle = "#4b4f57"; rr(ctx, cx - 70, z.y - 8, 42, 12, 4); ctx.fill();
      // base de ladrillo y repisa
      this._bloque(ctx, z.x + 6, z.y + 150, z.w - 12, z.h - 150, 30, "#d8d2c8", "#a49a8c", 12);
      // cúpula
      ctx.save();
      ctx.shadowColor = "rgba(70,40,20,0.3)"; ctx.shadowBlur = 14; ctx.shadowOffsetY = 6;
      const g = ctx.createRadialGradient(cx - 40, z.y + 60, 10, cx, z.y + 120, 140);
      g.addColorStop(0, "#f08a63"); g.addColorStop(1, "#c4513a");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(z.x + 16, z.y + 176); ctx.bezierCurveTo(z.x + 10, z.y + 30, z.x + z.w - 10, z.y + 30, z.x + z.w - 16, z.y + 176); ctx.closePath(); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = "rgba(140,50,35,0.45)"; ctx.lineWidth = 2;
      for (let r = 0; r < 5; r++) {
        const y = z.y + 70 + r * 22;
        ctx.beginPath(); ctx.moveTo(z.x + 22, y); ctx.lineTo(z.x + z.w - 22, y); ctx.stroke();
        for (let k = 0; k < 6; k++) { const x = z.x + 36 + k * 36 + (r % 2) * 18; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 22); ctx.stroke(); }
      }
      // boca
      ctx.fillStyle = "#8f3a29"; ctx.beginPath(); ctx.moveTo(cx - 74, z.y + 178); ctx.bezierCurveTo(cx - 74, z.y + 92, cx + 74, z.y + 92, cx + 74, z.y + 178); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#2a1712"; ctx.beginPath(); ctx.moveTo(cx - 60, z.y + 178); ctx.bezierCurveTo(cx - 60, z.y + 106, cx + 60, z.y + 106, cx + 60, z.y + 178); ctx.closePath(); ctx.fill();
    }

    _e_parrilla(ctx, z) {
      // campana
      ctx.fillStyle = "#b9c1c8"; ctx.beginPath(); ctx.moveTo(z.x + 60, z.y - 16); ctx.lineTo(z.x + z.w - 60, z.y - 16); ctx.lineTo(z.x + z.w - 20, z.y + 44); ctx.lineTo(z.x + 20, z.y + 44); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#d5dbe0"; rr(ctx, z.x + 104, z.y - 112, 96, 100, 6); ctx.fill();
      ctx.fillStyle = "#9aa3ab"; for (let k = 0; k < 4; k++) rr(ctx, z.x + 80 + k * 40, z.y + 10, 24, 6, 3), ctx.fill();
      this._acero(ctx, z.x + 4, z.y + 56, z.w - 8, z.h - 56, 26);
      ctx.fillStyle = "#2a2d33"; rr(ctx, z.x + 24, z.y + 76, z.w - 48, z.h - 120, 12); ctx.fill();
    }

    _e_fregadero(ctx, z) {
      this._acero(ctx, z.x, z.y, z.w, z.h);
      ctx.fillStyle = "#8f99a3"; rr(ctx, z.x + 18, z.y + 40, z.w - 36, z.h - 82, 18); ctx.fill();
      const g = ctx.createLinearGradient(0, z.y + 40, 0, z.y + z.h - 40);
      g.addColorStop(0, "#a9b3bd"); g.addColorStop(1, "#cfd6dc");
      ctx.fillStyle = g; rr(ctx, z.x + 24, z.y + 46, z.w - 48, z.h - 94, 14); ctx.fill();
      ctx.fillStyle = "#6c7680"; circulo(ctx, z.x + z.w / 2, z.y + z.h - 70, 7); ctx.fill();
      // grifo
      const cx = z.x + z.w / 2;
      ctx.strokeStyle = "#e9eef2"; ctx.lineWidth = 12; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(cx, z.y + 20); ctx.lineTo(cx, z.y - 10); ctx.quadraticCurveTo(cx, z.y - 30, cx + 20, z.y - 30); ctx.quadraticCurveTo(cx + 34, z.y - 30, cx + 34, z.y - 10); ctx.stroke();
      ctx.strokeStyle = "#aab4bd"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(cx - 2, z.y + 16); ctx.lineTo(cx - 2, z.y - 8); ctx.stroke();
      ctx.fillStyle = "#dfe5ea"; for (const dx of [-30, 30]) { circulo(ctx, cx + dx, z.y + 18, 10); ctx.fill(); }
    }

    _platosLimpiosBase(ctx) {
      if (!this.cocina.activa("emplatado")) return;
      const { x, y } = this.Z.platosLimpios;
      this._acero(ctx, x - 6, y - 64, 140, 150, 20);
    }

    _e_papelera(ctx, z) {
      // (va en la barra de utensilios; se dibuja allí, con la tapa que se abre)
    }

    _barraUtensilios(ctx) {
      const z = this.Z.utensilios, p = this.Z.estaciones.papelera;
      this._bloque(ctx, z.x - 10, z.y - 6, p.x + p.w - z.x + 22, z.h + 12, 18, "#eab06a", "#bf7a3d", 22);
      for (const u of z.orden) {
        const r = this.rectUtensilio(u);
        this._bloque(ctx, r.x, r.y, r.w, r.h, 10, COLOR_UTENSILIO[u], this._oscuro(COLOR_UTENSILIO[u]), 18);
        ctx.fillStyle = "rgba(255,255,255,0.25)"; rr(ctx, r.x + 8, r.y + 8, r.w - 16, r.h * 0.35, 12); ctx.fill();
      }
      this._bloque(ctx, p.x, p.y + 10, p.w, p.h - 20, 10, "#d7dde2", "#9aa4ad", 18);
    }

    _oscuro(c) {
      const n = parseInt(c.slice(1), 16), f = 0.72;
      return `rgb(${((n >> 16) & 255) * f | 0},${((n >> 8) & 255) * f | 0},${(n & 255) * f | 0})`;
    }

    _despensa(ctx) {
      const d = this.Z.despensa;
      this._bloque(ctx, d.x - 8, d.y - 14, d.w + 16, d.h + 30, 22, "#d39252", "#a8692f", 22);
      ctx.fillStyle = "#f6e6cf"; rr(ctx, d.x, d.y - 4, d.w, d.h + 2, 16); ctx.fill();
      const ings = this.despensa();
      for (let i = 0; i < d.columnas * d.filas; i++) {
        const c = this.celdaDespensa(i);
        const ing = ings[i];
        const activo = ing && this.cocina.ingredientes.has(ing);
        ctx.save();
        ctx.shadowColor = "rgba(120,80,40,0.25)"; ctx.shadowBlur = 8; ctx.shadowOffsetY = 4;
        ctx.fillStyle = activo ? "#fffaf2" : "#efe2cc"; rr(ctx, c.x, c.y, c.w, c.h, 16); ctx.fill();
        ctx.restore();
        ctx.fillStyle = "rgba(230,200,160,0.35)"; rr(ctx, c.x + 6, c.y + c.h - 18, c.w - 12, 12, 6); ctx.fill();
        if (!ing) continue;
        ctx.save();
        if (!activo) { ctx.globalAlpha = 0.22; ctx.filter = "grayscale(1)"; }
        D.comida(ctx, { ing, estado: "crudo" }, c.x + c.w / 2, c.y + c.h / 2 + 2, Math.min(c.w, c.h) / 92);
        ctx.restore();
      }
    }

    _mesa(ctx, i, activa) {
      const [x, y] = this.Z.mesas[i];
      ctx.fillStyle = activa ? "rgba(255,240,220,0.35)" : "rgba(255,240,220,0.12)"; rr(ctx, x - 180, y - 90, 360, 186, 26); ctx.fill();
      if (!activa) ctx.globalAlpha = 0.45;
      for (const s of [-1, 1]) this._silla(ctx, x + s * 132, y + 10, s);
      this._bloque(ctx, x - 92, y - 58, 184, 128, 22, "#e9a865", "#b8743a", 14);
      ctx.strokeStyle = "rgba(160,95,40,0.25)"; ctx.lineWidth = 2;
      for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.moveTo(x - 80, y - 58 + k * 26); ctx.lineTo(x + 80, y - 58 + k * 26); ctx.stroke(); }
      this._maceta(ctx, x, y - 8, 0.5);
      ctx.globalAlpha = 1;
    }

    _silla(ctx, x, y, s) {
      this._bloque(ctx, x - 30, y - 34, 60, 76, 12, "#d08b4b", "#9e5f2a", 10);
      this._bloque(ctx, x - 30 + (s > 0 ? -10 : 52), y - 40, 18, 88, 10, "#c47c3d", "#8e5223", 7);
    }

    _maceta(ctx, x, y, s) {
      ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
      sombra(ctx, 0, 30, 34, 10, 0.25);
      ctx.fillStyle = "#c8693d"; ctx.beginPath(); ctx.moveTo(-24, 0); ctx.lineTo(24, 0); ctx.lineTo(18, 32); ctx.lineTo(-18, 32); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#df8252"; rr(ctx, -27, -6, 54, 10, 4); ctx.fill();
      const hojas = ["#4f9e3a", "#6dbb4a", "#3f8a30", "#7ccb57"];
      for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i - 4) * 0.36; ctx.fillStyle = hojas[i % 4]; ctx.save(); ctx.translate(0, -4); ctx.rotate(a + Math.PI / 2); elipse(ctx, 0, -22, 9, 22); ctx.fill(); ctx.restore(); }
      ctx.restore();
    }

    _planta(ctx, x, y, s, colgante = false) {
      ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
      const hojas = ["#4f9e3a", "#6dbb4a", "#3f8a30", "#7ccb57"];
      for (let i = 0; i < 16; i++) {
        const a = hash(i) * TAU, r = 20 + hash(i + 5) * 50;
        ctx.fillStyle = hojas[i % 4];
        ctx.save(); ctx.translate(Math.cos(a) * r * 0.8, Math.sin(a) * r * (colgante ? 1.2 : 0.6)); ctx.rotate(a); elipse(ctx, 0, 0, 22, 11); ctx.fill(); ctx.restore();
      }
      ctx.restore();
    }

    _pizarra(ctx, x, y) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(0.12);
      ctx.fillStyle = "#a8692f"; rr(ctx, -6, -6, 92, 132, 8); ctx.fill();
      ctx.fillStyle = "#2f3a36"; rr(ctx, 2, 2, 76, 116, 4); ctx.fill();
      // gorro de cocinero dibujado con tiza
      ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(28, 34, 10, Math.PI * 0.8, Math.PI * 1.9); ctx.arc(40, 28, 12, Math.PI, 0); ctx.arc(52, 34, 10, Math.PI * 1.1, Math.PI * 0.2); ctx.lineTo(50, 50); ctx.lineTo(30, 50); ctx.closePath(); ctx.stroke();
      for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(16, 66 + k * 12); ctx.lineTo(64 - (k % 2) * 14, 66 + k * 12); ctx.stroke(); }
      ctx.restore();
    }

    _cerrada(ctx, z) {
      ctx.save();
      ctx.fillStyle = "rgba(236,228,214,0.82)"; rr(ctx, z.x - 2, z.y - 2, z.w + 4, z.h + 4, 18); ctx.fill();
      ctx.strokeStyle = "rgba(180,160,130,0.6)"; ctx.setLineDash([10, 8]); ctx.lineWidth = 3; rr(ctx, z.x + 6, z.y + 6, z.w - 12, z.h - 12, 14); ctx.stroke();
      ctx.setLineDash([]);
      const cx = z.x + z.w / 2, cy = z.y + z.h / 2;
      ctx.fillStyle = "rgba(150,125,95,0.55)"; rr(ctx, cx - 20, cy - 6, 40, 32, 8); ctx.fill();
      ctx.strokeStyle = "rgba(150,125,95,0.55)"; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(cx, cy - 6, 13, Math.PI, 0); ctx.stroke();
      ctx.restore();
    }

    // ---------------------------------------------------------------- cada fotograma

    frame(t, dt) {
      this.t = t;
      const ctx = this.ctx;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(this._fondo(), 0, 0);
      ctx.setTransform(this.k, 0, 0, this.k, 0, 0);

      this._destinos(ctx, false);
      this._dinamico(ctx, t, dt);
      this._comedor(ctx, t);
      this._utensilios(ctx, t);
      this._destinos(ctx, true);
      if (this.partida.nivel.guia && !this.arrastres.length && this.partida.estado === "jugando") this._guia(ctx, t);
      this._particulas(ctx, dt);
      this._arrastres(ctx, t);
      this._textos(ctx, dt);
    }

    // Lo que hay en cada estación, con su transformación a la vista.
    _dinamico(ctx, t, dt) {
      const k = this.cocina, Z = this.Z.estaciones;
      const agitar = (est) => { const a = this.anim[est]; return a && a.no && t - a.no < 0.35 ? Math.sin((t - a.no) * 60) * 6 * (1 - (t - a.no) / 0.35) : 0; };

      // tabla
      if (k.activa("tabla")) {
        const [x, y] = Z.tabla.huecos[0], a = k.item("tabla", 0);
        ctx.save(); ctx.translate(agitar("tabla"), 0);
        if (a) this._transicion(ctx, a, x, y, 1.25, "tabla");
        const g = this.anim.tabla && this.anim.tabla.golpe;
        if (g && t - g < 0.25) {     // el cuchillo baja
          const p = (t - g) / 0.25;
          D.utensilio(ctx, "cuchillo", x + 30, y - 30 + Math.sin(p * Math.PI) * 24, 1.3, -0.3 - Math.sin(p * Math.PI) * 0.3);
        }
        ctx.restore();
      }
      // bol
      if (k.activa("bol")) {
        const [x, y] = Z.bol.huecos[0], a = k.item("bol", 0);
        if (a) {
          const liquido = a.objetivo === "batido" || a.estado === "batido";
          if (liquido && a.ing !== "harina") {
            const p = a.estado === "batido" ? 1 : a.progreso;
            const c = a.ing === "tomate" ? ["#ff7a5c", "#d9301f"] : ["#ffe680", "#f3b72a"];
            ctx.save();
            ctx.globalAlpha = 0.35 + p * 0.65;
            const gr = ctx.createRadialGradient(x - 10, y - 6, 4, x, y + 4, 70);
            gr.addColorStop(0, c[0]); gr.addColorStop(1, c[1]);
            ctx.fillStyle = gr; elipse(ctx, x, y + 6, 70, 42); ctx.fill();
            ctx.globalAlpha = 1;
            ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.lineWidth = 3;
            const giro = k.ocupada("bol") ? t * 8 : 0;
            ctx.beginPath(); ctx.ellipse(x, y + 6, 36, 20, 0, giro, giro + 4); ctx.stroke();
            ctx.restore();
            if (p < 1) this._transicion(ctx, { ...a, estado: "crudo", objetivo: null }, x, y - 4, 0.9 * (1 - p), "bol");
          } else this._transicion(ctx, a, x, y, 1.15, "bol");
          if (k.ocupada("bol")) {
            const ang = Math.sin(t * 14) * 0.5;
            D.utensilio(ctx, "batidor", x + 50, y - 50, 1.2, -1.9 + ang);
            if (Math.random() < 0.3) this.particula({ tipo: "gota", x: x + (Math.random() - 0.5) * 80, y: y - 10, vx: (Math.random() - 0.5) * 120, vy: -150, g: 600, color: a.ing === "tomate" ? "#ff6a50" : "#ffe27a", tam: 3, vida: 0.4 });
          }
        }
      }
      // encimera
      if (k.activa("encimera")) Z.encimera.huecos.forEach(([x, y], i) => { const a = k.item("encimera", i); if (a) this._transicion(ctx, a, x, y, 0.85, "encimera"); });

      // sartén
      if (k.activa("sarten")) {
        const [x, y] = Z.sarten.huecos[0], a = k.item("sarten", 0);
        const cocinando = a && a.objetivo && a.hecho !== "sarten" && !a.agarrado;
        const s = this.anim.sarten && this.anim.sarten.saltear, salto = s && t - s < 0.3 ? Math.sin(((t - s) / 0.3) * Math.PI) * 16 : 0;
        if (a && !a.agarrado && a.estado !== "quemado") this._fuego(ctx, x + 4, y, t);
        ctx.save(); ctx.translate(agitar("sarten") + salto * 0.4, -salto * 0.3);
        sombra(ctx, x, y + 46, 96, 18, 0.35);
        const g = ctx.createRadialGradient(x - 20, y - 20, 10, x, y, 86);
        g.addColorStop(0, "#56565f"); g.addColorStop(1, "#24242a");
        ctx.fillStyle = g; circulo(ctx, x, y, 82); ctx.fill();
        ctx.fillStyle = "#1b1b20"; circulo(ctx, x, y, 66); ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.12)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, 74, 3.6, 5.2); ctx.stroke();
        if (a) this._transicion(ctx, a, x, y - salto, 1.05, "sarten");
        ctx.restore();
        if (cocinando && Math.random() < 0.25) this.particula({ tipo: "chispa", x: x + (Math.random() - 0.5) * 100, y: y + (Math.random() - 0.5) * 60, vx: (Math.random() - 0.5) * 80, vy: -80 - Math.random() * 60, color: "#fff3c4", tam: 3, vida: 0.4 });
        if (a && a.hecho === "sarten" && Math.random() < 0.06) this.vapor(x, y - 30);
      }
      // olla
      if (k.activa("olla")) {
        const [x, y] = Z.olla.huecos[0], a = k.item("olla", 0);
        if (a && !a.agarrado && a.estado !== "quemado") this._fuego(ctx, x + 4, y, t);
        ctx.save(); ctx.translate(agitar("olla"), 0);
        sombra(ctx, x, y + 50, 100, 20, 0.35);
        ctx.fillStyle = "#c2342e"; for (const s of [-1, 1]) { rr(ctx, x + s * 92 - 16, y - 16, 32, 20, 8); ctx.fill(); }
        const g = ctx.createLinearGradient(x - 84, 0, x + 84, 0);
        g.addColorStop(0, "#d8463c"); g.addColorStop(0.5, "#f26a5c"); g.addColorStop(1, "#b52f27");
        ctx.fillStyle = g; circulo(ctx, x, y, 84); ctx.fill();
        ctx.fillStyle = "#e7ecef"; circulo(ctx, x, y, 72); ctx.fill();
        const hierve = a && !a.agarrado && a.estado !== "quemado";
        const ga = ctx.createRadialGradient(x - 20, y - 20, 10, x, y, 70);
        ga.addColorStop(0, hierve ? "#e6f6ff" : "#d6eefc"); ga.addColorStop(1, hierve ? "#a9d8f3" : "#b9e0f5");
        ctx.fillStyle = ga; circulo(ctx, x, y, 66); ctx.fill();
        if (a) this._transicion(ctx, a, x, y, 1.0, "olla");
        if (hierve) {
          for (let i = 0; i < 7; i++) {
            const f = (t * 0.9 + hash(i)) % 1, bx = x + Math.cos(i * 2.4) * 44 * hash(i + 3), by = y + Math.sin(i * 2.4) * 40 * hash(i + 7);
            ctx.strokeStyle = `rgba(255,255,255,${0.9 - f * 0.9})`; ctx.lineWidth = 2.5; circulo(ctx, bx, by, 3 + f * 8); ctx.stroke();
          }
          if (Math.random() < 0.12) this.vapor(x, y - 40);
        }
        if (k.ocupada("olla")) D.utensilio(ctx, "cuchara", x + Math.cos(t * 6) * 30, y + Math.sin(t * 6) * 20 - 20, 1.1, t * 6);
        ctx.restore();
      }
      // parrilla
      if (k.activa("parrilla")) {
        const z = Z.parrilla;
        const algo = z.huecos.some((_, i) => { const a = k.item("parrilla", i); return a && !a.agarrado && a.estado !== "quemado"; });
        // brasas y rejilla
        const gb = ctx.createLinearGradient(0, z.y + 80, 0, z.y + z.h - 44);
        gb.addColorStop(0, algo ? "#7a2a12" : "#3a2e2a"); gb.addColorStop(1, algo ? "#c2471a" : "#2a2420");
        ctx.fillStyle = gb; rr(ctx, z.x + 30, z.y + 82, z.w - 60, z.h - 132, 10); ctx.fill();
        if (algo) for (let i = 0; i < 12; i++) { ctx.fillStyle = `rgba(255,${120 + ((t * 3 + i) % 1) * 100 | 0},40,${0.35 + 0.3 * Math.sin(t * 5 + i)})`; circulo(ctx, z.x + 50 + (i % 6) * 44, z.y + 110 + Math.floor(i / 6) * 60, 9); ctx.fill(); }
        ctx.strokeStyle = "#1a1c20"; ctx.lineWidth = 7; ctx.lineCap = "round";
        for (let x = z.x + 44; x < z.x + z.w - 36; x += 26) { ctx.beginPath(); ctx.moveTo(x, z.y + 86); ctx.lineTo(x, z.y + z.h - 52); ctx.stroke(); }
        ctx.strokeStyle = "#4a4e56"; ctx.lineWidth = 3;
        for (let x = z.x + 44; x < z.x + z.w - 36; x += 26) { ctx.beginPath(); ctx.moveTo(x - 1, z.y + 86); ctx.lineTo(x - 1, z.y + z.h - 52); ctx.stroke(); }
        z.huecos.forEach(([x, y], i) => {
          const a = k.item("parrilla", i);
          if (!a) return;
          const v = this.anim["parrilla" + i] && this.anim["parrilla" + i].voltear;
          const f = v && t - v < 0.35 ? Math.cos(((t - v) / 0.35) * Math.PI) : 1;
          ctx.save(); ctx.translate(x, y - (1 - Math.abs(f)) * 30); ctx.scale(1, Math.max(0.08, Math.abs(f)));
          this._transicion(ctx, a, 0, 0, 1.15, "parrilla", i);
          ctx.restore();
          if (a.objetivo && a.hecho !== "parrilla" && !a.bloqueado && Math.random() < 0.1) this.vapor(x, y - 20, 1, "rgba(230,230,230,0.5)");
        });
      }
      // horno: fuego en la boca, lo montado y la pizza en la repisa
      if (k.activa("horno")) {
        const z = Z.horno, cx = z.x + z.w / 2, [x, y] = z.huecos[0], a = k.item("horno", 0);
        const encendido = a && !a.agarrado && a.estado !== "quemado";
        for (let i = 0; i < 6; i++) {
          const fl = Math.sin(t * 9 + i * 1.7) * 6, w = 18 + hash(i) * 10;
          if (!encendido) { ctx.fillStyle = `rgba(255,${110 + i * 12},50,${0.35 + Math.sin(t * 2 + i) * 0.15})`; circulo(ctx, cx - 40 + i * 16, z.y + 168, 7); ctx.fill(); continue; }
          ctx.fillStyle = ["#ffb43a", "#ff7a2a", "#ffd25a"][i % 3];
          ctx.beginPath(); ctx.ellipse(cx - 40 + i * 16, z.y + 166 - (encendido ? 18 : 6) - fl, w * 0.5, encendido ? 26 + fl : 10, 0, 0, TAU); ctx.fill();
        }
        if (encendido) { const g = ctx.createRadialGradient(cx, z.y + 150, 10, cx, z.y + 150, 110); g.addColorStop(0, "rgba(255,180,80,0.45)"); g.addColorStop(1, "rgba(255,180,80,0)"); ctx.fillStyle = g; circulo(ctx, cx, z.y + 150, 110); ctx.fill(); }
        // bandeja
        ctx.fillStyle = "#b9b2a6"; elipse(ctx, x, y + 6, 70, 42); ctx.fill();
        ctx.fillStyle = "#d6cfc3"; elipse(ctx, x, y + 2, 64, 37); ctx.fill();
        ctx.fillStyle = "rgba(120,100,80,0.18)"; elipse(ctx, x + 6, y + 6, 40, 20); ctx.fill();
        if (a) this._transicion(ctx, a, x, y, 1.12, "horno");
        else if (k.montaje.length) this._montaje(ctx, x, y);
      }
      // fregadero: platos sucios, agua y espuma; y la pila de platos limpios
      if (k.activa("fregadero")) {
        const z = Z.fregadero, [x, y] = z.huecos[0];
        const n = Math.min(4, k.sucios);
        for (let i = 0; i < n; i++) {
          ctx.save(); ctx.translate(x - 18 + i * 12, y + 10 - i * 8); ctx.rotate(-0.3 + i * 0.2);
          D.vajilla(ctx, 40);
          ctx.fillStyle = "rgba(170,110,60,0.45)"; for (let j = 0; j < 4; j++) { elipse(ctx, Math.cos(j * 1.7 + i) * 14, Math.sin(j * 1.7 + i) * 12, 6, 4); ctx.fill(); }
          ctx.restore();
        }
        if (k.sucios > 4) this._chapa(ctx, x + 60, y - 50, "×" + k.sucios, "#6c7680");
        const fregando = k.ocupada("fregadero") || (this.anim.fregadero && t - (this.anim.fregadero.golpe || -9) < 0.4);
        if (fregando && k.sucios) {
          ctx.strokeStyle = "rgba(160,215,255,0.85)"; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x + 32, z.y - 4); ctx.lineTo(x + 32, y); ctx.stroke();
          for (let i = 0; i < 6; i++) { ctx.fillStyle = "rgba(255,255,255,0.9)"; circulo(ctx, x - 30 + hash(i) * 60 + Math.sin(t * 4 + i) * 4, y - 10 + hash(i + 2) * 30, 6 + hash(i + 4) * 6); ctx.fill(); }
          D.utensilio(ctx, "esponja", x + Math.sin(t * 12) * 24, y - 6, 0.9, 0);
        }
        if (k.sucios && k.fregado > 0) this._anillo(ctx, z.x + z.w - 22, z.y + 30, k.fregado, "#5ab0ff", "gota");
      }
      if (k.activa("emplatado")) {
        const { x, y } = this.Z.platosLimpios;
        for (let i = 0; i < Math.min(6, k.pila); i++) { ctx.save(); ctx.translate(x + 64, y + 10 - i * 7); D.vajilla(ctx, 46); ctx.restore(); }
        if (k.pila > 6) this._chapa(ctx, x + 110, y - 50, "×" + k.pila, "#6c7680");
        if (!k.pila && !k.huecos.emplatado.some(Boolean) && k.sucios) this._chapa(ctx, x + 64, y + 10, "¡a fregar!", "#ef7f5a");
        // platos del emplatado
        Z.emplatado.huecos.forEach(([px, py], i) => {
          const p = k.item("emplatado", i);
          if (!p) {     // sin plato: su sitio, punteado
            ctx.save(); ctx.strokeStyle = "rgba(90,100,110,0.45)"; ctx.lineWidth = 4; ctx.setLineDash([12, 10]);
            circulo(ctx, px, py, 50); ctx.stroke(); ctx.restore();
            return;
          }
          ctx.save();
          if (p.agarrado) ctx.globalAlpha = 0.3;
          D.plato(ctx, p.contenido, px, py, 1.15, k.recetas);
          ctx.restore();
          const r = R.recetaDe(p.contenido, k.recetas);
          if (r && !p.agarrado) {
            const pul = 1 + Math.sin(t * 5) * 0.04;
            ctx.save(); ctx.strokeStyle = "rgba(120,230,90,0.9)"; ctx.lineWidth = 5; ctx.shadowColor = "#9cff7a"; ctx.shadowBlur = 16;
            circulo(ctx, px, py, 62 * pul); ctx.stroke(); ctx.restore();
            if (Math.random() < 0.05) this.chispas(px + (Math.random() - 0.5) * 100, py - 40, 1, "#fffbd0");
          }
          if (p.sazonado > 0 && p.sazonado < 1) this._anillo(ctx, px + 50, py - 52, p.sazonado, "#b590e0", null);
          if (p.sazonado >= 1) { ctx.fillStyle = "#3a2c25"; for (let j = 0; j < 10; j++) { circulo(ctx, px - 30 + hash(j + p.id) * 60, py - 26 + hash(j + 3 + p.id) * 50, 1.6); ctx.fill(); } }
        });
      }
      // insignias de estado en cada estación (progreso, listo, cuidado, dar la vuelta)
      for (const est of ["tabla", "bol", "sarten", "olla", "parrilla", "horno"]) {
        if (!k.activa(est)) continue;
        Z[est].huecos.forEach(([x, y], i) => this._insignia(ctx, est, i, x, y, t));
      }
    }

    // Dibuja un alimento a medio transformar: de lo que era a lo que será (y, si se quema, a negro).
    _transicion(ctx, a, x, y, s, est, i = 0) {
      ctx.save();
      if (a.agarrado) ctx.globalAlpha = 0.3;
      const base = ctx.globalAlpha;
      if (a.objetivo && a.hecho !== est && a.progreso > 0 && a.estado !== "quemado") {
        const p = a.progreso;
        ctx.globalAlpha = base * (1 - p); D.comida(ctx, a, x, y, s);
        ctx.globalAlpha = base * p; D.comida(ctx, { ...a, estado: a.objetivo }, x, y, s);
      } else {
        D.comida(ctx, a, x, y, s);
        const q = this.cocina.quemadura(est, i);
        if (q > 0.3) { ctx.globalAlpha = base * Math.min(1, (q - 0.3) / 0.7) * 0.85; D.comida(ctx, { ...a, antes: a.estado, estado: "quemado" }, x, y, s); }
        if (q > 0.5 && Math.random() < q * 0.15) this.particula({ tipo: "humo", x: x + (Math.random() - 0.5) * 40, y: y - 20, vx: (Math.random() - 0.5) * 16, vy: -50, color: "rgba(90,90,90,0.5)", tam: 12, vida: 1.6 });
      }
      ctx.restore();
      if (a.estado === "quemado" && Math.random() < 0.1) this.particula({ tipo: "humo", x: x + (Math.random() - 0.5) * 40, y: y - 20, vx: (Math.random() - 0.5) * 16, vy: -50, color: "rgba(60,60,60,0.55)", tam: 14, vida: 1.8 });
    }

    _montaje(ctx, x, y) {
      const m = this.cocina.montaje;
      const masa = m.find((a) => a.ing === "harina");
      if (masa) D.comida(ctx, { ing: "pizza", estado: "crudo", partes: m.map((a) => a.ing) }, x, y, 1.05);
      else m.forEach((a, k) => D.comida(ctx, a, x - 30 + k * 30, y, 0.6));
      // lo que falta, en fantasma
      const mt = R.montajeDe("horno");
      const falta = mt.requiere.filter(([ing]) => !m.some((a) => a.ing === ing));
      // lo que falta: en burbujitas encima de la bandeja
      falta.forEach(([ing, estado], k) => {
        const bx = x - (falta.length - 1) * 34 + k * 68, by = y - 92 + Math.sin(this.t * 3 + k) * 3;
        ctx.save();
        ctx.fillStyle = "rgba(255,255,255,0.92)"; ctx.shadowColor = "rgba(0,0,0,0.2)"; ctx.shadowBlur = 6;
        circulo(ctx, bx, by, 30); ctx.fill();
        ctx.shadowColor = "transparent"; ctx.globalAlpha = 0.85;
        D.comida(ctx, { ing, estado }, bx, by, 0.5);
        ctx.globalAlpha = 1; ctx.fillStyle = "#5cbf4f"; circulo(ctx, bx + 22, by - 20, 11); ctx.fill();
        ctx.strokeStyle = "#fff"; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(bx + 16, by - 20); ctx.lineTo(bx + 28, by - 20); ctx.moveTo(bx + 22, by - 26); ctx.lineTo(bx + 22, by - 14); ctx.stroke();
        ctx.restore();
      });
    }

    _fuego(ctx, x, y, t) {
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU, f = 1 + Math.sin(t * 20 + i * 2) * 0.25;
        ctx.fillStyle = i % 2 ? "rgba(90,170,255,0.9)" : "rgba(160,215,255,0.9)";
        ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * 74, y + Math.sin(a) * 74, 6 * f, 12 * f, a + Math.PI / 2, 0, TAU); ctx.fill();
      }
    }

    _anillo(ctx, x, y, p, color, icono) {
      ctx.save();
      ctx.fillStyle = "#fff"; ctx.shadowColor = "rgba(0,0,0,0.25)"; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2;
      circulo(ctx, x, y, 22); ctx.fill(); ctx.restore();
      ctx.strokeStyle = "#e6e6e6"; ctx.lineWidth = 6; circulo(ctx, x, y, 15); ctx.stroke();
      ctx.strokeStyle = color; ctx.lineCap = "round"; ctx.beginPath(); ctx.arc(x, y, 15, -Math.PI / 2, -Math.PI / 2 + p * TAU); ctx.stroke();
      if (icono) this._icono(ctx, icono, x, y, 0.5, color);
    }

    _icono(ctx, id, x, y, s, color) {
      ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
      ctx.fillStyle = color; ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.lineCap = "round"; ctx.lineJoin = "round";
      if (id === "fuego") { ctx.beginPath(); ctx.moveTo(0, -16); ctx.bezierCurveTo(14, -4, 14, 12, 0, 14); ctx.bezierCurveTo(-14, 12, -14, -2, -4, -8); ctx.bezierCurveTo(-4, 0, 2, 0, 0, -16); ctx.fill(); }
      else if (id === "gota") { ctx.beginPath(); ctx.moveTo(0, -16); ctx.bezierCurveTo(12, 0, 12, 14, 0, 14); ctx.bezierCurveTo(-12, 14, -12, 0, 0, -16); ctx.fill(); }
      else if (id === "cuchillo") { ctx.rotate(-0.7); ctx.beginPath(); ctx.moveTo(-14, -3); ctx.lineTo(14, -6); ctx.quadraticCurveTo(18, 0, 14, 3); ctx.lineTo(-14, 3); ctx.fill(); ctx.fillRect(-22, -2, 10, 4); }
      else if (id === "batidor") { ctx.lineWidth = 3; for (const k of [-1, 0, 1]) { ctx.beginPath(); ctx.ellipse(k * 3, 2, 7, 13, 0, 0, TAU); ctx.stroke(); } ctx.fillRect(-2, -22, 4, 10); }
      else if (id === "bien") { ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(-3, 8); ctx.lineTo(11, -8); ctx.stroke(); }
      else if (id === "voltear") { ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, 11, -2.6, 0.4); ctx.stroke(); ctx.beginPath(); ctx.moveTo(10, 8); ctx.lineTo(12, -2); ctx.lineTo(3, 3); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.arc(0, 0, 11, 0.6, 3.5); ctx.stroke(); }
      else if (id === "mano") { ctx.beginPath(); rr(ctx, -9, -4, 18, 18, 6); ctx.fill(); rr(ctx, -3, -18, 7, 20, 3); ctx.fill(); }
      ctx.restore();
    }

    _chapa(ctx, x, y, texto, color) {
      ctx.save();
      ctx.font = "800 22px 'Trebuchet MS', 'Segoe UI', sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      const w = Math.max(44, ctx.measureText(texto).width + 22);
      ctx.fillStyle = color; ctx.shadowColor = "rgba(0,0,0,0.25)"; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2;
      rr(ctx, x - w / 2, y - 18, w, 36, 18); ctx.fill();
      ctx.shadowColor = "transparent"; ctx.fillStyle = "#fff"; ctx.fillText(texto, x, y + 1);
      ctx.restore();
    }

    _insignia(ctx, est, i, x, y, t) {
      const k = this.cocina, e = k.estadoHueco(est, i), a = k.item(est, i);
      if (!a || a.agarrado) return;
      const bx = x + 74, by = y - 70;
      if (e === "procesando" || (e === "cargada" && a.objetivo)) {
        const def = this.C.estaciones[est];
        if (def.accion === "toques") {
          // puntitos: un toque cada uno
          for (let n = 0; n < def.toques; n++) { ctx.fillStyle = n < a.toques ? "#6bd66b" : "rgba(255,255,255,0.9)"; ctx.strokeStyle = "rgba(0,0,0,0.2)"; ctx.lineWidth = 2; circulo(ctx, x - 36 + n * 24, y + 74, 9); ctx.fill(); ctx.stroke(); }
          if (!a.toques) this._pista(ctx, x, y - 74, "¡Toca!", t);
        } else if (def.accion === "mantener" && !k.ocupada(est) && a.progreso < 0.02) this._pista(ctx, x, y - 82, "Mantén pulsado", t);
        this._anillo(ctx, bx, by, a.progreso, "#6bd66b", ICONO[est]);
      } else if (e === "bloqueada") {
        const s = 1 + Math.sin(t * 8) * 0.08;
        ctx.save(); ctx.translate(x, y - 64); ctx.scale(s, s);
        ctx.fillStyle = "#ffd166"; ctx.shadowColor = "rgba(0,0,0,0.25)"; ctx.shadowBlur = 8; circulo(ctx, 0, 0, 26); ctx.fill(); ctx.shadowColor = "transparent";
        this._icono(ctx, "voltear", 0, 0, 1.1, "#8a5a00");
        ctx.restore();
        const primera = this.cocina.huecos[est].findIndex((b) => b && b.bloqueado && !b.agarrado);
        if (primera === i) { const z = this.Z.estaciones[est]; this._pista(ctx, z.x + z.w / 2, z.y + z.h - 26, "¡Dale la vuelta!", t); }
      } else if (e === "lista") {
        const q = k.quemadura(est, i);
        if (q > 0.5) {
          const parp = Math.sin(t * (10 + q * 10)) > 0;
          ctx.save(); ctx.fillStyle = parp ? "#ff7a3a" : "#ffb35a"; ctx.shadowColor = "rgba(0,0,0,0.25)"; ctx.shadowBlur = 6; circulo(ctx, bx, by, 22); ctx.fill(); ctx.restore();
          this._icono(ctx, "fuego", bx, by, 0.7, "#fff");
        } else {
          const b = Math.max(0, 1 - (t - (a._t || (a._t = t))) * 3);
          ctx.save(); ctx.fillStyle = "#4cc35a"; ctx.shadowColor = "rgba(0,0,0,0.25)"; ctx.shadowBlur = 6; circulo(ctx, bx, by, 22 + b * 8); ctx.fill(); ctx.restore();
          this._icono(ctx, "bien", bx, by, 0.9, "#fff");
        }
      }
      if (e !== "lista") a._t = 0;
    }

    _pista(ctx, x, y, texto, t) {
      ctx.save();
      ctx.globalAlpha = 0.85 + Math.sin(t * 5) * 0.15;
      this._chapa(ctx, x, y, texto, "rgba(75,58,90,0.85)");
      ctx.restore();
    }

    // ---------------------------------------------------------------- guía (primeros niveles)
    //
    // Una mano señala el siguiente paso del pedido más antiguo: qué coger, dónde llevarlo y a qué
    // mesa servirlo. Sale del plan de la receta (datos), no de reglas escritas a mano.
    siguientePaso() {
      const k = this.cocina, cm = this.comensales, Z = this.Z;
      const m = cm.mesas.filter((x) => x.estado === "esperando").sort((a, b) => a.paciencia - b.paciencia)[0];
      if (!m) return null;
      const pd = m.pedido.find((p) => !p.servido);
      const receta = R.RECETAS[pd.receta];
      // el plato para este pedido: uno que ya vaya hacia esa receta, o uno vacío
      const platos = k.huecos.emplatado;
      let i = platos.findIndex((p) => p && p.contenido.length && p.contenido.every((a) => [...receta.requiere, ...receta.extras].some(([g, e]) => g === a.ing && e === a.estado)));
      if (i < 0) i = platos.findIndex((p) => p && !p.contenido.length);
      if (i < 0) return k.sucios ? { a: Z.estaciones.fregadero.huecos[0], toque: true } : null;
      const plato = platos[i], hp = Z.estaciones.emplatado.huecos[i];
      const rec = R.recetaDe(plato.contenido, k.recetas);
      if (rec && rec.id === pd.receta) return { de: hp, a: [Z.mesas[m.i][0], Z.mesas[m.i][1]] };
      const falta = R.plan(pd.receta).find((c) => !plato.contenido.some((a) => a.ing === c.ing && a.estado === c.estado));
      if (!falta) return null;
      const donde = (ing, estado) => {
        for (const [est, hs] of Object.entries(k.huecos)) { if (est === "emplatado") continue; const j = hs.findIndex((a) => a && a.ing === ing && (!estado || a.estado === estado)); if (j >= 0) return { est, j, a: hs[j] }; }
        return null;
      };
      const celda = (ing) => { const c = this.celdaDespensa(R.despensa().indexOf(ing)); return [c.x + c.w / 2, c.y + c.h / 2]; };
      const pasos = falta.montaje ? null : falta.pasos;
      if (!pasos) return null;   // (la pizza, sin guía: los primeros niveles no la piden)
      const listo = donde(falta.ing, falta.estado);
      if (listo) return { de: Z.estaciones[listo.est].huecos[listo.j], a: hp };
      const enCamino = donde(falta.ing);
      if (enCamino) {
        const est = enCamino.est, a = enCamino.a, pos = Z.estaciones[est].huecos[enCamino.j];
        if (a.objetivo && a.hecho !== est) return { a: pos, toque: this.C.estaciones[est].accion === "toques" || a.bloqueado, mantener: this.C.estaciones[est].accion === "mantener" };
        const sig = pasos[pasos.indexOf(est) + 1];
        return sig ? { de: pos, a: Z.estaciones[sig].huecos[0] } : { de: pos, a: hp };
      }
      return pasos.length ? { de: celda(falta.ing), a: Z.estaciones[pasos[0]].huecos[0] } : { de: celda(falta.ing), a: hp };
    }

    _guia(ctx, t) {
      const p = this.siguientePaso();
      if (!p) return;
      let x, y;
      if (p.de) {
        const f = (t * 0.6) % 1, e = f < 0.15 ? 0 : f > 0.85 ? 1 : (f - 0.15) / 0.7, s = e * e * (3 - 2 * e);
        x = p.de[0] + (p.a[0] - p.de[0]) * s; y = p.de[1] + (p.a[1] - p.de[1]) * s;
        ctx.save(); ctx.globalAlpha = 0.5; ctx.strokeStyle = "#fff"; ctx.lineWidth = 6; ctx.setLineDash([4, 14]); ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(p.de[0], p.de[1]); ctx.lineTo(p.a[0], p.a[1]); ctx.stroke(); ctx.restore();
      } else { x = p.a[0]; y = p.a[1] + (p.toque ? Math.abs(Math.sin(t * 6)) * -14 : 0); }
      this._mano(ctx, x + 18, y + 20, p.mantener ? 0.92 : 1);
    }

    _mano(ctx, x, y, s) {
      ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(-0.35);
      ctx.shadowColor = "rgba(0,0,0,0.3)"; ctx.shadowBlur = 8; ctx.shadowOffsetY = 4;
      ctx.fillStyle = "#fff"; ctx.strokeStyle = "#4a3a32"; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-6, 0); ctx.lineTo(-6, -34); ctx.arc(0, -34, 6, Math.PI, 0); ctx.lineTo(6, -6);
      ctx.lineTo(18, -8); ctx.quadraticCurveTo(26, -6, 24, 4); ctx.lineTo(22, 22); ctx.quadraticCurveTo(18, 34, 4, 34); ctx.lineTo(-8, 34);
      ctx.quadraticCurveTo(-18, 30, -20, 18); ctx.lineTo(-20, 4); ctx.quadraticCurveTo(-18, -4, -6, 0); ctx.closePath();
      ctx.fill(); ctx.shadowColor = "transparent"; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(6, -6); ctx.lineTo(6, 8); ctx.moveTo(14, -7); ctx.lineTo(14, 8); ctx.stroke();
      ctx.restore();
    }

    // ---------------------------------------------------------------- comedor

    _comedor(ctx, t) {
      const cm = this.comensales;
      cm.mesas.forEach((m, i) => {
        const [x, y] = this.Z.mesas[i];
        // platos servidos en la mesa
        const servidos = m.pedido.filter((p) => p.servido);
        servidos.forEach((p, j) => {
          const px = x + (servidos.length === 1 ? 0 : j ? 46 : -46), py = y + 10;
          const comido = m.estado === "comiendo" ? Math.min(1, m.t / this.C.comer) : m.estado === "marchando" ? 1 : 0;
          ctx.save();
          if (comido > 0.7) { ctx.translate(px, py); D.vajilla(ctx, 36); ctx.restore(); return; }
          ctx.globalAlpha = 1 - comido * 0.3;
          D.receta(ctx, p.receta, px, py, 0.72 - comido * 0.25);
          ctx.restore();
        });
        // comensales
        const asientos = this.asientos(i, m.clientes.length);
        m.clientes.forEach((c, j) => {
          const [cx, cy, lado] = asientos[j];
          let esc = 1, alfa = 1, dy = 0;
          if (m.estado === "llegando") { const p = Math.min(1, m.t / 0.9); esc = 0.5 + 0.5 * p + Math.sin(p * Math.PI) * 0.15; alfa = p; }
          if (m.estado === "marchando") { const p = Math.min(1, m.t / this.C.irse); alfa = 1 - p; dy = m.contentos ? -Math.abs(Math.sin(p * Math.PI * 3)) * 30 : p * 20; }
          ctx.save(); ctx.globalAlpha = alfa; ctx.translate(cx, cy + dy); ctx.scale(esc * 1.25, esc * 1.25);
          this._cliente(ctx, c, lado, m, t);
          ctx.restore();
        });
        if (m.estado === "esperando" || m.estado === "llegando") this._bocadillo(ctx, m, x, y - 140, t);
        if (m.estado === "comiendo" && Math.random() < 0.02) this.corazones(x, y - 70, 1);
      });
    }

    _cliente(ctx, c, lado, m, t) {
      const bob = Math.sin(t * 2.2 + c.fase) * 2;
      const paciencia = this.comensales.paciencia(m);
      const prisa = m.estado === "esperando" && paciencia < 0.3 && !this.comensales.libre;
      const temblor = prisa ? Math.sin(t * 30) * 1.5 : 0;
      const come = m.estado === "comiendo";
      ctx.save(); ctx.translate(temblor, bob);
      sombra(ctx, 0, 36, 34, 10, 0.25);
      // cuerpo (camiseta) y brazos hacia la mesa
      ctx.fillStyle = c.ropa; rr(ctx, -24, -6, 48, 46, 18); ctx.fill();
      ctx.fillStyle = "rgba(0,0,0,0.12)"; rr(ctx, -24, 24, 48, 16, 10); ctx.fill();
      ctx.fillStyle = c.ropa;
      const brazo = come ? Math.sin(t * 10) * 8 : 0;
      rr(ctx, lado > 0 ? 10 : -46, 2 - brazo, 36, 14, 7); ctx.fill();
      ctx.fillStyle = c.piel; circulo(ctx, lado * 46, 9 - brazo, 7); ctx.fill();
      // cabeza: piel, y el pelo por arriba y por detrás (la cara mira a la mesa)
      const hy = -26, R0 = 25;
      ctx.fillStyle = c.piel; circulo(ctx, 0, hy, R0); ctx.fill();
      const P = c.peinado;
      if (P === "coleta") { ctx.fillStyle = c.pelo; elipse(ctx, -lado * 27, hy + 6, 9, 15, lado * 0.5); ctx.fill(); }
      if (P === "moño") { ctx.fillStyle = c.pelo; circulo(ctx, -lado * 4, hy - 26, 11); ctx.fill(); }
      ctx.save();
      circulo(ctx, 0, hy, R0 + (P === "rizos" ? 4 : 0)); ctx.clip();
      ctx.fillStyle = c.pelo;
      ctx.beginPath();
      ctx.moveTo(-40, hy - 40); ctx.lineTo(40, hy - 40);
      // por delante (hacia la mesa) el pelo llega hasta la frente; por detrás, hasta la nuca
      ctx.lineTo(lado * 40, hy - (P === "flequillo" ? 2 : 8));
      ctx.quadraticCurveTo(lado * 4, hy - (P === "flequillo" ? 4 : 12), -lado * 6, hy + 4);
      ctx.lineTo(-lado * 14, hy + 40); ctx.lineTo(-lado * 40, hy + 40);
      ctx.closePath(); ctx.fill();
      ctx.restore();
      if (P === "rizos") { ctx.fillStyle = c.pelo; for (let i = 0; i < 7; i++) { const a = Math.PI * (1.05 + i * 0.15); circulo(ctx, Math.cos(a) * 22 - lado * 2, hy + Math.sin(a) * 22, 8); ctx.fill(); } }
      if (P === "gorra") {
        ctx.fillStyle = this._oscuro(c.ropa);
        ctx.beginPath(); ctx.arc(0, hy - 3, R0 + 1, Math.PI, Math.PI * 2); ctx.closePath(); ctx.fill();
        rr(ctx, lado > 0 ? 6 : -36, hy - 8, 30, 8, 4); ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.35)"; elipse(ctx, -lado * 6, hy - 16, 8, 4); ctx.fill();
      }
      ctx.fillStyle = "rgba(255,255,255,0.18)"; elipse(ctx, -lado * 8, hy - 16, 9, 4, -0.3); ctx.fill();
      // cara (mirando a la mesa)
      const fx = lado * 13, fy = hy + 4;
      ctx.fillStyle = "#3a2a25";
      if (m.estado === "marchando" && m.contentos || come) { ctx.lineWidth = 2.5; ctx.strokeStyle = "#3a2a25"; ctx.beginPath(); ctx.arc(fx, fy - 2, 4, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
      else { circulo(ctx, fx, fy - 2, 3.2); ctx.fill(); }
      ctx.fillStyle = "rgba(255,120,120,0.35)"; circulo(ctx, fx + lado * 2, fy + 7, 5); ctx.fill();
      ctx.strokeStyle = "#7a3a2a"; ctx.lineWidth = 2.5; ctx.beginPath();
      if (prisa || (m.estado === "marchando" && !m.contentos)) ctx.arc(fx + lado * 4, fy + 14, 5, Math.PI * 1.15, Math.PI * 1.85);
      else if (come) { const b = Math.abs(Math.sin(t * 10)) * 4; ctx.ellipse(fx + lado * 4, fy + 10, 4, 1 + b, 0, 0, TAU); }
      else ctx.arc(fx + lado * 4, fy + 7, 5, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();
      if (prisa) { ctx.fillStyle = "#8fd3ff"; ctx.beginPath(); ctx.moveTo(-lado * 16, hy - 20); ctx.quadraticCurveTo(-lado * 22, hy - 8, -lado * 16, hy - 6); ctx.quadraticCurveTo(-lado * 10, hy - 8, -lado * 16, hy - 20); ctx.fill(); }
      ctx.restore();
    }

    _bocadillo(ctx, m, x, y, t) {
      const n = m.pedido.length, w = n === 1 ? 144 : 252, h = 112;
      const pac = this.comensales.paciencia(m);
      const aparecer = m.estado === "llegando" ? Math.min(1, m.t / 0.9) : 1;
      const rech = this.mesaNo.get(m.i), sacudir = rech && t - rech < 0.4 ? Math.sin((t - rech) * 50) * 8 : 0;
      ctx.save(); ctx.translate(x + sacudir, y + 50); ctx.scale(aparecer, aparecer); ctx.translate(0, -50);
      ctx.save(); ctx.shadowColor = "rgba(70,40,20,0.25)"; ctx.shadowBlur = 12; ctx.shadowOffsetY = 4;
      ctx.fillStyle = "#fffdf8"; rr(ctx, -w / 2, -h / 2, w, h, 22); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-14, h / 2 - 2); ctx.lineTo(0, h / 2 + 16); ctx.lineTo(14, h / 2 - 2); ctx.fill();
      ctx.restore();
      m.pedido.forEach((p, j) => {
        const px = n === 1 ? 0 : j ? 60 : -60;
        ctx.save(); if (p.servido) ctx.globalAlpha = 0.35;
        D.receta(ctx, p.receta, px, -12, 0.8);
        ctx.restore();
        if (p.servido) { ctx.fillStyle = "#4cc35a"; circulo(ctx, px + 26, -30, 14); ctx.fill(); this._icono(ctx, "bien", px + 26, -30, 0.6, "#fff"); }
      });
      if (!this.comensales.libre) {
        const bw = w - 40, bh = 14;
        ctx.fillStyle = "#e9e2d8"; rr(ctx, -bw / 2, h / 2 - 22, bw, bh, 7); ctx.fill();
        const color = pac > 0.6 ? "#5cc85a" : pac > 0.3 ? "#f2c23a" : (Math.sin(t * 12) > 0 ? "#ef5a4a" : "#ff8a6a");
        ctx.fillStyle = color; rr(ctx, -bw / 2, h / 2 - 22, Math.max(bh, bw * pac), bh, 7); ctx.fill();
      }
      ctx.restore();
    }

    // ---------------------------------------------------------------- utensilios y papelera

    _utensilios(ctx, t) {
      for (const u of this.Z.utensilios.orden) {
        const r = this.rectUtensilio(u), enUso = this.utensiliosEnUso.get(u) || this.utensiliosFisicos.get(u);
        if (this.seleccionado === u) { ctx.save(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 6; ctx.shadowColor = "#fff6a0"; ctx.shadowBlur = 16; rr(ctx, r.x - 4, r.y - 4, r.w + 8, r.h + 8, 22); ctx.stroke(); ctx.restore(); }
        if (enUso) {
          ctx.save(); ctx.globalAlpha = 0.25; D.utensilio(ctx, u, r.x + r.w / 2, r.y + r.h / 2 - 4, 1.05); ctx.restore();
        } else D.utensilio(ctx, u, r.x + r.w / 2, r.y + r.h / 2 - 4, 1.05);
        if (this.cocina && !this.C.utensilios[u].estaciones.some((e) => this.cocina.activa(e))) {
          ctx.fillStyle = "rgba(236,228,214,0.7)"; rr(ctx, r.x, r.y, r.w, r.h - 10, 18); ctx.fill();
        }
      }
      // papelera: se abre si se arrastra algo encima
      const p = this.Z.estaciones.papelera, [x, y] = p.huecos[0];
      const abierta = this.arrastres.some((a) => a.destino && a.destino.est === "papelera");
      ctx.save(); ctx.translate(x, y + 6);
      sombra(ctx, 0, 46, 44, 10, 0.25);
      const g = ctx.createLinearGradient(-36, 0, 36, 0);
      g.addColorStop(0, "#5aa86b"); g.addColorStop(0.5, "#7cc88b"); g.addColorStop(1, "#4a9a5b");
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-34, -24); ctx.lineTo(34, -24); ctx.lineTo(28, 44); ctx.lineTo(-28, 44); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.lineWidth = 3; for (const dx of [-12, 0, 12]) { ctx.beginPath(); ctx.moveTo(dx, -14); ctx.lineTo(dx * 0.85, 36); ctx.stroke(); }
      ctx.save(); ctx.translate(-36, -26); ctx.rotate(abierta ? -0.9 : 0);
      ctx.fillStyle = "#3f8a50"; rr(ctx, 0, -10, 72, 12, 5); ctx.fill(); rr(ctx, 26, -18, 20, 10, 4); ctx.fill();
      ctx.restore();
      ctx.restore();
    }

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
      const vivas = [];
      for (const p of this.particulas) {
        p.edad += dt;
        if (p.edad >= p.vida) continue;
        vivas.push(p);
        p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        const f = 1 - p.edad / p.vida;
        ctx.save(); ctx.globalAlpha = Math.min(1, f * 1.5); ctx.fillStyle = p.color;
        if (p.tipo === "vapor" || p.tipo === "humo") { const r = p.tam * (1 + (1 - f) * 1.5); ctx.globalAlpha = f * 0.8; circulo(ctx, p.x, p.y, r); ctx.fill(); }
        else if (p.tipo === "chispa") { ctx.translate(p.x, p.y); ctx.rotate(p.edad * 4); const r = p.tam * f; ctx.beginPath(); for (let i = 0; i < 8; i++) { const rr2 = i % 2 ? r * 0.35 : r; ctx.lineTo(Math.cos((i * Math.PI) / 4) * rr2, Math.sin((i * Math.PI) / 4) * rr2); } ctx.fill(); }
        else if (p.tipo === "confeti" || p.tipo === "trozo") { ctx.translate(p.x, p.y); ctx.rotate(p.giro * p.edad * 3); ctx.fillRect(-p.tam / 2, -p.tam / 3, p.tam, p.tam * 0.66); }
        else if (p.tipo === "corazon") { ctx.translate(p.x, p.y); const s = p.tam / 20; ctx.scale(s, s); ctx.beginPath(); ctx.moveTo(0, 6); ctx.bezierCurveTo(-14, -4, -8, -16, 0, -8); ctx.bezierCurveTo(8, -16, 14, -4, 0, 6); ctx.fill(); }
        else { circulo(ctx, p.x, p.y, p.tam); ctx.fill(); }
        ctx.restore();
      }
      this.particulas = vivas;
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

  raiz.TCEscena = Escena;
})(typeof self !== "undefined" ? self : this);
