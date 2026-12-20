// After `vite build`: writes the Markdown mirror of the export guide and llms-full.txt into dist/.
// The guide's Markdown is converted from its own HTML, so the two never drift apart.
// The HTML is ours and simple (headings, paragraphs, lists, tables, details), so a small converter is enough.
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const SITE = 'https://afterscroll.fyi';
const read = (p) => readFileSync(resolve(root, p), 'utf8');

const decode = (s) => s.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const abs = (href) => (href.startsWith('/') ? SITE + href : href.startsWith('#') ? `${SITE}/instagram-data-export/${href}` : href);

// inline: bold, italics, code, links; every other tag goes
function inline(h) {
  return decode(h
    .replace(/<(b|strong)>(.*?)<\/\1>/gs, '**$2**')
    .replace(/<(i|em)>(.*?)<\/\1>/gs, '*$2*')
    .replace(/<code>(.*?)<\/code>/gs, '`$1`')
    .replace(/<time[^>]*>(.*?)<\/time>/gs, '$1')
    .replace(/<a [^>]*href="([^"]+)"[^>]*>(.*?)<\/a>/gs, (_, href, text) => `[${text.replace(/<[^>]+>/g, '')}](${abs(href)})`)
    .replace(/<br\s*\/?>/g, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim());
}

function table(h) {
  const caption = h.match(/<caption[^>]*>(.*?)<\/caption>/s)?.[1];
  const rows = [...h.matchAll(/<tr>(.*?)<\/tr>/gs)].map((r) => [...r[1].matchAll(/<t[hd][^>]*>(.*?)<\/t[hd]>/gs)].map((c) => inline(c[1]).replace(/\|/g, '\\|')));
  if (!rows.length) return '';
  const head = rows[0], body = rows.slice(1);
  const line = (cells) => `| ${cells.join(' | ')} |`;
  return `\n\n${caption ? `**${inline(caption)}**\n\n` : ''}${line(head)}\n${line(head.map(() => '---'))}\n${body.map(line).join('\n')}\n\n`;
}

function list(tag, h) {
  const items = [...h.matchAll(/<li[^>]*>(.*?)<\/li>/gs)].map((m) => inline(m[1]));
  return `\n\n${items.map((t, i) => (tag === 'ol' ? `${i + 1}. ${t}` : `- ${t}`)).join('\n')}\n\n`;
}

function toMarkdown(html) {
  let h = html
    .replace(/<span class="sr">.*?<\/span>/gs, '')
    .replace(/<span aria-hidden="true">.*?<\/span>/gs, '')
    .replace(/<nav class="g-(toc|crumbs)".*?<\/nav>/gs, '')
    .replace(/<div class="g-end-act">.*?<\/div>/gs, '')
    .replace(/<table>.*?<\/table>/gs, (t) => table(t))
    .replace(/<details><summary>(.*?)<\/summary>(.*?)<\/details>/gs, (_, q, a) => `\n\n### ${inline(q)}\n\n${inline(a)}\n\n`)
    .replace(/<(ol|ul)[^>]*>(.*?)<\/\1>/gs, (_, tag, body) => list(tag, body))
    .replace(/<h([1-3])[^>]*>(.*?)<\/h\1>/gs, (_, n, t) => `\n\n${'#'.repeat(+n)} ${inline(t)}\n\n`)
    .replace(/<p[^>]*>(.*?)<\/p>/gs, (_, t) => `\n\n${inline(t)}\n\n`);
  h = h.replace(/<[^>]+>/g, '');
  return decode(h).split('\n').map((l) => l.trimEnd()).join('\n').replace(/^[ \t]+/gm, '').replace(/\n{3,}/g, '\n\n').trim() + '\n';
}

// the guide
const guideHtml = read('instagram-data-export/index.html');
const main = guideHtml.match(/<main[^>]*>(.*?)<\/main>/s)[1];
const guide = `${toMarkdown(main).replace(/^[\s\S]*?(?=^# )/m, '').replace(/^# (.*)$/m, `# $1\n\nSource: ${SITE}/instagram-data-export/`)}`;
const guideOut = `${guide.trimEnd()}\n\nDrop your zip on ${SITE}/ to see your Instagram Wrapped. Free, no sign-in, and the file never leaves your device.\n`;
writeFileSync(resolve(root, 'dist/instagram-data-export.md'), guideOut);

// everything in one file: llms.txt, then the home page, then the guide
const full = [read('public/llms.txt').trim(), read('public/index.md').trim(), guideOut.trim()].join('\n\n---\n\n') + '\n';
writeFileSync(resolve(root, 'dist/llms-full.txt'), full);

console.log(`mirrors: instagram-data-export.md (${guide.length} chars), llms-full.txt (${full.length} chars)`);
