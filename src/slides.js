// Every slide: { id, theme, dur (s), html(D) -> string, draw?(root, D) }
// Copy is derived from the data; nothing below is hard-coded about the person.

export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const fmt = (n) => Math.round(n).toLocaleString('en-US');
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const hourLabel = (h) => (h === 0 ? '12 AM' : h < 12 ? `${h} AM` : h === 12 ? '12 PM' : `${h - 12} PM`);
const isoDay = (s) => { const [, m, d] = s.split('-').map(Number); return `${MONTHS[m - 1]} ${d}`; };
const count = (n, extra = '') => `<span data-count="${Math.round(n)}"${extra}>${fmt(n)}</span>`;
const reveal = (text) => `<span class="reveal"><span>${text}</span></span>`;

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

export const slides = [
  {
    id: 'cover', theme: 't-tomato', dur: 6,
    html: (D) => `
      <div class="cover-wall" aria-hidden="true">${[0, 1, 2].map((c) => `<div class="cover-col">${[...D.storyMedia, ...D.storyMedia].filter((_, i) => i % 3 === c).map((s) => `<img src="${esc(s.src)}" alt="" loading="eager">`).join('')}</div>`).join('')}</div>
      <div class="cover-veil"></div>
      <div class="grow"></div>
      <div style="position:relative;display:grid;gap:3cqh">
        <div class="who" data-a><img class="avatar" src="${esc(D.profile.avatar)}" alt="">@${esc(D.profile.username)}</div>
        <div>${reveal('<span class="cover-title">Afterscroll</span>')}${reveal(`<span class="cover-year">’${String(D.year).slice(2)}</span>`)}</div>
        <p class="p" data-a>What ${D.days} days of Instagram left behind. Rebuilt from your own data export.</p>
        <span class="cta" data-a>Tap to begin <i>&rarr;</i></span>
      </div>`,
  },
  {
    id: 'first', theme: 't-night', dur: 6,
    html: (D) => `
      <p class="k" data-a>${esc(D.year)} began at ${esc(D.firstMessage?.date.split(', ')[1] || 'midnight')}</p>
      <div class="grow" style="display:grid;align-content:center;gap:4cqh">
        <span class="stamp" data-a>${esc(D.firstMessage?.date || '')}</span>
        <p class="quote">${reveal(`<q>${esc(D.firstMessage?.text || '…')}</q>`)}</p>
      </div>
      <p class="p" data-a>The first thing you sent this year. Then you sent <span class="mark">${fmt(D.totals.dmSent - 1)} more</span>.</p>`,
  },
  {
    id: 'likes', theme: 't-cobalt', dur: 8,
    html: (D) => `
      <p class="k" data-a>Double taps</p>
      <div class="num" data-a>${count(D.totals.likes)}</div>
      <p class="p" data-a>Every dot below is one thing you liked. About <b>${Math.round(D.likesPerDay)} a day</b>, and most of them were reels.</p>
      <div class="grow"><canvas class="fill" data-chart="dots"></canvas></div>
      <div class="legend" data-a><span style="--c:var(--ac)">${fmt(D.totals.reelsLiked)} reels</span><span style="--c:var(--fg)">${fmt(D.totals.postsLiked)} posts</span></div>`,
  },
  {
    id: 'clock', theme: 't-night', dur: 8,
    html: (D) => `
      <p class="k" data-a>Your phone's favourite hour</p>
      <div class="num mid ac" data-a>${hourLabel(D.peakHour)}</div>
      <div class="grow"><svg class="fill" data-chart="clock" role="img" aria-label="Activity by hour of day"></svg></div>
      <p class="p" data-a><b>${Math.round(D.nightShare * 100)}%</b> of everything you did happened between 10 PM and 4 AM. ${hourLabel(D.quietHour)} was the only hour you really let go.</p>`,
  },
  {
    id: 'year', theme: 't-yolk', dur: 8,
    html: (D) => `
      <p class="k" data-a>Your year, as one ridge</p>
      <h2 class="h">${reveal(`${esc(MONTHS_LONG[MONTHS.indexOf(D.peakMonth.m)])} was`)}${reveal('your loudest month')}</h2>
      <div class="grow"><svg class="fill" data-chart="ridge" role="img" aria-label="Activity by month"></svg></div>
      <p class="p" data-a>Busiest single day: <span class="mark">${isoDay(D.busiestDay.date)}</span>, with ${fmt(D.busiestDay.n)} likes, messages, views and saves in 24 hours.</p>`,
  },
  {
    id: 'inbox', theme: 't-tomato', dur: 8,
    html: (D) => `
      <p class="k" data-a>Messages, sent and received</p>
      <div class="num" data-a>${count(D.totals.dmTotal)}</div>
      <p class="p" data-a>Across ${fmt(D.totals.threads)} chats. That's about ${Math.round(D.dmPerDay)} messages every day.</p>
      <div class="grow"></div>
      <div class="split" data-a>
        <div class="a" style="flex:${D.totals.dmSent}" data-grow><small>You sent</small><strong>${fmt(D.totals.dmSent)}</strong></div>
        <div class="b" style="flex:${D.totals.dmReceived}" data-grow><small>You got</small><strong>${fmt(D.totals.dmReceived)}</strong></div>
      </div>
      <p class="p" data-a>For every message you sent, <b>${D.replyRatio.toFixed(1)}</b> came back. People want you in the room.</p>`,
  },
  {
    id: 'person', theme: 't-blush', dur: 9,
    html: (D) => {
      const rest = D.threads.slice(1, 5);
      const max = rest[0]?.total || 1;
      return `
      <p class="k" data-a>Your number one conversation</p>
      <div class="person">${reveal(esc(D.top?.name.trim()))}</div>
      <p class="p" data-a><b>${fmt(D.top.total)}</b> messages. <span class="mark">${Math.round(D.topShare * 100)}%</span> of your whole inbox lived in this one chat.${D.topIsMostEven ? ' It was also your most even conversation: nobody carried it.' : ''}</p>
      <div class="grow"></div>
      <div class="split" style="height:11cqh" data-a>
        <div class="a" style="flex:${D.top.sent}" data-grow><small>You</small><strong>${fmt(D.top.sent)}</strong></div>
        <div class="b" style="flex:${D.top.received}" data-grow><small>Them</small><strong>${fmt(D.top.received)}</strong></div>
      </div>
      <div class="grow"></div>
      <p class="k" data-a>Then came</p>
      <ol class="rank" data-a>${rest.map((r, i) => `<li><span class="n">${i + 2}</span><span class="lbl">${esc(r.name)}${r.group ? ' 👥' : ''}</span><span class="v">${fmt(r.total)}</span><span class="bar"><b data-grow style="width:${(r.total / max) * 100}%"></b></span></li>`).join('')}</ol>`;
    },
  },
  {
    id: 'language', theme: 't-yolk', dur: 8,
    html: (D) => {
      const e = D.emoji.dm[0];
      const words = D.words.slice(0, 6);
      return `
      <p class="k" data-a>Your keyboard's favourite</p>
      <div class="row" style="align-items:center"><div class="emo" data-a data-pop>${esc(e.e)}</div><div><div class="num mid">${count(e.count)}</div><p class="k">times sent</p></div></div>
      <p class="p" data-a>You also reacted ${esc(D.emoji.reactions[0]?.e)} to <b>${fmt(D.emoji.reactions[0]?.count)}</b> messages. Your group chats are, at minimum, very funny.</p>
      <div class="grow"></div>
      <p class="k" data-a>Your most-typed word</p>
      <h2 class="h wide">${reveal(`“${esc(words[0].w)}”`)}</h2>
      <div class="chips" data-a><span class="chip hot">${esc(words[0].w)}<b>${fmt(words[0].count)}</b></span>${words.slice(1).map((w) => `<span class="chip">${esc(w.w)}<b>${fmt(w.count)}</b></span>`).join('')}</div>`;
    },
  },
  {
    id: 'reels', theme: 't-forest', dur: 8,
    html: (D) => `
      <p class="k" data-a>Your love language is a reel</p>
      <div class="num" data-a>${count(D.reelsTraded)}</div>
      <p class="p" data-a>reels passed back and forth in your DMs. Friends sent you <b>${fmt(D.totals.reelsReceived)}</b>; you sent <b>${fmt(D.totals.reelsSent)}</b>.</p>
      <div class="grow"><svg class="fill" data-chart="reels" role="img" aria-label="Reels received versus sent"></svg></div>
      <p class="p" data-a>The reel factory: <span class="mark">${esc(D.reelThread.name)}</span>, with ${fmt(D.reelThread.reels)} reels shared.</p>`,
  },
  {
    id: 'creators', theme: 't-paper', dur: 8,
    html: (D) => {
      const list = D.creators.liked.slice(0, 6);
      const max = list[0].count;
      const loyal = D.creators.loyal;
      return `
      <p class="k" data-a>The accounts that had your attention</p>
      <h2 class="h">${reveal(`@${esc(list[0].handle)}`)}</h2>
      <div class="grow"></div>
      <ol class="rank big" data-a>${list.map((r, i) => `<li><span class="n">${i + 1}</span><span class="lbl">@${esc(r.handle)}</span><span class="v">${fmt(r.count)}</span><span class="bar"><b data-grow style="width:${(r.count / max) * 100}%"></b></span></li>`).join('')}</ol>
      <div class="grow"></div>
      <p class="p" data-a>You liked posts from <b>${fmt(D.creators.distinctLiked)}</b> different accounts.${loyal ? ` The most loyal relationship: <span class="mark">@${esc(loyal.handle)}</span>, liked in ${loyal.months} separate months.` : ''}</p>`;
    },
  },
  {
    id: 'tags', theme: 't-cobalt', dur: 9,
    html: (D) => {
      const feed = D.tags.feed.slice(0, 6);
      const feedSet = new Set(feed.map((t) => t.tag));
      const generic = /^(fy+p+|explore|viral|trend|reel|insta|foryou)/;
      const saved = D.tags.saved.filter((t) => !feedSet.has(t.tag) && !generic.test(t.tag)).slice(0, 6);
      return `
      <p class="k" data-a>Your feed said #${esc(feed[0].tag)}. Your saves said something else.</p>
      <div class="tagcols grow" data-a>
        <div class="tagcol"><h4>What you scrolled</h4>${feed.map((t, i) => `<span class="tag${i > 2 ? ' sm' : ''}">#${esc(t.tag)}</span>`).join('')}</div>
        <div class="tagcol hot"><h4>What you kept</h4>${saved.map((t, i) => `<span class="tag${i > 2 ? ' sm' : ''}">#${esc(t.tag)}</span>`).join('')}</div>
      </div>
      <p class="p" data-a><b>${fmt(D.totals.saved)}</b> saves this year, and the ones that don't show up in your feed are the most telling.${D.searchesClean.length ? ` Your search bar agrees: ${D.searchesClean.slice(0, 3).map((s) => `<span class="mark">${esc(s)}</span>`).join(', ')}.` : ''}</p>`;
    },
  },
  {
    id: 'stories', theme: 't-tomato', dur: 9,
    html: (D) => {
      const max = Math.max(...D.storyMonths);
      const imgs = [...D.storyMedia, ...D.storyMedia];
      return `
      <p class="k" data-a>Stories you put out</p>
      <div class="row"><div class="num" data-a>${count(D.totals.stories)}</div></div>
      <div class="strip-wrap" data-a><div class="strip">${imgs.map((s) => `<img src="${esc(s.src)}" alt="Story from ${esc(s.date)}">`).join('')}</div></div>
      <div class="minibars" data-a>${D.storyMonths.map((n, i) => `<div class="${n === max ? 'pk' : ''}" data-rise style="height:${Math.max(4, (n / max) * 100)}%"><span>${MONTHS[i][0]}</span></div>`).join('')}</div>
      <div class="grow"></div>
      <p class="p" data-a>${esc(D.storyPeak.month)} was your loudest, with ${D.storyPeak.n} stories.${D.camRatio >= 1.5 ? ` You pointed the camera at the world <span class="mark">${Math.round(D.camRatio)}× more</span> than at yourself.` : ''}</p>`;
    },
  },
  {
    id: 'posts', theme: 't-night', dur: 7,
    html: (D) => `
      <p class="k" data-a>And on your grid</p>
      <h2 class="h tall">${reveal(`Just ${D.totals.posts} post${D.totals.posts === 1 ? '' : 's'}.`)}</h2>
      <div class="posts grow" data-a>${D.posts.slice(0, 2).map((p) => `<figure class="post"><div class="pic">${p.images.slice(0, 2).map((s) => `<img src="${esc(s)}" alt="">`).join('')}</div><small>${esc(p.date)}${p.count > 1 ? `, ${p.count} photos` : ''}</small><p>${esc(p.caption)}</p></figure>`).join('')}</div>
      <p class="p" data-a>You post rarely, and you post on purpose. ${fmt(D.profile.followers)} people were there for both.</p>`,
  },
  {
    id: 'audience', theme: 't-mint', dur: 8,
    html: (D) => `
      <p class="k" data-a>Front-row seat to everyone else</p>
      <div class="num" data-a>${count(D.totals.storyViews)}</div>
      <p class="p" data-a>stories watched in just the last ${D.windows.storyViews?.days || 30} days. Instagram only keeps about a month of this, so at that pace your full year was closer to <span class="mark">${fmt(Math.round((D.totals.storyViews / (D.windows.storyViews?.days || 30)) * D.days / 1000) * 1000)}</span>.</p>
      <div class="grow"></div>
      <div class="stats" data-a>
        <div class="stat"><strong>${count(D.totals.storyLikes)}</strong><span>stories liked</span></div>
        <div class="stat"><strong>${count(D.totals.likedComments)}</strong><span>comments liked</span></div>
        <div class="stat"><strong>${count(D.totals.polls)}</strong><span>polls voted on</span></div>
        <div class="stat"><strong>${count(D.totals.comments)}</strong><span>comments written, mostly ${esc(D.emoji.comments[0]?.e || '')}</span></div>
      </div>`,
  },
  {
    id: 'music', theme: 't-forest', dur: 8,
    html: (D) => `
      <p class="k" data-a>Saved for later, played on repeat</p>
      <h2 class="h">${reveal('The soundtrack')}${reveal('you kept')}</h2>
      <div class="grow"></div>
      <ol class="tracks" data-a>${D.music.slice(0, 5).map((m) => `<li><span class="disc"></span><div><b>${esc(m.title.replace(/\s*\(From.*\)$/, ''))}</b><span>${esc(m.artist)}</span></div></li>`).join('')}</ol>
      <div class="grow"></div>`,
  },
  {
    id: 'algorithm', theme: 't-yolk', dur: 9,
    html: (D) => `
      <p class="k" data-a>${fmt(D.totals.adsSeen)} ads in your last ${D.windows.adsSeen?.days || 10} days alone. Here's who Instagram's ad system thinks you are</p>
      <div class="labels grow" data-a>${D.adClean.map((c) => `<span class="label">${esc(c)}</span>`).join('')}</div>
      <p class="p" data-a>It also has you down for <b>${D.places.length}</b> places of interest, from ${esc(D.places[0]?.split(',')[0])} to ${esc(D.places.filter((p) => p.includes(','))[D.places.filter((p) => p.includes(',')).length - 1]?.split(',')[0])}. You opened ${fmt(D.totals.linksOpened)} links it showed you.</p>`,
  },
  {
    id: 'type', theme: 't-cobalt', dur: 9,
    html: (D) => `
      <p class="k" data-a>So, what kind of Instagram person were you?</p>
      <div class="type-card" data-a>
        <div class="badge" aria-hidden="true"></div>
        <h2 class="h">${D.archetype.name.split(' ').map((w) => reveal(esc(w))).join('')}</h2>
        <p class="p" style="position:relative">${esc(D.archetype.line)}</p>
        <div class="stats">
          <div class="stat"><strong>${fmt(D.totals.posts + D.totals.stories)}</strong><span>things posted</span></div>
          <div class="stat"><strong>${fmt(D.totals.dmTotal)}</strong><span>messages</span></div>
        </div>
      </div>`,
  },
  {
    id: 'summary', theme: 't-night', dur: 0,
    html: (D) => `
      <div class="poster" id="poster">
        <div class="pt"><h2 class="h">Afterscroll<br><em>’${String(D.year).slice(2)}</em></h2><img class="avatar" src="${esc(D.profile.avatar)}" alt=""></div>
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
        <div><small style="font:600 clamp(11px,3.2cqw,14px) var(--text);color:#141011a0">Type</small><div class="h" style="font-size:clamp(22px,8cqw,42px);font-stretch:75%;font-weight:900;line-height:.92">${esc(D.archetype.name)}</div></div>
        <div class="foot"><span>@${esc(D.profile.username)}</span><span>${fmt(D.days)} days, one year</span></div>
        <div class="ribbon" aria-hidden="true"><i style="background:var(--tomato)"></i><i style="background:var(--cobalt)"></i><i style="background:var(--yolk)"></i><i style="background:var(--forest)"></i><i style="background:var(--blush)"></i></div>
      </div>
      <div class="actions" data-a><button class="btn" id="save">Save image</button><button class="btn ghost" id="again">Watch again</button></div>`,
  },
];
