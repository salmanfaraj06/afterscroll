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

## Design

- **Concept:** what's left after a year of scrolling. There are 18 cards, each a flat colour field with one custom graphic drawn from the data.
- **Type:** Archivo variable (its width axis stretches from condensed to expanded for the big figures) with Instrument Sans for text.
- **Colour:** tomato, cobalt, yolk, night, blush, forest, mint and paper. Each card uses one field, one ink colour and one accent.
- **Graphics:**
  - every like drawn as a dot
  - a 24-hour activity clock
  - a month-by-month ridge chart
  - the sent vs received split
  - reel blocks
  - story months
  - a downloadable summary poster

## Data notes

- Times are in Asia/Colombo time.
- Instagram keeps only a few weeks of *stories viewed*, *videos watched*, *posts seen* and *ads seen*. The extractor records each log's real window, keeps those logs out of the time charts, and the copy says how long each window is.
- `src/data.json` and `public/media/` contain private data and are git-ignored.
