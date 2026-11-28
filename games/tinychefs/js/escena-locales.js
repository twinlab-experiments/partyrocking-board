// Tiny Chefs: escena, lo propio de cada local (locales.js): las estaciones nuevas (tostadora,
// freidora, batidora, mesa de amasar y brasa), las decoraciones de las casillas sin estación y el
// aspecto de cada local (suelo, pared, comedor). Todo con dibujos por código; si hay sprites en
// assets/, se usan en su lugar (TCSprites.estacion / enRect). Son métodos de TCEscena (escena.js).
(function (raiz) {
  "use strict";
  const D = raiz.TCDibujo;
  const { rr, circulo, elipse, sombra, TAU, hash } = D;

  const NUEVAS = ["tostadora", "freidora", "batidora", "amasar", "brasa"];

  Object.assign(raiz.TCEscena.prototype, {
    // ---------------------------------------------------------------- estaciones (la parte fija)

    _e_tostadora(ctx, z) {
      this._madera(ctx, z.x + 4, z.y + 86, z.w - 8, z.h - 86);
      // la tostadora, cromada, con dos ranuras (en los huecos) y su palanca
      const [a, b] = z.huecos, cx = (a[0] + b[0]) / 2, y = a[1];
      sombra(ctx, cx, y + 46, 124, 16, 0.3);
      const g = ctx.createLinearGradient(cx - 120, 0, cx + 120, 0);
      g.addColorStop(0, "#aab3bb"); g.addColorStop(0.45, "#eef2f5"); g.addColorStop(1, "#98a1aa");
      ctx.fillStyle = g; rr(ctx, cx - 118, y - 44, 236, 84, 30); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.5)"; rr(ctx, cx - 100, y - 38, 200, 10, 5); ctx.fill();
      for (const [hx] of z.huecos) { ctx.fillStyle = "#30343a"; rr(ctx, hx - 40, y - 12, 80, 22, 10); ctx.fill(); }
      ctx.fillStyle = "#5b636c"; rr(ctx, cx + 112, y - 6, 18, 30, 6); ctx.fill();
    },

    _e_freidora(ctx, z) {
      this._acero(ctx, z.x + 4, z.y + 70, z.w - 8, z.h - 70, 26);
      // la cuba de aceite
      ctx.fillStyle = "#2b2e33"; rr(ctx, z.x + 18, z.y + 96, z.w - 36, z.h - 148, 14); ctx.fill();
      const g = ctx.createLinearGradient(0, z.y + 104, 0, z.y + z.h - 60);
      g.addColorStop(0, "#f2c25a"); g.addColorStop(1, "#c98a22");
      ctx.fillStyle = g; rr(ctx, z.x + 26, z.y + 104, z.w - 52, z.h - 164, 10); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.25)"; rr(ctx, z.x + 34, z.y + 110, z.w - 68, 8, 4); ctx.fill();
      // los mandos
      for (let k = 0; k < 2; k++) { ctx.fillStyle = "#e04848"; circulo(ctx, z.x + 50 + k * 30, z.y + z.h - 40, 8); ctx.fill(); }
    },

    _e_amasar(ctx, z) {
      this._bloque(ctx, z.x + 4, z.y + 70, z.w - 8, z.h - 70, 24, "#f1ece4", "#c9bfb2", 16);
      // harina espolvoreada y el rodillo apoyado arriba
      ctx.fillStyle = "rgba(255,255,255,0.75)";
      for (let i = 0; i < 18; i++) { circulo(ctx, z.x + 40 + hash(i) * (z.w - 80), z.y + 100 + hash(i + 7) * (z.h - 150), 2 + hash(i + 3) * 4); ctx.fill(); }
      this._rodillo(ctx, z.x + z.w / 2, z.y + 98, 0);
    },

    _rodillo(ctx, x, y, giro) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(giro);
      sombra(ctx, 0, 12, 80, 8, 0.2);
      ctx.fillStyle = "#c4884a"; rr(ctx, -92, -5, 26, 10, 5); ctx.fill(); rr(ctx, 66, -5, 26, 10, 5); ctx.fill();
      const g = ctx.createLinearGradient(0, -12, 0, 12); g.addColorStop(0, "#f2c98e"); g.addColorStop(1, "#c98e52");
      ctx.fillStyle = g; rr(ctx, -66, -12, 132, 24, 11); ctx.fill();
      ctx.restore();
    },

    _e_brasa(ctx, z) {
      // la chimenea de ladrillo y la base de piedra
      ctx.fillStyle = "#a0563a"; rr(ctx, z.x + 70, z.y - 30, z.w - 140, 70, 8); ctx.fill();
      ctx.strokeStyle = "rgba(255,230,210,0.35)"; ctx.lineWidth = 2;
      for (let f = 0; f < 4; f++) for (let c = 0; c < 6; c++) { const o = f % 2 ? 12 : 0; ctx.strokeRect(z.x + 70 + c * 24 + o, z.y - 30 + f * 17, 24, 17); }
      this._bloque(ctx, z.x + 4, z.y + 60, z.w - 8, z.h - 60, 28, "#a9a39b", "#77716a", 16);
      ctx.fillStyle = "#1e1a18"; rr(ctx, z.x + 20, z.y + 86, z.w - 40, z.h - 140, 12); ctx.fill();
    },

    _e_batidora(ctx, z) {
      this._madera(ctx, z.x, z.y, z.w, z.h);
      const [x, y] = z.huecos[0];
      // la base (el vaso lo dibuja el fotograma: tiembla al batir)
      sombra(ctx, x, y + 58, 60, 12, 0.3);
      ctx.fillStyle = "#3c4148"; rr(ctx, x - 46, y + 26, 92, 40, 12); ctx.fill();
      ctx.fillStyle = "#e04848"; circulo(ctx, x, y + 46, 8); ctx.fill();
    },

    // ---------------------------------------------------------------- decoraciones (casillas sin estación)

    _decor(ctx, d) {
      const S = raiz.TCSprites;
      if (S && S.enRect(ctx, `furniture/${d.id}.png`, d)) return;
      const f = this["_d_" + d.id];
      if (f) f.call(this, ctx, d);
    },

    _d_alacena(ctx, z) {           // casera: una alacena con tarros y platos
      this._madera(ctx, z.x + 10, z.y + 40, z.w - 20, z.h - 40, 26);
      for (let f = 0; f < 2; f++) {
        const y = z.y + 70 + f * 78;
        ctx.fillStyle = "#c98e52"; rr(ctx, z.x + 26, y + 50, z.w - 52, 8, 3); ctx.fill();
        for (let k = 0; k < 4; k++) {
          const x = z.x + 46 + k * 52, c = ["#e8412f", "#f2b632", "#76c043", "#5b8fc4"][(k + f) % 4];
          ctx.fillStyle = "rgba(230,240,248,0.9)"; rr(ctx, x - 16, y + 8, 32, 42, 8); ctx.fill();
          ctx.fillStyle = c; rr(ctx, x - 13, y + 22, 26, 25, 6); ctx.fill();
          ctx.fillStyle = "#e9d2b4"; rr(ctx, x - 17, y + 2, 34, 9, 4); ctx.fill();
        }
      }
    },

    _d_lenera(ctx, z) {            // braserí: leña apilada
      this._bloque(ctx, z.x + 10, z.y + 80, z.w - 20, z.h - 80, 20, "#8a817a", "#5f5852", 14);
      for (let f = 0; f < 4; f++) for (let c = 0; c < 6 - (f % 2); c++) {
        const x = z.x + 50 + c * 36 + (f % 2) * 18, y = z.y + z.h - 70 - f * 30;
        ctx.fillStyle = "#7a4a26"; circulo(ctx, x, y, 16); ctx.fill();
        ctx.fillStyle = "#d9a66a"; circulo(ctx, x, y, 11); ctx.fill();
        ctx.strokeStyle = "rgba(122,74,38,0.6)"; ctx.lineWidth = 1.5; circulo(ctx, x, y, 6); ctx.stroke();
      }
    },

    _d_refrescos(ctx, z) {         // hamburguesería: máquina de refrescos
      this._acero(ctx, z.x, z.y, z.w, z.h);
      ctx.fillStyle = "#d93a3a"; rr(ctx, z.x + 40, z.y + 20, z.w - 80, 90, 14); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.3)"; rr(ctx, z.x + 52, z.y + 28, z.w - 104, 14, 7); ctx.fill();
      for (let k = 0; k < 3; k++) {
        const x = z.x + 90 + k * 56;
        ctx.fillStyle = ["#f2b632", "#8a4a2a", "#76c043"][k]; rr(ctx, x - 16, z.y + 60, 32, 36, 6); ctx.fill();
        ctx.fillStyle = "#e9eef2"; rr(ctx, x - 14, z.y + 120, 28, 36, 5); ctx.fill();
      }
    },

    _d_barra(ctx, z) {             // hamburguesería: barra con salsas y servilletas
      this._madera(ctx, z.x, z.y, z.w, z.h);
      const y = z.y + 80;
      for (const [dx, c] of [[60, "#e0322a"], [100, "#ffcf2e"]]) {
        ctx.fillStyle = c; rr(ctx, z.x + dx - 13, y - 10, 26, 54, 9); ctx.fill();
        ctx.fillStyle = "#fff"; rr(ctx, z.x + dx - 5, y - 24, 10, 16, 3); ctx.fill();
      }
      ctx.fillStyle = "#c9d0d6"; rr(ctx, z.x + 160, y, 80, 46, 8); ctx.fill();
      ctx.fillStyle = "#fff"; for (let k = 0; k < 5; k++) { rr(ctx, z.x + 168 + k * 13, y - 14, 10, 30, 2); ctx.fill(); }
    },

    // ---------------------------------------------------------------- lo que se mueve en cada fotograma

    _dinamicoLocales(ctx, t, agitar) {
      const k = this.cocina, Z = this.Z.estaciones, S = raiz.TCSprites;
      const abierta = (id) => k.activa(id) && Z[id];

      if (abierta("tostadora")) {
        const z = Z.tostadora;
        z.huecos.forEach(([x, y], i) => {
          const a = k.item("tostadora", i);
          const tostando = a && !a.agarrado && a.objetivo && a.hecho !== "tostadora";
          if (tostando) { ctx.fillStyle = `rgba(255,120,40,${0.55 + Math.sin(t * 8 + i) * 0.2})`; rr(ctx, x - 36, y - 9, 72, 16, 8); ctx.fill(); }
          if (!a) return;
          const salta = a.hecho === "tostadora" ? -26 : tostando ? -6 : -12;     // al terminar, ¡salta!
          this._transicion(ctx, a, x, y + salta, 0.85, "tostadora", i);
        });
      }

      if (abierta("freidora")) {
        const z = Z.freidora, s = this.anim.freidora && this.anim.freidora.saltear;
        const sacude = s && t - s < 0.3 ? Math.sin(((t - s) / 0.3) * Math.PI * 4) * 6 : 0;
        z.huecos.forEach(([x, y], i) => {
          const a = k.item("freidora", i);
          const friendo = a && !a.agarrado && a.estado !== "quemado" && a.hecho !== "freidora";
          if (friendo) for (let j = 0; j < 6; j++) {
            const f = (t * 1.6 + hash(j + i * 7)) % 1;
            ctx.strokeStyle = `rgba(255,250,220,${0.9 - f})`; ctx.lineWidth = 2; circulo(ctx, x - 30 + hash(j) * 60, y + 10 - hash(j + 3) * 30, 2 + f * 5); ctx.stroke();
          }
          // la cesta
          ctx.save(); ctx.translate(sacude, a && a.hecho === "freidora" ? -10 : 0);
          ctx.strokeStyle = "#5b636c"; ctx.lineWidth = 3;
          rr(ctx, x - 44, y - 34, 88, 66, 10); ctx.stroke();
          ctx.strokeStyle = "rgba(91,99,108,0.5)"; ctx.lineWidth = 1.5;
          for (let g = -30; g <= 30; g += 12) { ctx.beginPath(); ctx.moveTo(x + g, y - 32); ctx.lineTo(x + g, y + 30); ctx.stroke(); }
          ctx.fillStyle = "#2b2e33"; rr(ctx, x - 6, y - 70, 12, 38, 5); ctx.fill();
          if (a) this._transicion(ctx, a, x, y - 4, 0.9, "freidora", i);
          ctx.restore();
          if (friendo && Math.random() < 0.08) this.vapor(x, y - 40, 1, "rgba(240,240,240,0.5)");
        });
      }

      if (abierta("batidora")) {
        const [x, y] = Z.batidora.huecos[0], a = k.item("batidora", 0);
        const bate = k.ocupada("batidora") && a && a.hecho !== "batidora";
        const tiembla = bate ? Math.sin(t * 50) * 2 : 0;
        ctx.save(); ctx.translate(tiembla + agitar("batidora"), 0);
        // el vaso de cristal
        ctx.fillStyle = "rgba(225,240,250,0.55)"; ctx.strokeStyle = "rgba(160,190,210,0.9)"; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(x - 42, y - 62); ctx.lineTo(x + 42, y - 62); ctx.lineTo(x + 32, y + 28); ctx.lineTo(x - 32, y + 28); ctx.closePath(); ctx.fill(); ctx.stroke();
        if (a) this._transicion(ctx, a, x, y - 6, 0.85, "batidora", 0);
        if (bate) { ctx.strokeStyle = "rgba(255,255,255,0.8)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y - 10, 18, t * 20, t * 20 + 4); ctx.stroke(); }
        ctx.fillStyle = "#3c4148"; rr(ctx, x - 38, y - 72, 76, 14, 6); ctx.fill();
        ctx.restore();
      }

      if (abierta("amasar")) {
        const [x, y] = Z.amasar.huecos[0], a = k.item("amasar", 0);
        if (a) this._transicion(ctx, a, x, y, 1.25, "amasar", 0);
        const g = this.anim.amasar && this.anim.amasar.golpe;
        if (g && t - g < 0.3) this._rodillo(ctx, x + Math.sin(((t - g) / 0.3) * Math.PI) * 30, y - 4, 0);
      }

      if (abierta("brasa")) {
        const z = Z.brasa;
        const algo = z.huecos.some((_, i) => { const a = k.item("brasa", i); return a && !a.agarrado && a.estado !== "quemado"; });
        // las brasas: un resplandor y trozos de carbón que brillan por los bordes (más si hay algo asándose)
        const px = z.x + 22, py = z.y + 88, pw = z.w - 44, ph = z.h - 144;
        const gl = ctx.createRadialGradient(px + pw / 2, py + ph / 2, 10, px + pw / 2, py + ph / 2, pw * 0.6);
        gl.addColorStop(0, algo ? "rgba(255,120,40,0.75)" : "rgba(170,60,25,0.35)"); gl.addColorStop(1, "rgba(60,15,5,0.2)");
        ctx.fillStyle = gl; rr(ctx, px, py, pw, ph, 10); ctx.fill();
        for (let i = 0; i < 34; i++) {
          const x = px + 10 + hash(i) * (pw - 20), y = py + 8 + hash(i + 40) * (ph - 16), r = 6 + hash(i + 80) * 6;
          const v = 0.5 + 0.5 * Math.sin(t * (3 + hash(i) * 3) + i);
          ctx.fillStyle = algo ? `rgb(${255},${110 + v * 90 | 0},${40 + v * 30 | 0})` : `rgb(${120 + v * 40 | 0},50,25)`;
          rr(ctx, x - r, y - r * 0.7, r * 2, r * 1.4, r * 0.6); ctx.fill();
          ctx.fillStyle = "rgba(35,18,12,0.85)"; rr(ctx, x - r * 0.7, y - r * 0.5, r * 1.4, r * 1.0, r * 0.4); ctx.fill();
        }
        ctx.strokeStyle = "#141414"; ctx.lineWidth = 6; ctx.lineCap = "round";
        for (let x = z.x + 36; x < z.x + z.w - 30; x += 24) { ctx.beginPath(); ctx.moveTo(x, z.y + 90); ctx.lineTo(x, z.y + z.h - 58); ctx.stroke(); }
        z.huecos.forEach(([x, y], i) => {
          const a = k.item("brasa", i);
          if (!a) return;
          const v = this.anim["brasa" + i] && this.anim["brasa" + i].voltear;
          const f = v && t - v < 0.35 ? Math.cos(((t - v) / 0.35) * Math.PI) : 1;
          ctx.save(); ctx.translate(x, y - (1 - Math.abs(f)) * 30); ctx.scale(1, Math.max(0.08, Math.abs(f)));
          this._transicion(ctx, a, 0, 0, 1.1, "brasa", i);
          ctx.restore();
          if (algo && Math.random() < 0.15) this.particula({ tipo: "chispa", x: x + (Math.random() - 0.5) * 60, y: y + 10, vx: (Math.random() - 0.5) * 40, vy: -90 - Math.random() * 60, color: "#ffb35a", tam: 3, vida: 0.6 });
        });
      }
    },

    // El hueco de la brasa está «al punto»: la carne se acaba de hacer y aún vale más.
    alPunto(est, i) {
      const a = this.cocina.item(est, i), def = this.C.estaciones[est];
      return !!(a && def.punto && a.hecho === est && a.estado !== "quemado" && a.listo <= def.punto);
    },
  });

  raiz.TCEscena.NUEVAS = NUEVAS;
})(typeof self !== "undefined" ? self : this);
