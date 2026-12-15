const CACHE = 'robot-graph-fusion-static-v1'
const PREFIX = '/robot-graph-fusion/'

self.addEventListener('install', () => self.skipWaiting())

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET' || request.mode === 'navigate') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin || !url.pathname.startsWith(PREFIX)) return
  const isStatic = url.pathname.includes('/assets/') || url.pathname === `${PREFIX}icon.svg`
  if (!isStatic) return

  event.respondWith(
    caches.match(request).then((cached) => cached || fetch(request).then((response) => {
      if (response.ok) {
        const copy = response.clone()
        caches.open(CACHE).then((cache) => cache.put(request, copy))
      }
      return response
    })),
  )
})
