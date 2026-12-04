// Circle & Snap: los botones (HTML, con mesa.alTocar: van con el dedo y el ratón). Iconos grandes,
// sin texto que haga falta leer: repetir la palabra, álbum (con cuántas fotos), mapa, girar la
// vista (para la mesa), sonido y, en el mapa, el nivel (con dibujo / solo escuchar). En el álbum,
// borrarlo (pide confirmación: es para los mayores).
(function (raiz) {
  "use strict";

  class UI {
    constructor(mesa, acciones, leer) {
      this.mesa = mesa; this.acciones = acciones; this.leer = leer;
      const barra = document.getElementById("barra");
      const boton = (id, icono, titulo, accion, clase = "") => {
        const b = document.createElement("button");
        b.id = id; b.className = "cs-boton " + clase; b.title = titulo; b.setAttribute("aria-label", titulo);
        b.innerHTML = `<span class="icono">${icono}</span>`;
        barra.appendChild(b);
        mesa.alTocar(b, () => accion());
        return b;
      };
      this.b = {
        repetir: boton("btn-repetir", "🔊", "Repetir (Listen again)", acciones.repetir, "grande"),
        album: boton("btn-album", "📖", "Álbum de fotos", acciones.album),
        mapa: boton("btn-mapa", "🗺️", "Mapa de destinos", acciones.mapa),
        nivel: boton("btn-nivel", "👀", "Nivel: con dibujo / solo escuchar", acciones.nivel),
        borrar: boton("btn-borrar", "🗑️", "Borrar el álbum", () => this.confirmar()),
        girar: boton("btn-girar", "🔄", "Girar la vista (el otro lado de la mesa)", acciones.girar),
        silencio: boton("btn-silencio", "🔈", "Sonido", acciones.silencio),
      };
      this.cuenta = document.createElement("span");
      this.cuenta.className = "cuenta";
      this.b.album.appendChild(this.cuenta);
      // la confirmación de borrar el álbum (en español: es para los mayores)
      const caja = document.getElementById("confirmar");
      mesa.alTocar(caja.querySelector(".si"), () => { caja.classList.add("oculto"); acciones.borrar(); });
      mesa.alTocar(caja.querySelector(".no"), () => caja.classList.add("oculto"));
    }

    estado() {
      const s = this.leer();
      const ver = (b, si) => b.classList.toggle("oculto", !si);
      ver(this.b.repetir, s.pantalla === "escena" || s.pantalla === "mapa");
      ver(this.b.album, s.pantalla !== "portada" && s.pantalla !== "album");
      ver(this.b.mapa, s.pantalla === "escena" || s.pantalla === "album");
      ver(this.b.nivel, s.pantalla === "mapa");
      ver(this.b.borrar, s.pantalla === "album");
      ver(this.b.girar, s.pantalla !== "portada");
      this.b.silencio.querySelector(".icono").textContent = s.silencio ? "🔇" : "🔈";
      this.b.nivel.querySelector(".icono").textContent = s.nivel === 2 ? "👂" : "👀";
      this.b.nivel.title = s.nivel === 2 ? "Nivel 2: solo escuchar" : "Nivel 1: la palabra con su dibujo";
      this.cuenta.textContent = s.fotos || "";
      this.cuenta.classList.toggle("oculto", !s.fotos);
      document.body.dataset.voz = s.voz;
    }

    // El álbum da un saltito cuando le llega una foto.
    pegar() {
      const b = this.b.album;
      b.classList.remove("salta"); void b.offsetWidth; b.classList.add("salta");
      setTimeout(() => this.estado(), 50);
    }

    confirmar() { document.getElementById("confirmar").classList.remove("oculto"); }
  }

  raiz.CSUI = UI;
})(typeof self !== "undefined" ? self : this);
