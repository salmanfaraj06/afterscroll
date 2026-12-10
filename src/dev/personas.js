// Every extreme we could think of, as fake exports. Run them all with `npm run edge`, or open one in
// the dev server with ?persona=<id>. Fields not given come from DEFAULTS in fakeExport.js.
const quiet = { likes: 0, saved: 0, stories: 0, posts: 0, comments: 0, storyViews: 0, music: 0, searches: 0, ads: 0, dms: 0, threads: 0, followers: 0, newFollowers: 0, following: 0, newFollows: 0 };

export const PERSONAS = {
  typical: {},
  // nothing, or almost nothing
  ghost: { ...quiet, likes: 25 },
  'likes-only': { ...quiet, likes: 800 },
  'dms-only': { ...quiet, dms: 4000, threads: 12 },
  lurker: { ...quiet, likes: 20000, storyViews: 6000, saved: 40, following: 900, newFollows: 200 },
  // posting from never to constantly
  'posts-0': { posts: 0 },
  'posts-1': { posts: 1 },
  'posts-2': { posts: 2, captions: false },
  'posts-3': { posts: 3 },
  'posts-50': { posts: 50 },
  'posts-500': { posts: 500 },
  'stories-1': { stories: 1 },
  'stories-3000': { stories: 3000 },
  // messages
  'one-friend': { threads: 1, dms: 20000, topShare: 1, groups: 0 },
  'groups-only': { threads: 15, groups: 15, topIsGroup: true, dms: 30000, topShare: 0.4 },
  'never-replies': { sentShare: 0.02 },
  'only-sends': { sentShare: 0.98 },
  'reel-forwarder': { reelsInSent: 0.85, dms: 15000 },
  'huge-inbox': { dms: 250000, threads: 600, groups: 60, topShare: 0.08 },
  // volume extremes
  'million-likes': { likes: 300000, creators: 20000, dms: 50000 },
  'thousands-of-saves': { saved: 6000, likes: 6500 },
  commenter: { comments: 3000 },
  'music-and-searches': { music: 60, searches: 300 },
  'famous': { followers: 60000, newFollowers: 45000, following: 120, newFollows: 3 },
  'no-followers': { followers: 0, newFollowers: 0, following: 0, newFollows: 0 },
  // time extremes
  'one-week-export': { through: 7, likes: 120, dms: 300, stories: 2, posts: 1 },
  'early-january-export': { through: 10, previousYear: 30, likes: 100 },
  'night-owl': { peakHour: 2, spread: 2 },
  'early-bird': { peakHour: 6, spread: 2 },
  'weekend-only': { weekend: 12 },
  'july-spike': { spikeMonth: 6, spike: 10 },
  'rarely-opens-it': { silentDays: 0.93, likes: 300, dms: 200 },
  'never-silent': { silentDays: 0, dms: 30000 },
  // names and text
  'no-profile-file': { profile: false },
  'no-unfollows': { unfollowed: 0 },
  'old-unfollow-file': { unfollowedFile: 'recently_unfollowed_accounts', unfollowed: 8 },
  'long-names': { username: 'a.very.long.username.that.goes.on', name: 'Maximiliana Alexandrina Featherstonehaugh-Montgomery', names: ['Bartholomew Montgomery-Featherstonehaugh III', 'Anastasiya Konstantinovna Rimskaya-Korsakova'], groupNames: ['the absolutely legendary group chat that started in year seven and never died 🎉🎉🎉'] },
  'non-latin': { name: 'محمد علي', names: ['فاطمة', '李小龙', 'தமிழ்செல்வி', 'Дмитрий', '김민지'], groupNames: ['الأصدقاء', '家人群', 'நண்பர்கள்'] },
};
