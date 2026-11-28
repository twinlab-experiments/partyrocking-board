// Tiny Chefs: escena, el comedor (mesas, comensales, bocadillos de los pedidos, avisos), el
// recetario y la mano guía. Son métodos de TCEscena (escena.js).
(function (raiz) {
  "use strict";
  const D = raiz.TCDibujo, R = raiz.TCRecetas;
  const { rr, circulo, elipse, sombra, TAU, hash } = D;
  const { COLOR_UTENSILIO, ICONO, BOCADILLO } = raiz.TCEscena;

  Object.assign(raiz.TCEscena.prototype, {
    // ---------------------------------------------------------------- guía (primeros niveles)
    // (en los niveles con `guia` y en cualquier nivel hasta completarlo por primera vez)
    guia() { const p = this.partida; return !!p.nivel.guia || !p.niveles.completado(p.indice); },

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
        for (const [est, hs] of Object.entries(k.huecos)) { if (est === "emplatado") continue; const j = hs.findIndex((a) => a && a.ing === ing && (!estado || a.estado === estado)); if (j >= 0) return { est, j, a: hs[j], pos: Z.estaciones[est].huecos[j] }; }
        return null;
      };
      const celda = (ing) => { const c = this.celdaDespensa(this.despensa().indexOf(ing)); return [c.x + c.w / 2, c.y + c.h / 2]; };
      // el siguiente gesto para llevar el componente c hasta `destino`
      const hacia = (c, destino) => {
        const listo = donde(c.ing, c.estado);
        if (listo) return { de: listo.pos, a: destino };
        const enCamino = donde(c.ing);
        if (enCamino && c.pasos.includes(enCamino.est)) {
          const { est, a, pos } = enCamino;
          if (a.objetivo && a.hecho !== est) return { a: pos, toque: this.C.estaciones[est].accion === "toques" || a.bloqueado, mantener: this.C.estaciones[est].accion === "mantener" };
          const sig = c.pasos[c.pasos.indexOf(est) + 1];
          return { de: pos, a: sig ? Z.estaciones[sig].huecos[0] : destino };
        }
        return { de: celda(c.ing), a: c.pasos.length ? Z.estaciones[c.pasos[0]].huecos[0] : destino };
      };
      if (!falta.montaje) return hacia(falta, hp);
      // la pizza: montar sus partes en el horno, hornear y al plato
      const h = Z.estaciones[falta.estacion].huecos[0], enHorno = k.item(falta.estacion, 0);
      if (enHorno && enHorno.ing === falta.ing) {
        if (enHorno.estado === falta.estado) return { de: h, a: hp };
        return enHorno.espera > 0 ? { a: h, toque: true } : null;     // (horneándose: a esperar)
      }
      const parte = falta.partes.find((q) => !k.montaje.some((a) => a.ing === q.ing));
      return parte ? hacia(parte, h) : null;
    },

    // ¿Se toca el bocadillo de un pedido? {mesa, j, receta}

    bocadilloEn(x, y) {
      for (const m of this.comensales.mesas) {
        if (m.estado !== "esperando" && m.estado !== "llegando") continue;
        const [cx, cy0] = this.Z.mesas[m.i], cy = cy0 - BOCADILLO.dy, n = m.pedido.length, w = n === 1 ? BOCADILLO.w1 : BOCADILLO.w2;
        if (Math.abs(x - cx) > w / 2 || Math.abs(y - cy) > BOCADILLO.h / 2 + 8) continue;
        const j = n === 1 ? 0 : x < cx ? 0 : 1;
        return { mesa: m.i, j, receta: m.pedido[j].receta };
      }
      return null;
    },

    _recetario(ctx, t) {
      const r = this.recetario;
      if (!r) return;
      if (t - r.t > 9 || !this.comensales.quiere(r.mesa, r.receta)) { this.recetario = null; return; }
      const receta = R.RECETAS[r.receta];
      const fila = (ing, estado, pasos) => {
        const f = [{ a: { ing, estado: "crudo" } }];
        let e = "crudo";
        for (const est of pasos) { const tr = R.TRANSFORMACIONES.find(([i, d, s2]) => i === ing && d === e && s2 === est); e = tr ? tr[3] : e; f.push({ est, a: { ing, estado: e } }); }
        return f;
      };
      const filas = [];
      let extras = receta.extras;
      for (const c of R.plan(r.receta)) {
        if (c.montaje) {
          const partes = c.partes.map((q) => q.ing);
          for (const q of c.partes) filas.push([...fila(q.ing, q.estado, q.pasos), { est: c.estacion }]);
          filas.push([{ a: { ing: c.ing, estado: "crudo", partes } }, { est: c.estacion, a: { ing: c.ing, estado: c.estado, partes } }, { plato: true }]);
          extras = R.montajeDe(c.estacion).extras;
        } else filas.push([...fila(c.ing, c.estado, c.pasos), { plato: true }]);
      }
      const ingNivel = this.cocina.ingredientes;
      extras = extras.filter(([ing]) => ingNivel.has(ing));
      const PASO = 118, FILA = 78;
      const ancho = Math.max(...filas.map((f) => f.length)) * PASO - 30 + 40;
      const w = Math.max(ancho, 320), h = 80 + filas.length * FILA + (extras.length ? 64 : 0) + 10;
      const [mx, my] = this.Z.mesas[r.mesa];
      const x = Math.max(338, mx - 100 - w), y = Math.min(1070 - h, Math.max(96, my - BOCADILLO.dy - h / 2));
      r.rect = { x, y, w, h };
      const ap = Math.min(1, (t - r.t) / 0.2);
      ctx.save();
      ctx.globalAlpha = ap;
      ctx.shadowColor = "rgba(40,20,10,0.35)"; ctx.shadowBlur = 24; ctx.shadowOffsetY = 8;
      ctx.fillStyle = "#fffaf2"; rr(ctx, x, y, w, h, 26); ctx.fill();
      ctx.shadowColor = "transparent";
      ctx.beginPath(); ctx.moveTo(x + w - 2, my - BOCADILLO.dy - 20); ctx.lineTo(x + w + 22, my - BOCADILLO.dy); ctx.lineTo(x + w - 2, my - BOCADILLO.dy + 20); ctx.fill();
      // para el jugador del otro lado de la mesa, el contenido girado 180°
      if (r.girar) { ctx.translate(x + w / 2, y + h / 2); ctx.rotate(Math.PI); ctx.translate(-(x + w / 2), -(y + h / 2)); }
      D.receta(ctx, r.receta, x + 46, y + 40, 0.5);
      ctx.fillStyle = "#3b2f2a"; ctx.font = "800 30px 'Trebuchet MS', 'Segoe UI', sans-serif"; ctx.textBaseline = "middle";
      ctx.fillText(receta.nombre, x + 84, y + 40);
      const COLOR = { tabla: "#86cc62", bol: "#f7d15c", sarten: "#f6a463", olla: "#6fcfc4", parrilla: "#f6a463", horno: "#e0574a" };
      const ICO = { tabla: "cuchillo", bol: "batidor", sarten: "fuego", olla: "gota", parrilla: "voltear", horno: "fuego" };
      filas.forEach((f, fi) => {
        const fy = y + 80 + fi * FILA + FILA / 2;
        f.forEach((c, ci) => {
          const cx = x + 40 + ci * PASO;
          if (ci > 0) {     // flecha con la estación encima
            ctx.strokeStyle = "#d9c8b4"; ctx.lineWidth = 4; ctx.lineCap = "round";
            ctx.beginPath(); ctx.moveTo(cx - PASO + 34, fy); ctx.lineTo(cx - 30, fy); ctx.lineTo(cx - 38, fy - 7); ctx.moveTo(cx - 30, fy); ctx.lineTo(cx - 38, fy + 7); ctx.stroke();
          }
          if (c.est && ci > 0 && c.a) {
            const bx = cx - PASO / 2 + 2;
            ctx.fillStyle = COLOR[c.est] || "#ccc"; circulo(ctx, bx, fy, 20); ctx.fill();
            this._icono(ctx, ICO[c.est] || "fuego", bx, fy, 0.62, "#fff");
            if (c.est === "tabla") { ctx.fillStyle = "#3b2f2a"; ctx.font = "800 16px 'Trebuchet MS', sans-serif"; ctx.textAlign = "center"; ctx.fillText("×4", bx, fy + 30); ctx.textAlign = "left"; }
            if (c.est === "bol") this._icono(ctx, "mano", bx, fy + 32, 0.55, "#b59a7a");
          }
          if (c.plato) { ctx.save(); ctx.translate(cx + 4, fy); D.vajilla(ctx, 22); ctx.restore(); }
          else if (c.a) D.comida(ctx, c.a, cx + 4, fy, 0.56);
          else if (c.est) { ctx.fillStyle = COLOR[c.est]; rr(ctx, cx - 24, fy - 22, 56, 44, 12); ctx.fill(); this._icono(ctx, ICO[c.est], cx + 4, fy, 0.8, "#fff"); }
        });
      });
      if (extras.length) {
        const ey = y + 80 + filas.length * FILA + 30;
        ctx.fillStyle = "#5cbf4f"; circulo(ctx, x + 40, ey, 18); ctx.fill();
        ctx.strokeStyle = "#fff"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x + 31, ey); ctx.lineTo(x + 49, ey); ctx.moveTo(x + 40, ey - 9); ctx.lineTo(x + 40, ey + 9); ctx.stroke();
        extras.forEach(([ing, estado], k) => D.comida(ctx, { ing, estado }, x + 100 + k * 66, ey, 0.45));
      }
      ctx.restore();
    },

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
    },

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
    },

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
          // entran andando por su lado (la izquierda, por el pasillo junto a la cocina; la derecha, por
          // la puerta) y se van igual: contentos, dando saltitos; si se cansan de esperar, despacio
          let alfa = 1, dx = 0, dy = 0, andar = 0;
          const fuera = -lado * 150;
          if (m.estado === "llegando") { const p = Math.min(1, m.t / 0.9), e = 1 - (1 - p) * (1 - p); dx = fuera * (1 - e); alfa = Math.min(1, p * 3); andar = 1 - p; }
          if (m.estado === "marchando") {
            const p = Math.min(1, m.t / this.C.irse);
            dx = fuera * p * p; alfa = 1 - p * p; andar = 1;
            dy = m.contentos ? -Math.abs(Math.sin(p * Math.PI * 3)) * 26 : 0;
          }
          if (andar) dy += -Math.abs(Math.sin(t * 16 + j)) * 6 * andar;
          const no = this.mesaNo.get(m.i), reaccion = no && t - no < 0.9 ? 1 - (t - no) / 0.9 : 0;
          ctx.save(); ctx.globalAlpha = alfa; ctx.translate(cx + dx, cy + dy); ctx.scale(1.25, 1.25);
          this._cliente(ctx, c, lado, m, t, reaccion);
          ctx.restore();
        });
        if (m.estado === "esperando" || m.estado === "llegando") this._bocadillo(ctx, m, x, y - BOCADILLO.dy, t);
        if (m.estado === "comiendo" && Math.random() < 0.02) this.corazones(x, y - 70, 1);
        if (m.estado === "comiendo" && Math.random() < 0.05) this.particula({ tipo: "trozo", x: x + (Math.random() - 0.5) * 80, y: y + 4, vx: (Math.random() - 0.5) * 60, vy: -60, g: 300, color: "#e8c27a", tam: 3, vida: 0.5 });
      });
    },

    _cliente(ctx, c, lado, m, t, reaccion = 0) {
      const bob = Math.sin(t * 2.2 + c.fase) * 2;
      const paciencia = this.comensales.paciencia(m);
      const prisa = m.estado === "esperando" && paciencia < 0.3 && !this.comensales.libre;
      const temblor = prisa ? Math.sin(t * 30) * 1.5 : 0;
      const come = m.estado === "comiendo";
      ctx.save(); ctx.translate(temblor, bob);
      sombra(ctx, 0, 36, 34, 10, 0.25);
      // cuerpo (camiseta) y brazos hacia la mesa
      const brazo = come ? Math.sin(t * 10) * 8 : 0;
      const S = raiz.TCSprites, conSprites = !!(S && S.imagen("customers/cabeza.png"));
      // (con sprites: capas en gris teñidas con sus colores, con el lienzo de x −60…60, y −80…50;
      // miran a la derecha y se reflejan para el otro lado de la mesa)
      const capa = (ruta, color, dy = 0) => {
        // los que miran a la izquierda tienen su propia capa (con la luz bien); si no, se refleja
        const izq = lado < 0 && S.tenida(ruta.replace(".png", "-izq.png"), color);
        const img = izq || S.tenida(ruta, color);
        if (!img) return;
        ctx.save(); if (!izq) ctx.scale(lado, 1); ctx.drawImage(img, -60, -80 + dy, 120, 130); ctx.restore();
      };
      if (conSprites) {
        capa("customers/cuerpo.png", c.ropa);
        capa("customers/brazo.png", c.ropa, -brazo);
        capa("customers/mano.png", c.piel, -brazo);
      } else {
        ctx.fillStyle = c.ropa; rr(ctx, -24, -6, 48, 46, 18); ctx.fill();
        ctx.fillStyle = "rgba(0,0,0,0.12)"; rr(ctx, -24, 24, 48, 16, 10); ctx.fill();
        ctx.fillStyle = c.ropa;
        rr(ctx, lado > 0 ? 10 : -46, 2 - brazo, 36, 14, 7); ctx.fill();
        ctx.fillStyle = c.piel; circulo(ctx, lado * 46, 9 - brazo, 7); ctx.fill();
      }
      if (come) {   // tenedor que va del plato a la boca
        ctx.strokeStyle = "#b9c1c8"; ctx.lineWidth = 3; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(lado * 46, 9 - brazo); ctx.lineTo(lado * 58, 1 - brazo); ctx.stroke();
      }
      // reacción a un plato que no han pedido: niegan con la cabeza
      if (reaccion) ctx.rotate(Math.sin(t * 30) * 0.12 * reaccion);
      // cabeza: piel, y el pelo por arriba y por detrás (la cara mira a la mesa)
      const hy = -26, R0 = 25;
      const P = c.peinado;
      if (conSprites) {
        capa("customers/cabeza.png", c.piel);
        capa(`customers/pelo-${P === "gorra" ? "corto" : P === "moño" ? "mono" : P}.png`, c.pelo);
        if (P === "gorra") capa("customers/gorra.png", this._oscuro(c.ropa));
      } else {
      ctx.fillStyle = c.piel; circulo(ctx, 0, hy, R0); ctx.fill();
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
      }
      // detalles para que no sean todos iguales (salen de su `fase`, sin cambiar el azar del nivel)
      const rasgo = Math.floor(c.fase * 1000);
      if (rasgo % 4 === 0 && P !== "gorra") {      // lazo
        ctx.fillStyle = "#ff6b8a";
        ctx.beginPath(); ctx.moveTo(-lado * 10, hy - 24); ctx.lineTo(-lado * 22, hy - 32); ctx.lineTo(-lado * 22, hy - 16); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(-lado * 10, hy - 24); ctx.lineTo(lado * 2, hy - 32); ctx.lineTo(lado * 2, hy - 16); ctx.closePath(); ctx.fill();
        circulo(ctx, -lado * 10, hy - 24, 4); ctx.fill();
      }
      // cara (mirando a la mesa)
      const fx = lado * 13, fy = hy + 4;
      ctx.fillStyle = "#3a2a25";
      if (m.estado === "marchando" && m.contentos || come) { ctx.lineWidth = 2.5; ctx.strokeStyle = "#3a2a25"; ctx.beginPath(); ctx.arc(fx, fy - 2, 4, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
      else { circulo(ctx, fx, fy - 2, 3.2); ctx.fill(); }
      ctx.fillStyle = "rgba(255,120,120,0.35)"; circulo(ctx, fx + lado * 2, fy + 7, 5); ctx.fill();
      if (rasgo % 3 === 1) { ctx.strokeStyle = "#3b2f2a"; ctx.lineWidth = 2; circulo(ctx, fx, fy - 2, 7); ctx.stroke(); ctx.beginPath(); ctx.moveTo(fx - lado * 7, fy - 3); ctx.lineTo(fx - lado * 16, fy - 5); ctx.stroke(); }   // gafas
      if (rasgo % 5 === 2) { ctx.fillStyle = "rgba(160,90,50,0.55)"; for (const [ox, oy] of [[0, 6], [5, 9], [-4, 9]]) { circulo(ctx, fx + lado * (4 + ox), fy + oy, 1.3); ctx.fill(); } }   // pecas
      ctx.strokeStyle = "#7a3a2a"; ctx.lineWidth = 2.5; ctx.beginPath();
      if (prisa || reaccion || (m.estado === "marchando" && !m.contentos)) ctx.arc(fx + lado * 4, fy + 14, 5, Math.PI * 1.15, Math.PI * 1.85);
      else if (come) { const b = Math.abs(Math.sin(t * 10)) * 4; ctx.ellipse(fx + lado * 4, fy + 10, 4, 1 + b, 0, 0, TAU); }
      else ctx.arc(fx + lado * 4, fy + 7, 5, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();
      if (reaccion) {    // un «?» encima
        ctx.save(); ctx.globalAlpha *= Math.min(1, reaccion * 2);
        ctx.font = "900 30px 'Trebuchet MS', sans-serif"; ctx.textAlign = "center"; ctx.lineWidth = 6; ctx.strokeStyle = "#fff"; ctx.fillStyle = "#ef7f5a";
        ctx.strokeText("?", lado * 6, hy - 34); ctx.fillText("?", lado * 6, hy - 34); ctx.restore();
      }
      if (prisa) { ctx.fillStyle = "#8fd3ff"; ctx.beginPath(); ctx.moveTo(-lado * 16, hy - 20); ctx.quadraticCurveTo(-lado * 22, hy - 8, -lado * 16, hy - 6); ctx.quadraticCurveTo(-lado * 10, hy - 8, -lado * 16, hy - 20); ctx.fill(); }
      ctx.restore();
    },

    _bocadillo(ctx, m, x, y, t) {
      const n = m.pedido.length, w = n === 1 ? BOCADILLO.w1 : BOCADILLO.w2, h = BOCADILLO.h;
      const pac = this.comensales.paciencia(m);
      const aparecer = m.estado === "llegando" ? Math.min(1, m.t / 0.9) : 1;
      const rech = this.mesaNo.get(m.i), sacudir = rech && t - rech < 0.4 ? Math.sin((t - rech) * 50) * 8 : 0;
      ctx.save(); ctx.translate(x + sacudir, y + 50); ctx.scale(aparecer, aparecer); ctx.translate(0, -50);
      // (sombra simple, sin desenfoque: se dibuja en cada fotograma para cada mesa)
      ctx.fillStyle = "rgba(70,40,20,0.16)"; rr(ctx, -w / 2 + 2, -h / 2 + 6, w, h, 22); ctx.fill();
      ctx.fillStyle = "#fffdf8"; rr(ctx, -w / 2, -h / 2, w, h, 22); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-14, h / 2 - 2); ctx.lineTo(0, h / 2 + 16); ctx.lineTo(14, h / 2 - 2); ctx.fill();
      m.pedido.forEach((p, j) => {
        const px = n === 1 ? 0 : j ? 56 : -56;
        ctx.save(); if (p.servido) ctx.globalAlpha = 0.35;
        D.receta(ctx, p.receta, px, -12, 0.68);
        ctx.restore();
        if (p.servido) { ctx.fillStyle = "#4cc35a"; circulo(ctx, px + 24, -28, 13); ctx.fill(); this._icono(ctx, "bien", px + 24, -28, 0.55, "#fff"); }
      });
      if (!this.comensales.libre) {
        // paciencia: una carita (contenta, seria, preocupada) y la barra; en rojo, además, a rayas
        const bh = 14, bx = -w / 2 + 40, bw = w / 2 - 14 - bx, by = h / 2 - 22;
        const color = pac > 0.6 ? "#5cc85a" : pac > 0.3 ? "#f2c23a" : (Math.sin(t * 12) > 0 ? "#ef5a4a" : "#ff8a6a");
        this._carita(ctx, -w / 2 + 24, by + bh / 2, pac > 0.6 ? 1 : pac > 0.3 ? 0 : -1, color);
        ctx.fillStyle = "#e9e2d8"; rr(ctx, bx, by, bw, bh, 7); ctx.fill();
        ctx.fillStyle = color; rr(ctx, bx, by, Math.max(bh, bw * pac), bh, 7); ctx.fill();
        if (pac <= 0.3) {
          ctx.save(); rr(ctx, bx, by, Math.max(bh, bw * pac), bh, 7); ctx.clip();
          ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.lineWidth = 4;
          for (let k = -2; k < 12; k++) { const sx = bx + k * 12 + ((t * 30) % 12); ctx.beginPath(); ctx.moveTo(sx, by + bh); ctx.lineTo(sx + 10, by); ctx.stroke(); }
          ctx.restore();
        }
      }
      ctx.restore();
    },

    // Carita de paciencia: 1 contenta, 0 seria, -1 preocupada.

    _carita(ctx, x, y, gesto, color) {
      ctx.save();
      ctx.fillStyle = color; circulo(ctx, x, y, 13); ctx.fill();
      ctx.fillStyle = "#3b2f2a"; circulo(ctx, x - 4.5, y - 3, 1.8); ctx.fill(); circulo(ctx, x + 4.5, y - 3, 1.8); ctx.fill();
      ctx.strokeStyle = "#3b2f2a"; ctx.lineWidth = 2.2; ctx.lineCap = "round"; ctx.beginPath();
      if (gesto > 0) ctx.arc(x, y + 1, 5, 0.2 * Math.PI, 0.8 * Math.PI);
      else if (gesto < 0) ctx.arc(x, y + 8, 5, 1.2 * Math.PI, 1.8 * Math.PI);
      else { ctx.moveTo(x - 4, y + 5); ctx.lineTo(x + 4, y + 5); }
      ctx.stroke();
      ctx.restore();
    },

    // Aviso grande sobre el comedor («¡Hora punta!»), girado también para el otro lado si hace falta.
    anunciar(texto, color = "#ef7f5a") { this.anuncio = { texto, color, t: this.t }; },

    _anuncio(ctx, t) {
      const a = this.anuncio;
      if (!a) return;
      const e = t - a.t;
      if (e > 2.6) { this.anuncio = null; return; }
      const s = e < 0.25 ? 0.6 + (e / 0.25) * 0.5 : e < 0.4 ? 1.1 - ((e - 0.25) / 0.15) * 0.1 : 1;
      const dibujar = (girar) => {
        ctx.save();
        ctx.globalAlpha = Math.min(1, (2.6 - e) * 3);
        ctx.translate(1640, girar ? 380 : 700); if (girar) ctx.rotate(Math.PI); ctx.scale(s, s);
        ctx.font = "900 54px 'Trebuchet MS', 'Segoe UI', sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        const w = ctx.measureText(a.texto).width + 70;
        ctx.shadowColor = "rgba(0,0,0,0.3)"; ctx.shadowBlur = 16; ctx.shadowOffsetY = 6;
        ctx.fillStyle = a.color; rr(ctx, -w / 2, -48, w, 96, 48); ctx.fill();
        ctx.shadowColor = "transparent"; ctx.fillStyle = "#fff"; ctx.fillText(a.texto, 0, 3);
        ctx.restore();
      };
      dibujar(false);
      if (this.dosLados) dibujar(true);
    },
  });
})(typeof self !== "undefined" ? self : this);
