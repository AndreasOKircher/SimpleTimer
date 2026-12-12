// Service Worker: speichert die App auf dem Gerät, damit sie offline startet.
// Strategie: sofort aus dem Speicher liefern, im Hintergrund neue Version holen.
// Eine neue Version ist daher beim übernächsten Öffnen sichtbar.
var CACHE = "simpletimer-v2";
var FILES = ["./", "./index.html"];

self.addEventListener("install", function (e) {
  // cache: "reload" umgeht den Browser-Cache (GitHub Pages: 10 min), sonst
  // landet evtl. eine alte Version im Speicher.
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(FILES.map(function (f) {
      return fetch(new Request(f, { cache: "reload" })).then(function (res) {
        if (!res.ok) throw new Error(f);
        return c.put(f, res);
      });
    }));
  }));
  self.skipWaiting();
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener("fetch", function (e) {
  if (e.request.method !== "GET") return;
  e.respondWith(caches.open(CACHE).then(function (c) {
    var nav = e.request.mode === "navigate";
    // Seitenaufruf (z. B. Start vom Home-Bildschirm): immer die gespeicherte App,
    // egal welche URL-Variante das iPhone nutzt.
    var lookup = nav ? c.match("./") : c.match(e.request, { ignoreSearch: true });
    return lookup.then(function (hit) {
      var net = fetch(nav ? new Request("./", { cache: "no-cache" }) : e.request).then(function (res) {
        if (res && res.ok) c.put(nav ? "./" : e.request, res.clone());
        return res;
      }).catch(function () { return hit || Response.error(); });
      if (hit) { e.waitUntil(net); return hit; }
      return net;
    });
  }));
});
