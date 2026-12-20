// Afterscroll engine for AI agents and the command line.
//
//   node afterscroll.mjs <export.zip | folder> [more zip parts…] [--year 2025] [--tz Europe/London]
//                        [--private] [--json] [--out file.html] [--base https://afterscroll.fyi/]
//
// Reads an Instagram data export on this machine with the same code as https://afterscroll.fyi/,
// prints the year's headline stats, and a Wrapped link. The data in the link sits after "#",
// which browsers never send to a server: opening it plays the real story cards, and nothing
// reaches Afterscroll. --private turns friends' names into initials and leaves out quoted text.
// --json prints the full summary instead (for an agent that wants every number).
//
// `npx afterscroll mcp` runs it as an MCP server instead (engine/mcp.js); the library is engine/index.js.
// Built by scripts/engine.mjs; needs Node 20 or newer and nothing else.

import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { wrapped, readExport, summarize, yearsIn, MESSAGES } from './index.js';

/* global __VERSION__ */
const VERSION = typeof __VERSION__ === 'string' ? __VERSION__ : 'dev';

const HELP = `Afterscroll: an Instagram Wrapped from your own data export, read on this machine.

Usage: npx afterscroll <export.zip | unzipped folder> [more zip parts…] [options]
       npx afterscroll mcp        run as an MCP server (stdio) for Claude, Cursor and other AI apps

  --year 2025       which year (default: the latest year with enough activity)
  --tz Area/City    time zone for hours and days (default: this machine's)
  --private         friends' names as initials; no quoted messages, searches or places
  --json            print the whole summary as JSON instead of the overview
  --out FILE        where to save the Wrapped page (default ./afterscroll-wrapped-<year>.html)
  --base URL        where the link points (default https://afterscroll.fyi/)

Get the export: Instagram → Settings and activity → Accounts Centre → Your information and
permissions → Export your information → Create export → Export to device. Format: JSON.
Guide: https://afterscroll.fyi/instagram-data-export/
Use it from code: import { wrapped } from 'afterscroll'. More: https://github.com/salmanfaraj06/afterscroll`;

function args(argv) {
  const o = { inputs: [], year: null, tz: null, private: false, json: false, out: null, base: 'https://afterscroll.fyi/' };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h' || a === '--help') o.help = true;
    else if (a === '-v' || a === '--version') o.version = true;
    else if (a === '--private') o.private = true;
    else if (a === '--json') o.json = true;
    else if (a === '--year') o.year = +argv[++i];
    else if (a === '--tz') o.tz = argv[++i];
    else if (a === '--base') o.base = argv[++i];
    else if (a === '--out') o.out = argv[++i];
    else if (a.startsWith('--')) throw new Error(`Unknown option ${a}`);
    else o.inputs.push(a);
  }
  return o;
}

async function main() {
  if (process.argv[2] === 'mcp') { const { serve } = await import('./mcp.js'); return serve(VERSION); }
  const o = args(process.argv.slice(2));
  if (o.version) { console.log(VERSION); return; }
  if (o.help || !o.inputs.length) { console.log(HELP); process.exit(o.help ? 0 : 1); }
  const tz = o.tz || undefined;

  if (o.json) {
    const raw = await readExport(o.inputs);
    if (!yearsIn(raw, { tz }).length) throw new Error('Not enough activity in this export to tell a story.');
    console.log(JSON.stringify(summarize(raw, { year: o.year, tz }), null, 2));
    return;
  }
  const w = await wrapped(o.inputs, { year: o.year, tz, private: o.private, base: o.base });
  console.log(w.overview);
  const others = w.years.filter((y) => y !== w.year);
  if (others.length) console.log(`\nOther years in this export: ${others.join(', ')} (use --year)`);
  // The link is about 4 KB of compressed data, and one missing character breaks it. An AI that retypes
  // it into a chat tends to cut it short, so it also goes into a small page, written here, with a button.
  const file = resolve(o.out || `afterscroll-wrapped-${w.year}.html`);
  await writeFile(file, w.page);
  console.log(`\nYour Wrapped is saved as a page: ${file}\nOpen it and press play. Give this file to the person as it is.`);
  console.log(`\nOr open this link. It is ${w.link.length.toLocaleString('en-US')} characters long and must be copied whole, never retyped: one missing character breaks it. The data after # stays in the browser and never reaches Afterscroll's server${o.private ? '' : '. Anyone given the link sees this Wrapped: --private hides friends\' names'}.\n${w.link}`);
}

main().catch((e) => {
  const msg = MESSAGES[e.code] || e.message;
  console.error(`afterscroll: ${msg}`);
  process.exit(1);
});
