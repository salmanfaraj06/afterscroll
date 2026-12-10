// Texting age: how old you text, guessed from how you type. Runs in the browser, no AI, no server.
//
//  1. MEASURE  ~30 habits from the messages you typed (emoji, laughing, punctuation, caps, slang,
//              message shape, rhythm). Each is a rate: how often you do it.
//  2. LOCALISE Every habit is judged against two lines: a general one (our judgement of "a lot"),
//              and the people you actually chat with. Your circle sets the local norm: if everyone
//              around you skips capitals or ends texts with "..", doing it too says little about
//              your age; doing it far more or less than them says a lot. Nothing here knows your
//              country or language in advance; it reads them from the chats.
//              English-only signals (slang, lol vs lmao, text-speak) count only as far as the
//              typing is English; case-based ones only as far as the script has capitals.
//  3. SCORE    Each habit pushes the age younger or older by a few years, scaled by how far past
//              its line you are and how much data backs it. The pushes add up to an age; the
//              biggest pushes become the evidence on the card.
//
// It is a joke with receipts: a guess at how you text, never your real age. Your date of birth,
// even when the export holds it, is never read.

const YEAR = 2026;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const pct = (x) => `${Math.round(x * 100)}%`;
const ratio = (a, b) => (b ? a / b : 0);

