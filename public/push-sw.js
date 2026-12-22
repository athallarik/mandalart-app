// Loaded into the generated service worker (vite.config.js -> workbox.importScripts).
self.addEventListener('push', (event) => {
  let data = {}
  try { data = event.data?.json() ?? {} } catch { /* fall back to the defaults */ }
  event.waitUntil(self.registration.showNotification(data.title ?? 'Mandalart', {
    body: data.body ?? 'Jangan lupa catat hari ini.',
    icon: '/icons/icon-192.png',
    badge: '/icons/icon-192.png',
    tag: 'mandalart-pengingat', // a newer one replaces the old
    data: { url: data.url ?? '/catat' },
  }))
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = new URL(event.notification.data?.url ?? '/catat', self.location.origin).href
  event.waitUntil((async () => {
    const open = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    const client = open.find((c) => new URL(c.url).origin === self.location.origin)
    if (!client) return self.clients.openWindow(url)
    await client.focus()
    if (client.url !== url) {
      try { await client.navigate(url) } catch { return self.clients.openWindow(url) }
    }
  })())
})
