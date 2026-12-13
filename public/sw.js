// Offline support. The whole app is the single index.html, so caching that
// (plus manifest + icons) is enough. Network first with a short timeout so
// updates arrive when online, cached copy when offline or on bad reception.
const CACHE = 'hamster-v1'
const ASSETS = ['./', './manifest.webmanifest', './icon.svg', './icon-192.png', './icon-512.png']
const TIMEOUT_MS = 3000

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)))
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return
  const key = req.mode === 'navigate' ? './' : req
  event.respondWith(networkFirst(req, key))
})

async function networkFirst(req, key) {
  const cache = await caches.open(CACHE)
  const network = fetch(req).then((res) => {
    if (res.ok) cache.put(key, res.clone())
    return res
  })
  const timeout = new Promise((resolve) => setTimeout(resolve, TIMEOUT_MS))
  try {
    const res = await Promise.race([network, timeout])
    if (res) return res
  } catch {
    // offline: fall through to cache
  }
  const cached = await cache.match(key)
  return cached ?? network
}
