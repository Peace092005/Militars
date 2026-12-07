// Permite abrir la app sin internet. No hace falta tocarlo al actualizar los datos:
// con conexion siempre se pide la version nueva; sin conexion se usa la ultima guardada.
const CACHE = "militars-v1";
const FILES = ["./", "manifest.json", "icon-180.png", "icon-192.png", "icon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(FILES.map(f => new Request(f, {cache: "reload"}))))
    .then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith("militars-") && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET") return;

  // Tipografia: primero la copia guardada
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => save(e, req, res))));
    return;
  }
  if (url.origin !== location.origin) return;

  // La pagina: primero internet, y si falla, la ultima copia
  const key = req.mode === "navigate" ? "./" : req;
  const ask = req.mode === "navigate" ? fetch(req.url, {cache: "no-cache"}) : fetch(req);
  e.respondWith(ask
    .then(res => save(e, key, res))
    .catch(async () => (await caches.match(key)) || Response.error()));
});

function save(e, key, res) {
  if (res.ok || res.type === "opaque") {
    const copy = res.clone();
    e.waitUntil(caches.open(CACHE).then(c => c.put(key, copy)));
  }
  return res;
}
