// Kill switch. The site no longer uses a service worker. Browsers that still
// have the old one installed fetch this file, which clears every cache and
// unregisters itself so visitors stop getting stale cached pages.
self.addEventListener('install', () => self.skipWaiting())

self.addEventListener('activate', (event) => {
    event.waitUntil(
        (async () => {
            const keys = await caches.keys()
            await Promise.all(keys.map((key) => caches.delete(key)))
            await self.registration.unregister()
            const clients = await self.clients.matchAll({ type: 'window' })
            clients.forEach((client) => client.navigate(client.url))
        })()
    )
})
