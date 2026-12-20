// A Wrapped link: the year's summary (what summarize() returns, minus photos), packed into the
// part of the address after "#". Browsers never send that part to a server, so the person's AI
// can run the engine on their export and hand back https://afterscroll.fyi/#w=… without the data
// ever reaching Afterscroll. public/w.js takes it off the address before analytics loads.
// Runs in the browser and in Node 18+ (CompressionStream, btoa and atob are global in both).

export const LINK_PREFIX = 'w=';
const VERSION = '1';

// what goes in the link: no photos (they can't travel in an address), no file paths
export function payloadOf(summary, { private: priv = false } = {}) {
  const P = structuredClone(summary);
  P.profile.avatar = null;
  delete P._avatarUri;
  P.storyMedia = [];
  P.posts = (P.posts || []).map((p) => ({ date: p.date, caption: priv ? '' : p.caption, count: p.count, uris: [], images: [] }));
  if (priv) {
    // friends' names become initials, and nothing they or you typed is quoted
    const ini = (s) => String(s).split(/\s+/).map((w) => w.match(/\p{L}/u)?.[0]).filter(Boolean).map((c) => `${c.toLocaleUpperCase()}.`).join(' ') || '?';
    for (const th of P.threads || []) th.name = ini(th.name);
    if (P.streak) P.streak.name = ini(P.streak.name);
    if (P.funniest) P.funniest.name = ini(P.funniest.name);
    if (P.firstMessage) P.firstMessage.text = '';
    P.searches = [];
    P.places = [];
    P.profile.bio = '';
  }
  return P;
}

const toB64url = (bytes) => {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const fromB64url = (s) => {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
};
const pipe = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());

export async function encode(payload) {
  const packed = await pipe(new TextEncoder().encode(JSON.stringify(payload)), new CompressionStream('deflate-raw'));
  return `${VERSION}.${toB64url(packed)}`;
}

export async function decode(str) {
  const [v, body] = String(str).split('.', 2);
  if (v !== VERSION || !body) throw new Error('unsupported link');
  const json = new TextDecoder().decode(await pipe(fromB64url(body), new DecompressionStream('deflate-raw')));
  return JSON.parse(json);
}

export async function linkFor(summary, { base = 'https://afterscroll.fyi/', private: priv = false } = {}) {
  return `${base}#${LINK_PREFIX}${await encode(payloadOf(summary, { private: priv }))}`;
}
