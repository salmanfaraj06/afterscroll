// Afterscroll as a library: read an Instagram data export in Node and get a year's summary,
// highlights, a Wrapped link and a page to open. The same code runs https://afterscroll.fyi/.
//
//   import { wrapped, readExport, yearsIn, summarize } from 'afterscroll';
//   const w = await wrapped(['instagram-me-2026-12-20.zip'], { tz: 'Asia/Kolkata' });
//   w.summary      // every number the cards use (JSON-safe)
//   w.highlights   // the headline stats, as an object
//   w.overview     // the headline stats, as text
//   w.link         // https://afterscroll.fyi/#w=… (the data sits after #, which never reaches a server)
//   w.page         // an HTML page with a Play button holding the link
//
// Nothing here makes a network request. Needs Node 20 or newer.

import { readdir, readFile, stat } from 'node:fs/promises';
import { openAsBlob } from 'node:fs';
import { join, relative, basename } from 'node:path';
import { DOMParser } from 'linkedom';
import { configure } from '@zip.js/zip.js';
import { zipSource, makeSource } from '../src/ingest/source.js';
import { load, years as rawYears, defaultYear, summarize as rawSummarize, ExportError } from '../src/ingest/extract.js';
import { derive, storyFor, fmt, hourLabel } from '../src/slides.js';
import { linkFor, encode, decode, payloadOf } from '../src/wrapped-link.js';

globalThis.DOMParser ??= DOMParser; // HTML-format exports are read through the DOM
configure({ useWebWorkers: false });

export { encode as encodeLink, decode as decodeLink, payloadOf, linkFor, ExportError };

const localTz = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

async function walk(dir, root = dir, out = new Map()) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) await walk(p, root, out);
    else {
      const rel = relative(root, p).split('\\').join('/');
      out.set(`${basename(root)}/${rel}`, { text: () => readFile(p, 'utf8'), blob: async () => new Blob([await readFile(p)]) });
    }
  }
  return out;
}

/** Open an export: one or more zip parts, or one unzipped folder. Zips are read lazily. */
export async function openExport(inputs) {
  const list = [].concat(inputs).filter(Boolean);
  if (!list.length) throw new ExportError('empty', 'Give the path of an Instagram export zip or folder.');
  if (list.length === 1 && (await stat(list[0])).isDirectory()) return makeSource(await walk(list[0]), [basename(list[0])]);
  const files = await Promise.all(list.map(async (p) => Object.assign(await openAsBlob(p), { name: basename(p) })));
  try { return await zipSource(files); } catch (e) {
    throw new ExportError('zip', `${list.length > 1 ? 'Those files' : 'That file'} couldn't be opened as a zip (${e.message}). Check it's the export Instagram sent and that it finished downloading.`);
  }
}

/** Read an export into Afterscroll's raw form (every record it uses, not yet counted). */
export async function readExport(inputs, { onProgress } = {}) {
  return load(await openExport(inputs), onProgress);
}

/** The years an export covers with enough activity for a Wrapped, newest first. */
export function yearsIn(raw, { tz = localTz(), min = 20 } = {}) {
  return rawYears(raw, tz).filter((y) => y.n >= min).sort((a, b) => b.year - a.year);
}

/** One year's summary: every number the story cards use. JSON-safe. */
export function summarize(raw, { year, tz = localTz() } = {}) {
  return rawSummarize(raw, { year: year || defaultYear(raw, tz), tz });
}

const pct = (x) => `${Math.round(x * 100)}%`;

/** The headline stats of a summary, as an object. */
export function highlights(summary) {
  const D = derive(summary), t = D.totals;
  return {
    year: D.year,
    username: D.profile.username || null,
    partialYear: !!D.partialLast,
    cards: storyFor(D).length,
    type: D.archetype ? { name: D.archetype.name, also: D.archetype.also || null, line: D.archetype.line } : null,
    textingAge: D.textAge ? { age: D.textAge.age, generation: D.textAge.gen, title: D.textAge.title } : null,
    likes: t.likes, likesPerDay: Math.round(D.likesPerDay), reelShare: +D.reelShare.toFixed(2),
    messages: t.dmTotal ? { total: t.dmTotal, sent: t.dmSent, received: t.dmReceived, chats: t.threads } : null,
    topChat: D.top ? { name: D.top.name, share: +D.topShare.toFixed(2), group: !!D.top.group } : null,
    streak: D.streak?.days >= 3 ? { name: D.streak.name, days: D.streak.days } : null,
    emoji: D.emoji.dm.slice(0, 3).map((x) => x.e),
    words: D.words.slice(0, 5).map((x) => x.w),
    peakHour: D.peakHour, nightShare: D.nightShare,
    loudestMonth: D.peakMonth?.all ? D.peakMonth.m : null,
    topCreator: D.creators.liked[0] ? { handle: D.creators.liked[0].handle, likes: D.creators.liked[0].count } : null,
    saved: t.saved, posts: t.posts, stories: t.stories, unfollowed: t.unfollowed,
  };
}

