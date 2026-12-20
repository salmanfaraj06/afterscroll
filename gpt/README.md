# A ChatGPT GPT for Afterscroll

Files for making an "Instagram Wrapped" GPT in ChatGPT's GPT builder. Only the person who owns the GPT can create it: Explore GPTs → Create → Configure.

1. **Name:** Instagram Wrapped (Afterscroll)
2. **Description:** Your Instagram year in review, made from your own Instagram data export. Free, and Afterscroll never sees your data.
3. **Instructions:** paste [instructions.md](instructions.md).
4. **Conversation starters:**
   - Make my Instagram Wrapped
   - How do I download my Instagram data?
   - What's my Instagram personality type?
   - Who do I text the most on Instagram?
5. **Knowledge:** upload `afterscroll.mjs` (from https://afterscroll.fyi/agent/afterscroll.mjs or the latest GitHub release).
6. **Capabilities:** turn on **Code Interpreter & Data Analysis**. Web search and image generation aren't needed.
7. **Logo:** `public/brand/afterscroll-icon-512.png`.

**Test before publishing.** The GPT needs Node.js 20+ inside ChatGPT's code sandbox to run the engine. The instructions check for it first and send people to the website if it's missing. Try it with a real export, and check that the saved page opens and plays.

Privacy: with a GPT, the person's export goes to OpenAI (the AI they chose), never to Afterscroll.
