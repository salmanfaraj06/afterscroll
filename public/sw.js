// Afterscroll's service worker. It makes the site installable and shows notifications.
// It does not cache or intercept any request, so the site behaves exactly as it does without it,
// and it never sees an export: exports are read in the page, not here.

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

// A push message: JSON like {"title": "...", "body": "...", "url": "/"}, or plain text.
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { body: e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Afterscroll', {
    body: d.body || 'Your Instagram year is waiting.',
    icon: '/favicon-192.png',
    badge: '/favicon-96.png',
    tag: d.tag || `push-${Date.now()}`,
    data: { url: d.url || '/' },
  }));
});

// Tapping a notification opens its page, or focuses a tab that already has it open.
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = new URL(e.notification.data?.url || '/', self.location.origin).href;
  e.waitUntil((async () => {
    const tabs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const open = tabs.find((t) => t.url === url);
    if (open) return open.focus();
    return self.clients.openWindow(url);
  })());
});

// The push service replaced this phone's push address: save the new one so broadcasts still arrive.
self.addEventListener('pushsubscriptionchange', (e) => {
  e.waitUntil((async () => {
    const old = e.oldSubscription;
    const sub = e.newSubscription || (old?.options?.applicationServerKey
      ? await self.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: old.options.applicationServerKey })
      : null);
    const send = (method, body) => fetch('/api/push', { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    if (sub) await send('POST', { subscription: sub, os: /Android/.test(navigator.userAgent) ? 'android' : /iPhone|iPad|iPod|Mac/.test(navigator.userAgent) ? 'ios' : 'other' });
    if (old && old.endpoint !== sub?.endpoint) await send('DELETE', { endpoint: old.endpoint });
  })().catch(() => {}));
});
