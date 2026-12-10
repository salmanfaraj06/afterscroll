// Every rule a finished story must satisfy, whatever the data. Used by scripts/audit.mjs (one real
// export) and scripts/edge.mjs (dozens of fake extremes). Returns [{ name, ok, detail }].
import { storyFor } from '../slides.js';

const sum = (xs) => xs.reduce((a, b) => a + b, 0);
const strip = (html) => html.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
const PLURAL = /(?<![\d.,])\b1 (posts|stories|days|messages|chats|likes|saves|songs|searches|times|reels|months|followers|accounts|comments|photos|group chats|weeks)\b/;
const ZERO_BRAG = /(^|[^\d,.])0 (posts|stories|messages|likes|saves|songs|reels|followers|comments|chats|days)\b/;

export function runChecks(D) {
  const t = D.totals, out = [];
  const check = (name, ok, detail) => out.push({ name, ok: !!ok, detail });

  check('likes = reels liked + posts liked', t.likes === t.reelsLiked + t.postsLiked, `${t.likes} vs ${t.reelsLiked}+${t.postsLiked}`);
  check('messages = sent + received', t.dmTotal === t.dmSent + t.dmReceived);
  check('daily messages add up to the total', sum(D.dmDaily) === t.dmTotal, `${sum(D.dmDaily)} vs ${t.dmTotal}`);
  check('story months add up to stories', sum(D.storyMonths) === t.stories, `${sum(D.storyMonths)} vs ${t.stories}`);
  check('monthly likes add up', sum(D.monthly.map((m) => m.likes)) === t.likes, `${sum(D.monthly.map((m) => m.likes))} vs ${t.likes}`);
  check('monthly messages add up', sum(D.monthly.map((m) => m.dms)) === t.dmTotal, `${sum(D.monthly.map((m) => m.dms))} vs ${t.dmTotal}`);
  check('hourly adds up to all events', sum(D.hourly.map((h) => h.all)) === D.allEvents);
  check('one calendar entry per day', D.dmDaily.length === D.days, `${D.dmDaily.length} vs ${D.days}`);
  check('active days within the year', t.activeDays <= D.days);
  check('posts listed = posts counted', D.posts.length === t.posts, `${D.posts.length} vs ${t.posts}`);
  check('chat count covers chats listed', t.threads >= D.threads.length);
  if (D.threads.length) {
    check('top chat is the biggest', D.threads.every((x) => x.total <= D.top.total));
    check('each chat: sent + received = total', D.threads.every((x) => x.sent + x.received === x.total));
    check('top chat share at most 100%', D.topShare <= 1, D.topShare);
  }
  if (D.starts) check('conversations you started within all started', D.starts.mine <= D.starts.all && D.starts.all <= t.dmTotal, `${D.starts.mine}/${D.starts.all}`);
  if (D.streak) check('longest streak within the year', D.streak.days >= 1 && D.streak.days <= D.days, D.streak.days);
  if (D.unfollowMonths) check('unfollow months add up', sum(D.unfollowMonths) === (t.unfollowed || 0), `${sum(D.unfollowMonths)} vs ${t.unfollowed}`);
  if (D.replyChat) check('reply chat is one-to-one with real medians', !D.replyChat.group && D.replyChat.replyMe >= 0 && D.replyChat.replyThem >= 0 && D.replyChat.replyMe <= 6 * 36e5);
  check('reels sent within messages sent', t.reelsSent <= t.dmSent);
  check('night share is a fraction', D.nightShare >= 0 && D.nightShare <= 1);
  check('peak hour is the busiest hour', !D.allEvents || D.hourly.every((h) => h.all <= D.hourly[D.peakHour].all));
  check('busiest message day matches the calendar', !D.busiestDmDay || D.busiestDmDay.n === Math.max(...D.dmDaily));
  check('new followers within followers', !D.profile.followers || D.profile.newFollowers <= D.profile.followers);
  check('songs counted >= songs listed', (t.musicSaved ?? D.music.length) >= D.music.length);
  check('a type was chosen', !!D.archetype?.name && !/undefined/.test(D.archetype.name), D.archetype?.name);

  let story;
  try { story = storyFor(D); } catch (e) { check('story builds', false, e.message); return out; }
  check('story has a cover, a type and a poster', ['cover', 'type', 'summary'].every((id) => story.some((s) => s.id === id)));
  for (const s of story) {
    let html;
    try { html = s.html(D); } catch (e) { check(`${s.id}: renders`, false, e.message); continue; }
    const text = strip(html);
    const bad = text.match(/.{0,25}(NaN|undefined|Infinity|\[object|null\b).{0,25}/);
    check(`${s.id}: no NaN/undefined/null`, !bad, bad?.[0]);
    const pl = text.match(new RegExp(`.{0,20}${PLURAL.source}.{0,10}`));
    check(`${s.id}: singular/plural`, !pl, pl?.[0]);
    const zb = text.match(new RegExp(`.{0,20}${ZERO_BRAG.source}.{0,10}`));
    check(`${s.id}: never brags about zero`, !zb, zb?.[0]);
    const pc = [...text.matchAll(/(\d+)%/g)].map((m) => +m[1]).filter((n) => n > 100);
    check(`${s.id}: percentages at most 100`, !pc.length, pc.join(','));
    check(`${s.id}: no empty handle`, !/@(\s|$|<)/.test(text), text.match(/.{0,20}@(\s|$).{0,10}/)?.[0]);
    if (s.id === 'posts') {
      const shown = (html.match(/class="post"/g) || []).length;
      check('posts: shows every post or says which', shown === t.posts || /newest/i.test(text), `says ${t.posts}, shows ${shown}`);
    }
    if (s.id === 'music') {
      const shown = (html.match(/<li>/g) || []).length;
      check('music: count honest', shown === (t.musicSaved ?? shown) || /newest \d/i.test(text), `${t.musicSaved} vs ${shown}`);
    }
    if (s.id === 'searches') {
      const shown = (html.match(/<li>/g) || []).length + 1;
      check('searches: count honest', shown === (t.searches ?? shown) || /of [\d,]+ searches/.test(text), `${t.searches} vs ${shown}`);
    }
  }
  return out;
}
