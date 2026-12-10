// Builds a fake Instagram export (real file names, real record shapes, Instagram's Latin-1 text
// encoding) from a short description of a person, so every extreme can be run through the real
// extractor and every card. Dev and test only; never part of the shipped page.
//
// fakeExport(spec) -> Map(path -> { text() })   (feed it to makeSource)

const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
// Instagram writes UTF-8 bytes as if each were a Latin-1 character
const mojibake = (s) => String.fromCharCode(...new TextEncoder().encode(s));

export const DEFAULTS = {
  seed: 1, year: 2026, through: 365,       // the export covers Jan 1 .. day `through` of `year`
  username: 'test.account', name: 'Test Person', profile: true,
  likes: 3000, reelShare: 0.7, creators: 400, loyalShare: 0.02,
  saved: 150, stories: 60, posts: 6, captions: true, comments: 40, storyViews: 1500, music: 4, searches: 8, ads: 12,
  followers: 300, newFollowers: 40, following: 400, newFollows: 60,
  unfollowed: 30, unfollowedFile: 'recently_unfollowed_profiles',
  threads: 30, dms: 8000, sentShare: 0.45, groups: 4, topShare: 0.12, topIsGroup: false, reelsInSent: 0.05, emojiRate: 0.25,
  peakHour: 19, spread: 4, weekend: 1, spikeMonth: -1, spike: 1, silentDays: 0.05,
  names: ['Maya', 'Jonah', 'Ines', 'Sam', 'Priya', 'Leo', 'Ama', 'Kenji', 'Zoe', 'Omar'],
  groupNames: ['the flat', 'running club', 'family', 'work people', 'old school'],
  previousYear: 0,                         // events also placed in the year before, to test the year picker
};

const WORDS = ['tonight', 'honestly', 'literally', 'coming', 'tomorrow', 'dinner', 'running', 'late', 'okay', 'maybe', 'weekend', 'movie', 'class', 'train', 'coffee'];
const EMOJI = ['😂', '😭', '❤️', '🔥', '🙏', '👀', '💀', '✨'];
const TAGS = ['travel', 'food', 'design', 'memes', 'running', 'music', 'art', 'football', 'coding', 'fashion'];

