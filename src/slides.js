// Every slide: { id, ch (chapter), theme, dur (s), flush?, html(D) -> string }
// Copy is derived from the data; nothing below is hard-coded about the person.
// Markup hooks read by main.js:
//   data-count   rolling odometer figure        data-a      staggered entrance
//   .reveal>span masked line reveal            data-stretch width-axis squeeze on entrance
//   data-fit     shrink to fit its column       data-chart  drawn graphic   data-scene  scripted moment
//   data-grow / data-rise  bar growth           data-pop    springy pop     data-slam   rubber stamp
//   data-wipe    panel wipes up from below

export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const fmt = (n) => Math.round(n).toLocaleString('en-US');
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const hourLabel = (h) => (h === 0 ? '12 AM' : h < 12 ? `${h} AM` : h === 12 ? '12 PM' : `${h - 12} PM`);
const isoDay = (s) => { const [, m, d] = s.split('-').map(Number); return `${MONTHS_LONG[m - 1]} ${d}`; };
const count = (n) => `<span data-count="${Math.round(n)}">${fmt(n)}</span>`;
const reveal = (text, cls = '', attrs = '') => `<span class="reveal"><span class="${cls}"${attrs}>${text}</span></span>`;
const stretch = (text, cls = '') => reveal(text, cls, ' data-stretch');
const pct = (x) => `${Math.round(x * 100)}%`;

export function derive(raw) {
  const D = structuredClone(raw);
  const t = D.totals;
  const m = /(\d{4})-(\d{2})-(\d{2})/.exec(D.generatedFrom || '');
  const end = m ? new Date(+m[1], +m[2] - 1, +m[3]) : new Date();
  D.days = Math.max(1, Math.round((end - new Date(end.getFullYear(), 0, 1)) / 864e5));
  D.partialLast = end.getDate() < 28 && D.monthly.length === end.getMonth() + 1;
  D.likesPerDay = t.likes / D.days;
  D.dmPerDay = t.dmTotal / D.days;
  D.replyRatio = t.dmReceived / Math.max(1, t.dmSent);
  D.top = D.threads[0];
  D.topShare = D.top ? D.top.total / t.dmTotal : 0;
  const bal = (x) => Math.min(x.sent, x.received) / Math.max(1, Math.max(x.sent, x.received));
  D.topIsMostEven = D.top && D.threads.every((x) => bal(x) <= bal(D.top));
  D.reelThread = [...D.threads].sort((a, b) => b.reels - a.reels)[0];
  D.peakMonth = D.monthly.reduce((a, b) => (b.all > a.all ? b : a));
  const sm = D.storyMonths.indexOf(Math.max(...D.storyMonths));
  D.storyPeak = { month: MONTHS_LONG[sm], n: D.storyMonths[sm] };
  D.camRatio = (D.camera.back || 0) / Math.max(1, D.camera.front || 0);
  D.searchesClean = D.searches.filter((s) => !/\d|\.\.|_/.test(s));
  D.adClean = D.adCategories.filter((c) => !/Facebook access|device users/i.test(c));
  D.reelsTraded = t.reelsSent + t.reelsReceived;
  D.silentDays = (D.dmDaily || []).filter((n) => n === 0).length;
  D.reelShare = t.reelsLiked / Math.max(1, t.likes);
  // first message: "Jan 01, 00:30"
  const fm = /^(\w{3}) (\d{2}), (\d{2}:\d{2})$/.exec(D.firstMessage?.date || '');
  D.first = fm
    ? { time: fm[3], label: `${MONTHS_LONG[MONTHS.indexOf(fm[1])]} ${+fm[2]}`, weekday: new Date(D.year, MONTHS.indexOf(fm[1]), +fm[2]).toLocaleDateString('en-US', { weekday: 'long' }), text: D.firstMessage.text }
    : null;
  const posted = t.posts + t.stories;
  D.archetype =
    t.dmTotal > posted * 50 && D.groups >= 5
      ? { name: 'The Group Chat Heartbeat', line: `You barely post. You never stop talking. ${D.groups} group chats would go quiet without you.` }
      : D.nightShare > 0.3
        ? { name: 'The Night Shift', line: 'The feed is yours after dark.' }
        : t.saved > t.likes * 0.1
          ? { name: 'The Archivist', line: 'You save things for a future version of you.' }
          : { name: 'The Quiet Observer', line: 'You see everything and say just enough.' };
  return D;
}

