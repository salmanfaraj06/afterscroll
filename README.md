# Afterscroll

**Try it: [afterscroll.fyi](https://afterscroll.fyi)**

**No export yet? [See the demo year](https://afterscroll.fyi/?demo)** — a fictional year, nothing to upload.

<a href="https://www.producthunt.com/products/afterscroll?embed=true&amp;utm_source=badge-featured&amp;utm_medium=badge&amp;utm_campaign=badge-afterscroll" target="_blank" rel="noopener noreferrer"><img alt="Afterscroll - Your Instagram Wrapped, built from your own data export | Product Hunt" width="250" height="54" src="https://api.producthunt.com/widgets/embed-image/v1/featured.svg?post_id=1355100&amp;theme=light&amp;t=1796955410315"></a>

**A free, private Instagram Wrapped: your Instagram year in review, rebuilt from your own data.** Instagram has no built-in Wrapped that counts your own activity for the year, so Afterscroll makes one from the data export Instagram lets every user download. Drop the export Instagram gives you and get a tap-through story: the hour you couldn't put the phone down, your number one chat, the emoji you sent most, the word you typed most, what the ad system thinks you are, and a poster to share.

![Afterscroll — your Instagram Wrapped](public/og.png)

Everything runs in your browser. The zip is never uploaded, there is no account and no AI, and the only server-side piece is an opt-in list of push addresses for app notifications (see [Notifications](#notifications)). Google Analytics counts page visits and a few product actions (export submitted, report viewed, card downloaded/shared, and the steps of making a video: opened, started, paused, cancelled, finished, saved, failed, with the card IDs picked, how long it took and how far it got); it receives no filenames, account details, message content, or report data. Fonts are bundled with the page.

Rather have your own AI make it? Claude, ChatGPT or any agent that can run Node can run the [Afterscroll engine](#use-it-from-an-ai-agent) on your export and hand back a link that plays your Wrapped. Your data goes only to the AI you chose, never to Afterscroll.

If you like it, **[star the repo](https://github.com/salmanfaraj06/afterscroll)** so other people can find it.

Built by Salman Faraj · [LinkedIn](https://www.linkedin.com/in/salmanfaraj/) · [GitHub](https://github.com/salmanfaraj06) · [Instagram](https://www.instagram.com/salmaaan.fr/)

Independent project, not affiliated with Instagram or Meta.

## The cards

The story has up to 23 cards in five chapters. Each card shows only when your export has enough data for it, so most people see fewer.

| Chapter | Card | What it shows |
|---|---|---|
| Prologue | **Cover** | A moving wall of your own story photos (or your top hashtags, emoji and words), your handle and the year |
| | **First message** | The first message you typed that year, as a chat bubble, with how many more followed |
| The scroll | **Likes** | Every like as a dot, likes per day, and the share that were reels |
| | **Clock** | Your activity around a 24-hour clock: your peak hour, how much happened between 10 PM and 4 AM, your quietest hour |
| | **Year** | Likes, messages, saves and stories month by month; your loudest month and busiest single day |
| | **Creators** | The account you liked most, the next five, how many accounts got a like, and the one you liked in the most separate months |
| | **Tags** | The hashtags in your feed against the hashtags in what you saved |
| | **Searches** | Your search history, typed out in a search bar |
| | **Audience** | Stories watched, with an estimate for the full year when Instagram kept only a few weeks; stories liked, polls answered, comments |
| The inbox | **Inbox** | Every message as a day-by-day calendar, sent vs received, replies per message, silent days, your loudest day |
| | **Person** | Your number one chat (or group chat), its share of your inbox, who carried it, and the next four |
| | **Timing** | How fast you reply compared with your top one-to-one chat, how many conversations you start, your longest run of days in a row with one chat, and your funniest chat |
| | **Language** | The emoji you sent most, raining down; your most-used reaction; the word you typed most |
| | **Reels** | Reels traded in DMs, in and out, and the chat that shared the most |
| | **Texting age** | How old you text, guessed from about 30 typing habits and judged against the people you chat with; your generation, theirs, and the message that gave you away |
| The camera | **Stories** | Stories posted, a strip of your photos, stories per month, and which way your camera faced |
| | **Posts** | Your newest posts with their photos and captions, and how often you post |
| | **Faces** | New accounts you followed against new followers |
| | **Unfollows** | How many accounts you unfollowed and in which months, against new follows. Counts only, never names. Instagram doesn't say who unfollowed you, so this card doesn't either |
| | **Music** | The songs you saved |
| The mirror | **Algorithm** | Instagram's ad-interest profile on you, stamped *Incomplete*, and what it missed |
| | **Type** | Your Instagram personality type, with the evidence (see [Your type](#your-type)) |
| | **Summary** | A poster of your year to save or share |

## Features

- **Bring your export any way.** Drop the zip, several zips at once (split exports), an unzipped folder, or pick them with a button. Multi-GB zips are read lazily.
- **Pick the year.** The latest year shows first; other years with enough activity can be picked on the ready screen.
- **Story player.** Tap the right side to go forward and the left to go back, hold to pause, or use the arrow keys, Space and Esc. Progress bars are grouped by chapter, and motion is reduced when your device asks for it.
- **Save or share any card.** Each card saves as a 1080×1920 image sized for an Instagram story. On phones it opens the share sheet.
- **Save a video.** The last card's Save video button makes a 1080×1920 MP4 of the cards you pick (at least 5; about 30 s by default), with the poster and a "make yours" ending. It is made on your device, one frame at a time, so it takes a minute or more; it has no sound, so you can add a song in Instagram. Browsers without H.264 video encoding get a hint instead.
- **Hide friends' names.** The eye button next to Save swaps chat names for initials (Maya becomes "M."), on screen and in the saved image.
- **HTML or JSON.** Both export formats are read. JSON keeps exact times, so reply speeds come out a little sharper.
- **Wrapped links.** A link like `afterscroll.fyi/#w=…` plays a year made elsewhere, by the [engine](#use-it-from-an-ai-agent). The data sits after `#`, which browsers never send to a server.
- **Clear errors.** A broken zip, a cut-off Wrapped link, a broken zip, a file that isn't an Instagram export, or too little activity each get a message saying what to do.
- **Demo year.** `?demo` plays a fictional year with stock photos, no export needed.

## Get your export

1. In the Instagram app: your profile → **☰** → **Settings and activity** → **Meta Account** (Accounts Centre on some phones) → **Your information and permissions** → **Export your information** → **Create export**. On a computer, [this page](https://accountscenter.instagram.com/info_and_permissions/dyi/) goes straight there after you log in.
2. Pick your Instagram profile, then **Export to device**.
3. Before **Start export**, set **Format → JSON** (it starts on HTML, which also works, with times to the minute), **Date range → Last year** (or Custom from 1 January), and **Media quality → Low**.
4. When Instagram notifies you, go back to **Export your information** and tap **Download** within 4 days. Drop the zip on the page as it is. Exports split into several zips can be dropped together; an unzipped folder works too.

## Run it

```bash
npm install
npm run dev        # http://localhost:5180
npm run build      # static site in dist/, plus the agent engine in dist/agent/
npm run engine     # only the engine: dist/agent/afterscroll.mjs
```

`?demo` plays a fictional year without an export; `?demo&card=clock` jumps to one card.

## Use it from an AI agent

Some people are happy to give their export to their own AI but don't want it on anyone else's server. For them, the same code that runs the website ships as one Node.js file with no dependencies, on npm as [`afterscroll`](https://www.npmjs.com/package/afterscroll) and at [afterscroll.fyi/agent/afterscroll.mjs](https://afterscroll.fyi/agent/afterscroll.mjs), built from [`engine/cli.js`](engine/cli.js).

```bash
npx afterscroll instagram-export.zip            # headline stats + a Wrapped link
npx afterscroll part1.zip part2.zip --year 2025 --tz Asia/Colombo
npx afterscroll ./unzipped-export --private     # friends' names as initials, no quoted messages
npx afterscroll instagram-export.zip --json     # every number, for an agent to work with
```

The same commands work with the downloaded file as `node afterscroll.mjs …`. Releases are on [GitHub](https://github.com/salmanfaraj06/afterscroll/releases).

It needs Node 20 or newer, and runs wherever an agent can run commands: Claude Code, Codex, Cursor or a code sandbox.

- **The numbers match the site.** It runs the real extractor and type engine, so an AI doesn't invent its own stats.
- **It saves a page to open.** `afterscroll-wrapped-<year>.html` has a Play button with the link inside, so an AI can hand over a file instead of retyping a 4,000-character link (they cut it short). `--out` picks the file name.
- **The link plays the real cards.** The year's summary is compressed into the part of the address after `#w=`. Browsers never send that part to a server, and [`public/w.js`](public/w.js) takes it off the address before analytics loads, so it never reaches Afterscroll or Google Analytics. Links are about 4 KB. Photos don't fit in a link, so link cards have none.
- **Anyone with the link sees that Wrapped.** `--private` swaps friends' names for initials and leaves out the quoted first message, searches, places and bio.

Agents find this through [`SKILL.md`](public/SKILL.md) (step 5), [`llms.txt`](public/llms.txt) and [`/.well-known/ai-catalog.json`](public/.well-known/ai-catalog.json). They're told to offer the website first, and never to send the export to any other service.

### In Claude, Cursor and other AI apps (MCP)

`npx -y afterscroll mcp` runs Afterscroll as an MCP server on your own machine, with three tools: `instagram_wrapped` (makes the Wrapped, saves the page and opens it in your browser), `instagram_wrapped_years` and `instagram_export_guide`. It's listed in the [MCP Registry](https://registry.modelcontextprotocol.io) as `io.github.salmanfaraj06/afterscroll`.

Add it to Claude Desktop (`claude_desktop_config.json`), Cursor (`.cursor/mcp.json`) or any client that takes the same shape:

```json
{
  "mcpServers": {
    "afterscroll": { "command": "npx", "args": ["-y", "afterscroll", "mcp"] }
  }
}
```

Then ask: *"Make my Instagram Wrapped from ~/Downloads/instagram-me-2026-12-20.zip"*.

### Claude Code plugin

```
/plugin install afterscroll --marketplace salmanfaraj06/afterscroll
```

On older Claude Code: `/plugin marketplace add salmanfaraj06/afterscroll`, then `/plugin install afterscroll@afterscroll`. You get the MCP server, a skill, and `/wrapped [path] [year]`. The plugin lives in [`plugins/afterscroll/`](plugins/afterscroll).

### ChatGPT

[`gpt/`](gpt) has the instructions for an "Instagram Wrapped" GPT that runs the engine in ChatGPT's code sandbox.

### As a library

The npm package is also a parser for Instagram data exports, with types:

```js
import { wrapped, readExport, yearsIn, summarize, highlights } from 'afterscroll';

const w = await wrapped(['instagram-me-2026-12-20.zip'], { tz: 'Asia/Kolkata' });
w.highlights;  // type, texting age, top chat, emoji, peak hour, likes, messages…
w.summary;     // every number the cards use, for one year (JSON)
w.link;        // https://afterscroll.fyi/#w=…
w.page;        // an HTML page with a Play button

const raw = await readExport('./unzipped-export');   // every record, before counting
yearsIn(raw);                                         // [{ year: 2026, n: 11250 }, …]
summarize(raw, { year: 2025 });
```

It reads JSON and HTML exports, zips (lazily, so multi-GB is fine), split zips and folders, and repairs Instagram's garbled text encoding. Nothing makes a network request.

## How it copes with everyone's export being different

Exports differ by account age, region, settings and the month Instagram generated them, so nothing assumes a fixed layout.

- **Finding files.** Files are matched by name pattern wherever they sit in the archive, with the older and newer folder layouts both covered. Instagram's Threads data, message requests and broadcast channels use the same file names and are excluded.
- **Reading records.** Instagram uses a few record shapes (`string_list_data`, `string_map_data`, `label_values`, plain fields). Every reader tries each shape and ignores records it can't understand.
- **Text.** Instagram stores UTF-8 text as Latin-1, so names and emoji arrive garbled; they are re-decoded. Invisible direction marks are stripped from names. Emoji are counted as whole graphemes, so skin tones and flags stay intact. Word counts skip stop words in several languages, including Hinglish, Tanglish, romanised Kannada and Marathi, and Hindi, Tamil and Kannada script, and the names of the people in each chat. Texting age knows South Asian good-morning culture and city slang (Delhi, Mumbai, Bengaluru, Chennai, Colombo).
- **Whose messages.** The account owner is found from the profile name, or failing that, the person who appears in the most chats.
- **Time.** Everything is bucketed in the visitor's own time zone. The default year is the latest one in the export, or the previous one if the export was made in early January. Other years with enough activity can be picked on the ready screen.
- **Short logs.** Instagram keeps only a few weeks of *stories viewed*, *videos watched*, *posts seen* and *ads seen*. Those logs are kept out of the time charts, the copy says how long each window is, and any yearly figure built from one is marked as an estimate.
- **Cards only when the data supports them.** Every card declares what it needs. With no messages, no posts or no photos, those cards drop out or switch to a text version, and the wording adapts to the numbers (a group chat as your top thread, a year with silent days, a handful of posts against hundreds).

## Your type

The type card is written by a small engine in `src/persona.js`, in the browser, with no AI.

1. **Measure.** About 22 signals: who you talk to (group chats, one person, how much of the talking you do, reels you forward), what you make (stories, posts, comments), how you consume (likes, saves, stories watched, one creator you keep coming back to, new followers, new follows, posting nothing at all) and when you're on (late nights, early mornings, weekends, one month, every day, in bursts, now and then). Each becomes a level, `log2(value / bar)`, where `bar` is the line for "clearly a lot". Levels are weighted by how much data backs them, and logs keep one huge number from drowning the rest.
2. **Name.** Your strongest habit names you, in the words people already use about themselves: *Double Texter*, *3 AM Scroller*, *Group Chat CEO*, *Professional Lurker*, *Leaves Everyone on Read*. One name, never stacked. The next most distinctive habit rides along as a small "also" tag.
3. **Write.** A sentence built from your own numbers and names, then a "tension" line when two habits pull against each other ("19 group chats, but one person above all"), and three stamps showing the evidence.

The bars are a judgement of "a lot", not statistics about other people, so the copy never compares you to anyone.

## Testing every kind of export

- `npm run check -- <unzipped export folder> [year] [time zone]` runs the extractor on a real export and prints the summary.
- `npm run audit -- <folder> [year] [time zone]` (or `-- --demo`) checks that every total agrees with its breakdowns and that every card's numbers match what it lists.
- `npm run edge` builds about 40 fake exports in Instagram's real file format (no posts, 2 posts, 500 posts, nothing at all, a million likes, one friend, only group chats, a one-week export, very long names, non-Latin names and more), runs each through the real extractor and every card, and checks wording, numbers and plurals. Open one in the dev server with `?persona=<id>`; the list is in `src/dev/personas.js`.
- `npm run population` runs 300 random people and reports how varied the types are .

## Notifications

Phones can add Afterscroll to the home screen (the strip at the top of the home page says how). Inside the installed app, a **Turn on notifications** card asks for permission only when tapped. If allowed, the phone's push address is saved in Cloudflare KV by [`functions/api/push.js`](functions/api/push.js). On iPhone this needs iOS 16.4 or later and the app on the Home Screen.

Sending is manual, from your own machine (the private push key never leaves `.push/`):

```bash
npm run push:token      # once: makes .push/admin-token and gives it to the live site
npm run push:count      # how many people have notifications on
npm run push:broadcast -- 'Merry Christmas 🎄' 'Your 2026 Instagram Wrapped is ready. Tap to see it.'
```

`push:broadcast` shows the message and the number of people, asks before sending, and removes addresses that no longer work (the app was removed or notifications turned off). A third argument sets the page a tap opens (default `/?source=push`). `/lab/push/` and `npm run push:send` test a single device.

## Code map

| Path | What it does |
|---|---|
| `src/ingest/source.js` | turns zips (read lazily with zip.js), a folder or dropped files into one list of paths |
| `src/ingest/extract.js` | finds and parses the files, then summarises one year |
| `src/ingest/html.js` | reads HTML-format exports into the same records as JSON |
| `src/ingest/text.js` | text repair, emoji, hashtags, stop words |
| `src/slides.js` | the cards: what each needs and its markup |
| `src/player.js` | story player, charts, motion, saving cards as images |
| `src/reel.js` | the video: card picker, frame-by-frame recorder, MP4 encoding (loaded only when asked for) |
| `src/main.js` | landing page, reading progress, ready screen, opening Wrapped links |
| `src/share.js` | the share sheet, or a download where there isn't one |
| `src/wrapped-link.js` | packs a year's summary into a `#w=` link and unpacks it |
| `public/w.js` | takes a `#w=` link off the address before analytics loads |
| `engine/index.js` | the library: read an export in Node, summarise a year, highlights, link, page |
| `engine/cli.js` | the command line (`npx afterscroll`); `npm run engine` builds it and the npm package in `npm/` |
| `engine/mcp.js` | the MCP server (`npx afterscroll mcp`) |
| `server.json` | the MCP Registry entry |
| `plugins/afterscroll/`, `.claude-plugin/` | the Claude Code plugin and its marketplace |
| `gpt/` | instructions for a ChatGPT GPT |
| `src/demo.js` | the fictional demo year |
| `src/credits.js` | author links shown on the page |

## Privacy

The only backend is [`functions/api/push.js`](functions/api/push.js), which keeps the push addresses of people who turned on notifications in the installed app: an address at Apple, Google, Mozilla or Microsoft plus its two encryption keys, a rough OS and a date. No names, numbers or export data, and it is never asked for without a tap. A Wrapped link carries its data after `#`, which browsers don't send to servers, and the page removes it from the address before analytics loads. The page reads the files with the File API, keeps the results in memory, and forgets them when the tab closes. Saving a card renders it to a PNG on your device, and saving the video makes the MP4 on your device too. Google Analytics records only coarse actions and the selected card ID; a completed share-sheet action does not tell us whether or where the image was later posted. Don't commit real exports to a fork: `private/` is git-ignored for local testing.

## License

MIT. See [LICENSE](LICENSE).
