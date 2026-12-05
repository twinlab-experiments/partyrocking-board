// Demo de MesaPersonaje: carga paquetes (los de ejemplo o una carpeta), los pone en un escenario de
// 1920 × 1080 y deja probar animaciones, expresiones, señalar, mirar, andar, velocidad, fotograma a
// fotograma, huesos y articulaciones, piezas sueltas, comparación con la imagen completa, fondos,
// FPS, el validador y la exportación a hoja de sprites. window.demo es para las pruebas (Playwright).
(function () {
  "use strict";
  const M = window.MesaPersonaje, V = window.MesaValidarPersonaje;
  const $ = (id) => document.getElementById(id);
  const MUNDO = { w: 1920, h: 1080 };
  const BASE = "../character-packages/examples/";
  const canvas = $("escena"), ctx = canvas.getContext("2d");
  const S = { paquetes: {}, personajes: [], sel: 0, pausa: false, objetivo: null, fondo: "cuadricula", imgFondo: null, fps: 0, bucle: true, anim: "reposo", tiempos: [] };
  // las partículas de la plataforma (public/lib/efectos.js): estrellitas al saltar, confeti al aterrizar
  const efectos = window.MesaEfectos ? new MesaEfectos({ max: 600 }) : null;

  // ---------------------------------------------------------------- vista
  let vista = { k: 1, ox: 0, oy: 0 };
  function redimensionar() {
    const r = canvas.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr);
    const k = Math.min(r.width / MUNDO.w, r.height / MUNDO.h);
    vista = { k, ox: (r.width - MUNDO.w * k) / 2, oy: (r.height - MUNDO.h * k) / 2, dpr };
  }
  addEventListener("resize", redimensionar);
  const aMundo = (e) => { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left - vista.ox) / vista.k, y: (e.clientY - r.top - vista.oy) / vista.k }; };

  // ---------------------------------------------------------------- paquetes
  const leerJSON = (u) => fetch(u).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  async function cargarIndice() {
    const indice = (await leerJSON(BASE + "indice.json")) || ["cachorro-a", "cachorro-b", "zorro", "liebre"];
    // (cada entrada es una carpeta relativa a examples/; los guías de Circle & Snap están en el juego)
    for (const ruta of indice) {
      const id = ruta.split("/").pop();
      const m = await leerJSON(BASE + ruta + "/manifest.json");
      if (m) S.paquetes[id] = { manifest: m, base: BASE + ruta + "/", origen: "ejemplo" };
    }
    pintarListaPaquetes();
  }
  function pintarListaPaquetes() {
    const sel = $("paquete"), antes = sel.value;
    sel.innerHTML = "";
    for (const [id, p] of Object.entries(S.paquetes)) {
      const P = M.normalizar(p.manifest);
      const o = document.createElement("option");
      o.value = id; o.textContent = `${p.manifest.nombre || id} · nivel ${P.nivel}${p.origen === "carpeta" ? " (carpeta)" : ""}`;
      sel.appendChild(o);
    }
    if (antes && S.paquetes[antes]) sel.value = antes;
  }

  // Un personaje en el escenario (las imágenes se comparten entre personajes del mismo paquete).
  async function anadir(id, x) {
    const pq = S.paquetes[id];
    if (!pq) return null;
    const p = await M.cargar(pq.manifest, { base: pq.base });
    p.paqueteId = id;
    p.x = x != null ? x : 380 + (S.personajes.length % 5) * 300; p.y = 930;
    p.escala = Number($("escala").value);
    p.on("evento", (e) => {
      S.ultimoEvento = e.nombre + " (" + e.animacion + ")";
      if (!efectos) return;
      const c = p.cabeza();
      if (e.nombre === "salta") efectos.lanzar("estrellitas", p.x, p.y - p.P.alto * p.escala * 0.5, { n: 12, escala: 1.2 });
      if (e.nombre === "aterriza" && e.animacion === "celebrar") efectos.lanzar("confeti", c.x, c.y - 40, { n: 40 });
    });
    S.personajes.push(p);
    S.sel = S.personajes.length - 1;
    await validarPaquete(id);
    refrescarControles();
    return p;
  }
  function quitar(i = S.sel) {
    const p = S.personajes[i];
    if (!p) return;
    p.liberar();
    S.personajes.splice(i, 1);
    S.sel = Math.max(0, Math.min(S.sel, S.personajes.length - 1));
    refrescarControles();
  }
  const actual = () => S.personajes[S.sel] || null;

  // Una carpeta elegida por el usuario: su manifest.json y sus imágenes (en el navegador; no se sube nada).
  async function cargarCarpeta(ficheros) {
    const mapa = {};
    let manifest = null, raizCarpeta = "";
    for (const f of ficheros) {
      const rel = (f.webkitRelativePath || f.name).split("/").slice(1).join("/") || f.name;
      if (/(^|\/)manifest\.json$/.test(rel) && (!manifest || rel.length < raizCarpeta.length + 14)) { manifest = JSON.parse(await f.text()); raizCarpeta = rel.replace(/manifest\.json$/, ""); }
      else mapa[rel] = URL.createObjectURL(f);
    }
    if (!manifest) { $("informe").textContent = "✗ la carpeta no tiene manifest.json"; return; }
    const cambia = (r) => (typeof r === "string" && mapa[raizCarpeta + r] ? mapa[raizCarpeta + r] : r);
    for (const k of Object.keys(manifest.poses || {})) manifest.poses[k] = cambia(manifest.poses[k]);
    for (const h of Object.values(manifest.hojas || {})) h.imagen = cambia(h.imagen);
    for (const p of Object.values(manifest.partes || {})) p.imagen = cambia(p.imagen);
    for (const g of Object.values((manifest.cara && manifest.cara.capas) || {})) for (const c of Object.values(g)) c.imagen = cambia(c.imagen);
    const id = (manifest.id || "carpeta") + "-local";
    S.paquetes[id] = { manifest, base: "", origen: "carpeta" };
    pintarListaPaquetes();
    $("paquete").value = id;
    await anadir(id);
  }

  // El validador con las imágenes del navegador.
  function infoNavegador(base) {
    return (ruta) => new Promise((ok) => {
      const url = M.resolver(base, ruta), im = new Image();
      im.onload = () => {
        let alfa = null;
        try {
          const c = document.createElement("canvas"), w = Math.min(256, im.naturalWidth), h = Math.min(256, im.naturalHeight);
          c.width = w; c.height = h; const g = c.getContext("2d"); g.drawImage(im, 0, 0, w, h);
          const d = g.getImageData(0, 0, w, h).data; alfa = false;
          for (let i = 3; i < d.length; i += 16) if (d[i] < 250) { alfa = true; break; }
        } catch {}
        const ext = (ruta.match(/\.(\w+)(\?|$)/) || [])[1] || (url.startsWith("blob:") ? "png" : "");
        ok({ existe: true, formato: ext.toLowerCase().replace("jpg", "jpeg"), ancho: im.naturalWidth, alto: im.naturalHeight, alfa });
      };
      im.onerror = () => ok({ existe: false });
      im.src = url;
    });
  }
  async function validarPaquete(id) {
    const pq = S.paquetes[id];
    const inf = await V.validar(pq.manifest, infoNavegador(pq.base));
    pq.informe = inf;
    $("informe").textContent = (pq.manifest.nombre || id) + "\n" + V.texto(inf);
    $("nivel").textContent = `Nivel ${inf.capacidades ? inf.capacidades.nivel : "?"}: ` + (inf.capacidades ? Object.entries(inf.capacidades.niveles).filter(([, v]) => v).map(([k]) => k).join(", ") : "");
    return inf;
  }

  // ---------------------------------------------------------------- controles
  function refrescarControles() {
    const p = actual();
    const anim = $("animacion"), exp = $("expresion");
    anim.innerHTML = ""; exp.innerHTML = "";
    if (!p) return;
    const est = p.animaciones();
    for (const [n, e] of Object.entries(est)) {
      const o = document.createElement("option");
      o.value = n; o.textContent = `${n} — ${e || "no"}`;
      anim.appendChild(o);
    }
    anim.value = p.animacion;
    const o0 = document.createElement("option"); o0.value = ""; o0.textContent = "expresión: la de la animación"; exp.appendChild(o0);
    for (const [n, e] of Object.entries(p.expresiones())) {
      const o = document.createElement("option");
      o.value = n; o.textContent = `${n} — ${e || "no disponible"}`; o.disabled = !e;
      exp.appendChild(o);
    }
    exp.value = p.exp || "";
    const pq = S.paquetes[p.paqueteId];
    if (pq && pq.informe) {
      $("informe").textContent = (pq.manifest.nombre || p.paqueteId) + "\n" + V.texto(pq.informe);
      $("nivel").textContent = `${pq.manifest.nombre || p.paqueteId}: nivel ${pq.informe.capacidades.nivel} (` + Object.entries(pq.informe.capacidades.niveles).filter(([, v]) => v).map(([k]) => k).join(", ") + ")";
      $("paquete").value = p.paqueteId;
    }
  }
  function reproducir(n) {
    const p = actual();
    if (!p) return;
    S.anim = n;
    if (n === "señalar") p.señalar(S.objetivo ? S.objetivo.x : p.x + 400, S.objetivo ? S.objetivo.y : p.y - 300);
    else p.reproducir(n, { reiniciar: true, siguiente: S.bucle ? n : "reposo" });
  }
  $("paquete").addEventListener("change", () => validarPaquete($("paquete").value));
  $("anadir").addEventListener("click", () => anadir($("paquete").value));
  $("quitar").addEventListener("click", () => quitar());
  $("estres").addEventListener("click", async () => { for (let i = 0; i < 6; i++) await anadir($("paquete").value, 260 + i * 260); });
  $("carpeta").addEventListener("change", (e) => cargarCarpeta([...e.target.files]));
  $("play").addEventListener("click", () => { S.pausa = false; reproducir($("animacion").value); });
  $("animacion").addEventListener("change", () => reproducir($("animacion").value));
  $("expresion").addEventListener("change", () => { const p = actual(); if (p) p.expresion($("expresion").value || null); });
  $("pausa").addEventListener("click", () => { S.pausa = !S.pausa; });
  $("paso").addEventListener("click", () => { S.pausa = true; avanzar(1 / 60); });
  $("reiniciar").addEventListener("click", () => reproducir($("animacion").value));
  $("bucle").addEventListener("change", (e) => { S.bucle = e.target.checked; });
  $("velocidad").addEventListener("input", (e) => { $("velocidadV").textContent = e.target.value; for (const p of S.personajes) p.velocidad = Number(e.target.value); });
  $("escala").addEventListener("input", (e) => { $("escalaV").textContent = e.target.value; const p = actual(); if (p) p.escala = Number(e.target.value); });
  $("decir").addEventListener("click", () => { const p = actual(); if (p) p.decir("Can you find the apple?"); });
  $("fondo").addEventListener("change", (e) => { S.fondo = e.target.value; });
  $("exportar").addEventListener("click", async () => {
    const p = actual();
    if (!p) return;
    const r = await exportarHoja(p.paqueteId, p.animacion);
    if (!r) { $("informe").textContent = "La hoja solo se exporta de paquetes con rig (nivel 3 o 4)."; return; }
    const a = $("descarga");
    a.href = r.png; a.download = `${p.paqueteId}-${p.animacion}.png`; a.classList.remove("oculto");
    a.textContent = `descargar ${r.datos.fotogramas.length} fotogramas (${r.ancho}×${r.alto})`;
  });
  addEventListener("keydown", (e) => {
    if (e.target.tagName === "SELECT" || e.target.tagName === "INPUT") return;
    if (e.code === "Space") { S.pausa = !S.pausa; e.preventDefault(); }
    if (e.code === "ArrowRight") { S.pausa = true; avanzar(1 / 60); }
  });
  // tocar el escenario: elegir personaje o el objetivo (señalar, mirar, andar)
  canvas.addEventListener("pointerdown", (e) => {
    const q = aMundo(e);
    const toc = S.personajes.findIndex((p) => Math.abs(q.x - p.x) < p.P.alto * p.escala * 0.35 && q.y < p.y + 10 && q.y > p.y - p.P.alto * p.escala);
    if (toc >= 0 && toc !== S.sel) { S.sel = toc; refrescarControles(); return; }
    S.objetivo = q;
    const p = actual();
    if (!p) return;
    const modo = $("toque").value;
    if (modo === "señalar") { p.señalar(q.x, q.y); $("animacion").value = "señalar"; }
    else if (modo === "mirar") p.mirar(q.x, q.y);
    else p.moverA(q.x, Math.max(700, Math.min(1040, q.y)));
  });

  // ---------------------------------------------------------------- bucle
  function avanzar(dt) {
    const t0 = performance.now();
    for (const p of S.personajes) p.actualizar(dt);
    if (efectos) efectos.actualizar(dt);
    S.tActualizar = performance.now() - t0;
  }
  let antes = performance.now(), cuenta = 0, acum = 0;
  function bucle(ahora) {
    const dt = Math.min(0.1, (ahora - antes) / 1000);
    antes = ahora;
    S.tiempos.push(dt * 1000); if (S.tiempos.length > 240) S.tiempos.shift();
    cuenta++; acum += dt;
    if (acum >= 0.5) { S.fps = cuenta / acum; cuenta = 0; acum = 0; $("fps").textContent = `${S.fps.toFixed(0)} fps · ${S.personajes.length} personajes · actualizar ${(S.tActualizar || 0).toFixed(2)} ms · dibujar ${(S.tDibujar || 0).toFixed(2)} ms` + (S.ultimoEvento ? ` · último evento: ${S.ultimoEvento}` : ""); }
    if (!S.pausa) avanzar(dt);
    dibujar();
    requestAnimationFrame(bucle);
  }

  function dibujarFondo(c) {
    if (S.fondo === "blanco") { c.fillStyle = "#ffffff"; c.fillRect(0, 0, MUNDO.w, MUNDO.h); return; }
    if (S.fondo === "oscuro") { c.fillStyle = "#26211d"; c.fillRect(0, 0, MUNDO.w, MUNDO.h); return; }
    if (S.fondo === "cocina") {
      if (!S.imgFondo) { S.imgFondo = new Image(); S.imgFondo.src = "../../../games/circleandsnap/assets/fondos/kitchen.webp"; }
      if (S.imgFondo.complete && S.imgFondo.naturalWidth) { c.drawImage(S.imgFondo, 0, 0, MUNDO.w, MUNDO.h); return; }
    }
    for (let y = 0; y < MUNDO.h; y += 40) for (let x = 0; x < MUNDO.w; x += 40) { c.fillStyle = (x + y) % 80 ? "#d9d9d9" : "#f4f4f4"; c.fillRect(x, y, 40, 40); }
  }

  function dibujar() {
    const c = ctx, v = vista;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = "#151210"; c.fillRect(0, 0, canvas.width, canvas.height);
    c.setTransform(v.dpr * v.k, 0, 0, v.dpr * v.k, v.dpr * v.ox, v.dpr * v.oy);
    c.save(); c.beginPath(); c.rect(0, 0, MUNDO.w, MUNDO.h); c.clip();
    dibujarFondo(c);
    const t0 = performance.now();
    const op = { huesos: $("huesos").checked, articulaciones: $("articulaciones").checked };
    for (const [i, p] of S.personajes.entries()) {
      p.dibujar(c, i === S.sel ? op : {});
      if (p.hablando && p.texto) bocadillo(c, p);
    }
    S.tDibujar = performance.now() - t0;
    if (efectos) efectos.dibujar(c, "arriba");
    const p = actual();
    if (p) {
      // el seleccionado: una marca en el suelo
      c.strokeStyle = "rgba(242,179,58,0.9)"; c.lineWidth = 4; c.setLineDash([10, 8]);
      c.beginPath(); c.ellipse(p.x, p.y + 8, p.P.alto * p.escala * 0.28, 16, 0, 0, Math.PI * 2); c.stroke(); c.setLineDash([]);
      if ($("comparar").checked) comparar(c, p);
      if ($("partes").checked) piezas(c, p);
    }
    if (S.objetivo) {
      const o = S.objetivo;
      c.strokeStyle = "#e8346f"; c.lineWidth = 5;
      c.beginPath(); c.arc(o.x, o.y, 22, 0, Math.PI * 2); c.moveTo(o.x - 34, o.y); c.lineTo(o.x + 34, o.y); c.moveTo(o.x, o.y - 34); c.lineTo(o.x, o.y + 34); c.stroke();
    }
    c.restore();
  }

  function bocadillo(c, p) {
    const h = p.cabeza(), w = c.measureText ? 360 : 360;
    c.save(); c.font = "bold 30px 'Comic Sans MS', 'Trebuchet MS', sans-serif";
    const tw = c.measureText(p.texto).width + 40, x = h.x - tw / 2, y = h.y - 120;
    c.fillStyle = "#fff"; c.strokeStyle = "#4a3426"; c.lineWidth = 4;
    c.beginPath(); c.roundRect(x, y, tw, 60, 26); c.fill(); c.stroke();
    c.fillStyle = "#4a3426"; c.textBaseline = "middle"; c.fillText(p.texto, x + 20, y + 31);
    c.restore();
    void w;
  }

  // La imagen completa de referencia (la del paquete o su pose de reposo), al lado y en fantasma encima.
  function comparar(c, p) {
    const P = p.P, ref = P.referencia || P.poses.reposo;
    if (!ref) return;
    if (!S.refs) S.refs = {};
    const url = M.resolver(P.base, ref);
    let im = S.refs[url];
    if (!im) { im = S.refs[url] = new Image(); im.src = url; }
    if (!im.complete || !im.naturalWidth) return;
    const alto = P.referenciaAlto || P.alto, ap = P.referenciaApoyo || P.apoyo;
    const k = (alto * p.escala) / im.naturalHeight, w = im.naturalWidth * k, h = alto * p.escala;
    c.save();
    c.globalAlpha = 0.35; c.drawImage(im, p.x - ap[0] * w, p.y - ap[1] * h, w, h);
    c.globalAlpha = 1; const dx = P.alto * p.escala * 0.9;
    c.drawImage(im, p.x + dx - ap[0] * w, p.y - ap[1] * h, w, h);
    c.fillStyle = "#e8346f"; c.font = "bold 22px sans-serif"; c.fillText("referencia", p.x + dx - 50, p.y + 40);
    c.restore();
  }

  // Las piezas del rig, sueltas, con su pivote (rojo).
  function piezas(c, p) {
    const P = p.P;
    let x = 30;
    c.save();
    c.fillStyle = "rgba(255,255,255,0.85)"; c.fillRect(10, 10, 1260, 240);
    for (const [n, d] of Object.entries(P.partes)) {
      const im = p.imgs[d.imagen];
      if (!im) continue;
      const [x0, y0, x1, y1] = d.caja, k = Math.min(1, 190 / (y1 - y0), 170 / (x1 - x0));
      c.drawImage(im, x, 30, (x1 - x0) * k, (y1 - y0) * k);
      c.fillStyle = "#e8346f"; c.beginPath(); c.arc(x - x0 * k, 30 - y0 * k, 6, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#222"; c.font = "16px sans-serif"; c.fillText(n, x, 240);
      x += (x1 - x0) * k + 30;
    }
    c.restore();
  }

  // ---------------------------------------------------------------- exportar a hoja de sprites
  // Hornea una animación de un paquete con rig: fotogramas de tamaño fijo, ancla común (los pies), a
  // 24 fps, en una rejilla; devuelve el PNG y sus datos (el formato de «hojas» del manifest).
  async function exportarHoja(id, anim, { fps = 24, columnas = 8 } = {}) {
    const pq = S.paquetes[id];
    const P = M.normalizar(pq.manifest, pq.base);
    if (!P.niveles.partes) return null;
    const p = await M.cargar(pq.manifest, { base: pq.base });
    p._parpadeo = 1e9;                                 // (sin parpadeos al azar: la hoja debe salir igual)
    const W = Math.ceil(P.alto * 1.25), H = Math.ceil(P.alto * 1.5), ancla = [W / 2, H - 12];
    p.x = ancla[0]; p.y = ancla[1]; p.escala = 1;
    const clip = p.clips[M.nombre(anim)], n = Math.max(1, Math.round(clip.duracion * fps));
    p.reproducir(anim, { reiniciar: true, mantener: true, transicion: 0 });
    if (M.nombre(anim) === "señalar") p.señalar(ancla[0] + 500, ancla[1] - P.alto * 0.9);
    const filas = Math.ceil(n / columnas), hoja = document.createElement("canvas");
    hoja.width = W * Math.min(n, columnas); hoja.height = H * filas;
    const g = hoja.getContext("2d"), fotogramas = [];
    p.actualizar(0);
    for (let i = 0; i < n; i++) {
      const fx = (i % columnas) * W, fy = Math.floor(i / columnas) * H;
      g.save(); g.translate(fx, fy); g.beginPath(); g.rect(0, 0, W, H); g.clip(); p.dibujar(g, { sinSombra: true }); g.restore();
      fotogramas.push([fx, fy, W, H]);
      p.actualizar(1 / fps);
    }
    p.liberar();
    const datos = { imagen: `${id}-${M.nombre(anim)}.webp`, fps, bucle: clip.bucle, fotogramas, ancla, alto: P.alto };
    return { png: hoja.toDataURL("image/png"), webp: hoja.toDataURL("image/webp", 0.92), datos, ancho: hoja.width, alto: hoja.height };
  }

  // ---------------------------------------------------------------- medidas (para las pruebas)
  async function medir(n, segundos = 3, id = "cachorro-a") {
    while (S.personajes.length) quitar(0);
    for (let i = 0; i < n; i++) await anadir(id, 200 + (i % 8) * 210);
    S.personajes.forEach((p, i) => p.reproducir(["reposo", "celebrar", "andar", "señalar", "animar", "pensar"][i % 6], { siguiente: "celebrar" }));
    S.tiempos = [];
    const muestras = [];
    const t0 = performance.now();
    await new Promise((ok) => { const f = () => { muestras.push([S.tActualizar || 0, S.tDibujar || 0]); if (performance.now() - t0 < segundos * 1000) requestAnimationFrame(f); else ok(); }; requestAnimationFrame(f); });
    const dts = S.tiempos.slice(-Math.round(segundos * 50)).sort((a, b) => a - b);
    const media = (a) => a.reduce((s, v) => s + v, 0) / Math.max(1, a.length);
    return {
      personajes: n, fps: 1000 / media(dts), p95ms: dts[Math.floor(dts.length * 0.95)] || 0,
      actualizarMs: media(muestras.map((m) => m[0])), dibujarMs: media(muestras.map((m) => m[1])),
      heapMB: performance.memory ? performance.memory.usedJSHeapSize / 1048576 : null, imagenesEnCache: M._cache.size,
    };
  }

  window.demo = {
    S, anadir, quitar, reproducir, exportarHoja, medir, validarPaquete, cargarCarpeta,
    get actual() { return actual(); },
    liberarTodo: () => { while (S.personajes.length) quitar(0); return M._cache.size; },
    listo: false,
  };

  redimensionar();
  requestAnimationFrame(bucle);
  cargarIndice().then(async () => {
    await anadir("cachorro-a", 620);
    await anadir("zorro", 1200);
    S.sel = 0; refrescarControles();
    window.demo.listo = true;
  });
})();
