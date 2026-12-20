// Afterscroll: landing → reading the export → ready → the story.
// Everything happens in this tab; the export is never uploaded anywhere.
import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/instrument-sans/index.css';
import './style.css';
import { zipSource, fileSource, readDroppedEntries, makeSource, isZip } from './ingest/source.js';
import { load, years as yearsOf, defaultYear, summarize, attachMedia } from './ingest/extract.js';
import { derive, storyFor, fmt, esc } from './slides.js';
import { play } from './player.js';
import { demoYear } from './demo.js';
import { CREDITS } from './credits.js';
import { track, trackClicks } from './analytics.js';
import { QUOTES } from './quotes.js';
import { registerPWA } from './pwa.js';
import { getAppStrip } from './getapp.js';
import { notifyCard } from './notify.js';

registerPWA();
trackClicks();
// Load the zip reader and the card-image saver as soon as the page is idle, not when a file is picked,
// so everything after the first load works with the internet off (airplane mode included).
addEventListener('load', () => {
  const warm = () => { import('@zip.js/zip.js').catch(() => {}); import('html-to-image').catch(() => {}); };
  'requestIdleCallback' in window ? requestIdleCallback(warm, { timeout: 3000 }) : setTimeout(warm, 1500);
});

const $ = (id) => document.getElementById(id);
const screens = { landing: $('landing'), work: $('work'), ready: $('ready'), player: $('player') };
const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

let raw = null;          // the parsed export, kept so switching year doesn't re-read it
let D = null;            // the year being shown
let revokeMedia = null;
let stop = null;

function show(name) {
  for (const [k, el] of Object.entries(screens)) el.hidden = k !== name;
  document.documentElement.className = name === 'player' ? 'playing' : '';
  scrollTo({ top: 0, behavior: 'instant' });
}

// ---------- landing ----------
const ERRORS = {
  html: "This export is in <b>HTML</b>, which is Instagram’s default, but Afterscroll reads <b>JSON</b>. Make a new one: <b>Export your information → Create export</b>, set <b>Format → JSON</b>, then <b>Start export</b>. Everything else can stay the same, and Instagram will email you a new link.",
  empty: "There’s no Instagram data in that file. Make sure it’s the zip Instagram emailed you. If Instagram sent <b>several zip files</b>, select <b>all of them together</b>: one part on its own can be empty.",
  unknown: "That doesn’t look like an Instagram export. Look for a zip named like <b>instagram-yourname-2026-…</b>.",
  thin: "There isn’t enough activity in this export to tell a story. An export with the date range set to <b>All time</b> works best.",
  zip: "That zip couldn’t be opened. It may still be downloading, or it got cut short: try downloading it again.",
  zip_part: "One of the zip parts couldn’t be opened, and the others don’t have your activity in them. That part may still be downloading or got cut short: download it again, then select all the parts together.",
  media_only: "That part only has your <b>photos and videos</b>. Instagram split your export into several zips, and your messages and activity are in another one. Select <b>all the parts together</b> (or just the first one).",
  crash: 'Something went wrong while reading it. Try again, or download the export again.',
  link: "That Wrapped link didn’t open. It looks cut short or changed when it was copied: get it again, or drop your export here instead.",
  killed: "The page reloaded before your export finished reading. That usually means the browser ran out of memory: close other tabs and apps, then try again. Very large exports are easier on a computer.",
};
// detail: a short, data-free label (an error name or a count), to tell failures apart in analytics
function fail(code, detail = '') {
  reading(false);
  track('report_failed', { reason: ERRORS[code] ? code : 'crash', ...(detail ? { detail: String(detail).replace(/[^\w ]/g, '').slice(0, 40) } : {}) });
  show('landing');
  const e = $('err');
  e.innerHTML = ERRORS[code] || ERRORS.crash;
  e.hidden = false;
  $('drop').scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' });
}

