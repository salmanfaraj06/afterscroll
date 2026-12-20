// Web Push test tool, for the /lab/push/ page. Runs on your own machine: there is no Afterscroll push server.
//   npm run push:keys                            make a VAPID key pair (.push/keys.json) and put the public key in .env (it is public, so .env is committed)
//   npm run push:send -- [title] [body] [url]    send a push to the subscription on the clipboard or in .push/subscription.json
import { execSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import * as webpush from 'web-push';

const DIR = '.push', KEYS = `${DIR}/keys.json`, SUB = `${DIR}/subscription.json`;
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
} else {
  console.log('Usage: npm run push:keys  |  npm run push:send -- [title] [body] [url]');
}
