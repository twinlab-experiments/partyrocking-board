// PartyRocking Board: servidor local de la mesa de juegos.
//
// Solo sirve ficheros y la lista de juegos. Toda la partida pasa en el navegador de la
// propia mesa (la pantalla táctil): aquí no hay salas, ni WebSockets, ni móviles.
//
//   GET /                 → menú principal (games/_menu/)
//   GET /api/games        → lista de juegos (carpetas de games/ con index.html, sin las que empiezan por _)
//   GET /games/<id>/…     → ficheros de un juego
//   GET /lib/…            → SDK de la mesa (public/lib/)
//   GET /experiments/…    → pruebas aisladas que aún no son juegos (experiments/; p. ej. la demo de personajes)
//
// Arranque:  npm start      (PORT=3000 npm start para cambiar el puerto)
// Sin dependencias: solo módulos de Node.

const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = Number(process.env.PORT) || 8080;
// Por defecto solo escucha en este ordenador: la mesa es la pantalla y el navegador a la vez.
const HOST = process.env.HOST || "127.0.0.1";

const ROOT = __dirname;
const PUBLIC_DIR = path.join(ROOT, "public");
const GAMES_DIR = path.join(ROOT, "games");
const EXPERIMENTS_DIR = path.join(ROOT, "experiments");
const MENU = "/games/_menu/";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".mp3": "audio/mpeg",
  ".ogg": "audio/ogg",
  ".wav": "audio/wav",
  ".woff2": "font/woff2",
  ".stl": "model/stl",
};

// ---------------------------------------------------------------- juegos

function listGames() {
  if (!fs.existsSync(GAMES_DIR)) return [];
  return fs.readdirSync(GAMES_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !d.name.startsWith("_")) // _menu y similares no salen en la lista
    .filter((d) => fs.existsSync(path.join(GAMES_DIR, d.name, "index.html")))
    .map((d) => {
      let meta = {};
      try { meta = JSON.parse(fs.readFileSync(path.join(GAMES_DIR, d.name, "game.json"), "utf8")); } catch {}
      return {
        id: d.name,
        name: meta.name || d.name,
        description: meta.description || "",
        icon: meta.icon || "🎲",
        order: meta.order || 100,
        minPlayers: meta.minPlayers || 1,
        maxPlayers: meta.maxPlayers || 4,
        pieces: Array.isArray(meta.pieces) ? meta.pieces : [],
      };
    })
    .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
}

// ---------------------------------------------------------------- ficheros

function send(res, status, body, type = "text/plain; charset=utf-8") {
  res.writeHead(status, { "Content-Type": type, "Cache-Control": "no-store" });
  res.end(body);
}

function serveFile(req, res, base, rel, pathname) {
  const file = path.resolve(base, "." + path.posix.normalize("/" + rel));
  if (file !== base && !file.startsWith(base + path.sep)) return send(res, 403, "Prohibido");
  fs.stat(file, (err, st) => {
    if (err) return send(res, 404, "No encontrado");
    if (st.isDirectory()) {
      // /games/x → /games/x/ para que las rutas relativas del juego funcionen
      if (!pathname.endsWith("/")) {
        res.writeHead(301, { Location: pathname + "/" + (new URL(req.url, "http://x").search) });
        return res.end();
      }
      return serveFile(req, res, base, path.posix.join(rel, "index.html"), pathname + "index.html");
    }
    res.writeHead(200, {
      "Content-Type": MIME[path.extname(file).toLowerCase()] || "application/octet-stream",
      "Content-Length": st.size,
      "Cache-Control": "no-store",
    });
    if (req.method === "HEAD") return res.end();
    fs.createReadStream(file).pipe(res);
  });
}

function handler(req, res) {
  if (req.method !== "GET" && req.method !== "HEAD") return send(res, 405, "Método no permitido");
  let url, pathname;
  try {
    url = new URL(req.url, "http://localhost");
    pathname = decodeURIComponent(url.pathname);
  } catch {
    return send(res, 400, "URL no válida");
  }
  if (pathname.includes("\0")) return send(res, 400, "URL no válida");

  if (pathname === "/") {
    res.writeHead(302, { Location: MENU + url.search }); // conserva ?sim=1
    return res.end();
  }
  if (pathname === "/api/games") return send(res, 200, JSON.stringify(listGames()), MIME[".json"]);
  if (pathname.startsWith("/games/")) return serveFile(req, res, GAMES_DIR, pathname.slice("/games/".length), pathname);
  if (pathname.startsWith("/experiments/")) return serveFile(req, res, EXPERIMENTS_DIR, pathname.slice("/experiments/".length), pathname);
  return serveFile(req, res, PUBLIC_DIR, pathname.slice(1), pathname);
}

const server = http.createServer(handler);

if (require.main === module) {
  server.listen(PORT, HOST, () => {
    const base = `http://localhost:${PORT}/`;
    console.log(`
  PartyRocking Board

  Mesa:       ${base}
  Simulador:  ${base}?sim=1   (sin pantalla táctil: piezas virtuales con el ratón; F2 lo muestra u oculta)

  Modo kiosco (pantalla completa, sin barras ni gestos del navegador):
    chrome --kiosk --app=${base} --overscroll-history-navigation=0 --disable-pinch
`);
  });
}

module.exports = { server, listGames };
