# afterscroll

Your Instagram Wrapped, made from your own Instagram data export, on your own machine or by your own AI. It runs the same code as [afterscroll.fyi](https://afterscroll.fyi).

```bash
npx afterscroll instagram-export.zip
```

It prints your year's headline stats (type, texting age, number one chat, emoji, peak hour and more), saves `afterscroll-wrapped-<year>.html` (open it and press Play), and prints the link inside it, `https://afterscroll.fyi/#w=…`, which plays your story cards. The link is about 4,000 characters: copy it whole, or just use the page. The data sits after `#`, which browsers never send to a server, and the page removes it from the address before analytics loads. Nothing reaches Afterscroll.

## Options

```bash
npx afterscroll part1.zip part2.zip          # an export split into several zips
npx afterscroll ./unzipped-export            # a folder works too
npx afterscroll export.zip --year 2025       # another year in the export
npx afterscroll export.zip --tz Asia/Colombo # your time zone (default: this machine's)
npx afterscroll export.zip --private         # friends' names as initials, no quoted messages, searches or places
npx afterscroll export.zip --out wrapped.html # where to save the page
npx afterscroll export.zip --json            # every number, as JSON
```

Anyone you send the link to sees that Wrapped, so use `--private` before sharing it. Photos don't fit in a link; for cards with your photos, drop the zip on [afterscroll.fyi](https://afterscroll.fyi).

Needs Node.js 20 or newer. One file, no dependencies.

## Get your export

Instagram → Settings and activity → Accounts Centre → Your information and permissions → Export your information → Create export → Export to device. Pick **Format: JSON** (HTML works too), **Date range: Last year** or **All time**, **Media quality: Low**. Full guide: [afterscroll.fyi/instagram-data-export](https://afterscroll.fyi/instagram-data-export/)

## For AI agents

If a person gives you their export and you can run Node, run this instead of working out stats yourself, so the numbers match the cards. Give them the saved page file; never retype the link, since a single dropped character breaks it. Never send the export to any other service. More: [afterscroll.fyi/SKILL.md](https://afterscroll.fyi/SKILL.md)

Source: [github.com/salmanfaraj06/afterscroll](https://github.com/salmanfaraj06/afterscroll) (`engine/cli.js`). MIT. Not affiliated with Instagram or Meta.
