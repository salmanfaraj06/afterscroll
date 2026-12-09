# Afterscroll

**Try it: [afterscroll.pages.dev](https://afterscroll.pages.dev)**

**Your Instagram year, rebuilt from your own data.** Drop the export Instagram gives you and get a tap-through story: the hour you couldn't put the phone down, your number one chat, the emoji you sent most, the word you typed most, what the ad system thinks you are, and a poster to share.

Everything runs in your browser. The zip is never uploaded, there is no server, no account and no AI. Google Analytics counts page visits and a few product actions (export submitted, report viewed, card downloaded/shared); it receives no filenames, account details, message content, or report data. Fonts are bundled with the page.

If you like it, **[star the repo](https://github.com/salmanfaraj06/afterscroll)** so other people can find it.

Built by Salman Faraj · [LinkedIn](https://www.linkedin.com/in/salmanfaraj/) · [GitHub](https://github.com/salmanfaraj06) · [Instagram](https://www.instagram.com/salmaaan.fr/)

Independent project, not affiliated with Instagram or Meta.

## Get your export

1. In the Instagram app: your profile → **☰** → **Settings and activity** → **Meta Account** (Accounts Centre on some phones) → **Your information and permissions** → **Export your information** → **Create export**. On a computer, [this page](https://accountscenter.instagram.com/info_and_permissions/dyi/) goes straight there after you log in.
2. Pick your Instagram profile, then **Export to device**.
3. Before **Start export**, set **Format → JSON** (it starts on HTML, which Afterscroll can't read), **Date range → Last year** (or Custom from 1 January), and **Media quality → Low**.
4. When Instagram notifies you, go back to **Export your information** and tap **Download** within 4 days. Drop the zip on the page as it is. Exports split into several zips can be dropped together; an unzipped folder works too.

## Run it

```bash
npm install
npm run dev        # http://localhost:5180
npm run build      # static site in dist/, host it anywhere
```

`?demo` plays a fictional year without an export; `?demo&s=clock` jumps to one card.

## How it copes with everyone's export being different

Exports differ by account age, region, settings and the month Instagram generated them, so nothing assumes a fixed layout.

- **Finding files.** Files are matched by name pattern wherever they sit in the archive, with the older and newer folder layouts both covered. Instagram's Threads data, message requests and broadcast channels use the same file names and are excluded.
- **Reading records.** Instagram uses a few record shapes (`string_list_data`, `string_map_data`, `label_values`, plain fields). Every reader tries each shape and ignores records it can't understand.
- **Text.** Instagram stores UTF-8 text as Latin-1, so names and emoji arrive garbled; they are re-decoded. Invisible direction marks are stripped from names. Emoji are counted as whole graphemes, so skin tones and flags stay intact. Word counts skip stop words in several languages and the names of the people in each chat.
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

## Code map

| Path | What it does |
|---|---|
| `src/ingest/source.js` | turns zips (read lazily with zip.js), a folder or dropped files into one list of paths |
| `src/ingest/extract.js` | finds and parses the files, then summarises one year |
| `src/ingest/text.js` | text repair, emoji, hashtags, stop words |
| `src/slides.js` | the cards: what each needs and its markup |
| `src/player.js` | story player, charts, motion, saving cards as images |
| `src/main.js` | landing page, reading progress, ready screen |
| `src/demo.js` | the fictional demo year |
| `src/credits.js` | author links shown on the page |

## Privacy

There is no backend. The page reads the files with the File API, keeps the results in memory, and forgets them when the tab closes. Saving a card renders it to a PNG on your device. Google Analytics records only coarse actions and the selected card ID; a completed share-sheet action does not tell us whether or where the image was later posted. Don't commit real exports to a fork: `private/` is git-ignored for local testing.

## License

MIT. See [LICENSE](LICENSE).
