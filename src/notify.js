// "Turn on notifications": a card at the top of the home page, only inside the installed app.
// Tapping it asks the phone for permission, subscribes to push and saves the push address
// at /api/push (functions/api/push.js), so `npm run push:broadcast` can reach everyone who said yes.
// The address carries no name or Instagram data. Never asks without a tap; closed means 14 days of quiet.
import { track } from './analytics.js';

const KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY;
const CLOSED = 'afterscroll-notify-closed';
const SYNCED = 'afterscroll-notify-synced';
const WAIT = 14 * 864e5, RESYNC = 7 * 864e5;

const get = (k) => { try { return Number(localStorage.getItem(k)) || 0; } catch { return 0; } };
const set = (k) => { try { localStorage.setItem(k, String(Date.now())); } catch {} };
const b64ToBytes = (s) => Uint8Array.from(atob((s + '='.repeat((4 - (s.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const osName = () => {
  const ua = navigator.userAgent;
  if (/Android/.test(ua)) return 'android';
  return /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ? 'ios' : 'other';
};

const save = (sub) => fetch('/api/push', {
  method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ subscription: sub, os: osName() }),
}).then((r) => { if (!r.ok) throw new Error(`save failed (${r.status})`); set(SYNCED); });

export async function notifyCard() {
  const el = document.getElementById('notif');
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  if (!el || !KEY || !standalone || !('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return;
  if (Notification.permission === 'denied') return;

  const reg = await navigator.serviceWorker.ready;
  const existing = await reg.pushManager.getSubscription();
  if (existing && Notification.permission === 'granted') {
    // already on: refresh the saved address now and then, in case it was cleared or changed
    if (Date.now() - get(SYNCED) > RESYNC) save(existing).catch(() => {});
    return;
  }
  if (Date.now() - get(CLOSED) < WAIT) return;

  const p = document.getElementById('notifP');
  const on = document.getElementById('notifOn');
  el.hidden = false;
  track('notify_shown', { os: osName() });

  document.getElementById('notifClose').addEventListener('click', () => { set(CLOSED); el.hidden = true; track('notify_closed'); });
  on.addEventListener('click', async () => {
    on.disabled = true;
    try {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') {
        track('notify_denied', { os: osName() });
        p.textContent = 'Notifications are off. You can turn them on later in your phone’s Settings.';
        on.hidden = true; set(CLOSED);
        return;
      }
      const sub = (await reg.pushManager.getSubscription()) || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(KEY) });
      await save(sub);
      track('notify_enabled', { os: osName() });
      document.getElementById('notifH').textContent = 'Notifications are on';
      p.textContent = 'We’ll let you know when there’s something new.';
      on.hidden = true;
      setTimeout(() => { el.hidden = true; }, 4000);
    } catch {
      p.textContent = 'That didn’t work. Check your internet and try again.';
      on.disabled = false;
    }
  });
}
