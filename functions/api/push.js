// Push addresses for people who tapped "Turn on" in the installed app.
// Each entry is only what the phone's push service hands out (an address at Apple, Google,
// Mozilla or Microsoft plus two keys to encrypt with), a rough OS, and the day it was saved.
// No name, no number, nothing from anyone's Instagram export.
//   POST   /api/push  {subscription, os}   save (or refresh) an address
//   DELETE /api/push  {endpoint}           forget an address
//   GET    /api/push  (owner token)        list every address, for `npm run push:broadcast`
const PUSH_HOSTS = /(^|\.)(fcm\.googleapis\.com|push\.apple\.com|push\.services\.mozilla\.com|notify\.windows\.com|android\.googleapis\.com)$/;
const ORIGINS = /^https:\/\/((www\.)?afterscroll\.fyi|([a-z0-9-]+\.)?afterscroll\.pages\.dev)$|^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;
const B64URL = /^[A-Za-z0-9_-]+=*$/;

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const keyFor = async (endpoint) => 's:' + [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(endpoint)))].map((b) => b.toString(16).padStart(2, '0')).join('');

function pushEndpoint(value) {
  try {
    const u = new URL(value);
    return u.protocol === 'https:' && PUSH_HOSTS.test(u.hostname) && value.length <= 600 ? value : null;
  } catch { return null; }
}

async function body(request) {
  const text = await request.text();
  if (text.length > 2000) return null;
  try { return JSON.parse(text); } catch { return null; }
}

function sameSite(request) {
  const origin = request.headers.get('origin');
  return !origin || ORIGINS.test(origin);
}

export async function onRequestPost({ request, env }) {
  if (!sameSite(request)) return json({ error: 'origin' }, 403);
  const b = await body(request);
  const sub = b?.subscription;
  const endpoint = pushEndpoint(sub?.endpoint);
  const { p256dh, auth } = sub?.keys || {};
  if (!endpoint || typeof p256dh !== 'string' || typeof auth !== 'string' || !B64URL.test(p256dh) || !B64URL.test(auth) || p256dh.length > 200 || auth.length > 100) return json({ error: 'not a push subscription' }, 400);
  const os = ['ios', 'android', 'other'].includes(b.os) ? b.os : 'other';
  const meta = { e: endpoint, p: p256dh, a: auth, os, t: new Date().toISOString().slice(0, 10) };
  await env.PUSH.put(await keyFor(endpoint), '1', { metadata: meta });
  return json({ ok: true });
}

export async function onRequestDelete({ request, env }) {
  if (!sameSite(request)) return json({ error: 'origin' }, 403);
  const endpoint = pushEndpoint((await body(request))?.endpoint);
  if (!endpoint) return json({ error: 'not a push endpoint' }, 400);
  await env.PUSH.delete(await keyFor(endpoint));
  return json({ ok: true });
}

async function isOwner(request, token) {
  const given = (request.headers.get('authorization') || '').replace(/^Bearer /, '');
  if (!token || given.length !== token.length) return false;
  const enc = new TextEncoder();
  return crypto.subtle.timingSafeEqual(enc.encode(given), enc.encode(token));
}

export async function onRequestGet({ request, env }) {
  if (!(await isOwner(request, env.PUSH_ADMIN_TOKEN))) return new Response('Not found', { status: 404 });
  const subs = [];
  let cursor;
  do {
    const page = await env.PUSH.list({ prefix: 's:', cursor });
    for (const k of page.keys) if (k.metadata?.e) subs.push({ endpoint: k.metadata.e, keys: { p256dh: k.metadata.p, auth: k.metadata.a }, os: k.metadata.os, since: k.metadata.t });
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  return json({ count: subs.length, subscriptions: subs });
}
