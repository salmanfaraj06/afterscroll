// A fictional Sri Lankan year, for the promo video only (dev server: ?demo=lk). Never shipped.
// Everyone here is made up; the photos are Unsplash stock (src/dev/lk/CREDITS.txt).
import { demoYear } from '../demo.js';

const pic = (f) => new URL(`./lk/${f}.jpg`, import.meta.url).href;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function lankaYear() {
  const D = demoYear();
  const sum = (xs) => xs.reduce((a, b) => a + b, 0);
  const year = D.year;

  // Avurudu in April, Vesak in May, the December trip: louder months
  const shape = [1, 0.85, 0.95, 1.75, 1.3, 0.9, 0.95, 1.05, 0.9, 1, 1.1, 1.5];
  const days = 365;
  const r = ((s) => () => (s = (s * 16807) % 2147483647) / 2147483647)(7);
  const monthOf = (k) => new Date(Date.UTC(year, 0, 1 + k)).getUTCMonth();
  const dmDaily = Array.from({ length: days }, (_, k) => Math.max(0, Math.round((30 + 34 * shape[monthOf(k)]) * (0.45 + r() * 1.2) - (r() < 0.03 ? 80 : 0))));
  const storyMonths = [6, 4, 5, 21, 11, 5, 6, 8, 5, 7, 9, 17];
  const monthly = shape.map((v, k) => {
    const likes = Math.round(v * 560), dms = sum(dmDaily.filter((_, d) => monthOf(d) === k)), saved = Math.round(v * 38);
    return { m: MONTHS[k], likes, dms, stories: storyMonths[k], saved, all: likes + dms + storyMonths[k] + saved };
  });
  const hourShape = [6.5, 4.8, 2.4, 0.9, 0.2, 0.15, 0.5, 1.6, 2.4, 2.2, 2.4, 2.8, 3.6, 3.2, 2.9, 3.1, 3.6, 4.2, 4.8, 5.6, 6.4, 7.6, 8.8, 8.1];
  const hourly = hourShape.map((v, h) => ({ h, all: Math.round(v * 610 + r() * 90), dms: Math.round(v * 330), likes: Math.round(v * 160) }));
  const allEvents = sum(hourly.map((x) => x.all));
  const likes = sum(monthly.map((m) => m.likes)), dmTotal = sum(dmDaily);
  const sent = Math.round(dmTotal * 0.47), got = dmTotal - sent;
  const peakDay = dmDaily.indexOf(Math.max(...dmDaily));
  const iso = (k) => new Date(Date.UTC(year, 0, 1 + k)).toISOString().slice(0, 10);

  return {
    ...D,
    year, days, tz: 'Asia/Colombo',
    profile: { username: 'kavi.wijeratne', name: 'Kavindu', bio: '', avatar: pic('avatar'), followers: 1284, following: 917, closeFriends: 22, newFollows: 142, newFollowers: 238 },
    totals: {
      ...D.totals,
      likes, reelsLiked: Math.round(likes * 0.82), postsLiked: likes - Math.round(likes * 0.82), saved: sum(monthly.map((m) => m.saved)), storyViews: 3200,
      comments: 64, stories: sum(storyMonths), posts: 5, musicSaved: 4, searches: 6,
      dmSent: sent, dmReceived: got, dmTotal, reelsSent: Math.round(sent * 0.24), reelsReceived: 4120, threads: 88,
      voiceNotes: 410, photosSent: 380, laughs: 3900, lateNightSent: Math.round(sent * 0.27), activeDays: dmDaily.filter(Boolean).length,
    },
    monthly, hourly, allEvents, dmDaily,
    peakHour: 22, quietHour: 5,
    nightShare: [22, 23, 0, 1, 2, 3].reduce((a, h) => a + hourly[h].all, 0) / allEvents,
    busiestDay: { date: iso(peakDay), n: dmDaily[peakDay] + 60 }, busiestDmDay: { date: iso(peakDay), n: dmDaily[peakDay] },
    creators: {
      ...D.creators,
      liked: [['mrbeast', 186], ['leomessi', 142], ['cristiano', 97], ['wanindu49', 74], ['kottu.at.midnight', 61], ['hill.country.frames', 48]].map(([handle, count]) => ({ handle, count })),
      loyal: { handle: 'mrbeast', months: 12, likes: 186 }, distinctLiked: 3120,
    },
    tags: {
      feed: ['srilanka', 'colombo', 'cricket', 'memes', 'ella', 'kottu', 'avurudu'].map((tag, k) => ({ tag, count: 410 - k * 45 })),
      saved: ['travelsrilanka', 'kandy', 'recipes', 'gym', 'mirissa'].map((tag, k) => ({ tag, count: 36 - k * 5 })),
    },
    threads: [
      { name: 'Dilshan', total: 4210, sent: 2050, received: 2160, reels: 980, group: false, months: 12 },
      { name: 'batch 19 🔥', total: 3980, sent: 1310, received: 2670, reels: 1180, group: true, months: 12 },
      { name: 'Nimesh', total: 2140, sent: 1190, received: 950, reels: 640, group: false, months: 12 },
      { name: 'office lunch gang', total: 1620, sent: 420, received: 1200, reels: 260, group: true, months: 10 },
      { name: 'Tharushi', total: 1180, sent: 610, received: 570, reels: 140, group: false, months: 9 },
      { name: 'cricket katha 🏏', total: 860, sent: 300, received: 560, reels: 310, group: true, months: 7 },
    ],
    groups: 9,
    emoji: {
      dm: [['😂', 3420], ['💀', 1610], ['🙏', 690], ['🥲', 540], ['❤️', 410]].map(([e, count]) => ({ e, count })),
      comments: [{ e: '😂', count: 70 }], reactions: [{ e: '😂', count: 1240 }], stories: [], emojiOnlyComments: 90,
    },
    words: [['machan', 486], ['ado', 342], ['hari', 301], ['ane', 214], ['hmm', 188]].map(([w, count]) => ({ w, count })),
    firstMessage: { month: 0, day: 1, time: '00:00', weekday: 'Thursday', text: 'HAPPY NEW YEAR MACHANLA 🎆🎆' },
    camera: { back: 140, front: 38 },
    storyMonths,
    searches: ['messi', 'mr beast', 'wanindu hasaranga', 'yohani', 'cristiano', 'ella train'],
    music: [['Late Night Galle Road', 'The Monsoon Club'], ['Kandy Rain', 'Ayesha & the Tides'], ['Avurudu Remix', 'DJ Kola'], ['Sunrise at Ella', 'Hill Country']].map(([title, artist]) => ({ title, artist })),
    adCategories: ['Cricket', 'Mobile phones', 'Travel in Asia', 'Study abroad', 'Gyms', 'Food delivery', 'Motorbikes', 'Online shopping'],
    places: ['Colombo', 'Kandy', 'Ella'],
    storyMedia: [['story1', 'Jan 18'], ['story5', 'Feb 09'], ['story6', 'Apr 13'], ['story9', 'Apr 14'], ['story3', 'May 23'], ['story8', 'Jul 04'], ['story7', 'Aug 30'], ['story2', 'Oct 11'], ['story10', 'Nov 02'], ['story4', 'Dec 24']]
      .map(([f, date]) => ({ uri: f, src: pic(f), date })),
    posts: [
      ['Feb 16', 'tea country hits different', 2, ['post5']],
      ['Apr 14', 'subha aluth avuruddak 🌸', 4, ['post4']],
      ['May 25', 'adams peak at 3am. never again. (again next year)', 3, ['post3']],
      ['Aug 31', 'ella train > every train', 5, ['post2']],
      ['Oct 12', 'galle fort, finally', 2, ['post1']],
    ].map(([date, caption, count, imgs]) => ({ date, caption, count, images: imgs.map(pic) })),
  };
}
