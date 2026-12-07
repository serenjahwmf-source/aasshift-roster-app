// AAS-ATE Növbə Sistemi — Service Worker
// Hər yeni buraxılışda VERSION dəyişdirilməlidir (köhnə keş silinsin deyə).
const VERSION = "v6";
const CACHE = "aas-ate-" + VERSION;
const PRECACHE = [
  "./",
  "index.html",
  "manifest.json",
  "icon-192.png",
  "icon-512.png",
  "apple-touch-icon.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) =>
      Promise.allSettled(PRECACHE.map((url) => cache.add(url)))
    )
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});

// Səhifə: əvvəl şəbəkə (həmişə ən yeni versiya), 4 san. cavab gəlməsə / oflayn isə keşdən.
async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  const netPromise = fetch(request);
  try {
    const res = await Promise.race([
      netPromise,
      new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), 4000))
    ]);
    if (res && res.ok) cache.put(request, res.clone());
    return res;
  } catch (err) {
    const cached =
      (await cache.match(request, { ignoreSearch: true })) ||
      (await cache.match("index.html")) ||
      (await cache.match("./"));
    if (cached) return cached;
    try {
      return await netPromise;
    } catch (e) {
      return new Response("Internet bağlantısı yoxdur. Qoşulduqdan sonra yenidən cəhd edin.", {
        status: 503,
        headers: { "Content-Type": "text/plain; charset=utf-8" }
      });
    }
  }
}

// Fayllar (ikon, Tailwind, Supabase kitabxanası, şriftlər): keşdən ver, arxa planda yenilə.
async function staleWhileRevalidate(request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request);
  const network = fetch(request)
    .then((res) => {
      if (res && (res.ok || res.type === "opaque")) cache.put(request, res.clone());
      return res;
    })
    .catch(() => cached);
  return cached || network;
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.protocol !== "https:" && url.protocol !== "http:") return;

  // Baza sorğularını heç vaxt keşləmə — həmişə canlı
  if (url.hostname.endsWith("supabase.co")) return;

  if (request.mode === "navigate") {
    event.respondWith(networkFirst(request));
    return;
  }
  event.respondWith(staleWhileRevalidate(request));
});
