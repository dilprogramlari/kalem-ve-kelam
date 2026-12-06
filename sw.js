const SURUM = "kalem-kelam-3";
const DOSYALAR = ["./", "index.html", "stil.css", "uygulama.js", "veri.js", "manifest.json", "ikon.svg", "ikon-192.png", "ikon-512.png", "indir.html", "fontlar/ArefRuqaa-Regular.ttf"];
self.addEventListener("install", e => { e.waitUntil(caches.open(SURUM).then(c => c.addAll(DOSYALAR))); self.skipWaiting(); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== SURUM).map(x => caches.delete(x))))); self.clients.claim(); });
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  // önce ağ (güncel sürüm), ağ yoksa önbellek (çevrimdışı)
  e.respondWith(fetch(e.request).then(r => { const k = r.clone(); caches.open(SURUM).then(c => c.put(e.request, k)); return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match("index.html"))));
});
