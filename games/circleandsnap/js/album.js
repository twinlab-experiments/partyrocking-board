// Circle & Snap: el álbum de fotos (sin DOM en su lógica; test/circleandsnap.js lo prueba).
//
// Una página por destino, seis huecos (uno por palabra), pegatinas al completar páginas. Los datos
// (qué foto hay en cada hueco, pegatinas, nivel) van en el almacén (localStorage, clave
// «circleandsnap.album»); las miniaturas (JPEG pequeños) en IndexedDB («circleandsnap», almacén
// «fotos»), porque pesan más. Si IndexedDB no está o falla, las miniaturas se quedan en memoria
// mientras dure la página (el progreso sigue guardado).
//
//   const a = new CSAlbum(destinos, localStorage, { clave, fotos: CSAlbum.fotosIndexadas("circleandsnap") })
//   a.cargar()                 → promesa (lee las miniaturas)
//   a.guardarFoto(destino, palabra, dataURL)   → promesa
//   a.foto(destino, palabra)   → {url, t} | null       a.hechas(destino) → [palabra]
//   a.completa(destino)        a.pegatinas(destino) → [{tipo, x, y, giro}]
//   a.borrar()                 → promesa (todo el álbum)
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) module.exports = fabrica();
  else raiz.CSAlbum = fabrica();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  function memoria() {
    const m = new Map();
    return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
  }
  // Las miniaturas en memoria (Node y navegadores sin IndexedDB).
  function fotosEnMemoria() {
    const m = new Map();
    return { leerTodas: () => Promise.resolve(new Map(m)), guardar: (k, v) => { m.set(k, v); return Promise.resolve(); }, vaciar: () => { m.clear(); return Promise.resolve(); } };
  }
  // Las miniaturas en IndexedDB.
  function fotosIndexadas(nombre) {
    let db = null;
    const abrir = () => db || (db = new Promise((ok, mal) => {
      const pet = indexedDB.open(nombre, 1);
      pet.onupgradeneeded = () => pet.result.createObjectStore("fotos");
      pet.onsuccess = () => ok(pet.result);
      pet.onerror = () => mal(pet.error);
    }));
    const tx = (modo, fn) => abrir().then((d) => new Promise((ok, mal) => {
      const t = d.transaction("fotos", modo), s = t.objectStore("fotos"), r = fn(s);
      t.oncomplete = () => ok(r && r.result); t.onerror = () => mal(t.error); t.onabort = () => mal(t.error);
    }));
    return {
      leerTodas: () => abrir().then((d) => new Promise((ok, mal) => {
        const out = new Map(), t = d.transaction("fotos", "readonly"), c = t.objectStore("fotos").openCursor();
        c.onsuccess = () => { const k = c.result; if (k) { out.set(k.key, k.value); k.continue(); } else ok(out); };
        c.onerror = () => mal(c.error);
      })),
      guardar: (k, v) => tx("readwrite", (s) => s.put(v, k)),
      vaciar: () => tx("readwrite", (s) => s.clear()),
    };
  }

  const PEGATINAS = ["estrella", "corazon", "sol", "flor", "arcoiris", "huella"];

  class Album {
    constructor(destinos, almacen = memoria(), { clave = "circleandsnap.album", fotos = fotosEnMemoria() } = {}) {
      this.destinos = destinos;
      this.almacen = almacen;
      this.clave = clave;
      this.fotos = fotos;
      this.urls = new Map();            // "destino/palabra" → dataURL
      let d = {};
      try { d = JSON.parse(almacen.getItem(clave)) || {}; } catch {}
      this.datos = { paginas: d.paginas && typeof d.paginas === "object" ? d.paginas : {} };
    }

    _pagina(destino) { return (this.datos.paginas[destino] = this.datos.paginas[destino] || { fotos: {}, pegatinas: [] }); }
    _guardar() {
      try { this.almacen.setItem(this.clave, JSON.stringify(this.datos)); return true; } catch { return false; }   // (cuota llena: sigue en memoria)
    }

    cargar() {
      return this.fotos.leerTodas().then((m) => { for (const [k, v] of m) this.urls.set(k, v); }).catch(() => {});
    }

    guardarFoto(destino, palabra, url) {
      const d = this.destinos.find((x) => x.id === destino);
      if (!d || !d.objetivos.includes(palabra)) return Promise.resolve(false);
      const pag = this._pagina(destino), antes = this.completa(destino);
      pag.fotos[palabra] = { t: Date.now(), giro: Math.round((Math.random() * 2 - 1) * 40) / 10 };
      this.urls.set(destino + "/" + palabra, url);
      // pegatina al completar la página (una vez), y una pequeña por cada foto nueva
      if (!antes && this.completa(destino)) pag.pegatinas.push({ tipo: "medalla", x: 0.5, y: 0.5, giro: 0 });
      if (pag.pegatinas.length < 8) pag.pegatinas.push({ tipo: PEGATINAS[pag.pegatinas.length % PEGATINAS.length], x: Math.random(), y: Math.random(), giro: Math.round((Math.random() * 2 - 1) * 25) });
      this._guardar();
      return this.fotos.guardar(destino + "/" + palabra, url).then(() => true, () => true);
    }

    foto(destino, palabra) {
      const f = ((this.datos.paginas[destino] || {}).fotos || {})[palabra];
      return f ? { ...f, url: this.urls.get(destino + "/" + palabra) || null } : null;
    }
    hechas(destino) { return Object.keys((this.datos.paginas[destino] || {}).fotos || {}); }
    completa(destino) { const d = this.destinos.find((x) => x.id === destino); return !!d && d.objetivos.every((p) => this.hechas(destino).includes(p)); }
    pegatinas(destino) { return ((this.datos.paginas[destino] || {}).pegatinas || []).slice(); }
    total() { return this.destinos.reduce((n, d) => n + this.hechas(d.id).length, 0); }

    borrar() {
      this.datos = { paginas: {} };
      this.urls.clear();
      try { this.almacen.removeItem ? this.almacen.removeItem(this.clave) : this.almacen.setItem(this.clave, "{}"); } catch {}
      return this.fotos.vaciar().catch(() => {});
    }
  }

  Album.memoria = memoria;
  Album.fotosEnMemoria = fotosEnMemoria;
  Album.fotosIndexadas = fotosIndexadas;
  Album.PEGATINAS = PEGATINAS;
  return Album;
});
