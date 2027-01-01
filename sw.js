/* Service worker · permite abrir la web sin conexión (metro, avión…) */
const CACHE = "japon-v114";
const CORE = ["./", "index.html", "juegos.js", "juegos-duelos.js", "juegos-tablero.js", "juegos-ocultos.js", "juegos-gemas.js", "juegos-gemas-tutorial.js", "juegos-maestros.js", "juegos-maestros-tutorial.js", "juegos-bazar.js", "juegos-bazar-tutorial.js", "juegos-retales.js", "juegos-retales-tutorial.js", "juegos-maravillas.js", "juegos-maravillas-tutorial.js", "juegos-mus.js", "juegos-mus-tutorial.js", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.searchParams.has("t")) return;                       // comprobación de versión: siempre directa
  if (url.origin === location.origin) e.respondWith(networkFirst(req));
});

// La web: intenta la versión más nueva; si no hay red (o tarda), usa la guardada.
async function networkFirst(req) {
  const cache = await caches.open(CACHE);
  try {
    const res = await Promise.race([
      req.mode === "navigate" ? fetch(req.url, { cache: "no-cache" }) : fetch(req),   // la página, siempre la última publicada
      new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), 4000))
    ]);
    if (res && res.ok) cache.put(req, res.clone());
    return res;
  } catch (err) {
    const hit = await cache.match(req, { ignoreSearch: true }) || (req.mode === "navigate" ? await cache.match("index.html") : null);
    if (hit) return hit;
    throw err;
  }
}
