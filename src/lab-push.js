// The app and notifications test page (/lab/push/). Not linked from the site.
import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/instrument-sans/index.css';
import './style.css';
import './guide.css';

const KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY;
const $ = (id) => document.getElementById(id);
const log = (m) => { $('log').textContent = `${new Date().toLocaleTimeString()}  ${m}\n` + $('log').textContent; };

const b64ToBytes = (s) => {
  const raw = atob((s + '='.repeat((4 - (s.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
};

async function reg() {
  if (!('serviceWorker' in navigator)) throw new Error('This browser has no service workers.');
  await navigator.serviceWorker.register('/sw.js');
  return navigator.serviceWorker.ready;
}

async function status() {
  const r = await navigator.serviceWorker?.getRegistration();
  const sub = await r?.pushManager?.getSubscription();
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  $('status').innerHTML = [
    `Service worker: <b>${r?.active ? 'running' : 'not yet'}</b>`,
    `Opened as: <b>${standalone ? 'installed app' : 'browser tab'}</b>`,
    `Notifications: <b>${'Notification' in window ? Notification.permission : 'not supported here'}</b>`,
    `Push: <b>${!('PushManager' in window) ? 'not supported here' : sub ? 'subscribed' : 'not subscribed'}</b>`,
    `Push key: <b>${KEY ? 'set' : 'missing: run npm run push:keys, then restart the dev server'}</b>`,
  ].map((s) => `<li>${s}</li>`).join('');
  if (sub) showSub(sub);
}

async function allow() {
  if (!('Notification' in window)) throw new Error('Notifications are not supported in this browser (on iPhone, install the app first).');
  const p = await Notification.requestPermission();
  log(`permission: ${p}`);
  if (p !== 'granted') throw new Error('Notifications were not allowed. Allow them in the site settings (the icon left of the address).');
}

async function notify(title, body) {
  await allow();
  const r = await reg();
  await r.showNotification(title, { body, icon: '/favicon-192.png', badge: '/favicon-96.png', tag: `lab-${Date.now()}`, data: { url: '/lab/push/' } });
  log(`shown: ${title}`);
}

function showSub(sub) {
  const json = JSON.stringify(sub, null, 2);
  $('subJson').textContent = json;
  $('subBox').hidden = false;
  window.__pushSubscription = json;
  // on the dev server, save it for `npm run push:send` (the built site has no such endpoint)
  if (import.meta.env.DEV) fetch('/__lab/push-subscription', { method: 'POST', body: json }).then((r) => r.ok && log('saved to .push/subscription.json'), () => {});
  return json;
}

const on = (id, fn) => $(id).addEventListener('click', async () => {
  try { await fn(); } catch (e) { log(`error: ${e.message}`); }
  status();
});

on('local', () => notify('Your 2026 is ready', 'This one came from the page itself. Tap to come back.'));
on('later', async () => {
  await allow(); log('in 10 seconds: switch to another tab or app to see it arrive');
  setTimeout(() => notify('10 seconds later', 'Shown by the service worker, even with this tab in the background.').catch((e) => log(`error: ${e.message}`)), 10000);
});
on('sub', async () => {
  if (!KEY) throw new Error('No push key yet: run npm run push:keys in the afterscroll folder, then restart the dev server.');
  await allow();
  const r = await reg();
  const sub = await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(KEY) });
  const json = showSub(sub);
  await navigator.clipboard?.writeText(json).catch(() => {});
  log(`subscribed at ${new URL(sub.endpoint).host}`);
});
on('unsub', async () => {
  const sub = await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription();
  if (sub) { await sub.unsubscribe(); log('unsubscribed'); $('subBox').hidden = true; }
});
on('copy', async () => { await navigator.clipboard.writeText($('subJson').textContent); log('copied'); });

let deferred;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; $('install').hidden = false; });
addEventListener('appinstalled', () => { log('installed'); $('install').hidden = true; });
on('install', async () => {
  if (!deferred) return;
  deferred.prompt();
  log(`install: ${(await deferred.userChoice).outcome}`);
  deferred = null; $('install').hidden = true;
});
if (!('onbeforeinstallprompt' in window)) $('installNote').textContent = 'This browser has no install button: use its menu (Safari: Share → Add to Home Screen / Add to Dock).';

navigator.serviceWorker?.addEventListener('controllerchange', status);
reg().then(status, (e) => { log(`error: ${e.message}`); status(); });