$('pick').onclick = () => $('file').click();
$('pickDir').onclick = () => $('dir').click();
$('file').onchange = () => { const f = [...$('file').files]; $('file').value = ''; if (f.length) open({ files: f }); };
$('dir').onchange = () => {
  const items = [...$('dir').files].map((file) => ({ path: file.webkitRelativePath || file.name, file }));
  $('dir').value = '';
  if (items.length) open({ items });
};
$('pickHero').onclick = () => $('file').click();
$('demo').onclick = () => { track('demo_started', { from: 'hero' }); startDemo(); };
document.querySelectorAll('[data-demo]').forEach((b) => (b.onclick = () => { track('demo_started', { from: 'nav' }); startDemo(); }));
// the slim top bar picks up the two hero buttons once they've scrolled out of view
new IntersectionObserver(([e]) => $('ltop').classList.toggle('past', !e.isIntersecting && e.boundingClientRect.top < 0))
  .observe(document.querySelector('.hero-cta'));
// each card on the landing plays that card from the demo year
document.querySelectorAll('[data-card]').forEach((b) => (b.onclick = () => { track('demo_started', { from: 'tile' }); startDemo(b.dataset.card); }));
$('restart').onclick = () => {
  if (D?.fromLink) { track('make_own_clicked', { from: 'ready' }); location.href = '/?from=link#start'; return; }
  cleanup(); show('landing');
};
// A/B: which arm this visitor saw, and the "get mine" jump to the steps (a secondary metric)
track('ab_exposure');
$('getHero').addEventListener('click', () => track('get_mine_clicked', { from: 'hero' }));
document.querySelector('.l-top .hot')?.addEventListener('click', () => track('get_mine_clicked', { from: 'nav' }));

// drop anywhere on the landing page
let depth = 0;
addEventListener('dragenter', (e) => { if (screens.landing.hidden) return; e.preventDefault(); depth++; document.body.classList.add('dragging'); });
addEventListener('dragover', (e) => { if (!screens.landing.hidden) e.preventDefault(); });
addEventListener('dragleave', () => { if (--depth <= 0) { depth = 0; document.body.classList.remove('dragging'); } });
addEventListener('drop', async (e) => {
  if (screens.landing.hidden) return;
  e.preventDefault();
  depth = 0; document.body.classList.remove('dragging');
  const entries = [...(e.dataTransfer.items || [])].map((it) => it.webkitGetAsEntry?.()).filter(Boolean);
  if (entries.some((x) => x.isDirectory)) open({ items: await readDroppedEntries(entries) });
  else if (e.dataTransfer.files.length) open({ files: [...e.dataTransfer.files] });
});

// ---------- reading ----------
const STEPS = [
  ['open', 'Opening the archive'],
  ['files', 'Reading likes, saves, stories and posts'],
  ['messages', 'Reading your conversations'],
  ['count', 'Counting your year'],
  ['photos', 'Picking out your photos'],
];
function progressUI() {
  $('workSteps').innerHTML = STEPS.map(([k, t]) => `<li data-k="${k}"><i></i><span>${t}</span><em></em></li>`).join('');
  $('workBar').style.transform = 'scaleX(0)';
  const order = STEPS.map((s) => s[0]);
  return (step, note, frac = 0) => {
    const at = order.indexOf(step);
    $('workSteps').querySelectorAll('li').forEach((li, k) => { li.className = k < at ? 'done' : k === at ? 'now' : ''; });
    if (note != null) $('workSteps').children[at].querySelector('em').textContent = note;
    $('workH').textContent = STEPS[at][1];
    $('workBar').style.transform = `scaleX(${(at + Math.min(1, frac)) / order.length})`;
  };
}

