// Circle & Snap: los dos guías y sus animaciones.
//
// Los huecos son fijos: «bluey» propone los retos y «bingo» ayuda y celebra (config.js, guias). Su
// aspecto sale del paquete activo, por este orden:
//   - si existe assets/privados/personajes.json, los recursos autorizados (ver abajo);
//   - si están sus sprites, las guías ORIGINALES ilustradas del proyecto (ilustrado.js): el zorro
//     (hueco bluey) y la liebre (hueco bingo), en reposo y celebrando; se animan con
//     transformaciones (respirar, botar, inclinarse al hablar, saludar, señalar) como los privados;
//   - si no, los cachorros PROVISIONALES originales (arte-personajes.js), por capas: respiran,
//     parpadean, mueven las orejas, la cola y los brazos, y la cara (ojos y boca) se dibuja aquí;
//   - si existe assets/privados/personajes.json (recursos autorizados que aporta la familia, fuera de
//     Git), sus imágenes sustituyen a los provisionales. Este código no dibuja esos personajes: solo
//     muestra los ficheros aportados, con transformaciones (respirar, botar, inclinarse, estirarse)
//     y cambiando de imagen según la pose si el paquete trae varias.
//
// assets/privados/personajes.json (todas las imágenes, relativas a assets/privados/):
//   { "bluey": { "alto": 380, "apoyo": [0.5, 0.97], "voltear": false,
//                "poses": { "reposo": "a.png", "hablar": "a-habla.png", "señalar": "…", "saludar": "…",
//                           "sorpresa": "…", "alegria": "…", "celebrar": "…", "parpadeo": "…" } },
//     "bingo": { … } }
// Solo «reposo» es obligatoria; las demás poses que falten usan reposo con su movimiento.
//
// Poses: reposo · hablar · señalar (hacia un punto) · saludar · sorpresa · alegria · celebrar.
(function (raiz) {
  "use strict";
  const A = raiz.CSArte;
  const PROVISIONAL = { bluey: "cachorro-a", bingo: "cachorro-b" };
  // Las guías originales ilustradas (sprites de la fábrica, con su caja alrededor de los pies).
  const ILUSTRADAS = {
    bluey: { reposo: "ilustrado/guias/zorro-reposo", celebrar: "ilustrado/guias/zorro-celebrar" },
    bingo: { reposo: "ilustrado/guias/liebre-reposo", celebrar: "ilustrado/guias/liebre-celebrar" },
  };
  // Las de un hueco si están cargados sus sprites (la de reposo es obligatoria), o null.
  const ilustradaPara = (hueco, pintor) => {
    const I = ILUSTRADAS[hueco];
    return I && pintor && pintor.hay(I.reposo) ? { reposo: I.reposo, celebrar: pintor.hay(I.celebrar) ? I.celebrar : I.reposo } : null;
  };
  const POSES = ["reposo", "hablar", "señalar", "saludar", "sorpresa", "alegria", "celebrar", "parpadeo"];

  // ---------------------------------------------------------------- paquete autorizado (opcional)
  function cargarPrivados(base = "assets/privados/") {
    if (typeof fetch === "undefined" || new URLSearchParams(location.search).get("privados") === "0") return Promise.resolve(null);
    return fetch(base + "personajes.json").then((r) => (r.ok ? r.json() : null)).then((def) => {
      if (!def) return null;
      const out = {};
      return Promise.all(Object.entries(def).map(([hueco, d]) => {
        if (!PROVISIONAL[hueco] || !d || !d.poses || !d.poses.reposo) return null;
        const imgs = {};
        return Promise.all(Object.entries(d.poses).filter(([p]) => POSES.includes(p)).map(([pose, ruta]) => new Promise((ok) => {
          const im = new Image();
          im.onload = () => { imgs[pose] = im; ok(); };
          im.onerror = () => ok();
          im.src = base + ruta;
        }))).then(() => { if (imgs.reposo) out[hueco] = { ...d, imgs }; });
      })).then(() => (Object.keys(out).length ? out : null));
    }).catch(() => null);
  }

  const suave = (a, b, k) => a + (b - a) * Math.min(1, k);

  class Guia {
    constructor(hueco, op) {
      this.hueco = hueco;
      this.x = op.x; this.y = op.y; this.escala = op.escala;
      this.rig = PROVISIONAL[hueco];
      this.R = A.RIGS[this.rig];
      this.privado = null;               // el paquete autorizado de este hueco, si hay
      this.ilustrada = null;             // la guía original ilustrada, si están sus sprites
      this.pose = "reposo"; this.tPose = 0; this.durPose = 0;
      this.t = Math.random() * 10;
      this.parpadeo = 2 + Math.random() * 2; this.ojosCerrados = 0;
      this.boca = 0;                     // apertura de la boca (0–1), la pone el audio al hablar
      this.hablando = false;
      this.mirar = null;                 // punto al que señala o mira (mundo)
      this.salto = 0; this.vs = 0;       // saltos de alegría (y, velocidad)
      // ángulos actuales (se acercan suavemente a los de la pose)
      this.a = { brazoD: 0.1, brazoI: -0.1, cabeza: 0, orejaD: 0, orejaI: 0, cola: 0, cuerpo: 0 };
    }

    // Pone una pose un rato (dur s; 0 = hasta que se cambie). La de hablar la decide el audio.
    poner(pose, dur = 1.6, mirar = null) {
      this.pose = pose; this.tPose = 0; this.durPose = dur; if (mirar) this.mirar = mirar;
      if (pose === "alegria" || pose === "celebrar" || pose === "sorpresa") this.vs = pose === "sorpresa" ? -380 : -560;
    }

    actualizar(dt) {
      this.t += dt; this.tPose += dt;
      if (this.durPose && this.tPose > this.durPose && this.pose !== "reposo") { this.pose = "reposo"; this.durPose = 0; }
      // saltos (con su aplastado al caer)
      if (this.vs || this.salto < 0) {
        this.vs += 2200 * dt; this.salto += this.vs * dt;
        if (this.salto >= 0) {
          this.salto = 0;
          this.vs = this.pose === "celebrar" && this.tPose < this.durPose - 0.4 ? -520 : 0;
          this.aplaste = 1;
        }
      }
      this.aplaste = Math.max(0, (this.aplaste || 0) - dt * 5);
      // parpadeo
      this.parpadeo -= dt;
      if (this.parpadeo <= 0) { this.ojosCerrados = 0.14; this.parpadeo = 2.2 + Math.random() * 3.2; }
      this.ojosCerrados = Math.max(0, this.ojosCerrados - dt);
      // ángulos objetivo de la pose
      const t = this.t, o = {};
      o.cuerpo = Math.sin(t * 1.3) * 0.015;
      o.cabeza = Math.sin(t * 0.9) * 0.05 + (this.hablando ? Math.sin(t * 7) * 0.035 : 0);
      o.brazoD = 0.08 + Math.sin(t * 1.7) * 0.05; o.brazoI = -0.08 - Math.sin(t * 1.5) * 0.05;
      o.cola = Math.sin(t * (this.pose === "alegria" || this.pose === "celebrar" ? 14 : 3)) * (this.pose === "reposo" ? 0.18 : 0.4);
      switch (this.pose) {
        case "saludar": o.brazoD = -2.5 + Math.sin(t * 9) * 0.35; o.cabeza = 0.08; break;
        case "señalar": {
          let ang = -1.2;
          if (this.mirar) {
            const dx = this.mirar.x - this.x, dy = this.mirar.y - (this.y - 140 * this.escala);
            ang = Math.atan2(-dx, dy);                 // (el brazo cuelga hacia abajo: 0 = abajo)
          }
          o.brazoD = Math.max(-3.0, Math.min(-0.3, ang)); o.cabeza = Math.max(-0.2, Math.min(0.2, (this.mirar ? (this.mirar.x - this.x) / 4000 : 0.1)));
          break;
        }
        case "sorpresa": o.brazoD = -0.9; o.brazoI = 0.9; o.cabeza = -0.06; break;
        case "alegria": o.brazoD = -2.2 + Math.sin(t * 10) * 0.25; o.brazoI = 2.2 - Math.sin(t * 10) * 0.25; break;
        case "celebrar": o.brazoD = -2.7 + Math.sin(t * 12) * 0.3; o.brazoI = 2.7 - Math.sin(t * 12 + 1) * 0.3; o.cabeza = Math.sin(t * 6) * 0.1; break;
        default: break;
      }
      // orejas: cuelgan y se balancean con la cabeza y los saltos
      o.orejaD = -this.a.cabeza * 0.8 + Math.sin(t * 2.1) * 0.05 + (this.vs ? Math.max(-0.5, Math.min(0.5, -this.vs / 1400)) : 0);
      o.orejaI = -o.orejaD;
      const k = dt * 9;
      for (const n of Object.keys(this.a)) this.a[n] = suave(this.a[n], o[n], n.startsWith("oreja") ? dt * 6 : k);
    }

    // Dónde está su mano (para que las fotos y las pistas salgan de ahí) y su cabeza.
    cabeza() { return { x: this.x, y: this.y + this.salto - 240 * this.escala }; }

    dibujar(ctx, pintor) {
      ctx.save();
      // sombra en el suelo
      ctx.fillStyle = "rgba(60,40,20,0.18)";
      ctx.beginPath(); ctx.ellipse(this.x, this.y + 2, 70 * this.escala * (1 + this.salto / 600), 14 * this.escala, 0, 0, Math.PI * 2); ctx.fill();
      ctx.translate(this.x, this.y + this.salto);
      const ap = this.aplaste || 0, respira = Math.sin(this.t * 2.2) * 0.012;
      ctx.scale(this.escala * (1 + ap * 0.08), this.escala * (1 - ap * 0.1 + respira));
      if (this.privado) this._dibujarPrivado(ctx);
      else if (this.ilustrada) this._dibujarIlustrada(ctx, pintor);
      else this._dibujarCapas(ctx, pintor);
      ctx.restore();
    }

    _dibujarPrivado(ctx) {
      const P = this.privado;
      let pose = this.pose;
      if (this.hablando && P.imgs.hablar && this.boca > 0.35) pose = "hablar";
      if (this.ojosCerrados > 0 && P.imgs.parpadeo && pose === "reposo") pose = "parpadeo";
      const img = P.imgs[pose] || P.imgs.reposo;
      const alto = P.alto || 380, k = alto / img.height, w = img.width * k;
      const [ax, ay] = P.apoyo || [0.5, 0.97];
      // movimiento sin poses propias: inclinarse al hablar, girar un poco al señalar, botar
      let rot = this.a.cuerpo + (this.hablando ? Math.sin(this.t * 7) * 0.02 : 0);
      if (this.pose === "señalar" && !P.imgs["señalar"]) rot += 0.08;
      if (this.pose === "saludar" && !P.imgs.saludar) rot += Math.sin(this.t * 9) * 0.05;
      ctx.rotate(rot);
      if (P.voltear) ctx.scale(-1, 1);
      ctx.drawImage(img, -ax * w, -ay * alto, w, alto);
    }

    // La guía original ilustrada: su dibujo de reposo o de celebración, con movimiento propio.
    _dibujarIlustrada(ctx, pintor) {
      const I = this.ilustrada, fiesta = this.pose === "alegria" || this.pose === "celebrar";
      let rot = this.a.cuerpo + (this.hablando ? Math.sin(this.t * 7) * 0.025 : 0);
      if (this.pose === "señalar") rot += this.mirar && this.mirar.x < this.x ? -0.08 : 0.08;
      if (this.pose === "saludar") rot += Math.sin(this.t * 9) * 0.06;
      if (this.pose === "sorpresa") rot -= 0.05;
      ctx.rotate(rot);
      // (al hablar, un pequeño estirón con la voz)
      if (this.hablando) ctx.scale(1, 1 + this.boca * 0.025);
      pintor.dibujar(ctx, fiesta ? I.celebrar : I.reposo, 0, 0);
    }

    _dibujarCapas(ctx, pintor) {
      const R = this.R, id = this.rig, a = this.a;
      const parte = (n) => `personajes/${id}/${n}`;
      ctx.rotate(a.cuerpo);
      // cola (detrás)
      pintor.dibujar(ctx, parte("cola"), R.cola[0], R.cola[1], { rot: a.cola });
      // brazo izquierdo de la pantalla (espejo), cuerpo, brazo derecho
      pintor.dibujar(ctx, parte("brazo"), R.brazos[1][0], R.brazos[1][1], { rot: a.brazoI, voltear: true });
      pintor.dibujar(ctx, parte("cuerpo"), 0, 0);
      pintor.dibujar(ctx, parte("brazo"), R.brazos[0][0], R.brazos[0][1], { rot: a.brazoD });
      // cabeza, orejas y cara
      ctx.save();
      ctx.translate(R.cabeza[0], R.cabeza[1]);
      ctx.rotate(a.cabeza);
      pintor.dibujar(ctx, parte("cabeza"), 0, 0);
      this._cara(ctx);
      pintor.dibujar(ctx, parte("oreja"), R.orejas[0][0], R.orejas[0][1], { rot: a.orejaD - 0.15 });
      pintor.dibujar(ctx, parte("oreja"), R.orejas[1][0], R.orejas[1][1], { rot: a.orejaI + 0.15, voltear: true });
      ctx.restore();
    }

    _cara(ctx) {
      const R = this.R, pose = this.pose, O = R.colorOjo;
      ctx.lineCap = "round"; ctx.lineJoin = "round";
      // mejillas
      ctx.fillStyle = R.mejilla; ctx.globalAlpha = pose === "alegria" || pose === "celebrar" ? 0.7 : 0.45;
      for (const [x, y] of R.mejillas) { ctx.beginPath(); ctx.ellipse(x, y, 14, 8, 0, 0, Math.PI * 2); ctx.fill(); }
      ctx.globalAlpha = 1;
      // ojos
      const feliz = pose === "alegria" || pose === "celebrar";
      const cerrado = this.ojosCerrados > 0;
      const mira = this.mirar ? Math.max(-4, Math.min(4, (this.mirar.x - this.x) / 200)) : 0;
      for (const [x, y] of R.ojos) {
        if (feliz || cerrado) {
          ctx.strokeStyle = O; ctx.lineWidth = 5;
          ctx.beginPath();
          if (feliz) ctx.arc(x, y + 4, 10, Math.PI * 1.1, Math.PI * 1.9); else { ctx.moveTo(x - 10, y); ctx.lineTo(x + 10, y); }
          ctx.stroke();
          continue;
        }
        const r = pose === "sorpresa" ? 1.35 : 1;
        if (pose === "sorpresa") { ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.ellipse(x, y, 14 * r, 16 * r, 0, 0, Math.PI * 2); ctx.fill(); }
        ctx.fillStyle = O;
        ctx.beginPath(); ctx.ellipse(x + mira, y, 9 * r, 12 * r, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath(); ctx.arc(x + mira + 3, y - 4, 3.5, 0, Math.PI * 2); ctx.fill();
      }
      // cejas
      ctx.strokeStyle = O; ctx.lineWidth = 4;
      const sube = pose === "sorpresa" ? -10 : this.hablando ? Math.sin(this.t * 5) * 2 : 0;
      for (const [x] of R.ojos) {
        ctx.beginPath(); ctx.moveTo(x - 10, R.cejas + sube + (x < 0 ? 2 : 0)); ctx.quadraticCurveTo(x, R.cejas + sube - 6, x + 10, R.cejas + sube + (x < 0 ? 0 : 2)); ctx.stroke();
      }
      // boca
      const [bx, by] = R.boca;
      const abre = Math.max(this.boca, feliz ? 0.55 : 0, pose === "sorpresa" ? 0.45 : 0);
      if (abre < 0.08) {
        ctx.strokeStyle = O; ctx.lineWidth = 4.5;
        ctx.beginPath(); ctx.arc(bx, by - 8, 13, Math.PI * 0.2, Math.PI * 0.8); ctx.stroke();
        return;
      }
      ctx.fillStyle = "#7a2a2e"; ctx.strokeStyle = O; ctx.lineWidth = 4;
      ctx.beginPath();
      if (pose === "sorpresa") ctx.ellipse(bx, by, 8, 6 + abre * 10, 0, 0, Math.PI * 2);
      else { const w = 15 + abre * 4, h = 4 + abre * 16; ctx.moveTo(bx - w, by - 4); ctx.quadraticCurveTo(bx, by - 4 + h * 0.2, bx + w, by - 4); ctx.quadraticCurveTo(bx, by - 4 + h * 1.6, bx - w, by - 4); }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      if (abre > 0.3) { ctx.fillStyle = "#ff8f9e"; ctx.beginPath(); ctx.ellipse(bx, by + abre * 7, 7, 3 + abre * 3, 0, 0, Math.PI * 2); ctx.fill(); }
    }
  }

  raiz.CSPersonajes = { Guia, cargarPrivados, PROVISIONAL, POSES, ILUSTRADAS, ilustradaPara };
})(typeof self !== "undefined" ? self : this);