// dir: -1 pushes younger, +1 older. w: years per doubling past the line. two: two-sided (being
// well under the line pushes the other way). en / cased: needs English / a script with capitals.
// of: the denominator, used for confidence (enough = how many make it count fully).
const HABITS = [
  // ---- emoji
  { id: 'emojiYoung', dir: -1, w: 5, bar: 0.18, rate: (c) => ratio(c.emojiYoung, c.emoji), of: (c) => c.emoji, enough: 150,
    say: (r) => `${pct(r)} of your emoji are 😭, 💀 and friends` },
  { id: 'skullCry', dir: -1, w: 3, bar: 0.08, rate: (c) => ratio(c.skullCry, c.emoji), of: (c) => c.emoji, enough: 150,
    say: (r) => `You laugh with 💀 and 😭 (${pct(r)} of your emoji)` },
  { id: 'laughEmoji', dir: 1, w: 4, bar: 0.2, rate: (c) => ratio(c.laughEmoji, c.emoji), of: (c) => c.emoji, enough: 150,
    say: (r) => `😂 is ${pct(r)} of your emoji. Classic` },
  { id: 'emojiMid', dir: 1, w: 2, bar: 0.25, rate: (c) => ratio(c.emojiMid, c.emoji), of: (c) => c.emoji, enough: 150,
    say: (r) => `${pct(r)} of your emoji are 😅, 😉 and 🙈 types` },
  { id: 'emojiOld', dir: 1, w: 9, cap: 13, bar: 0.1, rate: (c) => ratio(c.emojiOld, c.emoji), of: (c) => c.emoji, enough: 150,
    say: (r) => `${pct(r)} of your emoji are 👍, 😊 and 💯` },
  { id: 'emojiRepeat', dir: -1, w: 4, bar: 0.02, rate: (c) => ratio(c.emojiRepeat, c.msgs), of: (c) => c.msgs, enough: 400,
    say: (r, c) => `You stack emoji like 😭😭😭 (${c.emojiRepeat.toLocaleString('en-US')} times)` },
  // emoji density: the big drop in emoji use comes between millennials and Gen X (UK survey, 4,067 people, 2024)
  { id: 'emojiDensity', dir: -1, w: 3, two: true, lim: 1.5, hi: 0.4, bar: 0.3,   // hi: heavy emoji says little here (South Asian greetings are emoji-rich at any age)
    rate: (c) => ratio(c.emoji, c.msgs), of: (c) => c.msgs, enough: 400,
    say: (r, c, x) => (x > 0 ? `${r.toFixed(1)} emoji a text. Generous` : `One emoji every ${Math.max(2, Math.round(1 / Math.max(r, 0.01)))} texts. Restrained`) },
  // ---- typing
  // phones capitalise by default, so capitals (wLow) say less than going lowercase
  { id: 'lowerStart', dir: -1, w: 3, wLow: 1.5, two: true, lim: 1.5, bar: 0.55, cased: true, rate: (c) => ratio(c.lowerStart, c.lowerStart + c.capStart), of: (c) => c.lowerStart + c.capStart, enough: 400,
    say: (r, c, x) => (x > 0 ? `${pct(r)} of your texts start in lowercase` : `You capitalise ${pct(1 - r)} of your texts. Properly`) },
  { id: 'endPeriod', dir: 1, w: 6, bar: 0.12, rate: (c) => ratio(c.endPeriod, c.multiWord), of: (c) => c.multiWord, enough: 300,
    say: (r) => `You end ${pct(r)} of your texts with a full stop.` },
  { id: 'ellipsis', dir: 1, w: 7, bar: 0.035, rate: (c) => ratio(c.ellipsis, c.msgs), of: (c) => c.msgs, enough: 400,
    say: (r, c) => `${c.ellipsis.toLocaleString('en-US')} texts with “...” in them..` },
  { id: 'multiExcl', dir: 1, w: 2, bar: 0.03, rate: (c) => ratio(c.multiExcl, c.msgs), of: (c) => c.msgs, enough: 400,
    say: (r, c) => `${c.multiExcl.toLocaleString('en-US')} texts with “!!”` },
  { id: 'capsLong', dir: 1, w: 9, cap: 13, bar: 0.004, cased: true, rate: (c) => ratio(c.capsLong, c.msgs), of: (c) => c.msgs, enough: 400,
    say: (r, c) => `${c.capsLong.toLocaleString('en-US')} WHOLE TEXTS IN CAPITALS` },
  { id: 'capsShort', dir: -1, w: 2, bar: 0.02, cased: true, rate: (c) => ratio(c.capsShort, c.msgs), of: (c) => c.msgs, enough: 400,
    say: (r, c) => `You yell short texts in CAPS (${c.capsShort.toLocaleString('en-US')} times)` },
  { id: 'emoticon', dir: 1, w: 5, bar: 0.015, rate: (c) => ratio(c.emoticon, c.msgs), of: (c) => c.msgs, enough: 400,
    say: (r, c) => `${c.emoticon.toLocaleString('en-US')} texts with :) or :D style faces` },
  { id: 'nose', dir: 1, w: 6, bar: 0.002, rate: (c) => ratio(c.nose, c.msgs), of: (c) => c.msgs, enough: 400,
    say: (r, c) => `Your smileys have noses :-) (${c.nose} times)` },
  { id: 'doubleSpace', dir: 1, w: 6, bar: 0.008, rate: (c) => ratio(c.doubleSpace, c.msgs), of: (c) => c.msgs, enough: 400,
    say: () => 'Two spaces after a full stop. Typewriter energy' },
  { id: 'elong', dir: -1, w: 3, bar: 0.04, rate: (c) => ratio(c.elong, c.msgs), of: (c) => c.msgs, enough: 400,
    say: (r, c) => `You stretch words like “sooo” (${c.elong.toLocaleString('en-US')} times)` },
  { id: 'keysmash', dir: -1, w: 5, bar: 0.002, rate: (c) => ratio(c.keysmash, c.msgs), of: (c) => c.msgs, enough: 400,
    say: (r, c) => `${c.keysmash} keyboard smashes. asdfghjkl` },
  // ---- laughing and words (English only)
  { id: 'lmao', dir: -1, w: 4, two: true, bar: 0.4, en: true, rate: (c) => ratio(c.lmao, c.lmao + c.lol + c.lolCaps), of: (c) => c.lmao + c.lol + c.lolCaps, enough: 40,
    say: (r, c, x, friends) => (x > 0
      ? `You reach for “lmao” more than ${friends ? 'the people you text' : 'most'} do: ${c.lmao.toLocaleString('en-US')} lmaos to ${(c.lol + c.lolCaps).toLocaleString('en-US')} lols`
      : `Still team “lol”: ${(c.lol + c.lolCaps).toLocaleString('en-US')} lols to ${c.lmao.toLocaleString('en-US')} lmaos`) },
  { id: 'lolCaps', dir: 1, w: 4, bar: 0.006, en: true, rate: (c) => ratio(c.lolCaps, c.msgs), of: (c) => c.msgs, enough: 400,
    say: (r, c) => `You type LOL in capitals (${c.lolCaps} times)` },
  { id: 'haSpaced', dir: 1, w: 6, bar: 0.002, rate: (c) => ratio(c.haSpaced, c.msgs), of: (c) => c.msgs, enough: 400,
    say: (r, c) => `You laugh “ha ha”, with a space (${c.haSpaced} times)` },
  // Gen Alpha habits: the only ones that can take you below the Gen Z floor (see score)
  { id: 'slangAlpha', alpha: true, dir: -1, w: 6, cap: 7, bar: 0.006, en: true, rate: (c) => ratio(c.slangAlpha || 0, c.msgs), of: (c) => c.msgs, enough: 400,
    say: (r, c) => `${words(c.slangTop?.alpha)}. Gen Alpha brainrot, fluently` },
  { id: 'emojiAlpha', alpha: true, dir: -1, w: 3, cap: 4, bar: 0.01, rate: (c) => ratio(c.emojiAlpha || 0, c.emoji), of: (c) => c.emoji, enough: 150,
    say: (r) => `${pct(r)} of your emoji are 🧏, 🤫 and 🗿` },
  { id: 'slangYoung', dir: -1, w: 6, bar: 0.03, en: true, rate: (c) => ratio(c.slangYoung, c.msgs), of: (c) => c.msgs, enough: 400,
    say: (r, c) => `${words(c.slangTop?.young)} all over your chats` },
  { id: 'slangMid', dir: 1, w: 4, bar: 0.03, en: true, rate: (c) => ratio(c.slangMid, c.msgs), of: (c) => c.msgs, enough: 400,
    say: (r, c) => `${words(c.slangTop?.mid)} in your vocabulary` },
  { id: 'slangOld', dir: 1, w: 9, cap: 13, bar: 0.015, en: true, rate: (c) => ratio(c.slangOld, c.msgs), of: (c) => c.msgs, enough: 400,
    say: (r, c) => `${words(c.slangTop?.old)}. Very proper` },
  // Tamil and Sinhala, any script: no English gate
  { id: 'localOld', dir: 1, w: 10, cap: 15, bar: 0.01, rate: (c) => ratio(c.localOld || 0, c.msgs), of: (c) => c.msgs, enough: 400,
    say: (r, c) => `${words(c.slangTop?.localOld)}. Good-morning-message energy` },
  { id: 'localYoung', dir: -1, w: 3, bar: 0.03, rate: (c) => ratio(c.localYoung || 0, c.msgs), of: (c) => c.msgs, enough: 400,
    say: (r, c) => `${words(c.slangTop?.localYoung)} all over your chats` },
  { id: 'txtspk', dir: 1, w: 2, bar: 0.05, en: true, rate: (c) => ratio(c.txtspk, c.msgs), of: (c) => c.msgs, enough: 400,
    say: () => 'Old-school text-speak: u, ur, pls, thx' },
  // ---- message shape and rhythm
  { id: 'avgWords', dir: 1, w: 4, two: true, needsLocal: true, bar: 6, rate: (c) => ratio(c.words, c.msgs), of: (c) => c.msgs, enough: 400,
    say: (r, c, x) => (x > 0 ? `${r.toFixed(1)} words a text. You write paragraphs` : `${r.toFixed(1)} words a text. Short and fast`) },
  { id: 'burst', dir: -1, w: 3, two: true, bar: 0.45, rate: (c) => ratio(c.burst, c.burst + c.gapped), of: (c) => c.burst + c.gapped, enough: 300,
    say: (r, c, x) => (x < 0 ? 'One text, then you wait. Patient' : `${pct(r)} of your double texts land within a minute`) },
  { id: 'longMsg', dir: 1, w: 3, needsLocal: true, bar: 0.03, rate: (c) => ratio(c.longMsg, c.msgs), of: (c) => c.msgs, enough: 400,
    say: (r, c) => `${c.longMsg.toLocaleString('en-US')} texts of 25 words or more` },
];
const words = (top) => {
  const xs = (top || []).slice(0, 3).map((x) => `“${x.w}”`);
  return xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`;
};

// how a person types, as rates, plus how far to trust the English- and case-based ones
function profileOf(c) {
  return {
    c,
    en: clamp(ratio(c.en, c.words) / 0.22, 0, 1),   // ~22% of words in everyday English is fully English chat
    cased: clamp(ratio(c.lowerStart + c.capStart, c.withLetters), 0, 1),
  };
}

// one habit's push, in years. `local` is the circle's rate for the same habit (or null).
function push(h, P, local, localN) {
  const n = h.of(P.c);
  if (!n) return null;
  const r = h.rate(P.c);
  // the line: the general one, pulled towards your circle's norm when the circle has enough data
  const trustLocal = local == null ? 0 : clamp(localN / h.enough, 0, 1) * 0.7;
  const bar = Math.exp((1 - trustLocal) * Math.log(h.bar) + trustLocal * Math.log(Math.max(local, h.bar / 8, 1e-4)));
  let x = Math.log2(Math.max(r, bar / 16) / bar);
  x = h.two ? clamp(x, -(h.lim || 2), h.hi ?? h.lim ?? 2) : clamp(x, -0.4, 2.5);   // absence is weak evidence, presence strong
  // word counts differ by language (Tamil packs more into a word than English): without the circle
  // to compare against, only trust them as far as the chat is English
  const reliable = (h.en ? P.en : 1) * (h.cased ? P.cased : 1) * (h.needsLocal && local == null ? P.en : 1);
  const sure = clamp(n / h.enough, 0, 1);
  const w = x < 0 && h.wLow ? h.wLow : h.w;
  const cap = h.cap || 9;
  const years = clamp(h.dir * w * x * sure * reliable, -cap, cap);   // no single habit decides it
  // a habit you simply don't have nudges the score but is never shown as a receipt
  return { id: h.id, alpha: !!h.alpha, r, local, years, n, absent: !h.two && x < 0, say: () => h.say(r, P.c, x, trustLocal > 0.2) };
}

// sum of pushes -> age. Younger side compresses fast (you can't text younger than a teen); older stretches.
const toAge = (sum) => 32 + (sum < 0 ? 16 * Math.tanh(sum / 30) : 50 * Math.tanh(sum / 90));
// Gen Alpha habits act after the curve: they pull anyone younger, and only they reach below ~16
const AGE_MIN = 12, AGE_MAX = 75;

export function generation(age) {
  const born = YEAR - age;
  if (born >= 2013) return { gen: 'Gen Alpha', title: 'Gen Alpha energy' };
  if (age <= 19) return { gen: 'Gen Z', title: 'Peak Gen Z' };
  if (born >= 1997 && age <= 26) return { gen: 'Gen Z', title: 'Certified Gen Z' };
  if (born >= 1993) return { gen: 'Zillennial', title: 'Zillennial' };
  if (born >= 1981) return { gen: 'Millennial', title: 'Millennial to the core' };
  if (born >= 1965) return { gen: 'Gen X', title: 'Gen X energy' };
  return { gen: 'Boomer', title: 'Boomer texter' };
}

function score(P, circle, extra) {
  const pushes = [];
  for (const h of HABITS) {
    const p = push(h, P, circle ? h.rate(circle.c) : null, circle ? h.of(circle.c) : 0);
    if (p) pushes.push(p);
  }
  for (const p of extra) pushes.push(p);
  const sum = pushes.reduce((a, p) => a + p.years, 0);
  const alpha = pushes.reduce((a, p) => a + (p.alpha ? p.years : 0), 0);
  return { pushes, sum, age: Math.round(clamp(toAge(sum - alpha) + Math.min(0, alpha), AGE_MIN, AGE_MAX)) };
}

export function textingAge(D) {
  const me = D.style?.me, them = D.style?.circle;
  if (!me || me.msgs < 150) return null;
  const P = profileOf(me);
  const C = them && them.msgs >= 300 ? profileOf(them) : null;

  // behaviour beyond typing: late nights and reels lean young, both judged against general lines
  const t = D.totals;
  const extra = [];
  if (D.allEvents >= 500) {
    const x = clamp(Math.log2(Math.max(D.nightShare, 0.02) / 0.25), -1, 1.5);
    extra.push({ id: 'night', years: -2 * x, r: D.nightShare, say: () => `${pct(D.nightShare)} of your Instagram happens after 10 PM` });
  }
  if (t.dmSent >= 300) {
    const share = t.reelsSent / t.dmSent;
    const x = clamp(Math.log2(Math.max(share, 0.01) / 0.08), -1, 2);
    extra.push({ id: 'reels', years: -2 * x, r: share, say: () => `${pct(share)} of what you send is a reel` });
  }

  const mine = score(P, C, extra);
  // the circle, scored on the general lines alone: how your friends text, for comparison
  const circle = C ? score(C, null, []) : null;

  const strongest = [...mine.pushes].filter((p) => !p.absent && Math.abs(p.years) >= 1).sort((a, b) => Math.abs(b.years) - Math.abs(a.years));
  const young = strongest.filter((p) => p.years < 0).slice(0, 3);
  const old = strongest.filter((p) => p.years > 0).slice(0, 3);
  const total = mine.pushes.reduce((a, p) => a + Math.abs(p.years), 0);
  const confidence = clamp((me.msgs / 1500) * 0.5 + (total / 30) * 0.5, 0.2, 1);
  const age = mine.age;
  const g = generation(age);
  const tell = (p) => ({ id: p.id, text: p.say(), years: Math.round(p.years * 10) / 10, side: p.years < 0 ? 'younger' : 'older' });

  return {
    age, ...g,
    born: YEAR - age,
    confidence: Math.round(confidence * 100) / 100,
    // the receipts: what made you younger, what made you older
    younger: young.map(tell),
    older: old.map(tell),
    top: strongest.slice(0, 3).map(tell),
    circleAge: circle && them.msgs >= 300 ? circle.age : null,
    english: Math.round(P.en * 100) / 100,
    messages: me.msgs,
    sum: Math.round(mine.sum),
  };
}
