// Instagram's export comes in two formats, and HTML is the default, so many people pick it by mistake.
// Rather than send them away to wait days for a new export, this reads the HTML one too: every .html file is
// offered under the same path ending in .json, holding records in the shape the JSON export uses. The rest of
// the extractor never knows the difference.
//
// The pages come from Meta's generic exporter (checked against a real export, December 2026):
//   <main>
//     <div class="_a6-g">                    one record per top-level box
//       <h2 class="_a6-h">who / what</h2>    optional heading (a username, a sender, a post's caption)
//       <div class="_a6-p">…</div>           the body: links, tables, or a message's slots
//       <div class="_a6-o">Dec 18, 2026 7:44 am</div>   the time, when the record has one
// Tables come two ways: <td colspan=2>Label<div>value</div></td>, or <td>Label</td><td>value</td>.
// A record can hold titled sub-boxes (Owner, Hashtags, Brand partner) with their own tables or lists.
//
// Records come back as { title, timestamp, string_list_data, string_map_data, label_values, media }, so the
// extractor's helpers (tsOf, smd, lv, hrefOf, owner, tagsOf) find what they look for.

const MESSAGE_HTML = /(^|\/)inbox\/[^/]+\/message_\d+\.html$/;

// ---------- dates ----------
// "Dec 18, 2026 7:44 am", "Dec 9, 2026, 10:23 AM", "Jan 05, 2026 3:14:09 pm".
// These are NOT in the viewer's time zone: Meta writes them in US Pacific time (checked against a story's camera
// time: taken 18:13 in Sri Lanka, listed as 4:43 am). Each page's header carries one time both ways,
// <time datetime="2026-12-18T17:46Z">… 18 December 2026 at 09:46 …</time>, so the page's zone is worked out
// from that: Pacific (with daylight saving) when it matches, otherwise the fixed offset the header shows.
const PACIFIC = 'America/Los_Angeles';
const fmt = new Intl.DateTimeFormat('en-US', { timeZone: PACIFIC, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' });
// minutes Pacific time is ahead of UTC at the UTC time t (ms): -480 in winter, -420 in summer
function pacificOffset(t) {
  const p = Object.fromEntries(fmt.formatToParts(t).map((x) => [x.type, x.value]));
  return (Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute) - Math.floor(t / 6e4) * 6e4) / 6e4;
}
let fixedOffset = null; // minutes, when a page's header shows a zone other than Pacific
const toUtc = (wall) => {
  if (fixedOffset !== null) return wall - fixedOffset * 6e4;
  const guess = wall - pacificOffset(wall) * 6e4;
  return wall - pacificOffset(guess) * 6e4;
};
const HEADER_RE = /(\d{1,2})\s+([A-Za-z]{3})[a-z]*\.?\s+(\d{4}),?\s+(?:at\s+)?(\d{1,2}):(\d{2})/;
function zoneFrom(doc) {
  fixedOffset = null;
  const el = doc.querySelector('header time[datetime], aside time[datetime]');
  const utc = Date.parse(el?.getAttribute('datetime') || '');
  const m = HEADER_RE.exec(text(el));
  const mo = m && MON[m[2].toLowerCase()];
  if (!utc || mo === undefined || mo === null) return;
  const shown = Math.round((Date.UTC(+m[3], mo, +m[1], +m[4], +m[5]) - utc) / 6e4);
  if (Math.abs(shown - pacificOffset(utc)) > 1 && Math.abs(shown) <= 14 * 60) fixedOffset = shown;
}
const MON = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
const DATE_RE = /\b([A-Za-z]{3})[a-z]*\.?\s+(\d{1,2}),?\s+(\d{4}),?\s+(?:at\s+)?(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([ap]\.?m\.?)?/i;
export function parseDate(text) {
  const m = DATE_RE.exec(text || '');
  if (!m) return 0;
  const mo = MON[m[1].toLowerCase()];
  if (mo === undefined) return 0;
  let h = +m[4] % 24;
  const ap = m[7]?.[0]?.toLowerCase();
  if (ap === 'p' && h < 12) h += 12;
  if (ap === 'a' && h === 12) h = 0;
  return Math.floor(toUtc(Date.UTC(+m[3], mo, +m[2], h, +m[5], +(m[6] || 0))) / 1000);
}

// ---------- reading one page ----------
const text = (el) => (el?.textContent || '').replace(/[ \t\r\f\v]+/g, ' ').replace(/ *\n */g, '\n').trim();
const parse = (html) => new DOMParser().parseFromString(html, 'text/html');
const BOX = '._a6-g';
// paths in the page are already from the export's root ("media/posts/1.jpg"); keep them, minus any "./"
const uriOf = (el) => (el.getAttribute('src') || '').replace(/^\.\//, '');

// the top-level boxes, one per record
function boxes(doc) {
  const main = doc.querySelector('main, [role=main]') || doc.body;
  const top = [...main.children].filter((el) => el.matches(BOX));
  return top.length ? top : [...main.querySelectorAll(BOX)].filter((el) => !el.parentElement.closest(BOX));
}
const own = (box, sel) => [...box.children].find((el) => el.matches(sel)); // a direct child
const headOf = (box) => own(box, '._a6-h, h2');
const bodyOf = (box) => own(box, '._a6-p') || box;
function timeOf(box) {
  const el = own(box, '._a6-o');
  if (el && text(el)) return parseDate(text(el));
  // no time line (followers, comments): the last date-looking line in the box
  const lines = [...box.querySelectorAll('div, td')].filter((d) => !d.children.length).map(text).filter((t) => DATE_RE.test(t));
  return parseDate(lines.at(-1) || '');
}

// one table row → [label, value, href], or null
function rowOf(tr) {
  const cells = [...tr.children].filter((c) => /^T[DH]$/.test(c.tagName));
  if (!cells.length || cells[0].querySelector('table, ' + BOX)) return null; // a row that only wraps a sub-box
  let labelEl, valueEl;
  if (cells.length > 1) [labelEl, valueEl] = cells;
  else {
    const td = cells[0];
    const kids = [...td.children];
    if (kids[0]?.classList.contains('_a6-q') && kids[1]) [labelEl, valueEl] = kids; // <div>Label</div><div>value</div>
    else {
      // Label<div>value</div>: the label is the cell's own text
      const label = [...td.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim();
      return label ? [label, text(kids[0]), kids[0]?.querySelector('a[href]')?.getAttribute('href') || ''] : null;
    }
  }
  const label = text(labelEl);
  return label ? [label, text(valueEl), valueEl.querySelector('a[href]')?.getAttribute('href') || ''] : null;
}
// the plain values of a list box (hashtags, ad categories, places): boxes with nothing but text in them
const leaves = (el) => [...el.querySelectorAll(BOX + ' > ._a6-p')].filter((p) => !p.children.length).map(text).filter(Boolean);

function record(box) {
  const title = text(headOf(box));
  const timestamp = timeOf(box);
  const body = bodyOf(box);
  const r = { title, timestamp, string_list_data: [], string_map_data: {}, label_values: [], media: [] };
  // titled sub-boxes: Owner (a table) and Hashtags (a list), shaped like the JSON's { title, dict }
  const subs = [...body.querySelectorAll(BOX)].filter((b) => headOf(b));
  for (const sb of subs) {
    const items = [...sb.querySelectorAll('tr')].map(rowOf).filter(Boolean).map(([label, value]) => ({ label, value }));
    for (const value of leaves(sb)) items.push({ value });
    r.label_values.push({ title: text(headOf(sb)), dict: items.length ? [{ dict: items, title: '' }] : [] });
  }
  const inSub = (el) => subs.some((sb) => sb.contains(el));
  for (const tr of body.querySelectorAll('tr')) {
    if (inSub(tr)) continue;
    const row = rowOf(tr);
    if (!row) continue;
    const [label, value, href] = row;
    if (label in r.string_map_data) continue;
    const ts = parseDate(value);
    r.string_map_data[label] = { value, ...(href ? { href } : {}), ...(ts ? { timestamp: ts } : {}) };
    r.label_values.push({ label, value, ...(href ? { href } : {}) });
  }
  // links outside tables (followers, following, liked comments)
  for (const a of body.querySelectorAll('a[href]')) {
    if (inSub(a) || a.closest('table') || a.querySelector('img')) continue;
    r.string_list_data.push({ value: text(a), href: a.getAttribute('href'), timestamp });
  }
  for (const im of body.querySelectorAll('img[src], video[src]')) if (!inSub(im) && uriOf(im)) r.media.push({ uri: uriOf(im), creation_timestamp: timestamp, title });
  return r;
}

// a chat: one box per message. The body holds slots: [?, text, shared post, ?, photos / reactions]
function thread(doc) {
  const title = text(doc.querySelector('header h1')) || text(doc.querySelector('title'));
  const messages = [];
  for (const box of boxes(doc)) {
    const sender = text(headOf(box));
    const t = timeOf(box);
    if (!sender || !t) continue;
    const body = bodyOf(box);
    const slots = body.firstElementChild?.children || [];
    const content = slots.length > 1 ? text(slots[1]) : '';
    const photos = [...body.querySelectorAll('img[src]')].map((im) => ({ uri: uriOf(im) })).filter((x) => x.uri);
    const videos = [...body.querySelectorAll('video[src]')].map((v) => ({ uri: uriOf(v) })).filter((x) => x.uri);
    const audio = [...body.querySelectorAll('audio[src]')].map((v) => ({ uri: uriOf(v) })).filter((x) => x.uri);
    const link = [...body.querySelectorAll('a[href]')].map((a) => a.getAttribute('href')).find((h) => /instagram\.com\//.test(h));
    // reactions: <ul class="_a6-q"><li><span>❤Name</span></li></ul>
    const reactions = [...body.querySelectorAll('ul li')].map((li) => {
      const m = /^(\p{Extended_Pictographic}[\p{Emoji_Modifier}\u200d\ufe0f\p{Extended_Pictographic}]*)\s*(.+)$/u.exec(text(li));
      return m ? { reaction: m[1], actor: m[2] } : null;
    }).filter(Boolean);
    messages.push({
      sender_name: sender,
      timestamp_ms: t * 1000,
      ...(content ? { content } : {}),
      ...(photos.length ? { photos } : {}),
      ...(videos.length ? { videos } : {}),
      ...(audio.length ? { audio_files: audio } : {}),
      ...(link ? { share: { link } } : {}),
      ...(reactions.length ? { reactions } : {}),
    });
  }
  // the page names no participants: everyone who wrote, plus the chat's name when only one side wrote
  const participants = [...new Set(messages.map((m) => m.sender_name))];
  if (participants.length < 2 && title && !participants.includes(title)) participants.push(title);
  return { title, participants, messages };
}

// personal_information.html: one record whose tables hold Profile Photo, Username, Name, Bio …
function profile(doc) {
  const box = boxes(doc)[0];
  if (!box) return null;
  const r = record(box);
  const avatar = r.media[0]?.uri;
  return { profile_user: [{ string_map_data: r.string_map_data, ...(avatar ? { media_map_data: { 'Profile Photo': { uri: avatar } } } : {}) }] };
}

// read one HTML page into the JSON shape its .json twin would have
export function htmlToJson(path, html) {
  const doc = parse(html);
  zoneFrom(doc);
  if (MESSAGE_HTML.test(path)) return thread(doc);
  if (/(^|\/)personal_information\.html$/.test(path)) return profile(doc);
  // lists of plain values (what the vecValues reader takes)
  if (/(other_categories_used_to_reach_you|ads_interests|locations_of_interest)\.html$/.test(path)) return leaves(doc.body).map((value) => ({ value }));
  const records = boxes(doc).map(record).filter((r) => r.timestamp || r.title || r.string_list_data.length || r.label_values.length);
  // your stories: one file per story in JSON ({ uri, creation_timestamp, title })
  if (/(^|\/)media\/stories\.html$/.test(path)) return records.filter((r) => r.media[0]).map((r) => ({ uri: r.media[0].uri, creation_timestamp: r.timestamp, title: r.title }));
  return records;
}

// wrap a source: every .html file is also offered as .json, parsed on demand
export function htmlSource(src) {
  const twin = new Map(); // fake .json path → real .html path
  for (const p of src.paths) if (p.endsWith('.html')) twin.set(p.slice(0, -5) + '.json', p);
  const paths = [...src.paths.filter((p) => !p.endsWith('.html')), ...twin.keys()];
  const find = (patterns, exclude) => {
    for (const re of patterns) {
      const hit = paths.filter((p) => re.test(p) && !(exclude && exclude.test(p)));
      if (hit.length) return hit.sort();
    }
    return [];
  };
  return {
    ...src,
    paths,
    format: 'html',
    find,
    has: (p) => twin.has(p) || src.has(p),
    async json(p) {
      const real = twin.get(p);
      if (!real) return src.json(p);
      try { return htmlToJson(real, await src.text(real)); } catch (err) { console.error(real, err); return null; }
    },
  };
}
