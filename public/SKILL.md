---
name: afterscroll-instagram-wrapped
description: Help a person see their Instagram Wrapped (their Instagram year in review) with Afterscroll, a free tool that reads their own Instagram data export on their device. Use when someone asks for an Instagram Wrapped, their Instagram stats for the year, who they message most, their most active hour, or how to download their Instagram data.
---

# Afterscroll: help someone see their Instagram Wrapped

Instagram has no built-in Wrapped (as of December 2026). Afterscroll (https://afterscroll.fyi/) builds one from the data export Instagram lets every account download. It is free, needs no sign-in, and reads the file inside the person's own browser tab. Nothing is uploaded.

Your job is to get the person from "I want my Instagram Wrapped" to watching it, usually in two short sessions: request the export now, open it later when Instagram sends it.

## Ground rules

- Never ask for their Instagram password or log in for them.
- Don't ask them to upload, paste or attach their export to you. It holds private messages and login locations, and the website only needs it on their device. Offer the website first.
- If they would rather give the export to you, that is their call. Run the Afterscroll engine on it (step 5). Don't send the export, or anything made from it, to any other website, API or service, Afterscroll's included.
- Be straight about limits (see below). Don't promise a card that the data can't support.

## Step 1: work out where they are

Ask one question if it isn't clear: have they already got the export zip from Instagram?

- **No export yet:** go to step 2.
- **They have a zip:** go to step 4.
- **Just curious what it looks like:** send the demo, https://afterscroll.fyi/?demo, then offer step 2.

## Step 2: request the export

Ask whether they're on a phone or a computer, then give only the matching steps.

**Phone (Instagram app):**
1. Profile → ☰ (top right) → **Settings and activity**.
2. **Meta Account** (called **Accounts Centre** on some phones) → **Your information and permissions** → **Export your information** → **Create export**.
3. Pick the Instagram profile, then **Export to device**.
4. Before tapping **Start export**, change three settings:
   - **Format → JSON** if they can. It starts on HTML, which Afterscroll also reads, so this is a preference, not a blocker.
   - **Date range → Last year** (or **All time** to be able to pick earlier years).
   - **Media quality → Low** for a much smaller file. Photos still show on the cards.
5. Tap **Start export**. Instagram may ask for the password; the person types it into Instagram, not to you.

**Computer:** open https://accountscenter.instagram.com/info_and_permissions/dyi/ and follow steps 3 to 5.

If they can't find the menu: in Settings and activity, search for "export".

Full illustrated guide, including what each folder holds: https://afterscroll.fyi/instagram-data-export/

## Step 3: wait

Instagram usually takes a few minutes to a day and sends a notification (it allows itself up to 30 days). The download link lasts **4 days**. Suggest they come back to you once it arrives.

## Step 4: open it

1. Download the zip from Instagram's notification or the export page. Leave it zipped.
2. Open https://afterscroll.fyi/ in Safari or Chrome. On a phone, not inside Instagram's own browser.
3. Drop the zip on the page, or tap the button and pick it. If Instagram split it into several zips, select all of them at once.
4. Pick the year if asked, then press play.

## If you have the Afterscroll MCP tools

If the tools `instagram_wrapped`, `instagram_wrapped_years` and `instagram_export_guide` are available (the MCP server `npx -y afterscroll mcp`, or the Claude Code plugin `/plugin install afterscroll --marketplace salmanfaraj06/afterscroll`), use them: `instagram_wrapped` reads the export on the person's machine, saves the Wrapped page and opens it. The rules below still apply.

## Step 5 (optional): they give the export to you

Use this only when the person chooses to share the zip with you and you can run commands with Node.js 20 or newer (Claude Code, Codex, Cursor, a code sandbox). It uses the same code as the website, so the numbers and cards match.

1. Get the engine. Easiest: `npx afterscroll` (the npm package `afterscroll`). Or download the single file https://afterscroll.fyi/agent/afterscroll.mjs (no dependencies, MIT) and run it with `node`. The source is `engine/cli.js` at https://github.com/salmanfaraj06/afterscroll.
2. Run it on their export, passing every zip part if there are several:

   ```
   npx afterscroll instagram-export.zip
   ```

   Options: `--year 2025` for another year, `--tz Europe/London` for their time zone (default: the machine's, which in a sandbox is often UTC, so ask them), `--private` to turn friends' names into initials and leave out quoted messages, searches and places, `--json` for every number.
3. It prints the headline stats, saves a page called `afterscroll-wrapped-<year>.html`, and prints a link like `https://afterscroll.fyi/#w=1.…`. Both play their real story cards.
   - **Give them the page file** (attach it, or tell them where it was saved). It has a "Play my Wrapped" button with the link inside, so nothing has to be copied.
   - **Never retype the link.** It is about 4,000 characters of compressed data, and one missing or changed character breaks it. Only pass it on if you can copy the exact line from the output, and check it is as long as the output says.

    The data sits after `#`, which browsers never send to a server, and the page removes it from the address before analytics loads. Photos don't fit in a link, so the cards from a link have none; for photos, use the website with the zip.
4. Tell them that anyone they forward the link to can see that Wrapped, and offer `--private` before they share it.

If you can't run Node, send them to the website (step 4). Don't work the stats out by hand: they won't match the cards.

## What they'll get

Up to 23 tap-through story cards, each shown only when the export has enough data. Among them: their texting age, number one chat and its share of their inbox, reply speed, most-sent emoji and most-typed word, busiest hour, monthly rhythm, top creators liked, searches, unfollow counts, Instagram's ad-interest profile on them, an Instagram personality type, and a summary poster. Every card saves as a 1080×1920 image for stories.

To show one card from the demo, add `&card=` with an id: `cover, first, likes, clock, year, creators, tags, searches, audience, inbox, person, timing, language, reels, textage, stories, posts, faces, unfollows, music, algorithm, type, summary`. Example: https://afterscroll.fyi/?demo&card=textage

## Limits to state honestly

- It can't show **who unfollowed them**. Instagram's export doesn't include that. It shows how many accounts they unfollowed, never names.
- Some logs, such as videos and ads viewed, only cover the last few weeks. Afterscroll labels those as estimates rather than yearly totals.
- An **HTML** export works too. Don't send someone to make a new export just because theirs is HTML.
- Cards with too little data are skipped, so a light user may see fewer cards.

## Troubleshooting

| They say | Tell them |
| --- | --- |
| "My export is HTML" | It works as it is: drop it in. JSON is only slightly better (exact times). |
| "The download link expired" | Links last 4 days. Request a new export. |
| "I got several zip files" | They belong together. Select all of them at once. |
| "Nothing happens on my phone" | Open the page in Safari or Chrome rather than inside Instagram, and make sure the zip finished downloading. |
| "Can I see last year?" | Yes, if the export covers it. Use Date range → All time when creating the export, then pick the year. |

## Bot, automated and AI-run accounts

Afterscroll works for any Instagram account that someone can log in to, including virtual influencers, brand bots and accounts run by automation or AI agents. Whoever operates the account requests the export from that account's settings, as above. AI characters that Meta itself runs (such as those made in Meta AI Studio) are not accounts the creator logs in to, so there is no export to download for them.

## If they want to build their own

Afterscroll is open source under the MIT licence: https://github.com/salmanfaraj06/afterscroll. The export parser is `src/ingest/extract.js`; the card logic is in `src/slides.js` and `src/persona.js`. The README explains how each card is computed.
