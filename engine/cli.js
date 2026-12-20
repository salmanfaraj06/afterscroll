// Afterscroll engine for AI agents and the command line.
//
//   node afterscroll.mjs <export.zip | folder> [more zip parts…] [--year 2025] [--tz Europe/London]
//                        [--private] [--json] [--base https://afterscroll.fyi/]
//
// Reads an Instagram data export on this machine with the same code as https://afterscroll.fyi/,
// prints the year's headline stats, and a Wrapped link. The data in the link sits after "#",
// which browsers never send to a server: opening it plays the real story cards, and nothing
// reaches Afterscroll. --private turns friends' names into initials and leaves out quoted text.
// --json prints the full summary instead (for an agent that wants every number).
//
// Built into one file by scripts/engine.mjs; needs Node 20 or newer and nothing else.

import { readdir, readFile, stat } from 'node:fs/promises';
import { openAsBlob } from 'node:fs';
import { join, relative, basename } from 'node:path';
import { DOMParser } from 'linkedom';
import { configure } from '@zip.js/zip.js';
import { zipSource, makeSource } from '../src/ingest/source.js';
import { load, years as yearsOf, defaultYear, summarize } from '../src/ingest/extract.js';
import { derive, storyFor, fmt, hourLabel } from '../src/slides.js';
import { linkFor } from '../src/wrapped-link.js';

globalThis.DOMParser ??= DOMParser; // HTML exports are read through the DOM
configure({ useWebWorkers: false });

const HELP = `Afterscroll: an Instagram Wrapped from your own data export, read on this machine.

Usage: node afterscroll.mjs <export.zip | unzipped folder> [more zip parts…] [options]

  --year 2025       which year (default: the latest year with enough activity)
  --tz Area/City    time zone for hours and days (default: this machine's)
  --private         friends' names as initials; no quoted messages, searches or places
  --json            print the whole summary as JSON instead of the overview
  --base URL        where the link points (default https://afterscroll.fyi/)

Get the export: Instagram → Settings and activity → Accounts Centre → Your information and
permissions → Export your information → Create export → Export to device. Format: JSON.
Guide: https://afterscroll.fyi/instagram-data-export/`;

function args(argv) {
  const o = { inputs: [], year: null, tz: null, private: false, json: false, base: 'https://afterscroll.fyi/' };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h' || a === '--help') o.help = true;
    else if (a === '--private') o.private = true;
    else if (a === '--json') o.json = true;
    else if (a === '--year') o.year = +argv[++i];
    else if (a === '--tz') o.tz = argv[++i];
    else if (a === '--base') o.base = argv[++i];
    else if (a.startsWith('--')) throw new Error(`Unknown option ${a}`);
    else o.inputs.push(a);
  }
  return o;
}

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

async function sourceOf(inputs) {
  if (inputs.length === 1 && (await stat(inputs[0])).isDirectory()) {
    return makeSource(await walk(inputs[0]), [basename(inputs[0])]);
  }
  // zips are opened lazily: a multi-GB export is never read into memory whole
  const files = await Promise.all(inputs.map(async (p) => {
    const blob = await openAsBlob(p);
    return Object.assign(blob, { name: basename(p) });
  }));
  return zipSource(files);
}

const pct = (x) => `${Math.round(x * 100)}%`;

function overview(D, cards) {
  const t = D.totals, L = [];
  const line = (s) => s && L.push(`- ${s}`);
  L.push(`Instagram Wrapped ${D.year} for @${D.profile.username || 'you'}${D.partialLast ? ' (year so far)' : ''}: ${cards} story cards`);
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

async function main() {
  const o = args(process.argv.slice(2));
  if (o.help || !o.inputs.length) { console.log(HELP); process.exit(o.help ? 0 : 1); }
  const tz = o.tz || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const raw = await load(await sourceOf(o.inputs));
  const ys = yearsOf(raw, tz).filter((y) => y.n >= 20);
  if (!ys.length) throw Object.assign(new Error('Not enough activity in this export to tell a story.'), { code: 'thin' });
  const year = o.year || defaultYear(raw, tz);
  if (!ys.some((y) => y.year === year)) throw new Error(`No ${year} in this export. Years with enough activity: ${ys.map((y) => y.year).join(', ')}`);
  const summary = summarize(raw, { year, tz });

  if (o.json) { console.log(JSON.stringify(summary, null, 2)); return; }
  const D = derive(summary);
  const link = await linkFor(summary, { base: o.base, private: o.private });
  console.log(overview(D, storyFor(D).length));
  if (ys.length > 1) console.log(`\nOther years in this export: ${ys.map((y) => y.year).filter((y) => y !== year).join(', ')} (use --year)`);
  console.log(`\nOpen your Wrapped (${Math.round(link.length / 1024)} KB link; the data after # stays in your browser and never reaches Afterscroll's server${o.private ? '' : '. Anyone you send this link to sees your Wrapped: use --private to hide friends\' names'}):\n${link}`);
}

main().catch((e) => {
  const msg = {
    empty: 'No Instagram data in that file. If Instagram sent several zip parts, pass all of them.',
    media_only: 'That part only has photos and videos. Pass all the zip parts together.',
    unknown: "That doesn't look like an Instagram export.",
  }[e.code] || e.message;
  console.error(`afterscroll: ${msg}`);
  process.exit(1);
});
