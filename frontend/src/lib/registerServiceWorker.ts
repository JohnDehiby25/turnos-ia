/** Registra el service worker de la PWA solo en el build de producción. */
export function registerServiceWorker(): Promise<void> | undefined {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return undefined
  return navigator.serviceWorker
    .register('/sw.js')
    .then(() => undefined)
    .catch(() => {
      // Sin service worker la app funciona igual; no molestar a la dueña con el error.
    })
}
