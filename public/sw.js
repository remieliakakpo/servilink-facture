// Garde l'appli utilisable sans réseau : pages et fichiers déjà vus sont servis depuis le cache.
const CACHE = "servilink-facture-v1";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((cles) => Promise.all(cles.filter((c) => c !== CACHE).map((c) => caches.delete(c)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin || url.pathname.startsWith("/api/")) return;
  // Fichiers de l'appli (versionnés) : cache d'abord. Pages : réseau d'abord, cache si pas de réseau.
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/") || url.pathname.endsWith(".webp")) {
    e.respondWith(caches.match(req).then((r) => r || fetch(req).then((rep) => { const copie = rep.clone(); caches.open(CACHE).then((c) => c.put(req, copie)); return rep; })));
    return;
  }
  e.respondWith(
    fetch(req)
      .then((rep) => { if (rep.ok) { const copie = rep.clone(); caches.open(CACHE).then((c) => c.put(req, copie)); } return rep; })
      .catch(() => caches.match(req).then((r) => r || caches.match("/")))
  );
});
