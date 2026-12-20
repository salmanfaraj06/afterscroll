// Afterscroll as an MCP server (stdio): `npx -y afterscroll mcp`.
// For Claude Desktop, Claude Code, Cursor, VS Code and any other MCP client. It runs on the person's
// own machine: the export is read here, the page is written here, and nothing is sent anywhere.
// stdout carries the protocol, so nothing in here may print to it.

import { writeFile, mkdir } from 'node:fs/promises';
import { homedir, platform } from 'node:os';
import { join, resolve } from 'node:path';
import { spawn } from 'node:child_process';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { wrapped, readExport, yearsIn, MESSAGES } from './index.js';

const GUIDE = `How to get an Instagram data export (the person does this; never ask for their password):

Phone: Instagram → profile → ☰ → Settings and activity → Accounts Centre (or Meta Account) → Your information and permissions → Export your information → Create export → pick the profile → Export to device.
Computer: https://accountscenter.instagram.com/info_and_permissions/dyi/ then the same steps.

Before Start export: Format → JSON (HTML also works), Date range → Last year or All time, Media quality → Low.
Instagram takes minutes to a day and sends a notification. The download lasts 4 days. Keep the zip as it is; if it comes in several parts, use all of them.

Then either drop the zip on https://afterscroll.fyi/ (read in the browser, nothing uploaded), or give its path to the instagram_wrapped tool.
Full guide: https://afterscroll.fyi/instagram-data-export/`;

const paths = z.union([z.string(), z.array(z.string()).min(1)])
  .describe('Path to the Instagram export: a zip, several zip parts of one export, or an unzipped folder. ~ is allowed.');
const expand = (p) => [].concat(p).map((x) => resolve(x.replace(/^~(?=$|\/)/, homedir())));
const err = (e) => ({ isError: true, content: [{ type: 'text', text: `afterscroll: ${MESSAGES[e.code] || e.message}` }] });

// open a file with the system's default app (the browser, for an .html file)
function openFile(file) {
  const [cmd, args] = platform() === 'darwin' ? ['open', [file]] : platform() === 'win32' ? ['cmd', ['/c', 'start', '', file]] : ['xdg-open', [file]];
  try { spawn(cmd, args, { detached: true, stdio: 'ignore' }).on('error', () => {}).unref(); return true; } catch { return false; }
}

export async function serve(version) {
  const server = new McpServer({ name: 'afterscroll', version }, {
    instructions: 'Afterscroll makes an Instagram Wrapped (a Spotify Wrapped-style year in review) from the person\'s own Instagram data export, entirely on this machine. If they have no export yet, call instagram_export_guide. Give them the saved page (or let it open); never retype the Wrapped link, since one missing character breaks it.',
  });

  server.registerTool('instagram_wrapped', {
    title: 'Make an Instagram Wrapped',
    description: 'Read an Instagram data export on this machine and make the person\'s Instagram Wrapped for a year: returns the headline stats (personality type, texting age, top chat, emoji, peak hour, likes, messages and more), saves a page with a Play button that opens their story cards on afterscroll.fyi, and opens it unless open is false. The data travels after # in the link, which browsers never send to a server.',
    inputSchema: {
      export_path: paths,
      year: z.number().int().optional().describe('Which year. Default: the latest year with enough activity.'),
      timezone: z.string().optional().describe('IANA time zone for hours and days, e.g. Asia/Kolkata. Default: this machine\'s.'),
      private: z.boolean().optional().describe('Friends\' names become initials, and quoted messages, searches and places are left out. Use before sharing.'),
      save_to: z.string().optional().describe('Where to save the page. Default: ~/Downloads/afterscroll-wrapped-<year>.html (or the home folder).'),
      open: z.boolean().optional().describe('Open the page in the browser. Default true.'),
    },
    annotations: { readOnlyHint: false, openWorldHint: false },
  }, async (a) => {
    try {
      const w = await wrapped(expand(a.export_path), { year: a.year, tz: a.timezone || undefined, private: !!a.private });
      let file = a.save_to ? expand(a.save_to)[0] : null;
      if (!file) {
        const dir = join(homedir(), 'Downloads');
        file = join(await mkdir(dir, { recursive: true }).then(() => dir, () => homedir()), `afterscroll-wrapped-${w.year}.html`);
      }
      await writeFile(file, w.page);
      const opened = a.open !== false && openFile(file);
      const others = w.years.filter((y) => y !== w.year);
      const text = [
        w.overview,
        others.length ? `\nOther years in this export: ${others.join(', ')} (pass year).` : '',
        `\nSaved the Wrapped page: ${file}${opened ? ' (opened in the browser)' : ''}. Tell the person to open it and press Play. Do not retype the link inside it: it is ${w.link.length.toLocaleString('en-US')} characters and breaks if one is missing.`,
        a.private ? '' : '\nAnyone given the page or link can see this Wrapped; offer private: true before they share it.',
      ].join('');
      return { content: [{ type: 'text', text }], structuredContent: { ...w.highlights, years: w.years, page: file, opened } };
    } catch (e) { return err(e); }
  });

  server.registerTool('instagram_wrapped_years', {
    title: 'Years in an Instagram export',
    description: 'List the years an Instagram data export covers with enough activity for a Wrapped.',
    inputSchema: { export_path: paths, timezone: z.string().optional() },
    annotations: { readOnlyHint: true, openWorldHint: false },
  }, async (a) => {
    try {
      const ys = yearsIn(await readExport(expand(a.export_path)), { tz: a.timezone || undefined });
      return { content: [{ type: 'text', text: ys.length ? ys.map((y) => `${y.year}: ${y.n.toLocaleString('en-US')} things logged`).join('\n') : 'Not enough activity in this export for a Wrapped.' }] };
    } catch (e) { return err(e); }
  });

  server.registerTool('instagram_export_guide', {
    title: 'How to get an Instagram export',
    description: 'Steps for downloading an Instagram data export, which a Wrapped is made from. Use when the person has no export yet.',
    annotations: { readOnlyHint: true, openWorldHint: false },
  }, async () => ({ content: [{ type: 'text', text: GUIDE }] }));

  await server.connect(new StdioServerTransport());
}
