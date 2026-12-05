// Circle & Snap: la foto. Del círculo de cera a la foto en el álbum, en fases:
//   marco    el trazo se transforma en un marco cuadrado alrededor del objeto
//   enfoque  esquinas que se cierran con un pulso, el resto se oscurece un poco
//   disparo  obturador (láminas que se cierran y abren dentro del marco) y destello LOCAL, suave
//   revelar  sale la foto instantánea del marco y se revela (de lechosa a color)
//   mostrar  la foto grande con su palabra mientras se dice (hasta que el juego dice «listo»)
//   vuelo    vuela girando hasta el álbum, con estrellitas
// La imagen es una captura recortada de la escena real (sin la interfaz, el trazo ni los guías),
// la hace juego.js en el momento del disparo.
//
// Decoración ilustrada (ilustrado/fx/*, si está cargada; no cambia tiempos, recorte ni álbum): las
// esquinas y la mira del enfoque, un destello DENTRO del marco al disparar, un brillo detrás de la
// foto que se enseña y una estela en el vuelo. Con efectos «poco», más suave; con «nada», solo las
// esquinas y la mira (sin destellos, brillos ni estela).
//
//   const f = new CSFoto(C, { poligono, color, forma, palabra, destino: {x, y} }, { alDisparo, alRevelar, alLlegar })
//   f.actualizar(dt)   f.dibujar(ctx)   f.listo = true (para que vuele)   f.imagen = lienzo
(function (raiz) {
  "use strict";
  const TAU = Math.PI * 2;
  const facil = (u) => 1 - Math.pow(1 - Math.max(0, Math.min(1, u)), 3);
  const suave = (u) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };

  class Foto {
    constructor(C, { poligono, color, forma, palabra, destino, centroPantalla = { x: 1180, y: 470 }, efectos = "todo" }, avisos = {}) {
      this.C = C; this.color = color; this.palabra = palabra; this.destino = destino; this.avisos = avisos;
      this.efectos = efectos;                      // "todo" | "poco" | "nada
      this.poligono = poligono;
      // el marco: un cuadrado alrededor del objeto (un poco mayor que su silueta)
      const lado = Math.max(170, Math.min(560, Math.max(forma.rx, forma.ry) * 2 * 1.25));
      this.marco = { x: forma.x, y: forma.y, lado };
      this.centro = centroPantalla;
      this.fases = ["marco", "enfoque", "disparo", "revelar", "mostrar", "vuelo"];
      this.i = 0; this.t = 0; this.tTotal = 0;
      this.listo = false;
      this.imagen = null;
      this.terminada = false;
      // destino de cada punto del trazo en el marco (en la misma dirección desde el centro)
      const m = this.marco;
      this.objetivos = poligono.map((p) => {
        const a = Math.atan2(p.y - m.y, p.x - m.x), r = m.lado / 2 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
        return { x: m.x + Math.cos(a) * r, y: m.y + Math.sin(a) * r };
      });
    }

    get fase() { return this.fases[this.i]; }
    dur(f) { const F = this.C.foto; return { marco: F.marco, enfoque: F.enfoque, disparo: F.disparo, revelar: F.revelar, mostrar: 1.3, vuelo: F.vuelo }[f]; }

    actualizar(dt) {
      if (this.terminada) return;
      this.t += dt; this.tTotal += dt;
      const f = this.fase;
      if (f === "mostrar" && !this.listo) return;
      if (this.t < this.dur(f)) return;
      this.t = 0; this.i++;
      const nueva = this.fase;
      if (nueva === "disparo" && this.avisos.alDisparo) this.avisos.alDisparo(this);
      if (nueva === "revelar" && this.avisos.alRevelar) this.avisos.alRevelar(this);
      if (nueva === "vuelo" && this.avisos.alVolar) this.avisos.alVolar(this);
      if (!nueva) { this.terminada = true; if (this.avisos.alLlegar) this.avisos.alLlegar(this); }
    }

    // Dónde está la foto ahora (para las estrellitas del vuelo).
    posicion() {
      const f = this.fase, u = this.t / this.dur(f || "vuelo");
      if (f === "revelar") { const k = facil(u); return { x: this.marco.x + (this.centro.x - this.marco.x) * k, y: this.marco.y + (this.centro.y - this.marco.y) * k, escala: 0.4 + 0.7 * k, giro: -0.07 * k }; }
      if (f === "mostrar") return { x: this.centro.x, y: this.centro.y + Math.sin(this.tTotal * 2) * 4, escala: 1.1, giro: -0.07 + Math.sin(this.tTotal * 1.5) * 0.015 };
      if (f === "vuelo") {
        const k = suave(u), a = this.centro, b = this.destino, cx = (a.x + b.x) / 2, cy = Math.min(a.y, b.y) - 260;
        const x = (1 - k) * (1 - k) * a.x + 2 * (1 - k) * k * cx + k * k * b.x, y = (1 - k) * (1 - k) * a.y + 2 * (1 - k) * k * cy + k * k * b.y;
        return { x, y, escala: 1.1 * (1 - k) + 0.16 * k, giro: -0.07 + k * TAU };
      }
      return { x: this.marco.x, y: this.marco.y, escala: 0, giro: 0 };
    }

    dibujar(c, render) {
      if (this.terminada) return;
      const f = this.fase, u = Math.min(1, this.t / this.dur(f)), m = this.marco, h = m.lado / 2;
      // 1) el trazo que se convierte en marco
      if (f === "marco" || f === "enfoque" || f === "disparo") {
        const k = f === "marco" ? facil(u) : 1;
        const pts = this.poligono.map((p, i) => ({ x: p.x + (this.objetivos[i].x - p.x) * k, y: p.y + (this.objetivos[i].y - p.y) * k }));
        if (f === "marco") render.cera(c, pts.concat([pts[0]]), this.color, 1, 13);
        else {
          c.save();
          c.strokeStyle = "#ffffff"; c.lineWidth = 12; c.globalAlpha = 0.95;
          c.beginPath(); c.roundRect(m.x - h, m.y - h, m.lado, m.lado, 18); c.stroke();
          c.strokeStyle = this.color; c.lineWidth = 6;
          c.beginPath(); c.roundRect(m.x - h, m.y - h, m.lado, m.lado, 18); c.stroke();
          c.restore();
        }
      }
      // 2) enfoque: el resto un poco más oscuro y las esquinas que se cierran con un pulso
      if (f === "enfoque" || f === "disparo") {
        const oscuro = f === "enfoque" ? facil(u) : 1 - facil(u);
        c.save();
        c.fillStyle = `rgba(30,20,10,${0.28 * oscuro})`;
        c.beginPath(); c.rect(0, 0, 1920, 1080); c.roundRect(m.x - h, m.y - h, m.lado, m.lado, 18); c.fill("evenodd");
        const d = f === "enfoque" ? (1 - facil(u)) * 40 + Math.sin(u * 18) * 4 : 0, L = Math.min(60, m.lado * 0.25);
        const ilu = render && render.hay && render.hay("ilustrado/fx/enfoque");
        if (ilu) {
          // las esquinas ilustradas (el dibujo mide ~160 px: se escala al marco que se cierra)
          render.pintor.dibujar(c, "ilustrado/fx/enfoque", m.x, m.y, { escala: (2 * (h - 14 + d) + 20) / 160 });
          if (render.hay("ilustrado/fx/alineacion")) render.pintor.dibujar(c, "ilustrado/fx/alineacion", m.x, m.y, { escala: Math.min(0.5, m.lado / 700) * (1 + Math.sin(u * 20) * 0.05), alfa: 0.85 });
        } else {
          c.strokeStyle = "#ffffff"; c.lineWidth = 9; c.lineCap = "round";
          for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
            const x = m.x + sx * (h - 14 + d), y = m.y + sy * (h - 14 + d);
            c.beginPath(); c.moveTo(x, y - sy * L); c.lineTo(x, y); c.lineTo(x - sx * L, y); c.stroke();
          }
          // punto de enfoque
          c.globalAlpha = 0.8; c.beginPath(); c.arc(m.x, m.y, 10 + Math.sin(u * 20) * 3, 0, TAU); c.stroke();
        }
        c.restore();
      }
      // 3) disparo: láminas del obturador dentro del marco y destello suave, solo ahí
      if (f === "disparo") {
        c.save();
        c.beginPath(); c.roundRect(m.x - h, m.y - h, m.lado, m.lado, 18); c.clip();
        const cierra = u < 0.45 ? u / 0.45 : 1 - (u - 0.45) / 0.55;
        const R = h * 1.5;
        c.fillStyle = "#2f3a4a";
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * TAU + u * 1.2;
          c.save(); c.translate(m.x, m.y); c.rotate(a);
          c.beginPath(); c.moveTo(R * (1 - cierra) + 2, -R); c.lineTo(R + 40, -R); c.lineTo(R + 40, R * 0.6); c.lineTo(R * (1 - cierra * 0.98), 0); c.closePath(); c.fill();
          c.restore();
        }
        const flash = u < 0.5 ? 0 : Math.max(0, 1 - (u - 0.5) / 0.5);
        c.fillStyle = `rgba(255,252,235,${0.75 * flash})`; c.fillRect(m.x - h, m.y - h, m.lado, m.lado);
        // (el destello ilustrado, dentro del marco: el recorte de arriba lo limita)
        if (this.efectos !== "nada" && flash > 0 && render && render.hay && render.hay("ilustrado/fx/destello")) {
          render.pintor.dibujar(c, "ilustrado/fx/destello", m.x, m.y, { escala: (m.lado / 170) * (0.8 + flash * 0.2), alfa: flash * (this.efectos === "poco" ? 0.5 : 1) });
        }
        c.restore();
      }
      // 4) la foto instantánea
      if (f === "revelar" || f === "mostrar" || f === "vuelo") {
        const p = this.posicion();
        const revela = f === "revelar" ? u * 0.7 : f === "mostrar" ? 0.7 + Math.min(1, this.t / 0.6) * 0.3 : 1;
        const deco = this.efectos !== "nada" && render && render.hay;
        if (deco && f === "mostrar" && render.hay("ilustrado/fx/brillos")) {
          render.pintor.dibujar(c, "ilustrado/fx/brillos", p.x + 40, p.y - 30, { escala: 2.6, alfa: (this.efectos === "poco" ? 0.35 : 0.6) * (0.85 + Math.sin(this.tTotal * 3) * 0.15) });
        }
        if (deco && f === "vuelo" && render.hay("ilustrado/fx/trazo")) {
          const q = this._antes || p;
          render.pintor.dibujar(c, "ilustrado/fx/trazo", p.x - (p.x - q.x) * 4, p.y - (p.y - q.y) * 4, { rot: Math.atan2(p.y - q.y, p.x - q.x) + Math.PI, escala: 1.2, alfa: this.efectos === "poco" ? 0.4 : 0.8 });
        }
        this._antes = p;
        render.polaroid(c, p.x, p.y, { imagen: this.imagen, palabra: this.palabra, giro: p.giro, escala: p.escala, revela, marco: render.hay && render.hay("ilustrado/ui/marco-instantanea") ? "ilustrado/ui/marco-instantanea" : null });
      }
    }
  }

  raiz.CSFoto = Foto;
})(typeof self !== "undefined" ? self : this);