export function fakeExport(input = {}) {
  const S = { ...DEFAULTS, ...input };
  const r = rng(S.seed * 7919 + 17);
  const pick = (xs) => xs[Math.floor(r() * xs.length)];
  const dayMs = 864e5, y0 = Date.UTC(S.year, 0, 1);
  const days = Math.max(1, S.through);
  // which days have any activity at all, and how heavy each month is
  const alive = Array.from({ length: days }, () => r() >= S.silentDays);
  if (!alive.some(Boolean)) alive[0] = true;
  const dayWeight = alive.map((a, k) => {
    if (!a) return 0;
    const d = new Date(y0 + k * dayMs);
    return (d.getUTCDay() % 6 === 0 ? S.weekend : 1) * (d.getUTCMonth() === S.spikeMonth ? S.spike : 1);
  });
  const total = dayWeight.reduce((a, b) => a + b, 0);
  const cum = []; dayWeight.reduce((a, w, k) => (cum[k] = a + w), 0);
  const day = () => { const x = r() * total; let lo = 0, hi = days - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < x) lo = m + 1; else hi = m; } return lo; };
  const hour = () => { const g = (r() + r() + r() - 1.5) * S.spread; return ((Math.round(S.peakHour + g) % 24) + 24) % 24; };
  const ts = (prev = false) => {
    const base = prev ? Date.UTC(S.year - 1, 0, 1) + Math.floor(r() * 365) * dayMs : y0 + day() * dayMs;
    return Math.floor((base + hour() * 36e5 + Math.floor(r() * 3600) * 1000) / 1000);
  };
  const times = (n) => {
    const out = Array.from({ length: Math.round(n) }, () => ts());
    for (let k = 0; k < Math.round(n * S.previousYear); k++) out.push(ts(true));
    return out.sort((a, b) => b - a);
  };
  const handles = Array.from({ length: Math.max(1, S.creators) }, (_, k) => `creator.${k}`);
  const creator = () => (r() < S.loyalShare ? handles[0] : handles[Math.floor(Math.pow(r(), 2.2) * handles.length)]);
  const post = (t, saved) => ({
    timestamp: t, media: [],
    label_values: [
      { label: 'URL', value: `https://www.instagram.com/${r() < S.reelShare ? 'reel' : 'p'}/${Math.floor(r() * 1e9).toString(36)}/` },
      { label: 'Caption', value: mojibake(`${pick(WORDS)} #${pick(TAGS)}${saved ? ` #${pick(TAGS)}` : ''}`) },
      { title: 'Owner', dict: [{ dict: [{ label: 'Username', value: creator() }] }] },
    ],
  });

  const files = new Map();
  const made = new Date(y0 + Math.min(days, 365) * dayMs).toISOString().slice(0, 10); // exported the day after the last data
  const put = (p, v) => files.set(`instagram-${S.username || 'user'}-${made}-abc/${p}`, { text: async () => JSON.stringify(v), blob: async () => null });

  if (S.profile) put('personal_information/personal_information/personal_information.json', { profile_user: [{ string_map_data: { Username: { value: S.username }, Name: { value: mojibake(S.name) } } }] });
  if (S.likes) put('your_instagram_activity/likes/liked_posts.json', times(S.likes).map((t) => post(t)));
  if (S.saved) put('your_instagram_activity/saved/saved_posts.json', times(S.saved).map((t) => post(t, true)));
  if (S.storyViews) {
    const from = Math.max(0, days - 30);
    put('your_instagram_activity/story_interactions/stories_viewed.json', Array.from({ length: S.storyViews }, () => post(Math.floor((y0 + (from + Math.floor(r() * (days - from))) * dayMs + hour() * 36e5) / 1000))));
  }
  if (S.stories) put('your_instagram_activity/media/stories.json', { ig_stories: times(S.stories).map((t, k) => ({ uri: `media/stories/${k}.jpg`, creation_timestamp: t, title: '' })) });
  if (S.posts) put('your_instagram_activity/media/posts_1.json', times(S.posts).map((t, k) => ({ media: Array.from({ length: 1 + (k % 3) }, (_, j) => ({ uri: `media/posts/${k}_${j}.jpg`, creation_timestamp: t, title: '' })), title: S.captions ? mojibake(`post ${k} ${pick(EMOJI)}`) : '', creation_timestamp: t })));
  if (S.comments) put('your_instagram_activity/comments/post_comments_1.json', times(S.comments).map((t) => ({ string_map_data: { Comment: { value: mojibake(`${pick(WORDS)} ${pick(EMOJI)}`) }, Time: { timestamp: t } } })));
  if (S.music) put('your_instagram_activity/saved/saved_music.json', times(S.music).map((t, k) => ({ timestamp: t, media: [], label_values: [{ label: 'Title', value: `Song ${k + 1}` }, { label: 'Artist', value: `Artist ${k + 1}` }] })));
  if (S.searches) put('logged_information/recent_searches/word_or_phrase_searches.json', { searches_keyword: times(S.searches).map((t, k) => ({ string_map_data: { Search: { value: `${pick(WORDS)} ${pick(TAGS)} ${'abcdefghij'[k % 10]}` }, Time: { timestamp: t } } })) });
  if (S.ads) put('ads_information/instagram_ads_and_businesses/other_categories_used_to_reach_you.json', { label_values: [{ label: 'Name', vec: Array.from({ length: S.ads }, (_, k) => ({ value: `Interest ${k + 1}` })) }] });
  const follow = (n, fresh) => Array.from({ length: n }, (_, k) => ({ string_list_data: [{ href: `https://www.instagram.com/f${k}`, value: `f${k}`, timestamp: k < fresh ? ts() : Math.floor(Date.UTC(S.year - 2, 3, 1) / 1000) }] }));
  if (S.followers) put('connections/followers_and_following/followers_1.json', follow(S.followers, Math.min(S.followers, S.newFollowers)));
  if (S.following) put('connections/followers_and_following/following.json', { relationships_following: follow(S.following, Math.min(S.following, S.newFollows)).map((x, k) => ({ title: `g${k}`, ...x })) });
  if (S.unfollowed) put(`connections/followers_and_following/${S.unfollowedFile}.json`, { relationships_unfollowed_users: times(S.unfollowed).map((t, k) => ({ title: `u${k}`, string_list_data: [{ href: `https://www.instagram.com/u${k}`, value: `u${k}`, timestamp: t }] })) });

  // messages: one big thread (the top), groups, then a long tail
  if (S.dms && S.threads) {
    const me = S.name || S.username;
    const n = Math.max(1, S.threads);
    const shares = Array.from({ length: n }, (_, k) => (k === 0 ? S.topShare : (1 - S.topShare) * Math.pow(0.8, k)));
    const norm = shares.slice(1).reduce((a, b) => a + b, 0) || 1;
    for (let k = 0; k < n; k++) {
      const count = Math.max(1, Math.round(k === 0 ? S.dms * S.topShare : (S.dms * (1 - S.topShare) * shares[k]) / norm));
      const group = k === 0 ? S.topIsGroup : k <= S.groups - (S.topIsGroup ? 1 : 0);
      const others = group ? [S.names[k % S.names.length], S.names[(k + 3) % S.names.length], S.names[(k + 5) % S.names.length]] : [S.names[k % S.names.length]];
      const title = group ? S.groupNames[k % S.groupNames.length] : others[0];
      const msgs = times(count).map((t) => {
        const mine = r() < S.sentShare;
        const sender = mine ? me : pick(others);
        const m = { sender_name: mojibake(sender), timestamp_ms: t * 1000 };
        if (mine && r() < S.reelsInSent) m.share = { link: `https://www.instagram.com/reel/${Math.floor(r() * 1e9).toString(36)}/` };
        else m.content = mojibake(`${pick(WORDS)} ${pick(WORDS)}${r() < S.emojiRate ? ` ${pick(EMOJI)}` : ''}`);
        return m;
      });
      put(`your_instagram_activity/messages/inbox/thread${k}_${k}/message_1.json`, { participants: [...others, me].map((x) => ({ name: mojibake(x) })), messages: msgs, title: mojibake(title) });
    }
  }
  return files;
}