let busy = false;
async function open({ files, items, source }) {
  if (busy) return; // a second drop while one export is still being read
  busy = true;
  try { await read({ files, items, source }); } finally { busy = false; }
}
async function read({ files, items, source }) {
  cleanup();
  $('err').hidden = true;
  show('work');
  const step = progressUI();
  const flags = await Promise.all((files || []).map(isZip));
  const zips = (files || []).filter((_, k) => flags[k]);
  if (!(import.meta.env.DEV && source)) track('export_submitted', { source_type: zips.length ? 'zip' : 'folder', ...(zips.length > 1 ? { parts: zips.length } : {}) });
  reading(true);
  let src = null;
  try {
    step('open');
    if (source) src = source;
    else if (zips.length) {
      try { src = await zipSource(zips); } catch (e) { console.error(e); return fail('zip', e?.message || e?.name); }
      if (src.skipped?.length) track('zip_part_skipped', { parts: zips.length, skipped: src.skipped.length });
    } else {
      src = fileSource(items || files.map((file) => ({ path: file.name, file })));
    }
    step('files');
    raw = await load(src, ({ step: s, done, total }) => {
      if (s === 'files') step('files', '', done / total);
      if (s === 'messages') step('messages', total ? `${fmt(done)} of ${fmt(total)}` : '', done / Math.max(1, total));
    });
    step('count');
    await new Promise((r) => setTimeout(r, 30));
    const ys = yearsOf(raw, tz).filter((y) => y.n >= 20);
    if (!ys.length) return fail(raw.format === 'html' ? 'html' : 'thin'); // an HTML export in a language whose dates this can't read
    await pickYear(defaultYear(raw, tz));
    step('photos', '', 1);
    reading(false);
    ready(ys.map((y) => y.year));
    track('report_ready', { export_format: raw.format || 'json' });
  } catch (e) {
    console.error(e);
    // one zip part was skipped and what's left isn't enough: say the part is the problem
    if (src?.skipped?.length && (e.code === 'empty' || e.code === 'media_only' || e.code === 'unknown')) return fail('zip_part');
    fail(e.code || 'crash', e.code ? '' : e?.name);
  }
}

// While an export is being read, a note sits in sessionStorage. If the tab dies mid-read (a phone out of
// memory reloads the page), the note is still there on the next load: say what happened instead of nothing.
const READING = 'afterscroll.reading';
function reading(on) { try { on ? sessionStorage.setItem(READING, '1') : sessionStorage.removeItem(READING); } catch { /* storage off */ } }
try {
  if (sessionStorage.getItem(READING)) { reading(false); fail('killed'); }
} catch { /* storage off */ }
// leaving or reloading on purpose fires pagehide; a browser killing the tab doesn't
addEventListener('pagehide', () => reading(false));
// The same for a video (reel.js keeps its own note, and reads it when the video maker opens again): the tab
// reloaded on its own and the export is gone from memory, so say why the page is back at the start.
try {
  if (!$('err').hidden) { /* already showing why */ } else if (sessionStorage.getItem('afterscroll.reel')) {
    $('err').innerHTML = 'Your video stopped partway, most likely because the phone ran out of memory. Open your export again, and pick <b>fewer cards</b> for the video.';
    $('err').hidden = false;
  }
} catch { /* storage off */ }

async function pickYear(year) {
  revokeMedia?.();
  const data = summarize(raw, { year, tz });
  revokeMedia = await attachMedia(raw, data);
  D = derive(data);
}

// ---------- ready ----------
function ready(years = []) {
  show('ready');
  const first = (D.profile.name || '').trim().split(/\s+/)[0] || D.profile.username || 'there';
  const cards = storyFor(D).length;
  $('readyWho').innerHTML = `${D.profile.avatar ? `<img class="ready-av" src="${esc(D.profile.avatar)}" alt="">` : ''}<span>@${esc(D.profile.username || 'you')}</span>`;
  const moments = fmt(D.totals.likes + D.totals.dmTotal + D.totals.saved + D.totals.stories);
  $('readyNote').hidden = raw?.format !== 'html';
  if (D.fromLink) {
    // whoever opened the link: its owner, or a friend it was sent to
    $('readyH').innerHTML = `${esc(first)}’s ${D.year}.`;
    $('readyP').textContent = `An Instagram year in ${cards} cards, built from ${moments} moments in ${first}’s own data export. Tap through it like a story; hold to pause.`;
    $('restart').innerHTML = 'Make your own <span aria-hidden="true">→</span>';
  } else {
    $('readyH').innerHTML = `Hey ${esc(first)}.`;
    $('readyP').textContent = `${D.year} is ready: ${cards} cards, built from ${moments} moments in your export. Tap through it like a story; hold to pause.`;
    $('restart').textContent = 'Use a different export';
  }
  $('years').innerHTML = years.length > 1 ? years.map((y) => `<button type="button" data-y="${y}" aria-pressed="${y === D.year}">${y}</button>`).join('') : '';
  $('years').querySelectorAll('button').forEach((b) => (b.onclick = async () => {
    b.textContent = '…';
    await pickYear(+b.dataset.y);
    ready(years);
  }));
  $('play').innerHTML = `Play my ${D.year} <span aria-hidden="true">→</span>`;
  $('play').onclick = () => startStory();
  $('play').focus({ preventScroll: true });
  readyYears = years;
}
let readyYears = [];

