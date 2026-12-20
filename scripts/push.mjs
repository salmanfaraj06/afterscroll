// Web Push test tool, for the /lab/push/ page. Runs on your own machine: there is no Afterscroll push server.
//   npm run push:keys                            make a VAPID key pair (.push/keys.json) and put the public key in .env (it is public, so .env is committed)
//   npm run push:send -- [title] [body] [url]    send a push to the subscription on the clipboard or in .push/subscription.json
//   npm run push:token                           make the owner token that lets push:count/push:broadcast read the saved addresses
//   npm run push:count                           how many people have notifications on
//   npm run push:broadcast -- title body [url]   send one notification to everyone who turned them on in the app
import { execSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { createInterface } from 'node:readline/promises';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import * as webpush from 'web-push';

const DIR = '.push', KEYS = `${DIR}/keys.json`, SUB = `${DIR}/subscription.json`, TOKEN = `${DIR}/admin-token`;
const SITE = process.env.PUSH_SITE || 'https://afterscroll.fyi';

async function listSubscriptions() {
  if (!existsSync(TOKEN)) { console.error('No owner token yet: run npm run push:token first.'); process.exit(1); }
  const r = await fetch(`${SITE}/api/push`, { headers: { authorization: `Bearer ${readFileSync(TOKEN, 'utf8').trim()}` } });
  if (!r.ok) { console.error(`${SITE}/api/push said ${r.status}. If you just ran push:token, the site needs a new deploy first.`); process.exit(1); }
  return (await r.json()).subscriptions;
}

async function broadcast(subs) {
  const flags = args.filter((a) => a.startsWith('--'));
  const [title, body, url = '/?source=push'] = args.filter((a) => !a.startsWith('--'));
  if (!title || !body) { console.error("Give a title and a message: npm run push:broadcast -- 'Merry Christmas 🎄' 'Your 2026 Instagram Wrapped is ready. Tap to see it.'"); process.exit(1); }
  if (!subs.length) return;
  console.log(`\n  ${title}\n  ${body}\n  opens ${url}\n`);
  if (!flags.includes('--yes')) {
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    const ok = /^y(es)?$/i.test((await rl.question(`Send this to ${subs.length} ${subs.length === 1 ? 'person' : 'people'}? (y/N) `)).trim());
    rl.close();
    if (!ok) { console.log('Not sent.'); return; }
  }
  const { publicKey, privateKey } = JSON.parse(readFileSync(KEYS, 'utf8'));
  webpush.setVapidDetails('https://afterscroll.fyi', publicKey, privateKey);
  const payload = JSON.stringify({ title, body, url, tag: `broadcast-${Date.now()}` });
  let sent = 0, removed = 0, failed = 0;
  const queue = [...subs];
  await Promise.all(Array.from({ length: 10 }, async () => {
    for (let s; (s = queue.shift());) {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: s.keys }, payload, { TTL: 86400, urgency: 'normal' });
        sent++;
      } catch (e) {
        if (e.statusCode === 404 || e.statusCode === 410) {
          removed++; // the person uninstalled the app or turned notifications off
          await fetch(`${SITE}/api/push`, { method: 'DELETE', headers: { 'content-type': 'application/json', origin: SITE }, body: JSON.stringify({ endpoint: s.endpoint }) }).catch(() => {});
        } else { failed++; console.error(`  ${new URL(s.endpoint).host}: ${e.statusCode || ''} ${e.body || e.message}`.trim()); }
      }
    }
  }));
  console.log(`Sent ${sent}. Removed ${removed} that no longer work.${failed ? ` ${failed} failed (above).` : ''}`);
}
const [cmd, ...args] = process.argv.slice(2);

if (cmd === 'keys') {
  mkdirSync(DIR, { recursive: true });
  if (existsSync(KEYS)) console.log(`${KEYS} already exists; keeping it (delete it to make new keys, then subscribe again).`);
  else writeFileSync(KEYS, JSON.stringify(webpush.generateVAPIDKeys(), null, 2));
  const { publicKey } = JSON.parse(readFileSync(KEYS, 'utf8'));
  const env = existsSync('.env') ? readFileSync('.env', 'utf8').replace(/^VITE_VAPID_PUBLIC_KEY=.*\n?/m, '') : '';
  writeFileSync('.env', `${env}VITE_VAPID_PUBLIC_KEY=${publicKey}\n`);
  console.log('Public key written to .env (commit it so the live site gets it; the private key stays in .push/). Restart the dev server, then open /lab/push/ and subscribe.');
} else if (cmd === 'send') {
  if (!existsSync(KEYS)) { console.error('No keys yet: run npm run push:keys first.'); process.exit(1); }
  const { publicKey, privateKey } = JSON.parse(readFileSync(KEYS, 'utf8'));
  let text = existsSync(SUB) ? readFileSync(SUB, 'utf8') : '';
  if (!text.includes('"endpoint"')) try { text = execSync('pbpaste', { encoding: 'utf8' }); } catch {}
  if (!text.includes('"endpoint"')) { console.error('No subscription found: click Subscribe (or Copy subscription) on /lab/push/, or save it to .push/subscription.json.'); process.exit(1); }
  const sub = JSON.parse(text);
  mkdirSync(DIR, { recursive: true }); writeFileSync(SUB, JSON.stringify(sub, null, 2));
  const [title = 'Your Instagram year is waiting', body = 'This push came from your own terminal, through the browser’s push service.', url = '/lab/push/'] = args;
  webpush.setVapidDetails('https://afterscroll.fyi', publicKey, privateKey);
  try {
    const r = await webpush.sendNotification(sub, JSON.stringify({ title, body, url }), { TTL: 600 });
    console.log(`Sent to ${new URL(sub.endpoint).host} (status ${r.statusCode}).`);
  } catch (e) {
    console.error(`Push service said ${e.statusCode || ''}: ${e.body || e.message}`);
    if (e.statusCode === 404 || e.statusCode === 410) console.error('That subscription has expired: subscribe again on /lab/push/.');
    if (e.statusCode === 403) console.error('The keys do not match this subscription: unsubscribe and subscribe again.');
    process.exit(1);
  }
} else if (cmd === 'token') {
  mkdirSync(DIR, { recursive: true });
  if (!existsSync(TOKEN)) writeFileSync(TOKEN, randomBytes(32).toString('base64url'));
  const token = readFileSync(TOKEN, 'utf8').trim();
  console.log(`Owner token in ${TOKEN}. Giving it to the live site (Cloudflare secret PUSH_ADMIN_TOKEN)…`);
  execSync('npx wrangler pages secret put PUSH_ADMIN_TOKEN --project-name afterscroll', { input: token, stdio: ['pipe', 'inherit', 'inherit'] });
  console.log('Done. The live site uses it from its next deploy.');
} else if (cmd === 'count' || cmd === 'broadcast') {
  const subs = await listSubscriptions();
  const by = subs.reduce((m, s) => ({ ...m, [s.os]: (m[s.os] || 0) + 1 }), {});
  console.log(`${subs.length} ${subs.length === 1 ? 'person has' : 'people have'} notifications on${subs.length ? ` (${Object.entries(by).map(([k, v]) => `${k} ${v}`).join(', ')})` : ''}.`);
  if (cmd === 'broadcast') await broadcast(subs);
} else {
  console.log('Usage: npm run push:keys | push:send -- [title] [body] [url] | push:token | push:count | push:broadcast -- title body [url] [--yes]');
}
