/**
 * Registreert de service worker (alleen in de gepubliceerde versie), zodat de
 * app en een geopend schema ook zonder internet werken.
 */
export function registreerOffline() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').then(async () => {
      const sw = await navigator.serviceWorker.ready
      const urls = performance
        .getEntriesByType('resource')
        .map((r) => r.name)
        .filter((u) => new URL(u).origin === location.origin)
      sw.active?.postMessage({ type: 'cache', urls })
    }).catch(() => {
      // Geen offline gebruik mogelijk; de app werkt gewoon online.
    })
  })
}