// ---------- the story ----------
function startStory(startAt) {
  if (!D?.demo) track('report_viewed');
  show('player');
  // in the demo the close control is a labelled pill, so nobody has to guess how to leave
  const demo = !!D?.demo;
  $('stage').toggleAttribute('data-demo', demo);
  $('close').setAttribute('aria-label', demo ? 'Exit the demo' : 'Close the story');
  stop?.();
  stop = play(D, storyFor(D), { start: startAt, onExit: exitStory });
  $('stage').focus({ preventScroll: true });
}
function exitStory() {
  stop?.(); stop = null;
  if (D?.demo) { show('landing'); scrollTo({ top: landingY, behavior: 'instant' }); D = null; return; }
  ready(readyYears);
}
let landingY = 0;
async function startDemo(startAt) {
  landingY = screens.landing.hidden ? 0 : scrollY;
  cleanup();
  // dev only: ?demo=lk plays the fictional Sri Lankan year used for the promo video
  const year = import.meta.env.DEV && q.get('demo') === 'lk' ? (await import('./dev/lankaDemo.js')).lankaYear() : demoYear();
  D = derive(year);
  startStory(startAt);
}
function cleanup() {
  stop?.(); stop = null;
  revokeMedia?.(); revokeMedia = null;
  raw = null; D = null;
}

