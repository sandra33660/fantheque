// Service worker : l'appli s'ouvre même sans réseau (les données Supabase, elles, demandent une connexion).
const CACHE = "fantheque-v5";

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(["./", "index.html", "manifest.webmanifest"].map((f) => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return; // Supabase : réseau direct
  // Réseau d'abord (mises à jour), cache en secours hors ligne.
  e.respondWith(
    // « no-cache » : toujours revérifier auprès du serveur pour recevoir les nouvelles versions
    fetch(new Request(e.request.url, { cache: "no-cache", credentials: "same-origin" }))
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request).then((r) => r || caches.match("index.html")))
  );
});
