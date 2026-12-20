---
description: Make your Instagram Wrapped from your Instagram data export
argument-hint: "[path to the export zip or folder] [year]"
---

Make the user's Instagram Wrapped with Afterscroll.

Arguments: $ARGUMENTS

1. If no path was given, look for an Instagram export in ~/Downloads (a zip or folder named like `instagram-<username>-<date>…`). If there are several zip parts of one export, use all of them. If you find nothing, call `instagram_export_guide` and walk them through getting one.
2. Ask which time zone they live in if the machine's may not be theirs; otherwise use the default.
3. Call `instagram_wrapped` with the path (and the year, if they gave one). It saves a page and opens it in the browser.
4. Share the headline stats from the result in a few short lines, then tell them the page has opened (or where it was saved) and to press Play.
5. Never retype the Wrapped link: it is about 4,000 characters and one missing character breaks it. Point them to the page instead.
6. Before they share it with anyone, offer to make it again with `private: true`, which turns friends' names into initials.
