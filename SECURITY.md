# Security policy

Afterscroll runs entirely in your browser. Your export is read with the File API, kept in memory and never uploaded, so the main risks are a file that makes the page misbehave, or code that sends data somewhere it shouldn't. The same applies to the agent engine (`engine/cli.js`) and to Wrapped links: a `#w=` link must never reach a server or analytics.

## Supported versions

Only the live site, [afterscroll.fyi](https://afterscroll.fyi), its agent engine at [afterscroll.fyi/agent/afterscroll.mjs](https://afterscroll.fyi/agent/afterscroll.mjs), and the `main` branch get fixes.

## Reporting a vulnerability

Please don't open a public issue. Report it privately through [GitHub's security advisories](https://github.com/salmanfaraj06/afterscroll/security/advisories/new) with steps to reproduce it. Don't include real export data: describe the file or make a fake one instead.

Expect a reply within a week. Once it's fixed we'll credit you, unless you'd rather we didn't.
