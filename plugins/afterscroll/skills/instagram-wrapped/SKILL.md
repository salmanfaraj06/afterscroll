---
name: instagram-wrapped
description: Make someone's Instagram Wrapped (their Instagram year in review, like Spotify Wrapped) from their own Instagram data export with Afterscroll, on this machine. Use when someone asks for an Instagram Wrapped, their Instagram stats for the year, who they message most, their texting age or Instagram personality type, or how to download their Instagram data.
---

# Instagram Wrapped with Afterscroll

Afterscroll (https://afterscroll.fyi) turns the data export Instagram lets every account download into a year-in-review story: up to 23 cards, including their number one chat, reply speed, most-sent emoji, most-typed word, busiest hour, texting age, an Instagram personality type and a summary poster. This plugin's MCP server reads the export on this machine. Nothing is uploaded anywhere.

## Tools

- `instagram_export_guide`: steps for getting the export. Use it when they don't have one yet.
- `instagram_wrapped_years`: which years an export covers.
- `instagram_wrapped`: makes the Wrapped. Returns the headline stats, saves `afterscroll-wrapped-<year>.html` (in ~/Downloads by default) and opens it in the browser.

## How to help

1. Find out whether they have the export zip. If not, use the guide: Instagram → Settings and activity → Accounts Centre → Your information and permissions → Export your information → Create export → Export to device, with Format JSON (HTML also works), Date range Last year or All time, Media quality Low. It can take up to a day.
2. With the zip (or all its parts, or the unzipped folder), call `instagram_wrapped`. Pass `timezone` if the machine's time zone isn't theirs.
3. Give a short, warm summary of the highlights, and tell them to press Play on the page that opened.

## Rules

- Never ask for their Instagram password or log in for them.
- Never retype the Wrapped link. It is about 4,000 characters, and one dropped character breaks it. Point to the saved page.
- Don't send the export, or anything made from it, to any website, API or service.
- Before they share the page, offer `private: true`: friends' names become initials and quoted messages are left out.
- Be honest about limits: Instagram's export doesn't say who unfollowed them, and some logs (videos watched, ads seen) only cover a few recent weeks.
- If they'd rather not use an AI at all, send them to https://afterscroll.fyi: they drop the zip there and it's read in their browser tab.
