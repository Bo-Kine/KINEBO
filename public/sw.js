/* KINEBO service worker: laat de app (en een geopend schema) ook offline werken.
   Er gaat niets naar een server: het schema zit in het deel van de link na #,
   dat de browser nooit meestuurt. */
const CACHE = 'kinebo-v1'
const BASIS = ['./', './index.html', './manifest.webmanifest', './icon.svg', './icon-192.png', './icon-512.png', './apple-touch-icon.png']

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(BASIS)).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((namen) => Promise.all(namen.filter((n) => n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== self.location.origin) return

  if (req.mode === 'navigate') {
    // Eerst het netwerk (nieuwste versie), anders de bewaarde app.
    e.respondWith(
      fetch(req)
        .then((antw) => {
          const kopie = antw.clone()
          if (antw.ok) caches.open(CACHE).then((c) => c.put('./index.html', kopie))
          return antw
        })
        .catch(() => caches.match('./index.html').then((r) => r || caches.match('./'))),
    )
    return
  }

  // Bestanden van de app hebben een unieke naam per versie: eerst de cache.
  e.respondWith(
    caches.match(req, { ignoreVary: true }).then((bewaard) => bewaard || fetch(req).then((antw) => {
      if (antw.ok) {
        const kopie = antw.clone()
        caches.open(CACHE).then((c) => c.put(req, kopie))
      }
      return antw
    })),
  )
})

// De app meldt welke bestanden ze nu gebruikt: die bewaren, oude versies opruimen.
self.addEventListener('message', (e) => {
  const data = e.data
  if (!data || data.type !== 'cache' || !Array.isArray(data.urls)) return
  const urls = data.urls.filter((u) => typeof u === 'string' && new URL(u, self.location.href).origin === self.location.origin)
  e.waitUntil(
    caches.open(CACHE).then(async (c) => {
      await Promise.all(urls.map((u) => c.match(u, { ignoreVary: true }).then((r) => r || c.add(u).catch(() => undefined))))
      const huidig = new Set(urls.map((u) => new URL(u, self.location.href).href))
      const sleutels = await c.keys()
      await Promise.all(sleutels
        .filter((r) => {
          const pad = new URL(r.url).pathname
          // lettertypes blijven: die worden pas geladen als er tekst in staat
          return pad.includes('/assets/') && !pad.endsWith('.woff2') && !huidig.has(r.url)
        })
        .map((r) => c.delete(r)))
    }),
  )
})
