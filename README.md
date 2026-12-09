# Afterscroll

**Your Instagram year, rebuilt from your own data.** Drop the export Instagram gives you and get a tap-through story: the hour you couldn't put the phone down, your number one chat, the emoji you sent most, the word you typed most, what the ad system thinks you are, and a poster to share.

Everything runs in your browser. The zip is never uploaded, there is no server, no account, no analytics and no AI. Fonts are bundled with the page.

If you like it, **[star the repo](https://github.com/salmanfaraj06/afterscroll)** so other people can find it.

Built by [Salman Faraj](https://salmanfr.dev) · [GitHub](https://github.com/salmanfaraj06) · [Instagram](https://www.instagram.com/salmaaan.fr)

Independent project, not affiliated with Instagram or Meta.

## Get your export

1. In the Instagram app: **Profile → ☰ → Accounts Center → Your information and permissions → Export your information → Create export**.
2. Pick your Instagram account, then **Export to device**.
3. Set **Format: JSON** (HTML won't work), **Date range: All time**, **Media quality: Low**.
4. When Instagram emails you, download the zip and drop it on the page. Exports split into several zips can be dropped together; an unzipped folder works too.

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

`npm run check -- <unzipped export folder> [year] [time zone]` runs the same extractor in Node and prints the summary, for testing against real exports.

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

There is no backend. The page reads the files with the File API, keeps the results in memory, and forgets them when the tab closes. Saving a card renders it to a PNG on your device. Don't commit real exports to a fork: `private/` is git-ignored for local testing.