// ---------- credits ----------
// plain outline glyphs, drawn here so no icon font or third-party script is needed
const ICON = (d) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICONS = {
  instagram: ICON('<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.4" cy="6.6" r=".6" fill="currentColor"/>'),
  linkedin: ICON('<rect x="3" y="3" width="18" height="18" rx="3.5"/><path d="M8 10.5v6M8 7.5v.01M12 16.5v-6m0 2.8a2.6 2.6 0 0 1 5.2 0v3.2"/>'),
  github: '<svg viewBox="0 0 16 16" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z"/></svg>',
};
(function credits() {
  const brand = CREDITS.brand?.url ? { label: `Follow ${CREDITS.brand.handle} on Instagram`, url: CREDITS.brand.url } : null;
  const links = [brand, ...CREDITS.links].filter((l) => l && l.url);
  const a = (l) => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)}</a>`;
  $('makerName').textContent = `Built by ${CREDITS.name}.`;
  $('starLink').href = CREDITS.repo;
  // the maker's own profiles as round icons; Afterscroll's account gets its own "Follow along" spot
  $('socials').innerHTML = CREDITS.links.filter((l) => l.url).map((l) => `<li><a href="${esc(l.url)}" target="_blank" rel="noopener" aria-label="${esc(l.label)}" title="${esc(l.label)}">${ICONS[l.icon] || esc(l.label)}</a></li>`).join('');
  if (brand) { $('followBrand').innerHTML = `${ICONS.instagram}<span>${esc(CREDITS.brand.handle)}</span>`; $('followBrand').href = CREDITS.brand.url; $('followBrand').hidden = false; }
  $('footBy').textContent = `© ${new Date().getFullYear()} Afterscroll`;
  $('codeLink').href = CREDITS.repo;
  const tip = CREDITS.support?.url;
  $('readyBy').innerHTML = `Afterscroll is free and open source. Like it? <a href="${esc(CREDITS.repo)}" target="_blank" rel="noopener">Star it on GitHub</a>${tip ? ` or <a href="${esc(tip)}" data-support="ready" target="_blank" rel="noopener">buy me a coffee</a>` : ''}.`;
  if (tip) {
    for (const id of ['supportLink', 'supportFoot', 'coffeeTop', 'coffeeHero']) { $(id).href = tip; $(id).hidden = false; }
    $('support').hidden = false; $('heroTip').hidden = false;
    document.addEventListener('click', (e) => { const a = e.target.closest('[data-support]'); if (a) track('support_clicked', { from: a.dataset.support }); });
  }
})();

// ---------- the hero phone plays real cards from the demo year ----------
// Same slides, same motion as the story: a mini copy of the stage, drawn at the real 390px width and
// scaled down to fit the phone. It pauses while off screen and sits still for reduced motion.
function heroPhone() {
  const screen = document.querySelector('.ph-screen');
  if (!screen) return;
  const mini = $('stage').cloneNode(true);
  mini.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
  for (const a of ['id', 'tabindex', 'aria-live']) mini.removeAttribute(a);
  mini.className = 'stage mini';
  mini.setAttribute('aria-hidden', 'true');
  mini.inert = true;
  screen.replaceChildren(mini);
  const place = () => {
    const k = screen.clientWidth / 390;
    mini.style.cssText = `width:390px;height:${screen.clientHeight / k}px;transform:scale(${k})`;
  };
  place();
  new ResizeObserver(place).observe(screen);
  const Dm = derive(demoYear());
  const all = storyFor(Dm);
  const list = ['textage', 'clock', 'type'].map((id) => all.find((s) => s.id === id)).filter(Boolean);
  const stopHero = play(Dm, list, {
    mini: true,
    els: { stage: mini, slides: mini.querySelector('.slides'), bars: mini.querySelector('.bars'), chap: mini.querySelector('.chap') },
  });
  new IntersectionObserver(([e]) => stopHero.pause(!e.isIntersecting)).observe(screen);
}
heroPhone();

// ---------- the big footer ----------
(function bigFoot() {
  // "after scroll": the wordmark is wide and low while the footer comes up, and squeezes into its
  // final width as you reach the very bottom. Driven by scroll position, so scrolling back undoes it.
  const foot = $('bigfoot'), word = foot?.querySelector('.bf-word span');
  if (!word) return;
  if (reduced) { foot.style.setProperty('--bf', 1); return; }
  let on = false, raf = 0;
  const update = () => {
    raf = 0;
    const r = foot.getBoundingClientRect();
    // 0 when the footer's top meets the bottom of the screen, 1 when the page is scrolled to the end
    const p = Math.min(1, Math.max(0, (innerHeight - r.top) / Math.max(1, Math.min(r.height, innerHeight))));
    foot.style.setProperty('--bf', p.toFixed(3));
  };
  const onScroll = () => { if (on && !raf) raf = requestAnimationFrame(update); };
  new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on) update(); }).observe(foot);
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
})();

// ---------- the landing's little cards ----------
(function decorate() {
  // the fan leans toward the pointer
  const fan = $('fan');
  if (!reduced && matchMedia('(pointer: fine)').matches) {
    addEventListener('pointermove', (e) => {
      if (screens.landing.hidden) return;
      const x = e.clientX / innerWidth - 0.5, y = e.clientY / innerHeight - 0.5;
      fan.style.setProperty('--px', x.toFixed(3));
      fan.style.setProperty('--py', y.toFixed(3));
    });
  }
})();

// ---------- spreading it ----------
// Only the site's own address is shared. Nothing from anyone's export ever goes into these.
const SHARE_TEXT = 'Instagram never made a Wrapped, so someone did. It reads your Instagram export on your own phone, nothing gets uploaded.';
function toast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.add('on');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => t.classList.remove('on'), 2200);
}
async function copyLink(from = 'page') {
  try { await navigator.clipboard.writeText(CREDITS.site); toast('Link copied'); }
  catch { toast(CREDITS.site); }
  track('site_shared', { method: 'copy', from });
  dispatchEvent(new CustomEvent('as:shared'));
}
document.querySelectorAll('[data-copy]').forEach((b) => (b.onclick = () => copyLink()));
document.querySelectorAll('[data-share]').forEach((b) => (b.onclick = async () => {
  const from = b.dataset.from || 'page';
  if (navigator.share) {
    try { await navigator.share({ title: 'Afterscroll', text: SHARE_TEXT, url: CREDITS.site }); track('site_shared', { method: 'sheet', from }); dispatchEvent(new CustomEvent('as:shared')); }
    catch (e) { if (e.name !== 'AbortError') copyLink(from); }
  } else copyLink(from);
}));

// the share nudge: the logo mascot slides in once you're well past the hero, says one line, then
// settles into a peek. Hidden near the big footer, where the share buttons already are.
(function nudge() {
  const el = $('nudge');
  if (!el) return;
  const store = (k, v) => { try { return v === undefined ? k.getItem('as_nudge') : k.setItem('as_nudge', v); } catch { return null; } };
  if (store(localStorage) === 'done' || store(sessionStorage) === 'closed') { el.classList.add('gone'); return; }
  const LINES = [
    'Psst. Your group chat needs this.',
    'Don’t gatekeep. Send it to a friend.',
    'Who’d get the wildest texting age? Send it to them.',
  ];
  $('nudgeLine').textContent = LINES[Math.floor(Math.random() * LINES.length)];
  let past = false, foot = false, seen = false, quiet = 0;
  const talk = (ms = 7000) => { el.classList.add('talk'); clearTimeout(quiet); quiet = setTimeout(() => el.classList.remove('talk'), ms); };
  const sync = () => {
    const on = past && !foot && !screens.landing.hidden;
    el.classList.toggle('on', on);
    if (on && !seen) { seen = true; talk(); track('share_nudge_shown'); }
    if (!on) el.classList.remove('talk');
  };
  // "well past the hero": a screen and a half down, so it never lands on someone still reading the top
  const onScroll = () => { const p = scrollY > innerHeight * 1.5; if (p !== past) { past = p; sync(); } };
  addEventListener('scroll', onScroll, { passive: true });
  new IntersectionObserver(([e]) => { foot = e.isIntersecting; sync(); }).observe($('bigfoot'));
  // hovering the face brings the line back
  $('nudgeBuddy').addEventListener('pointerenter', () => { if (el.classList.contains('on')) talk(5000); });
  $('nudgeX').onclick = () => { store(sessionStorage, 'closed'); track('share_nudge_closed'); el.classList.remove('on', 'talk'); setTimeout(() => el.classList.add('gone'), 600); };
  addEventListener('as:shared', () => { store(localStorage, 'done'); el.classList.remove('on', 'talk'); setTimeout(() => el.classList.add('gone'), 600); });
  onScroll();
})();
$('waLink').href = `https://wa.me/?text=${encodeURIComponent(`${SHARE_TEXT} ${CREDITS.site}`)}`;
$('xLink').href = `https://x.com/intent/post?text=${encodeURIComponent(SHARE_TEXT)}&url=${encodeURIComponent(CREDITS.site)}`;
$('waLink').onclick = () => track('site_shared', { method: 'whatsapp' });
$('xLink').onclick = () => track('site_shared', { method: 'x' });

