// The service worker was removed. Unregister any copy a returning visitor
// still has and drop its caches. Safe to delete once old installs have aged out.
export function removeSW() {
    if (!('serviceWorker' in navigator)) return

    navigator.serviceWorker
        .getRegistrations()
        .then((registrations) => registrations.forEach((reg) => reg.unregister()))
        .catch(() => {})

    if ('caches' in window) {
        caches
            .keys()
            .then((keys) => keys.filter((key) => key.startsWith('lei-')).forEach((key) => caches.delete(key)))
            .catch(() => {})
    }
}
