# Afterscroll social pack, 2026

Everything here is generated from one mark: a ring tied with a bow.

## The rule that matters

- **Permanent identity:** the shape, in ink `#141011` and paper `#f3efe6`. It is never re-coloured.
- **The 2026 campaign:** only the bow and the background change colour. This year that's a yolk `#ffd23f` bow on tomato `#ff4a1c`, with cobalt `#2233ff` as the extra colour.
- **Next year:** keep the shape and swap the ribbon and background colours. Don't redesign the mark.
- **Never** use Instagram's gradient or camera glyph, never put a year number inside the mark, and never write "Wrapped" inside the logo itself.

## What's in each folder

| Folder | Files | Use |
|---|---|---|
| `01-logo` | `mark-*.svg` and `mark-*-2000.png` on transparent backgrounds. `lockup-*.png` (mark plus the "afterscroll." wordmark). `app-icon-*.svg` | Press, GitHub, other sites. Use `mark-small-ink.svg` anywhere under 40 px |
| `02-profile-picture` | `profile-2026-1080.png` (use this one now). `profile-permanent-1080.png` and `profile-dark-1080.png` for the rest of the year | Instagram, X, Threads, TikTok profile pictures |
| `03-story-highlights` | 1080×1920 covers: Afterscroll, How, Cards, Types, Privacy, FAQ | Story highlight covers |
| `04-first-post` | A five-slide carousel at 1080×1350 (4:5) | Your first post. Pin it |
| `05-story` | `launch-story.png` at 1080×1920 | Launch-day story. Put a link sticker over the pill |
| `06-banners` | X header (1500×500) and LinkedIn banner (1584×396) | The text sits to the right, clear of the profile picture |

## Instagram profile

**Name (searchable, 30 characters max):** `Wrapped for Instagram`
Instagram's brand rules allow the "… for Instagram" form for tools that work with Instagram, and it puts both search words in the field Instagram searches. If you'd rather lead with the brand, use `Afterscroll for Instagram`. Don't use `Afterscroll · Instagram Wrapped`: it's 31 characters, one over the limit.

**Bio (144 of 150 characters):**
```
Your Instagram year, wrapped 🎁
Free · on your phone · nothing uploaded
Built by @salmaaan.fr · open source
Not affiliated with Instagram or Meta
```

**Links (Instagram allows up to 5; put the first one first):**
1. `https://afterscroll.pages.dev`, titled **Get your year (free)**
2. `https://github.com/salmanfaraj06/afterscroll`, titled **Open source code**
3. Optional: `https://www.linkedin.com/in/salmanfaraj/`, titled **Who built this**

**Account settings:**
- **Account type:** Creator or Business, so you get insights. Category: *App page* (or *Software*).
- **Contact buttons:** leave them off. There's nothing to sell, and an email button invites support requests.
- **Pinned posts:** the five-slide carousel from `04-first-post`.

**Highlights, in this order:**

| Cover | Name | What to put in it |
|---|---|---|
| 1-afterscroll | Afterscroll | The launch story plus a few demo cards |
| 2-how | How | A screen recording of getting the export (Settings and activity → Accounts Centre → Export your information → JSON) and dropping it on the site |
| 3-cards | Cards | Demo cards, and cards people share (with their permission) |
| 4-types | Types | One story per personality type |
| 5-privacy | Privacy | "Nothing is uploaded", "it runs in your browser", "it's open source" |
| 6-faq | FAQ | The HTML-versus-JSON mix-up, expired links, exports split into several zips |

## First post caption

```
Spotify made yours. Instagram never did. So I built one.

Afterscroll turns the data export Instagram already lets you download into your year as a story: your 2 a.m. hour, the chat that took over your inbox, how old you text, and what kind of Instagram person you were.

Free. It runs in your browser, nothing is uploaded, and there's no login.

Link in bio → afterscroll.pages.dev

#instagramwrapped #wrapped2026 #yearinreview #instagramstats
```

**Alt text for slide 1:** "Orange poster with the Afterscroll ring-and-bow logo and the words: Your Instagram year, wrapped. Free. Runs on your phone. Nothing gets uploaded."

## Regenerating

The source scripts are in `../source/` (`final.js` holds the geometry, `pack.js` builds this pack). For next year, change the colour constants in `pack.js`, run `node pack.js`, then render each HTML page with headless Chrome, as `shot.sh` does.