// a calendar reminder for when the export is ready, made right here as a file
$('remind').onclick = () => {
  const at = new Date(); at.setDate(at.getDate() + 1); at.setHours(19, 0, 0, 0);
  const stamp = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Afterscroll//EN', 'BEGIN:VEVENT',
    `UID:${Date.now()}@afterscroll`, `DTSTAMP:${stamp(new Date())}`, `DTSTART:${stamp(at)}`, `DTEND:${stamp(new Date(at.getTime() + 15 * 60000))}`,
    'SUMMARY:Download your Instagram export',
    `DESCRIPTION:The download link expires 4 days after Instagram makes it. Then drop the zip on ${CREDITS.site}`,
    `URL:${CREDITS.site}`, 'BEGIN:VALARM', 'TRIGGER:PT0M', 'ACTION:DISPLAY', 'DESCRIPTION:Download your Instagram export', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })), download: 'afterscroll-reminder.ics' });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  track('reminder_added');
};

// inside Instagram's, TikTok's or another app's own browser, picking a big zip is unreliable
(function inApp() {
  const ua = navigator.userAgent;
  const app = /Instagram/.test(ua) ? 'Instagram' : /FBAN|FBAV|FB_IAB/.test(ua) ? 'Facebook' : /musical_ly|BytedanceWebview|TikTok/i.test(ua) ? 'TikTok'
    : /LinkedInApp/.test(ua) ? 'LinkedIn' : /Snapchat/.test(ua) ? 'Snapchat' : /Twitter/.test(ua) ? 'X' : '';
  if (!app) return;
  $('inappName').textContent = app;
  $('inapp').hidden = false;
})();

