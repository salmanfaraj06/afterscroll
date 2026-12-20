// "Get Afterscroll as an app": a strip at the top of the home page, on phones only.
// Android (Chrome, Edge, Samsung Internet): one tap opens the browser's own install prompt.
// iPhone and iPad have no install button, so it shows the two taps instead.
// Hidden inside Instagram's and other apps' browsers (they can't install; the in-app notice handles those),
// in the installed app itself, and for two weeks after someone closes it.
import { track } from './analytics.js';

const KEY = 'afterscroll-getapp-closed';
const WAIT = 14 * 864e5;
const SHARE_ICON = '<svg class="getapp-share" viewBox="0 0 24 24" width="17" height="17" aria-label="Share" role="img"><path d="M12 15V3m-4.5 4.5L12 3l4.5 4.5M6 11H5v10h14V11h-1" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

export function getAppStrip() {
  const el = document.getElementById('getapp');
  if (!el) return;
  const ua = navigator.userAgent;
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const inApp = /Instagram|FBAN|FBAV|FB_IAB|musical_ly|BytedanceWebview|TikTok|LinkedInApp|Snapchat|Twitter|Line\//i.test(ua);
  const phone = matchMedia('(max-width: 820px) and (pointer: coarse)').matches;
  let closedAt = 0;
  try { closedAt = Number(localStorage.getItem(KEY)) || 0; } catch {}
  if (standalone || inApp || !phone || Date.now() - closedAt < WAIT) return;

  const ios = !/Android/.test(ua) && (/iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
  const os = ios ? 'ios' : /Android/.test(ua) ? 'android' : 'other';
  const how = document.getElementById('getappHow');
  const add = document.getElementById('getappAdd');
  let prompt = null;

  const hide = () => { el.hidden = true; };
  const steps = () => {
    how.innerHTML = ios
      ? `Tap ${SHARE_ICON} <b>Share</b> (or <b>•••</b> then Share), then <b>Add to Home Screen</b>.`
      : 'Tap <b>⋮</b> at the top right, then <b>Add to Home screen</b> or <b>Install app</b>.';
    add.hidden = true;
  };

  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); prompt = e; });
  addEventListener('appinstalled', () => { track('app_installed', { os }); hide(); });

  if (ios) add.textContent = 'How?';
  add.addEventListener('click', async () => {
    track('getapp_add_clicked', { os, prompt: prompt ? 'yes' : 'no' });
    if (!prompt) return steps();
    prompt.prompt();
    const { outcome } = await prompt.userChoice;
    track('getapp_prompt_result', { os, outcome });
    prompt = null;
    if (outcome === 'accepted') hide(); else steps();
  });
  document.getElementById('getappClose').addEventListener('click', () => {
    try { localStorage.setItem(KEY, String(Date.now())); } catch {}
    track('getapp_closed', { os });
    hide();
  });

  el.hidden = false;
  track('getapp_shown', { os });
}
