// Tiny Chefs: escena, la cocina en cada fotograma: lo que hay en cada estación a medio
// transformar, fuegos, vapor, burbujas, insignias de estado y la barra de utensilios.
// Son métodos de TCEscena (escena.js).
(function (raiz) {
  "use strict";
  const D = raiz.TCDibujo, R = raiz.TCRecetas;
  const { rr, circulo, elipse, sombra, TAU, hash } = D;
  const { COLOR_UTENSILIO, ICONO, BOCADILLO } = raiz.TCEscena;

  Object.assign(raiz.TCEscena.prototype, {
    _dinamico(ctx, t, dt) {
      const S = raiz.TCSprites;
      const k = this.cocina, Z = this.Z.estaciones;
      const agitar = (est) => { const a = this.anim[est]; return a && a.no && t - a.no < 0.35 ? Math.sin((t - a.no) * 60) * 6 * (1 - (t - a.no) / 0.35) : 0; };

      // tabla (una o dos cosas a la vez)
      if (k.activa("tabla")) {
        const hs = Z.tabla.huecos, s = hs.length > 1 ? 0.95 : 1.25;
        ctx.save(); ctx.translate(agitar("tabla"), 0);
        hs.forEach(([x, y], i) => { const a = k.item("tabla", i); if (a) this._transicion(ctx, a, x, y, s, "tabla", i); });
        const an = this.anim.tabla || {}, g = an.golpe;
        if (g && t - g < 0.25) {     // el cuchillo baja
          const p = (t - g) / 0.25, [x, y] = hs[an.i || 0] || hs[0];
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
        if (!(S && S.estacion(ctx, "sarten-sarten", Z.sarten))) {      // (sin sprite, la sartén dibujada)
          sombra(ctx, x, y + 46, 96, 18, 0.35);
          const g = ctx.createRadialGradient(x - 20, y - 20, 10, x, y, 86);
          g.addColorStop(0, "#56565f"); g.addColorStop(1, "#24242a");
          ctx.fillStyle = g; circulo(ctx, x, y, 82); ctx.fill();
          ctx.fillStyle = "#1b1b20"; circulo(ctx, x, y, 66); ctx.fill();
          ctx.strokeStyle = "rgba(255,255,255,0.12)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, 74, 3.6, 5.2); ctx.stroke();
        }
        if (a) this._transicion(ctx, a, x, y - salto, 1.05, "sarten");
        ctx.restore();
        if (cocinando && Math.random() < 0.25) this.particula({ tipo: "chispa", x: x + (Math.random() - 0.5) * 100, y: y + (Math.random() - 0.5) * 60, vx: (Math.random() - 0.5) * 80, vy: -80 - Math.random() * 60, color: "#fff3c4", tam: 3, vida: 0.4 });
        if (a && a.hecho === "sarten" && Math.random() < 0.06) this.vapor(x, y - 30);
      }
      // olla
      if (k.activa("olla")) {
        const [x, y0] = Z.olla.huecos[0], a = k.item("olla", 0);
        if (a && !a.agarrado && a.estado !== "quemado") this._fuego(ctx, x + 4, y0, t);
        ctx.save(); ctx.translate(agitar("olla"), 0);
        const hierve = a && !a.agarrado && a.estado !== "quemado";
        const conSprite = !!(S && S.estacion(ctx, "olla-olla", Z.olla));
        const y = conSprite ? y0 - 14 : y0;          // (la superficie del agua del sprite)
        if (!conSprite) {
          sombra(ctx, x, y + 50, 100, 20, 0.35);
          ctx.fillStyle = "#c2342e"; for (const s of [-1, 1]) { rr(ctx, x + s * 92 - 16, y - 16, 32, 20, 8); ctx.fill(); }
          const g = ctx.createLinearGradient(x - 84, 0, x + 84, 0);
          g.addColorStop(0, "#d8463c"); g.addColorStop(0.5, "#f26a5c"); g.addColorStop(1, "#b52f27");
          ctx.fillStyle = g; circulo(ctx, x, y, 84); ctx.fill();
          ctx.fillStyle = "#e7ecef"; circulo(ctx, x, y, 72); ctx.fill();
          const ga = ctx.createRadialGradient(x - 20, y - 20, 10, x, y, 70);
          ga.addColorStop(0, hierve ? "#e6f6ff" : "#d6eefc"); ga.addColorStop(1, hierve ? "#a9d8f3" : "#b9e0f5");
          ctx.fillStyle = ga; circulo(ctx, x, y, 66); ctx.fill();
        }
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
        const cols = Math.floor((z.w - 80) / 44) + 1;      // (las brasas llenan la parrilla, sea del ancho que sea)
        if (algo) for (let i = 0; i < cols * 2; i++) { ctx.fillStyle = `rgba(255,${120 + ((t * 3 + i) % 1) * 100 | 0},40,${0.35 + 0.3 * Math.sin(t * 5 + i)})`; circulo(ctx, z.x + 50 + (i % cols) * 44, z.y + 110 + Math.floor(i / cols) * 60, 9); ctx.fill(); }
        ctx.strokeStyle = "#1a1c20"; ctx.lineWidth = 7; ctx.lineCap = "round";
        for (let x = z.x + 44; x < z.x + z.w - 36; x += 26) { ctx.beginPath(); ctx.moveTo(x, z.y + 86); ctx.lineTo(x, z.y + z.h - 52); ctx.stroke(); }
        ctx.strokeStyle = "#4a4e56"; ctx.lineWidth = 3;
        for (let x = z.x + 44; x < z.x + z.w - 36; x += 26) { ctx.beginPath(); ctx.moveTo(x - 1, z.y + 86); ctx.lineTo(x - 1, z.y + z.h - 52); ctx.stroke(); }
        if (algo && this.ef) {
          this.seguir("parrilla-ascuas", "ascuas", z.x + z.w / 2, z.y + z.h - 70, { ancho: z.w - 90, ritmo: 7 });
          z.huecos.forEach(([x, y], i) => { const a = k.item("parrilla", i); if (a && !a.agarrado && a.estado !== "quemado") this.seguir("parrilla" + i, "fuego", x, y + 30, { ancho: 110, escala: 0.85, ritmo: 40, capa: "parrilla" }); });
          this.ef.dibujar(ctx, "parrilla");
        }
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
        if (encendido && this.ef) {        // detrás de las llamas, fuego de partículas que se mueve, y ascuas que escapan
          this.seguir("horno", "fuego", cx, z.y + 178, { ancho: 96, escala: 1.05, capa: "horno" });
          this.seguir("horno-ascuas", "ascuas", cx, z.y + 150, { ancho: 70, ritmo: 3 });
          this.ef.dibujar(ctx, "horno");
        }
        for (let i = 0; i < 6; i++) {
          const fl = Math.sin(t * 9 + i * 1.7) * 6, w = 18 + hash(i) * 10;
          if (!encendido) { ctx.fillStyle = `rgba(255,${110 + i * 12},50,${0.35 + Math.sin(t * 2 + i) * 0.15})`; circulo(ctx, cx - 40 + i * 16, z.y + 168, 7); ctx.fill(); continue; }
          const llama = S && S.imagen("effects/fuego.png");
          if (llama) { const lw = w * 1.6, lh = (52 + fl * 2) * 1.45; ctx.drawImage(llama, cx - 40 + i * 16 - lw / 2, z.y + 166 - lh * 0.8, lw, lh); continue; }
          ctx.fillStyle = ["#ffb43a", "#ff7a2a", "#ffd25a"][i % 3];
          ctx.beginPath(); ctx.ellipse(cx - 40 + i * 16, z.y + 166 - (encendido ? 18 : 6) - fl, w * 0.5, encendido ? 26 + fl : 10, 0, 0, TAU); ctx.fill();
        }
        if (encendido) { const g = ctx.createRadialGradient(cx, z.y + 150, 10, cx, z.y + 150, 110); g.addColorStop(0, "rgba(255,180,80,0.45)"); g.addColorStop(1, "rgba(255,180,80,0)"); ctx.fillStyle = g; circulo(ctx, cx, z.y + 150, 110); ctx.fill(); }
        // bandeja (con sprite, ya está en el del horno)
        if (!(S && S.imagen("stations/horno.png"))) {
          ctx.fillStyle = "#b9b2a6"; elipse(ctx, x, y + 6, 70, 42); ctx.fill();
          ctx.fillStyle = "#d6cfc3"; elipse(ctx, x, y + 2, 64, 37); ctx.fill();
          ctx.fillStyle = "rgba(120,100,80,0.18)"; elipse(ctx, x + 6, y + 6, 40, 20); ctx.fill();
        }
        if (a) this._transicion(ctx, a, x, y, 1.12, "horno");
        else if (k.montaje.length) this._montaje(ctx, x, y);
        if (a && a.espera > 0 && !a.agarrado) this._arranque(ctx, a, x, y, t);
      }
      // fregadero: platos sucios, agua y espuma; y la pila de platos limpios
      if (k.activa("fregadero")) {
        const z = Z.fregadero, [x, y] = z.huecos[0];
        const n = Math.min(4, k.sucios);
        for (let i = 0; i < n; i++) {
          ctx.save(); ctx.translate(x - 18 + i * 12, y + 10 - i * 8); ctx.rotate(-0.3 + i * 0.2);
          D.vajilla(ctx, 40, false, true);
          if (!D.hay("dishes/plato-sucio.png")) { ctx.fillStyle = "rgba(170,110,60,0.45)"; for (let j = 0; j < 4; j++) { elipse(ctx, Math.cos(j * 1.7 + i) * 14, Math.sin(j * 1.7 + i) * 12, 6, 4); ctx.fill(); } }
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
          const sp = Z.emplatado.huecos.length > 2 ? 0.92 : 1.15;
          ctx.save();
          if (p.agarrado) ctx.globalAlpha = 0.3;
          D.plato(ctx, p.contenido, px, py, sp, k.recetas);
          ctx.restore();
          const r = R.recetaDe(p.contenido, k.recetas);
          if (r && !p.agarrado) {
            const pul = 1 + Math.sin(t * 5) * 0.04;
            ctx.save();      // brillo: un aro ancho y suave y otro fino (sin desenfoque)
            ctx.strokeStyle = "rgba(156,255,122,0.35)"; ctx.lineWidth = 14; circulo(ctx, px, py, 54 * sp * pul); ctx.stroke();
            ctx.strokeStyle = "rgba(120,230,90,0.95)"; ctx.lineWidth = 5; ctx.stroke(); ctx.restore();
            if (Math.random() < 0.05) this.chispas(px + (Math.random() - 0.5) * 100, py - 40, 1, "#fffbd0");
          }
          if (p.sazonado > 0 && p.sazonado < 1) this._anillo(ctx, px + 50, py - 52, p.sazonado, "#b590e0", null);
          if (p.sazonado >= 1) { ctx.fillStyle = "#3a2c25"; for (let j = 0; j < 10; j++) { circulo(ctx, px - 30 + hash(j + p.id) * 60, py - 26 + hash(j + 3 + p.id) * 50, 1.6); ctx.fill(); } }
        });
      }
      // insignias de estado en cada estación (progreso, listo, cuidado, dar la vuelta)
      // las estaciones de los locales (escena-locales.js)
      if (this._dinamicoLocales) this._dinamicoLocales(ctx, t, agitar);
      for (const est of ["tabla", "bol", "sarten", "olla", "parrilla", "horno", ...(raiz.TCEscena.NUEVAS || [])]) {
        if (!k.activa(est) || !Z[est]) continue;
        Z[est].huecos.forEach(([x, y], i) => this._insignia(ctx, est, i, x, y, t));
      }
    },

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
    },

    _montaje(ctx, x, y) {
      const m = this.cocina.montaje;
      if (this.cocina.montajeAgarrado) { ctx.save(); ctx.globalAlpha = 0.3; D.comida(ctx, { ing: "pizza", estado: "crudo", partes: m.map((a) => a.ing) }, x, y, 1.05); ctx.restore(); return; }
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
    },

    // Pizza recién montada: cuenta atrás para hornear, los extras que aún caben y «¡Toca!».

    _arranque(ctx, a, x, y, t) {
      const total = this.C.estaciones.horno.arranque;
      const mt = R.montajeDe("horno");
      const extras = mt.extras.filter(([ing]) => this.cocina.ingredientes.has(ing) && !(a.partes || []).includes(ing));
      extras.forEach(([ing, estado], k) => {
        const bx = x - (extras.length - 1) * 34 + k * 68, by = y - 92 + Math.sin(t * 3 + k) * 3;
        ctx.save(); ctx.globalAlpha = 0.8;
        ctx.fillStyle = "rgba(255,255,255,0.9)"; circulo(ctx, bx, by, 27); ctx.fill();
        D.comida(ctx, { ing, estado }, bx, by, 0.44);
        ctx.fillStyle = "#5cbf4f"; circulo(ctx, bx + 20, by - 18, 10); ctx.fill();
        ctx.strokeStyle = "#fff"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(bx + 15, by - 18); ctx.lineTo(bx + 25, by - 18); ctx.moveTo(bx + 20, by - 23); ctx.lineTo(bx + 20, by - 13); ctx.stroke();
        ctx.restore();
      });
      this._anillo(ctx, x + 74, y - 70, a.espera / total, "#ff8a3a", "fuego");
      this._pista(ctx, x, y + 62, "¡Toca para hornear!", t);
    },

    _fuego(ctx, x, y, t) {
      const S = raiz.TCSprites, img = S && S.imagen("effects/llama.png");
      if (img) {      // llamas de pie alrededor del quemador (las de detrás quedan tapadas por la sartén o la olla)
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * TAU, f = 1 + Math.sin(t * 20 + i * 2) * 0.25;
          const w = 24 * f, h = 42 * f, px = x + Math.cos(a) * 98, py = y + Math.sin(a) * 66 + 16;
          ctx.drawImage(img, px - w / 2, py - h * 0.85, w, h);
        }
        return;
      }
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU, f = 1 + Math.sin(t * 20 + i * 2) * 0.25;
        ctx.fillStyle = i % 2 ? "rgba(90,170,255,0.9)" : "rgba(160,215,255,0.9)";
        ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * 74, y + Math.sin(a) * 74, 6 * f, 12 * f, a + Math.PI / 2, 0, TAU); ctx.fill();
      }
    },

    _anillo(ctx, x, y, p, color, icono) {
      ctx.save();
      ctx.fillStyle = "#fff"; ctx.shadowColor = "rgba(0,0,0,0.25)"; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2;
      circulo(ctx, x, y, 22); ctx.fill(); ctx.restore();
      ctx.strokeStyle = "#e6e6e6"; ctx.lineWidth = 6; circulo(ctx, x, y, 15); ctx.stroke();
      ctx.strokeStyle = color; ctx.lineCap = "round"; ctx.beginPath(); ctx.arc(x, y, 15, -Math.PI / 2, -Math.PI / 2 + p * TAU); ctx.stroke();
      if (icono) this._icono(ctx, icono, x, y, 0.5, color);
    },

    _icono(ctx, id, x, y, s, color) {
      ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
      ctx.fillStyle = color; ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.lineCap = "round"; ctx.lineJoin = "round";
      if (id === "rodillo") { ctx.rotate(-0.5); rr(ctx, -14, -6, 28, 12, 5); ctx.fill(); ctx.fillRect(-22, -2, 8, 4); ctx.fillRect(14, -2, 8, 4); }
      else if (id === "fuego") { ctx.beginPath(); ctx.moveTo(0, -16); ctx.bezierCurveTo(14, -4, 14, 12, 0, 14); ctx.bezierCurveTo(-14, 12, -14, -2, -4, -8); ctx.bezierCurveTo(-4, 0, 2, 0, 0, -16); ctx.fill(); }
      else if (id === "gota") { ctx.beginPath(); ctx.moveTo(0, -16); ctx.bezierCurveTo(12, 0, 12, 14, 0, 14); ctx.bezierCurveTo(-12, 14, -12, 0, 0, -16); ctx.fill(); }
      else if (id === "cuchillo") { ctx.rotate(-0.7); ctx.beginPath(); ctx.moveTo(-14, -3); ctx.lineTo(14, -6); ctx.quadraticCurveTo(18, 0, 14, 3); ctx.lineTo(-14, 3); ctx.fill(); ctx.fillRect(-22, -2, 10, 4); }
      else if (id === "batidor") { ctx.lineWidth = 3; for (const k of [-1, 0, 1]) { ctx.beginPath(); ctx.ellipse(k * 3, 2, 7, 13, 0, 0, TAU); ctx.stroke(); } ctx.fillRect(-2, -22, 4, 10); }
      else if (id === "bien") { ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(-3, 8); ctx.lineTo(11, -8); ctx.stroke(); }
      else if (id === "voltear") { ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, 11, -2.6, 0.4); ctx.stroke(); ctx.beginPath(); ctx.moveTo(10, 8); ctx.lineTo(12, -2); ctx.lineTo(3, 3); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.arc(0, 0, 11, 0.6, 3.5); ctx.stroke(); }
      else if (id === "mano") { ctx.beginPath(); rr(ctx, -9, -4, 18, 18, 6); ctx.fill(); rr(ctx, -3, -18, 7, 20, 3); ctx.fill(); }
      ctx.restore();
    },

    _chapa(ctx, x, y, texto, color) {
      ctx.save();
      ctx.font = "800 22px 'Trebuchet MS', 'Segoe UI', sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      const w = Math.max(44, ctx.measureText(texto).width + 22);
      ctx.fillStyle = color; ctx.shadowColor = "rgba(0,0,0,0.25)"; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2;
      rr(ctx, x - w / 2, y - 18, w, 36, 18); ctx.fill();
      ctx.shadowColor = "transparent"; ctx.fillStyle = "#fff"; ctx.fillText(texto, x, y + 1);
      ctx.restore();
    },

    _insignia(ctx, est, i, x, y, t) {
      const k = this.cocina, e = k.estadoHueco(est, i), a = k.item(est, i);
      if (!a || a.agarrado || a.espera > 0) return;
      const bx = x + (this.Z.estaciones[est].huecos.length > 1 ? 44 : 74), by = y - 70;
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
        if (this.alPunto && this.alPunto(est, i)) {       // la brasa: ¡sácalo ya, que está al punto!
          const s = 1 + Math.sin(t * 9) * 0.1;
          ctx.save(); ctx.translate(bx, by); ctx.scale(s, s); ctx.fillStyle = "#ffc93a"; ctx.shadowColor = "rgba(0,0,0,0.25)"; ctx.shadowBlur = 6; circulo(ctx, 0, 0, 24); ctx.fill(); ctx.restore();
          this._icono(ctx, "bien", bx, by, 0.9, "#8a5a00");
          this._pista(ctx, x, y - 74, "¡Al punto!", t);
        } else if (q > 0.5) {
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
    },

    _pista(ctx, x, y, texto, t) {
      ctx.save();
      ctx.globalAlpha = 0.85 + Math.sin(t * 5) * 0.15;
      this._chapa(ctx, x, y, texto, "rgba(75,58,90,0.85)");
      ctx.restore();
    },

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
      const S = raiz.TCSprites;
      if (S && S.imagen("stations/papelera-tapa.png")) {
        S.estacion(ctx, "papelera", p);
        ctx.save(); ctx.translate(x - 38, y - 30); ctx.rotate(abierta ? -0.9 : 0); ctx.translate(-(x - 38), -(y - 30));
        S.estacion(ctx, "papelera-tapa", p);
        ctx.restore();
        return;
      }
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
    },
  });
})(typeof self !== "undefined" ? self : this);
