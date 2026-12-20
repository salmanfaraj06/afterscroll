// Registers the service worker (installable app + notifications). It caches nothing.
export function registerPWA() {
  if (!('serviceWorker' in navigator)) return;
  addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}
