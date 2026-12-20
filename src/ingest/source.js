// A "source" is the export as a flat list of paths, however it arrived:
// one or more zip files (read lazily, so multi-GB exports never load whole),
// or a folder someone already unzipped (Safari unzips downloads by itself).
//
// source = { names, paths, text(path), blob(path), find(key) }

const ANCHORS = /(^|\/)(your_instagram_activity|personal_information|connections|ads_information|logged_information|media|content|messages|likes|comments|account_information)\//;

export function makeSource(entries, names = []) {
  const paths = [...entries.keys()].filter((p) => !/(^|\/)(__MACOSX|\.DS_Store)/.test(p));
  // where the export starts inside the archive ("instagram-name-2026-12-09/…" or nothing)
  const roots = new Map();
  for (const p of paths) {
    const m = ANCHORS.exec(p);
    if (m) { const r = p.slice(0, m.index + m[1].length); roots.set(r, (roots.get(r) || 0) + 1); }
  }
  const root = [...roots].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '';

  const resolve = (uri) => {
    if (!uri) return null;
    if (entries.has(root + uri)) return root + uri;
    if (entries.has(uri)) return uri;
    return paths.find((p) => p.endsWith('/' + uri)) || null;
  };

  return {
    names,
    paths,
    root,
    has: (p) => entries.has(p),
    resolve,
    text: (p) => entries.get(p).text(),
    async json(p) {
      try { return JSON.parse(await entries.get(p).text()); } catch { return null; }
    },
    blob: (p) => entries.get(p)?.blob?.() ?? null,
    // all paths matching the first pattern group that matches anything
    find(patterns, exclude) {
      for (const re of patterns) {
        const hit = paths.filter((p) => re.test(p) && !(exclude && exclude.test(p)));
        if (hit.length) return hit.sort();
      }
      return [];
    },
  };
}

const MIME = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', heic: 'image/heic', mp4: 'video/mp4' };
const mimeOf = (p) => MIME[p.split('.').pop().toLowerCase()] || 'application/octet-stream';

// zip files, read with zip.js: only the central directory is read up front
// One part that won't open (still downloading, cut short) doesn't sink the others: it is skipped and named
// in source.skipped. Only when no part opens does this throw, with the first part's error.
export async function zipSource(files) {
  const { ZipReader, BlobReader, TextWriter, BlobWriter } = await import('@zip.js/zip.js');
  const entries = new Map();
  const skipped = [];
  let firstError = null;
  for (const f of files) {
    let list;
    try { list = await new ZipReader(new BlobReader(f)).getEntries(); } catch (err) {
      firstError ??= err;
      skipped.push(f.name);
      continue;
    }
    for (const e of list) {
      if (e.directory) continue;
      entries.set(e.filename, {
        text: () => e.getData(new TextWriter('utf-8')),
        blob: () => e.getData(new BlobWriter(mimeOf(e.filename))),
      });
    }
  }
  if (skipped.length === files.length) throw firstError;
  return Object.assign(makeSource(entries, files.map((f) => f.name)), { skipped });
}

// Is this file a zip? Some phones hand over a zip with no .zip name and a generic type
// ("document:123", application/octet-stream), so look at its first bytes ("PK\3\4") as well.
export async function isZip(file) {
  if (/\.zip$/i.test(file.name) || /zip/.test(file.type)) return true;
  try {
    const b = new Uint8Array(await file.slice(0, 4).arrayBuffer());
    return b[0] === 0x50 && b[1] === 0x4b && b[2] === 3 && b[3] === 4;
  } catch { return false; }
}

// loose files with their folder paths (folder picker or a dropped folder)
export function fileSource(items) {
  const entries = new Map();
  for (const { path, file } of items) {
    entries.set(path, { text: () => file.text(), blob: () => Promise.resolve(file) });
  }
  return makeSource(entries, [items[0]?.path.split('/')[0] || 'folder']);
}

// walk a dropped folder (DataTransferItem.webkitGetAsEntry)
export async function readDroppedEntries(entries) {
  const out = [];
  const walk = async (entry, prefix) => {
    if (entry.isFile) {
      const file = await new Promise((res, rej) => entry.file(res, rej));
      out.push({ path: prefix + entry.name, file });
    } else if (entry.isDirectory) {
      const reader = entry.createReader();
      let batch;
      do {
        batch = await new Promise((res, rej) => reader.readEntries(res, rej));
        for (const e of batch) await walk(e, `${prefix}${entry.name}/`);
      } while (batch.length);
    }
  };
  for (const e of entries) await walk(e, '');
  return out;
}
