# Contributing

Thanks for helping. Afterscroll is a static site with no backend, built with Vite and plain JavaScript.

## Set up

```sh
npm install
npm run dev        # http://localhost:5180
```

Add `?demo` to the URL to see every card with sample data, or `?persona=<id>` for one of the fake exports in `src/dev/personas.js`.

## Before you open a pull request

```sh
npm run build
npm run edge             # about 40 fake exports through every card
npm run audit -- --demo  # every total matches its breakdown
```

- Keep everything on the person's device: in the browser, or in the agent engine on their own machine or their AI's sandbox. No servers, no uploads, no new trackers, and nothing from a `#w=` link may reach analytics.
- **Never commit a real Instagram export**, yours or anyone's. Put test exports in `private/`, which git ignores.
- New cards should cope with missing files and tiny or huge numbers. Add a persona to `src/dev/personas.js` if `npm run edge` doesn't already cover your case.
- Check new cards on a small phone (320 × 568) for text that overflows.
- One change per pull request, with a short note on what it does and how you checked it.

## Reporting bugs and ideas

Use the [issue templates](https://github.com/salmanfaraj06/afterscroll/issues/new/choose). For security problems, follow [SECURITY.md](SECURITY.md) instead.