/** The headline stats as plain text, one per line. */
export function overview(summary) {
  const D = derive(summary), t = D.totals, L = [];
  const line = (s) => s && L.push(`- ${s}`);
  L.push(`Instagram Wrapped ${D.year} for @${D.profile.username || 'you'}${D.partialLast ? ' (year so far)' : ''}: ${storyFor(D).length} story cards`);
  if (D.archetype) line(`Type: ${D.archetype.name}${D.archetype.also ? ` (also ${D.archetype.also})` : ''}. ${D.archetype.line}`);
  if (D.textAge) line(`Texting age: ${D.textAge.age} (${D.textAge.title})`);
  line(`Likes: ${fmt(t.likes)} (${fmt(D.likesPerDay)} a day, ${pct(D.reelShare)} reels)`);
  if (t.dmTotal) line(`Messages: ${fmt(t.dmTotal)} (${fmt(t.dmSent)} sent, ${fmt(t.dmReceived)} received) across ${fmt(t.threads)} chats`);
  if (D.top) line(`Number one chat: ${D.top.name}, ${pct(D.topShare)} of all messages`);
  if (D.streak?.days >= 3) line(`Longest streak: ${D.streak.days} days with ${D.streak.name}`);
  if (D.emoji.dm[0]) line(`Most-sent emoji: ${D.emoji.dm.slice(0, 3).map((x) => x.e).join(' ')}`);
  if (D.words[0]) line(`Most-typed words: ${D.words.slice(0, 5).map((x) => x.w).join(', ')}`);
  line(`Peak hour: ${hourLabel(D.peakHour)}; ${pct(D.nightShare)} of activity between 10 PM and 4 AM`);
  if (D.peakMonth?.all) line(`Loudest month: ${D.peakMonth.m}`);
  if (D.creators.liked[0]) line(`Most-liked account: @${D.creators.liked[0].handle} (${fmt(D.creators.liked[0].count)} likes)`);
  if (t.saved) line(`Saved: ${fmt(t.saved)} posts`);
  if (D.posted) line(`Posted: ${fmt(t.posts)} posts and ${fmt(t.stories)} stories`);
  if (t.unfollowed) line(`Unfollowed: ${fmt(t.unfollowed)} accounts`);
  return L.join('\n');
}

const esc = (v) => String(v).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/** A small page with a Play button holding the link, so nobody has to copy 4,000 characters. */
export const wrappedPage = (link, year) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Your ${year} Instagram Wrapped · Afterscroll</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f3efe6;color:#141414;font:17px/1.5 system-ui,-apple-system,sans-serif;text-align:center;padding:24px;box-sizing:border-box}h1{font-size:clamp(28px,7vw,44px);line-height:1.05;margin:0 0 12px}p{max-width:30em;margin:0 auto 22px;color:#444}a{display:inline-block;background:#141414;color:#fff;padding:15px 26px;border-radius:999px;text-decoration:none;font-weight:600}small{display:block;margin-top:22px;color:#777;font-size:13px}</style></head>
<body><main><h1>Your ${year} Instagram Wrapped</h1><p>Made from your own Instagram export with Afterscroll. Your year travels in the part of the link after #, which browsers never send to a server.</p>
<a href="${esc(link)}">Play my Wrapped &rarr;</a><small>afterscroll.fyi &middot; anyone with this file can see this Wrapped</small></main></body></html>
`;

/**
 * Everything in one call: read the export, pick the year, and build the summary, highlights,
 * overview, link and page. Options: year, tz, private (friends' names as initials, no quoted
 * text), base (where the link points).
 */
export async function wrapped(inputs, { year, tz = localTz(), private: priv = false, base = 'https://afterscroll.fyi/', onProgress } = {}) {
  const raw = await readExport(inputs, { onProgress });
  const years = yearsIn(raw, { tz }).map((y) => y.year);
  if (!years.length) throw new ExportError('thin', 'Not enough activity in this export to tell a story.');
  const y = year || defaultYear(raw, tz);
  if (!years.includes(y)) throw new ExportError('year', `No ${y} in this export. Years with enough activity: ${years.join(', ')}`);
  const summary = rawSummarize(raw, { year: y, tz });
  const link = await linkFor(summary, { base, private: priv });
  return { year: y, years, tz, summary, highlights: highlights(summary), overview: overview(summary), link, page: wrappedPage(link, y) };
}

export const MESSAGES = {
  empty: 'No Instagram data in that file. If Instagram sent several zip parts, pass all of them.',
  media_only: 'That part only has photos and videos. Pass all the zip parts together.',
  unknown: "That doesn't look like an Instagram export.",
};
