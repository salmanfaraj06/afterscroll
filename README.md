# Afterscroll '26

A tap-through, story-format year in review built from a raw Instagram data export.
Separate from `../wrapped-2026` and shares no code with it.

## Run

```bash
npm install
npm run extract   # reads ../instagram-*/ and writes src/data.json + public/media/
npm run dev       # http://localhost:5180
```

Tap the right side to go forward and the left third to go back; hold to pause. Arrow keys and space work on desktop.
Add `?s=<slide id>` to the URL to jump straight to a slide (for example `?s=clock`).

## Story

There are 18 cards in five chapters. The progress bars are grouped by chapter, and the chapter name rolls over in the top bar.

| Chapter | Cards |
|---|---|
| Afterscroll | cover (a wall of your own stories), the first message of the year replayed as a chat |
| The scroll | likes as dots, 24-hour clock, year ridge, top creators, feed vs saved tags, stories watched as rings |
| The inbox | messages with a wall calendar of every day, your number one person, the emoji that rained, reels traded |
| The camera | stories posted, posts, songs saved |
| The mirror | Instagram's ad file on you (stamped *Incomplete*), your type, the share poster |

## Design

- **Type:** Archivo variable with Instrument Sans for text. Big words animate along Archivo's width axis, from expanded to their final width.
- **Colour:** each card is one flat field (tomato, cobalt, yolk, night, blush, forest, mint or paper) with one ink and one accent. A grain layer sits on top.
- **Transitions:** the next card opens as a circle from wherever you tapped, while the old card sinks back.

## Motion

| Effect | What it does |
|---|---|
| Odometer | each digit rolls on its own column; the right-hand digits spin furthest |
| Width stretch | headline words settle along the font's width axis |
| Masked lines | lines rise into view from behind a mask |
| Charts | dots fill in, the clock hand sweeps and lands on your peak hour, the ridge draws across, calendar days light up |
| Emoji rain | your top emoji falls and piles into a mound; the label says how many sent each one stands for |
| Stamp | *Incomplete* slams onto the ad file |
| Chat | typing dots, then a springy bubble |

Everything falls back to a static layout when the system asks for reduced motion.

## Data notes

- Times are in Asia/Colombo time.
- Instagram keeps only a few weeks of *stories viewed*, *videos watched*, *posts seen* and *ads seen*. The extractor records each log's real window and keeps those logs out of the time charts. The copy says how long each window is, and any yearly figure built from one is marked as an estimate.
- `src/data.json` and `public/media/` contain private data (friends' names, messages, photos) and are git-ignored. Keep the app local; don't deploy it publicly.
