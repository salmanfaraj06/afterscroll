// Runs every fake extreme through the real extractor and every card, and reports what breaks.
// Usage: npm run edge [-- persona-id ...]
import { makeSource } from '../src/ingest/source.js';
import { load, years, defaultYear, summarize } from '../src/ingest/extract.js';
import { derive, storyFor } from '../src/slides.js';
import { fakeExport } from '../src/dev/fakeExport.js';
import { PERSONAS } from '../src/dev/personas.js';
import { runChecks } from '../src/dev/checks.js';

const only = process.argv.slice(2);
let failed = 0;
for (const [id, spec] of Object.entries(PERSONAS)) {
  if (only.length && !only.includes(id)) continue;
  const t0 = performance.now();
  let line;
  try {
    const files = fakeExport(spec);
    const raw = await load(makeSource(files, [...files.keys()].slice(0, 1)));
    const ys = years(raw, 'UTC').filter((y) => y.n >= 20);
    if (!ys.length) { console.log(`${id.padEnd(22)} → no year with 20+ events: the app says "not enough activity" (expected for empty exports)`); continue; }
    const D = derive(summarize(raw, { year: defaultYear(raw, 'UTC'), tz: 'UTC' }));
    const res = runChecks(D);
    const bad = res.filter((r) => !r.ok);
    failed += bad.length;
    const cards = storyFor(D).map((s) => s.id);
    line = `${id.padEnd(22)} ${String(Math.round(performance.now() - t0)).padStart(5)} ms  ${String(cards.length).padStart(2)} cards  ${D.archetype.name}`;
    console.log(line + (bad.length ? `\n${bad.map((b) => `    FAIL ${b.name}${b.detail != null ? `  (${b.detail})` : ''}`).join('\n')}` : ''));
    if (only.length) console.log('    cards:', cards.join(' '), '\n    traits:', D.traits?.join(' · '), '\n    line:', D.archetype.line);
  } catch (e) {
    failed++;
    console.log(`${id.padEnd(22)} CRASH ${e.stack.split('\n').slice(0, 3).join(' | ')}`);
  }
}
console.log(failed ? `\n${failed} problems` : '\nall extremes pass');
process.exit(failed ? 1 : 0);
