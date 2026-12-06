// Sadə service worker: proqramın quraşdırıla bilməsi üçün. Heç nə keşləmir.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (event) => {
  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request).catch(
        () => new Response("Internet bağlantısı yoxdur. Qoşulduqdan sonra yenidən cəhd edin.", {
          status: 503,
          headers: { "Content-Type": "text/plain; charset=utf-8" }
        })
      )
    );
  }
});
