// Tiny Chefs: escena, el fondo fijo (suelo, paredes, despensa, muebles, estaciones y comedor).
// Se pinta una vez en una caché y se vuelve a pintar solo si cambia el nivel, el tamaño o los huecos.
// Son métodos de TCEscena (escena.js).
(function (raiz) {
  "use strict";
  const D = raiz.TCDibujo, R = raiz.TCRecetas;
  const { rr, circulo, elipse, sombra, TAU, hash } = D;
  const { COLOR_UTENSILIO, ICONO, BOCADILLO } = raiz.TCEscena;

  Object.assign(raiz.TCEscena.prototype, {
    _fondo() {
      const clave = [this.k, [...this.cocina.activas].sort().join(","), [...this.cocina.ingredientes].sort().join(","), this.comensales.mesas.length, this._claveHuecos].join("|");
      if (clave === this.claveFondo) return this.cache;
      this.claveFondo = clave;
      // (si hay una capa de fondo en la página, se pinta allí: se ve debajo y no hay que copiarla)
      const c = this.capaFondo || this.cache || (this.cache = document.createElement("canvas"));
      c.width = this.canvas.width; c.height = this.canvas.height;
      const ctx = c.getContext("2d");
      ctx.setTransform(this.k, 0, 0, this.k, 0, 0);
      this._pintarFondo(ctx);
      return c;
    },

    // El aspecto del local del nivel (locales.js): null en el restaurante (el de siempre).
    _tema() { const L = raiz.TCLocales, l = L && L.LOCALES[this.Z.local]; return l ? l.tema : null; },
    // Los sprites propios de un local van en su carpeta: backgrounds/casera/pared.png…
    _rutaLocal(ruta) { const l = this.Z.local; return !l || l === "restaurante" ? ruta : ruta.replace("/", `/${l}/`); },

    _pintarFondo(ctx) {
      const Z = this.Z, T = this._tema();
      // suelo de la cocina: baldosas (a cuadros en la hamburguesería)
      const [s1, s2] = T ? T.suelo : ["#e4e1da", "#dcd8d0"];
      ctx.fillStyle = T ? s2 : "#d9d6cf"; ctx.fillRect(0, 0, Z.ancho, Z.alto);
      for (let y = 90; y < Z.alto; y += 64) for (let x = 320; x < 1360; x += 64) {
        ctx.fillStyle = ((x / 64 + y / 64) | 0) % 2 ? s1 : s2;
        rr(ctx, x + 2, y + 2, 60, 60, 6); ctx.fill();
      }
      // pared del fondo y toldo
      const S0 = raiz.TCSprites;
      if (!(S0 && S0.enRect(ctx, this._rutaLocal("backgrounds/pared.png"), { x: 320, y: 0, w: 1040, h: 114 }))) {
        const gp = ctx.createLinearGradient(0, 0, 0, 120);
        gp.addColorStop(0, T ? T.pared[0] : "#f3e2c8"); gp.addColorStop(1, T ? T.pared[1] : "#ead3b2");
        ctx.fillStyle = gp; ctx.fillRect(320, 0, 1040, 112);
        ctx.fillStyle = T ? T.liston : "#c98c52"; ctx.fillRect(320, 104, 1040, 10);
        for (let x = 330; x < 1350; x += 70) { ctx.fillStyle = "rgba(160,110,60,0.18)"; ctx.fillRect(x, 0, 3, 104); }
        this._toldo(ctx, 330, 0, 1010, T ? T.toldo : undefined);
      }

      // comedor: tarima de madera (o suelo a cuadros)
      const C0 = T ? T.comedor : null;
      if (C0 && this.Z.local === "hamburgueseria") {
        for (let y = 0; y < Z.alto; y += 56) for (let x = 1360; x < 1920; x += 56) { ctx.fillStyle = ((x - 1360) / 56 + y / 56) % 2 ? C0[0] : C0[1]; ctx.fillRect(x, y, 56, 56); }
      } else {
        const tonos = C0 ? [C0[0], C0[1], C0[0], C0[1]] : ["#e8b483", "#dfa66f", "#e6b07d", "#dba26b"];
        ctx.fillStyle = C0 ? C0[1] : "#e3ad78"; ctx.fillRect(1360, 0, 560, Z.alto);
        for (let x = 1360, k = 0; x < 1920; x += 46, k++) {
          ctx.fillStyle = tonos[k % 4]; ctx.fillRect(x, 0, 44, Z.alto);
          ctx.fillStyle = "rgba(140,80,35,0.25)"; ctx.fillRect(x + 44, 0, 2, Z.alto);
          for (let y = (k * 137) % 260; y < Z.alto; y += 260) { ctx.fillStyle = "rgba(140,80,35,0.25)"; ctx.fillRect(x, y, 44, 2); }
        }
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
      // (con su sprite, si lo hay en assets/; si no, el dibujo por código)
      const S = raiz.TCSprites;
      for (const [id, z] of Object.entries(Z.estaciones)) {
        if (id === "papelera") continue;          // (va en la barra de utensilios: se dibuja con ella)
        if (S && S.estacion(ctx, id, z, (this.cocina.huecos[id] || []).length)) continue;
        const f = this["_e_" + id];
        if (f) f.call(this, ctx, z);
      }
      // las casillas sin estación: la decoración del local
      for (const d of this.Z.decor || []) this._decor(ctx, d);
      this._platosLimpiosBase(ctx);
      this._barraUtensilios(ctx);
      // estaciones cerradas: tapadas con un paño y un candado
      for (const [id, z] of Object.entries(Z.estaciones)) if (!this.cocina.activa(id)) this._cerrada(ctx, z);
      // plantas colgando en las esquinas
      this._planta(ctx, 300, 120, 1, true);
      this._planta(ctx, 1350, 70, 0.9, true);
    },

    _toldo(ctx, x, y, w, colores = ["#e0574a", "#fff3ea"]) {
      const n = Math.round(w / 56), a = w / n;
      for (let i = 0; i < n; i++) {
        ctx.fillStyle = colores[i % colores.length];
        ctx.beginPath(); ctx.moveTo(x + i * a, y); ctx.lineTo(x + (i + 1) * a, y); ctx.lineTo(x + (i + 1) * a, y + 40);
        ctx.arc(x + i * a + a / 2, y + 40, a / 2, 0, Math.PI); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = "rgba(0,0,0,0.08)"; ctx.fillRect(x, y + 36, w, 4);
    },

    // Un bloque en 2.5D: cara de arriba y frente (alto px), con sombra suave debajo.

    _bloque(ctx, x, y, w, h, alto, arriba, frente, r = 14) {
      ctx.save();
      ctx.shadowColor = "rgba(70,40,20,0.25)"; ctx.shadowBlur = 16; ctx.shadowOffsetY = 8;
      ctx.fillStyle = frente; rr(ctx, x, y, w, h, r); ctx.fill();
      ctx.restore();
      ctx.fillStyle = arriba; rr(ctx, x, y, w, h - alto, r); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.18)"; rr(ctx, x + 4, y + 3, w - 8, 6, 3); ctx.fill();
    },

    _madera(ctx, x, y, w, h, alto = 22) {
      this._bloque(ctx, x, y, w, h, alto, "#eab06a", "#bf7a3d", 16);
      ctx.strokeStyle = "rgba(160,95,40,0.25)"; ctx.lineWidth = 2;
      for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.moveTo(x + 14, y + k * (h - alto) / 4); ctx.lineTo(x + w - 14, y + k * (h - alto) / 4 + 3); ctx.stroke(); }
      // patas
      ctx.fillStyle = "#a9672f"; rr(ctx, x + 14, y + h - 4, 16, 10, 3); ctx.fill(); rr(ctx, x + w - 30, y + h - 4, 16, 10, 3); ctx.fill();
    },

    _acero(ctx, x, y, w, h, alto = 22) {
      this._bloque(ctx, x, y, w, h, alto, "#c9d0d6", "#8d979f", 14);
      const g = ctx.createLinearGradient(x, y, x + w, y + h);
      g.addColorStop(0, "rgba(255,255,255,0.35)"); g.addColorStop(0.5, "rgba(255,255,255,0)"); g.addColorStop(1, "rgba(255,255,255,0.2)");
      ctx.fillStyle = g; rr(ctx, x + 6, y + 6, w - 12, h - alto - 12, 10); ctx.fill();
    },

    _fogon(ctx, cx, cy) {
      ctx.fillStyle = "#3a3f48"; rr(ctx, cx - 100, cy - 76, 200, 152, 14); ctx.fill();
      ctx.fillStyle = "#2a2e35"; circulo(ctx, cx, cy, 66); ctx.fill();
      ctx.strokeStyle = "#555c66"; ctx.lineWidth = 4;
      for (const r of [44, 60]) { circulo(ctx, cx, cy, r); ctx.stroke(); }
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * 30, cy + Math.sin(a) * 30); ctx.lineTo(cx + Math.cos(a) * 70, cy + Math.sin(a) * 70); ctx.stroke(); }
      ctx.fillStyle = "#dfe4e9"; for (const dx of [-80, 80]) { circulo(ctx, cx + dx, cy + 58, 8); ctx.fill(); }
    },

    _e_tabla(ctx, z) {
      this._madera(ctx, z.x, z.y, z.w, z.h);
      const cx = z.x + z.w / 2, cy = z.y + 92;
      sombra(ctx, cx, cy + 66, 120, 18, 0.25);
      ctx.fillStyle = "#c07d3d"; rr(ctx, cx - 118, cy - 70 + 8, 236, 148, 22); ctx.fill();
      const g = ctx.createLinearGradient(0, cy - 70, 0, cy + 70);
      g.addColorStop(0, "#f2c88f"); g.addColorStop(1, "#dca266");
      ctx.fillStyle = g; rr(ctx, cx - 118, cy - 74, 236, 146, 22); ctx.fill();
      ctx.strokeStyle = "rgba(170,105,50,0.3)"; ctx.lineWidth = 2;
      for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.moveTo(cx - 100, cy - 50 + k * 24); ctx.bezierCurveTo(cx - 30, cy - 46 + k * 24, cx + 30, cy - 56 + k * 24, cx + 100, cy - 50 + k * 24); ctx.stroke(); }
      ctx.fillStyle = "#c58a4c"; elipse(ctx, cx + 96, cy - 50, 9, 7); ctx.fill();
    },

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
    },

    _e_encimera(ctx, z) {
      this._bloque(ctx, z.x, z.y, z.w, z.h, 22, "#f1ece4", "#c5b9a8", 16);
      ctx.strokeStyle = "rgba(170,150,130,0.35)"; ctx.lineWidth = 2;
      for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(z.x + 20 + k * 70, z.y + 20); ctx.bezierCurveTo(z.x + 60 + k * 70, z.y + 80, z.x + 10 + k * 70, z.y + 120, z.x + 50 + k * 70, z.y + 170); ctx.stroke(); }
      for (const [x, y] of z.huecos) { ctx.fillStyle = "rgba(150,130,110,0.12)"; elipse(ctx, x, y + 10, 40, 30); ctx.fill(); }
    },

    _e_sarten(ctx, z) {
      this._madera(ctx, z.x, z.y, z.w, z.h);
      const [cx, cy] = z.huecos[0];
      this._fogon(ctx, cx + 4, cy);
      sombra(ctx, cx, cy + 50, 100, 20, 0.35);
      ctx.save(); ctx.translate(cx, cy);
      ctx.fillStyle = "#2b2b30"; rr(ctx, 60, 30, 92, 22, 10); ctx.fill();
      ctx.fillStyle = "#3d3d44"; ctx.save(); ctx.rotate(0.45); rr(ctx, 64, -12, 92, 22, 10); ctx.fill(); ctx.restore();
      ctx.restore();
    },

    _e_olla(ctx, z) {
      this._madera(ctx, z.x, z.y, z.w, z.h);
      const [cx, cy] = z.huecos[0];
      this._fogon(ctx, cx + 4, cy);
    },

    _e_emplatado(ctx, z) {
      this._acero(ctx, z.x, z.y, z.w, z.h);
      for (const [x, y] of z.huecos) { ctx.fillStyle = "rgba(90,100,110,0.15)"; elipse(ctx, x, y + 6, 60, 54); ctx.fill(); }
    },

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
    },

    _e_parrilla(ctx, z) {
      // campana
      ctx.fillStyle = "#b9c1c8"; ctx.beginPath(); ctx.moveTo(z.x + 60, z.y - 16); ctx.lineTo(z.x + z.w - 60, z.y - 16); ctx.lineTo(z.x + z.w - 20, z.y + 44); ctx.lineTo(z.x + 20, z.y + 44); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#d5dbe0"; rr(ctx, z.x + z.w / 2 - 48, z.y - 112, 96, 100, 6); ctx.fill();
      ctx.fillStyle = "#9aa3ab"; for (let k = 0, n = Math.floor((z.w - 120) / 40); k < n; k++) rr(ctx, z.x + 70 + k * 40, z.y + 10, 24, 6, 3), ctx.fill();
      this._acero(ctx, z.x + 4, z.y + 56, z.w - 8, z.h - 56, 26);
      ctx.fillStyle = "#2a2d33"; rr(ctx, z.x + 24, z.y + 76, z.w - 48, z.h - 120, 12); ctx.fill();
    },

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
    },

    _platosLimpiosBase(ctx) {
      if (!this.cocina.activa("emplatado")) return;
      const { x, y } = this.Z.platosLimpios;
      this._acero(ctx, x - 6, y - 64, 140, 150, 20);
    },

    _e_papelera(ctx, z) {
      // (va en la barra de utensilios; se dibuja allí, con la tapa que se abre)
    },

    _barraUtensilios(ctx) {
      const z = this.Z.utensilios, p = this.Z.estaciones.papelera;
      this._bloque(ctx, z.x - 10, z.y - 6, p.x + p.w - z.x + 22, z.h + 12, 18, "#eab06a", "#bf7a3d", 22);
      for (const u of z.orden) {
        const r = this.rectUtensilio(u);
        this._bloque(ctx, r.x, r.y, r.w, r.h, 10, COLOR_UTENSILIO[u], this._oscuro(COLOR_UTENSILIO[u]), 18);
        ctx.fillStyle = "rgba(255,255,255,0.25)"; rr(ctx, r.x + 8, r.y + 8, r.w - 16, r.h * 0.35, 12); ctx.fill();
      }
      this._bloque(ctx, p.x, p.y + 10, p.w, p.h - 20, 10, "#d7dde2", "#9aa4ad", 18);
    },

    _oscuro(c) {
      const n = parseInt(c.slice(1), 16), f = 0.72;
      return `rgb(${((n >> 16) & 255) * f | 0},${((n >> 8) & 255) * f | 0},${(n & 255) * f | 0})`;
    },

    _despensa(ctx) {
      const d = this.Z.despensa, S = raiz.TCSprites;
      // (con sprite: la estantería con sus casillas; si no, dibujada)
      const conSprite = !!(S && S.enRect(ctx, "furniture/despensa.png", d));
      if (!conSprite) {
        const T = this._tema();
        this._bloque(ctx, d.x - 8, d.y - 14, d.w + 16, d.h + 30, 22, T ? T.despensa[0] : "#d39252", T ? T.despensa[1] : "#a8692f", 22);
        ctx.fillStyle = "#f6e6cf"; rr(ctx, d.x, d.y - 4, d.w, d.h + 2, 16); ctx.fill();
      }
      const ings = this.despensa();
      for (let i = 0; i < d.columnas * d.filas; i++) {
        const c = this.celdaDespensa(i);
        const ing = ings[i];
        const activo = ing && this.cocina.ingredientes.has(ing);
        if (!conSprite) {
          ctx.save();
          ctx.shadowColor = "rgba(120,80,40,0.25)"; ctx.shadowBlur = 8; ctx.shadowOffsetY = 4;
          ctx.fillStyle = activo ? "#fffaf2" : "#efe2cc"; rr(ctx, c.x, c.y, c.w, c.h, 16); ctx.fill();
          ctx.restore();
          ctx.fillStyle = "rgba(230,200,160,0.35)"; rr(ctx, c.x + 6, c.y + c.h - 18, c.w - 12, 12, 6); ctx.fill();
        } else if (!activo) { ctx.fillStyle = "rgba(220,200,170,0.45)"; rr(ctx, c.x, c.y, c.w, c.h, 14); ctx.fill(); }
        if (!ing) continue;
        ctx.save();
        if (!activo) { ctx.globalAlpha = 0.22; ctx.filter = "grayscale(1)"; }
        D.comida(ctx, { ing, estado: "crudo" }, c.x + c.w / 2, c.y + c.h / 2 + 2, Math.min(c.w, c.h) / 92);
        ctx.restore();
      }
    },

    _mesa(ctx, i, activa) {
      const [x, y] = this.Z.mesas[i];
      ctx.fillStyle = activa ? "rgba(255,240,220,0.35)" : "rgba(255,240,220,0.12)"; rr(ctx, x - 180, y - 90, 360, 186, 26); ctx.fill();
      if (!activa) ctx.globalAlpha = 0.45;
      // (con sprite: la mesa con sus sillas y la plantita, todas iguales)
      const S = raiz.TCSprites, T = this._tema();
      if (S && S.enRect(ctx, this._rutaLocal("furniture/mesa.png"), { x: x - 180, y: y - 90, w: 360, h: 186 })) { ctx.globalAlpha = 1; return; }
      for (const s of [-1, 1]) this._silla(ctx, x + s * 132, y + 10, s);
      if (T && (this.Z.local === "casera" || this.Z.local === "pizzeria")) {      // mantel de cuadros
        this._bloque(ctx, x - 92, y - 58, 184, 128, 22, T.mesa[0], this._oscuro(T.mesa[1]), 14);
        ctx.save(); rr(ctx, x - 92, y - 58, 184, 106, 14); ctx.clip();
        ctx.fillStyle = T.mesa[1]; ctx.globalAlpha *= 0.55;
        for (let k = 0; k < 8; k++) { ctx.fillRect(x - 92 + k * 24, y - 58, 12, 106); ctx.fillRect(x - 92, y - 58 + k * 24, 184, 12); }
        ctx.restore();
      } else {
        this._bloque(ctx, x - 92, y - 58, 184, 128, 22, T ? T.mesa[0] : "#e9a865", T ? T.mesa[1] : "#b8743a", 14);
        ctx.strokeStyle = "rgba(160,95,40,0.25)"; ctx.lineWidth = 2;
        for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.moveTo(x - 80, y - 58 + k * 26); ctx.lineTo(x + 80, y - 58 + k * 26); ctx.stroke(); }
      }
      this._maceta(ctx, x, y - 8, 0.5);
      ctx.globalAlpha = 1;
    },

    _silla(ctx, x, y, s) {
      this._bloque(ctx, x - 30, y - 34, 60, 76, 12, "#d08b4b", "#9e5f2a", 10);
      this._bloque(ctx, x - 30 + (s > 0 ? -10 : 52), y - 40, 18, 88, 10, "#c47c3d", "#8e5223", 7);
    },

    _maceta(ctx, x, y, s) {
      const S = raiz.TCSprites;
      if (s === 1 && S && S.enRect(ctx, "furniture/maceta.png", { x: x - 40, y: y - 50, w: 80, h: 82 })) return;
      ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
      sombra(ctx, 0, 30, 34, 10, 0.25);
      ctx.fillStyle = "#c8693d"; ctx.beginPath(); ctx.moveTo(-24, 0); ctx.lineTo(24, 0); ctx.lineTo(18, 32); ctx.lineTo(-18, 32); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#df8252"; rr(ctx, -27, -6, 54, 10, 4); ctx.fill();
      const hojas = ["#4f9e3a", "#6dbb4a", "#3f8a30", "#7ccb57"];
      for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i - 4) * 0.36; ctx.fillStyle = hojas[i % 4]; ctx.save(); ctx.translate(0, -4); ctx.rotate(a + Math.PI / 2); elipse(ctx, 0, -22, 9, 22); ctx.fill(); ctx.restore(); }
      ctx.restore();
    },

    _planta(ctx, x, y, s, colgante = false) {
      ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
      const S = raiz.TCSprites;
      if (S && S.enRect(ctx, "backgrounds/planta.png", { x: -90, y: -90, w: 180, h: 180 })) { ctx.restore(); return; }
      const hojas = ["#4f9e3a", "#6dbb4a", "#3f8a30", "#7ccb57"];
      for (let i = 0; i < 16; i++) {
        const a = hash(i) * TAU, r = 20 + hash(i + 5) * 50;
        ctx.fillStyle = hojas[i % 4];
        ctx.save(); ctx.translate(Math.cos(a) * r * 0.8, Math.sin(a) * r * (colgante ? 1.2 : 0.6)); ctx.rotate(a); elipse(ctx, 0, 0, 22, 11); ctx.fill(); ctx.restore();
      }
      ctx.restore();
    },

    _pizarra(ctx, x, y) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(0.12);
      const S = raiz.TCSprites;
      if (!(S && S.enRect(ctx, "backgrounds/pizarra.png", { x: -6, y: -6, w: 92, h: 132 }))) {
        ctx.fillStyle = "#a8692f"; rr(ctx, -6, -6, 92, 132, 8); ctx.fill();
        ctx.fillStyle = "#2f3a36"; rr(ctx, 2, 2, 76, 116, 4); ctx.fill();
      }
      // gorro de cocinero dibujado con tiza
      ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(28, 34, 10, Math.PI * 0.8, Math.PI * 1.9); ctx.arc(40, 28, 12, Math.PI, 0); ctx.arc(52, 34, 10, Math.PI * 1.1, Math.PI * 0.2); ctx.lineTo(50, 50); ctx.lineTo(30, 50); ctx.closePath(); ctx.stroke();
      for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(16, 66 + k * 12); ctx.lineTo(64 - (k % 2) * 14, 66 + k * 12); ctx.stroke(); }
      ctx.restore();
    },

    _cerrada(ctx, z) {
      ctx.save();
      ctx.fillStyle = "rgba(236,228,214,0.82)"; rr(ctx, z.x - 2, z.y - 2, z.w + 4, z.h + 4, 18); ctx.fill();
      ctx.strokeStyle = "rgba(180,160,130,0.6)"; ctx.setLineDash([10, 8]); ctx.lineWidth = 3; rr(ctx, z.x + 6, z.y + 6, z.w - 12, z.h - 12, 14); ctx.stroke();
      ctx.setLineDash([]);
      const cx = z.x + z.w / 2, cy = z.y + z.h / 2;
      ctx.fillStyle = "rgba(150,125,95,0.55)"; rr(ctx, cx - 20, cy - 6, 40, 32, 8); ctx.fill();
      ctx.strokeStyle = "rgba(150,125,95,0.55)"; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(cx, cy - 6, 13, Math.PI, 0); ctx.stroke();
      ctx.restore();
    },
  });
})(typeof self !== "undefined" ? self : this);