getAppStrip();
notifyCard().catch(() => {});

// real quotes from src/quotes.js; the section stays hidden until there are some
if (QUOTES.length) {
  $('quoteList').innerHTML = QUOTES.map((q) => `<li><blockquote>${esc(q.text)}</blockquote><cite>${q.url ? `<a href="${esc(q.url)}" target="_blank" rel="noopener">${esc(q.who)}</a>` : esc(q.who)}</cite></li>`).join('');
  $('quotes').hidden = false;
}

// deep links for trying things out: ?demo, ?demo&card=<card id>
// (not ?s=: GA4 reads s as a site search; old ?s= links still work)
const q = new URLSearchParams(location.search);
if (window.__afterscrollLink) openLink(window.__afterscrollLink);
else if (q.has('demo')) startDemo(q.get('card') ?? q.get('s'));
else if (import.meta.env.DEV && q.has('persona')) openPersona(q.get('persona'));
else {
  show('landing');
  // "Make your own" from a shared Wrapped lands on the steps (show() just scrolled to the top)
  if (location.hash === '#start') {
    const go = () => setTimeout(() => $('start')?.scrollIntoView({ block: 'start' }), 60);
    document.readyState === 'complete' ? go() : addEventListener('load', go, { once: true });
  }
}

// a Wrapped link (#w=…, see src/wrapped-link.js): a summary made on the person's machine or by their AI.
// public/w.js already took it off the address; it's decoded here and nothing from it is sent anywhere.
async function openLink(s) {
  delete window.__afterscrollLink;
  try {
    const { decode } = await import('./wrapped-link.js');
    D = derive(await decode(s));
    D.fromLink = true; // may be a friend's year: the ready screen and the last card point to making your own
  } catch (e) {
    console.error(e);
    fail('link');
    // the usual cause: an AI retyped the link and cut it short (real links run to a few thousand characters)
    if (s.length < 1500) $('err').innerHTML += ` This one is only ${fmt(s.length)} characters long; a full link is usually about 4,000. If an AI gave it to you, ask it for the <b>afterscroll-wrapped</b> page file instead.`;
    return;
  }
  track('link_opened');
  ready([D.year]);
}

// dev only: open one of the fake extremes from src/dev/personas.js (?persona=long-names)
async function openPersona(id) {
  const [{ fakeExport }, { PERSONAS }] = await Promise.all([import('./dev/fakeExport.js'), import('./dev/personas.js')]);
  const files = fakeExport(PERSONAS[id] || {});
  await open({ source: makeSource(files, [...files.keys()].slice(0, 1)) });
}

// local testing hook: feed files in without the picker
if (import.meta.env.DEV) window.__afterscrollApp = { open, openPersona, startDemo, startStory, ids: () => storyFor(D).map((s) => s.id), get D() { return D; } };