const ghostBubbles = () => {
  let s = 11;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: 18 }, () => `<i class="${r() > 0.45 ? 'r' : 'l'}" style="width:${28 + Math.round(r() * 46)}%;height:${2.4 + Math.round(r() * 2) * 1.6}em"></i>`).join('');
};

export const slides = [
  // ---------------- Prologue ----------------
  {
    id: 'cover', ch: 'Afterscroll', theme: 't-tomato', dur: 6.5,
    html: (D) => `
      <div class="cover-wall" aria-hidden="true">${[0, 1, 2].map((c) => `<div class="cover-col">${[...D.storyMedia, ...D.storyMedia].filter((_, i) => i % 3 === c).map((s) => `<img src="${esc(s.src)}" alt="">`).join('')}</div>`).join('')}</div>
      <div class="cover-veil"></div>
      <div class="grow"></div>
      <div class="cover-body">
        <div class="who" data-a><img class="avatar" src="${esc(D.profile.avatar)}" alt="">@${esc(D.profile.username)}</div>
        <h1>${stretch('Afterscroll', 'cover-title')}<span class="reveal"><span class="cover-year">’${count(D.year % 100)}</span></span></h1>
        <p class="p" data-a>What ${D.days} days of Instagram left behind, rebuilt from your own data.</p>
        <span class="cta" data-a>Tap to begin <i>&rarr;</i></span>
      </div>`,
  },
  {
    id: 'first', ch: 'Afterscroll', theme: 't-night', dur: 7,
    html: (D) => `
      <h2 class="h">${reveal('Your year began')}${reveal(`at <span class="ac">${esc(D.first?.time || 'midnight')}</span>.`)}</h2>
      <div class="chat grow" data-scene="chat">
        <div class="ghosts" aria-hidden="true"><div>${ghostBubbles()}${ghostBubbles()}</div></div>
        <div class="thread">
          <span class="ts">${esc(D.first?.weekday)}, ${esc(D.first?.label)}, ${esc(D.first?.time)}</span>
          <div class="stack">
            <div class="bubble typing" aria-hidden="true"><i></i><i></i><i></i></div>
            <div class="bubble me">${esc(D.first?.text || '…')}</div>
          </div>
          <span class="seen">Sent</span>
        </div>
      </div>
      <p class="p" data-a>The first message you sent in ${D.year}. <span class="mark">${fmt(D.totals.dmSent - 1)}</span> more followed.</p>`,
  },

  // ---------------- The scroll ----------------
  {
    id: 'likes', ch: 'The scroll', theme: 't-cobalt', dur: 8,
    html: (D) => `
      <h2 class="h">${reveal('You double-tapped')}</h2>
      <div class="num">${count(D.totals.likes)}</div>
      <p class="p" data-a>times. Every dot below is one of them: about <b>${Math.round(D.likesPerDay)} a day</b>, and ${pct(D.reelShare)} were reels.</p>
      <div class="grow"><canvas class="fill" data-chart="dots"></canvas></div>
      <div class="legend" data-a><span style="--c:var(--ac)">${fmt(D.totals.reelsLiked)} reels</span><span style="--c:var(--fg)">${fmt(D.totals.postsLiked)} posts</span></div>`,
  },
  {
    id: 'clock', ch: 'The scroll', theme: 't-night', dur: 8,
    html: (D) => `
      <h2 class="h">${reveal("Your phone's")}${reveal('favourite hour')}</h2>
      <div class="num mid ac" data-a>${hourLabel(D.peakHour)}</div>
      <div class="grow"><svg class="fill" data-chart="clock" role="img" aria-label="Activity by hour of day, peaking at ${hourLabel(D.peakHour)}"></svg></div>
      <p class="p" data-a><b>${pct(D.nightShare)}</b> of everything you did happened between 10 PM and 4 AM. ${hourLabel(D.quietHour)} was the only hour you really let go.</p>`,
  },
  {
    id: 'year', ch: 'The scroll', theme: 't-yolk', dur: 8,
    html: (D) => `
      <h2 class="h">${reveal(`${esc(MONTHS_LONG[MONTHS.indexOf(D.peakMonth.m)])} was`)}${reveal('your loudest month.')}</h2>
      <div class="grow"><svg class="fill" data-chart="ridge" role="img" aria-label="Likes, messages, saves and stories by month"></svg></div>
      <p class="p" data-a>Busiest single day: <span class="mark">${isoDay(D.busiestDay.date)}</span>. ${fmt(D.busiestDay.n)} likes, messages, saves and stories in 24 hours.</p>`,
  },
  {
    id: 'creators', ch: 'The scroll', theme: 't-paper', dur: 8,
    html: (D) => {
      const [first, ...rest] = D.creators.liked.slice(0, 6);
      const max = rest[0]?.count || 1;
      const loyal = D.creators.loyal;
      return `
      <h2 class="h wide" data-fit>${stretch(`@${esc(first.handle)}`)}</h2>
      <p class="p" data-a>had your double tap <b>${fmt(first.count)} times</b>, more than any other account.</p>
      <div class="grow"></div>
      <ol class="rank" data-a>${rest.map((r, i) => `<li><span class="n">${i + 2}</span><span class="lbl">@${esc(r.handle)}</span><span class="v">${fmt(r.count)}</span><span class="bar"><b data-grow style="width:${(r.count / max) * 100}%"></b></span></li>`).join('')}</ol>
      <div class="grow"></div>
      <p class="p" data-a>${fmt(D.creators.distinctLiked)} different accounts got at least one like.${loyal ? ` The most loyal: <span class="mark">@${esc(loyal.handle)}</span>, liked ${loyal.months === 12 ? 'every single month' : `in ${loyal.months} separate months`}.` : ''}</p>`;
    },
  },
  {
    id: 'tags', ch: 'The scroll', theme: 't-cobalt', dur: 9, flush: true,
    html: (D) => {
      const generic = /^(fy+p+|explore|viral|trend|reel|insta|foryou)/;
      const feed = D.tags.feed.slice(0, 7);
      const feedSet = new Set(feed.map((t) => t.tag));
      const saved = D.tags.saved.filter((t) => !feedSet.has(t.tag) && !generic.test(t.tag)).slice(0, 6);
      return `
      <div class="half">
        <p class="k" data-a>What you scrolled past</p>
        <div class="mega" data-fit>${stretch(`#${esc(feed[0].tag)}`)}</div>
        <p class="tagrow" data-a>${feed.slice(1).map((t) => `#${esc(t.tag)}`).join(' ')}</p>
      </div>
      <div class="half t-yolk" data-wipe>
        <p class="k">What you saved for later</p>
        <div class="mega" data-fit>${stretch(`#${esc(saved[0]?.tag || '')}`)}</div>
        <p class="tagrow">${saved.slice(1).map((t) => `#${esc(t.tag)}`).join(' ')}</p>
        <p class="p">${fmt(D.totals.saved)} saves, and they tell a different story than the feed.${D.searchesClean.length ? ` Your search bar agrees: ${D.searchesClean.slice(0, 3).map((s) => `<span class="mark">${esc(s)}</span>`).join(' ')}` : ''}</p>
      </div>`;
    },
  },
  {
    id: 'audience', ch: 'The scroll', theme: 't-mint', dur: 8,
    html: (D) => {
      const w = D.windows.storyViews?.days || 30;
      const est = Math.round(((D.totals.storyViews / w) * D.days) / 1000) * 1000;
      return `
      <h2 class="h">${reveal('You watched')}</h2>
      <div class="num">${count(D.totals.storyViews)}</div>
      <p class="p" data-a>stories in just the last ${w} days. Instagram only keeps about a month of this, so your full year was likely nearer <span class="mark">${fmt(est)}</span>.</p>
      <div class="grow"><canvas class="fill" data-chart="rings"></canvas><span class="note">each ring = 25 stories</span></div>
      <div class="stats sm" data-a>
        <div class="stat"><strong>${count(D.totals.storyLikes)}</strong><span>stories liked</span></div>
        <div class="stat"><strong>${count(D.totals.polls)}</strong><span>polls answered</span></div>
        <div class="stat"><strong>${count(D.totals.comments)}</strong><span>comments, mostly ${esc(D.emoji.comments[0]?.e || '')}</span></div>
      </div>`;
    },
  },

  // ---------------- The inbox ----------------
  {
    id: 'inbox', ch: 'The inbox', theme: 't-tomato', dur: 9,
    html: (D) => `
      <div class="num">${count(D.totals.dmTotal)}</div>
      <p class="p" data-a>messages across <b>${fmt(D.totals.threads)} chats</b>.${D.silentDays === 0 ? ` Not a single silent day: <span class="mark">${D.days} out of ${D.days}</span>.` : ` Only ${D.silentDays} silent days all year.`}</p>
      <div class="grow"><svg class="fill" data-chart="calendar" role="img" aria-label="Messages per day across the year"></svg></div>
      <div class="split" data-a>
        <div class="a" style="flex:${D.totals.dmSent}" data-grow><small>You sent</small><strong>${fmt(D.totals.dmSent)}</strong></div>
        <div class="b" style="flex:${D.totals.dmReceived}" data-grow><small>You got</small><strong>${fmt(D.totals.dmReceived)}</strong></div>
      </div>
      <p class="p" data-a>For every message you sent, ${D.replyRatio.toFixed(1)} came back. Loudest day: ${isoDay(D.busiestDmDay.date)}, with ${fmt(D.busiestDmDay.n)}.</p>`,
  },
  {
    id: 'person', ch: 'The inbox', theme: 't-blush', dur: 9,
    html: (D) => {
      const rest = D.threads.slice(1, 5);
      const max = rest[0]?.total || 1;
      return `
      <p class="k" data-a>Your number one conversation</p>
      <div class="person" data-fit>${stretch(esc(D.top?.name.trim()))}</div>
      <p class="p" data-a><b>${fmt(D.top.total)}</b> messages. <span class="mark">${pct(D.topShare)}</span> of your whole inbox lived in this one chat.${D.topIsMostEven ? ' It was also your most even conversation: nobody carried it.' : ''}</p>
      <div class="grow"></div>
      <div class="split slim" data-a>
        <div class="a" style="flex:${D.top.sent}" data-grow><small>You</small><strong>${fmt(D.top.sent)}</strong></div>
        <div class="b" style="flex:${D.top.received}" data-grow><small>Them</small><strong>${fmt(D.top.received)}</strong></div>
      </div>
      <div class="grow"></div>
      <ol class="rank" data-a>${rest.map((r, i) => `<li><span class="n">${i + 2}</span><span class="lbl">${esc(r.name)}${r.group ? ' <em>group</em>' : ''}</span><span class="v">${fmt(r.total)}</span><span class="bar"><b data-grow style="width:${(r.total / max) * 100}%"></b></span></li>`).join('')}</ol>`;
    },
  },
  {
    id: 'language', ch: 'The inbox', theme: 't-yolk', dur: 9,
    html: (D) => {
      const e = D.emoji.dm[0];
      const words = D.words.slice(0, 5);
      return `
      <div class="lang-top"><div class="emo" data-pop>${esc(e.e)}</div><div><div class="num mid">${count(e.count)}</div><p class="p">times you sent it.</p></div></div>
      <div class="grow"><canvas class="fill" data-chart="rain"></canvas><span class="note">each one falling = 20 sent</span></div>
      <p class="p" data-a>Plus <b>${fmt(D.emoji.reactions[0]?.count)}</b> ${esc(D.emoji.reactions[0]?.e)} reactions. And the word you typed more than any other:</p>
      <h2 class="h wide" data-fit>${stretch(`“${esc(words[0].w)}”`)}</h2>
      <div class="chips" data-a><span class="chip hot">${esc(words[0].w)}<b>${fmt(words[0].count)}</b></span>${words.slice(1).map((w) => `<span class="chip">${esc(w.w)}<b>${fmt(w.count)}</b></span>`).join('')}</div>`;
    },
  },
  {
    id: 'reels', ch: 'The inbox', theme: 't-forest', dur: 8,
    html: (D) => `
      <h2 class="h">${reveal('Your love language')}${reveal('is a reel.')}</h2>
      <div class="num mid">${count(D.reelsTraded)}</div>
      <p class="p" data-a>reels traded in your DMs. <b>${fmt(D.totals.reelsReceived)}</b> came in, <b>${fmt(D.totals.reelsSent)}</b> went out.</p>
      <div class="grow"><svg class="fill" data-chart="reels" role="img" aria-label="Reels received versus sent"></svg></div>
      <p class="p" data-a>The reel factory: <span class="mark">${esc(D.reelThread.name)}</span>, with ${fmt(D.reelThread.reels)} shared.</p>`,
  },

  // ---------------- The camera ----------------
  {
    id: 'stories', ch: 'The camera', theme: 't-tomato', dur: 9,
    html: (D) => {
      const max = Math.max(...D.storyMonths);
      const imgs = [...D.storyMedia, ...D.storyMedia];
      return `
      <div class="num">${count(D.totals.stories)}</div>
      <p class="p" data-a>stories posted. ${esc(D.storyPeak.month)} was your loudest, with ${D.storyPeak.n}.</p>
      <div class="strip-wrap" data-a><div class="strip">${imgs.map((s) => `<img src="${esc(s.src)}" alt="Story from ${esc(s.date)}">`).join('')}</div></div>
      <div class="minibars" data-a>${D.storyMonths.map((n, i) => `<div class="${n === max ? 'pk' : ''}" data-rise style="height:${Math.max(4, (n / max) * 100)}%"><span>${MONTHS[i][0]}</span></div>`).join('')}</div>
      <div class="grow"></div>
      ${D.camRatio >= 1.5 ? `<p class="p" data-a>Where your phone logged the camera, it faced the world <span class="mark">${Math.round(D.camRatio)}× more</span> than it faced you.</p>` : ''}`;
    },
  },
  {
    id: 'posts', ch: 'The camera', theme: 't-night', dur: 7,
    html: (D) => `
      <h2 class="h tall">${reveal(`Just ${D.totals.posts} post${D.totals.posts === 1 ? '' : 's'}.`)}</h2>
      <div class="posts grow" data-a>${D.posts.slice(0, 2).map((p) => `<figure class="post"><div class="pic">${p.images.slice(0, 2).map((s) => `<img src="${esc(s)}" alt="">`).join('')}</div><small>${esc(p.date)}${p.count > 1 ? `, ${p.count} photos` : ''}</small><p>${esc(p.caption)}</p></figure>`).join('')}</div>
      <p class="p" data-a>You post rarely, and you post on purpose. ${fmt(D.profile.followers)} followers saw both.</p>`,
  },
  {
    id: 'music', ch: 'The camera', theme: 't-forest', dur: 8,
    html: (D) => `
      <h2 class="h">${reveal('The songs')}${reveal('you saved')}</h2>
      <div class="grow"></div>
      <ol class="tracks" data-a>${D.music.slice(0, 5).map((m, k) => `<li><span class="disc" style="animation-delay:${-k * 0.4}s"></span><div><b>${esc(m.title.replace(/\s*\(From.*\)$/, ''))}</b><span>${esc(m.artist)}</span></div></li>`).join('')}</ol>
      <div class="grow"></div>
      <p class="p" data-a>${D.music.length} saved this year, newest first.</p>`,
  },

  // ---------------- The mirror ----------------
  {
    id: 'algorithm', ch: 'The mirror', theme: 't-paper', dur: 10,
    html: (D) => `
      <h2 class="h">${reveal("Instagram's")}${reveal('file on you')}</h2>
      <div class="dossier grow" data-a>
        <div class="dossier-head"><span>Ad profile</span><span>@${esc(D.profile.username)}</span></div>
        <div class="labels" data-trim>${D.adClean.map((c) => `<span class="label">${esc(c)}</span>`).join('')}</div>
        <small>Built from your activity, ${D.places.length} places of interest, and ${fmt(D.totals.adsSeen)} ads in your last ${D.windows.adsSeen?.days || 10} days alone.</small>
        <div class="stamp-big" data-slam>Incomplete</div>
      </div>
      <p class="p" data-a>What it missed: a chat holding <span class="mark">${pct(D.topShare)}</span> of your messages, <span class="mark">${fmt(D.emoji.dm[0].count)} ${esc(D.emoji.dm[0].e)}</span>, and a favourite word no ad can target: <span class="mark">${esc(D.words[0].w)}</span>.</p>`,
  },
  {
    id: 'type', ch: 'The mirror', theme: 't-cobalt', dur: 9,
    html: (D) => `
      <p class="k" data-a>So, what kind of Instagram person were you?</p>
      <div class="type-card" data-a>
        <div class="badge" data-pop aria-hidden="true"></div>
        <h2 class="h">${D.archetype.name.split(' ').map((w) => stretch(esc(w))).join('')}</h2>
        <p class="p">${esc(D.archetype.line)}</p>
        <div class="stats">
          <div class="stat"><strong>${count(D.totals.posts + D.totals.stories)}</strong><span>things posted</span></div>
          <div class="stat"><strong>${count(D.totals.dmTotal)}</strong><span>messages</span></div>
        </div>
      </div>`,
  },
  {
    id: 'summary', ch: 'The mirror', theme: 't-night', dur: 0,
    html: (D) => `
      <div class="poster" id="poster" data-a>
        <div class="pt"><h2 class="h">Afterscroll<br><em>’${D.year % 100}</em></h2><img class="avatar" src="${esc(D.profile.avatar)}" alt=""></div>
        <div class="grid">
          <div><small>Liked</small><b>${fmt(D.totals.likes)}</b></div>
          <div><small>Messages</small><b>${fmt(D.totals.dmTotal)}</b></div>
          <div><small>Stories posted</small><b>${fmt(D.totals.stories)}</b></div>
          <div><small>Saved for later</small><b>${fmt(D.totals.saved)}</b></div>
          <div><small>Peak hour</small><b>${hourLabel(D.peakHour)}</b></div>
          <div><small>Emoji</small><b>${esc(D.emoji.dm[0]?.e)} ×${fmt(D.emoji.dm[0]?.count)}</b></div>
          <div><small>Top creator</small><b>@${esc(D.creators.liked[0].handle)}</b></div>
          <div><small>Most-typed word</small><b>${esc(D.words[0].w)}</b></div>
        </div>
        <div><small class="lbl">Type</small><div class="h type-name">${esc(D.archetype.name)}</div></div>
        <div class="foot"><span>@${esc(D.profile.username)}</span><span>${D.silentDays === 0 ? 'Not one silent day' : `${D.days} days`}</span></div>
        <div class="ribbon" aria-hidden="true"><i style="background:var(--tomato)"></i><i style="background:var(--cobalt)"></i><i style="background:var(--yolk)"></i><i style="background:var(--forest)"></i><i style="background:var(--blush)"></i></div>
      </div>
      <div class="actions" data-a><button class="btn" id="save">Save image</button><button class="btn ghost" id="again">Watch again</button></div>`,
  },
];
