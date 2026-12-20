// How someone types, as counts. Fed every message they typed, in order; keeps no text, only tallies.
// The texting-age model (src/textage.js) turns these tallies into a guess.

import { emojiIn, emojiKey } from './text.js';

// emoji that lean young, lean millennial, or lean older. Kept to the ones people argue about.
export const EMOJI_SETS = {
  // Gen Alpha's own: the 🧏 "can you hear me", 🤫 shush and 🗿 moai memes
  alpha: ['🧏', '🤫', '🗿', '🤑', '👺', '🥀', '🫰'],
  young: ['😭', '💀', '🫠', '🥹', '😮‍💨', '🧍', '🤭', '🫶', '🙂‍↕', '😩', '🤡', '🫡', '🫣', '😔', '‼'],
  mid: ['😅', '😉', '😜', '😘', '😍', '🙈', '😆', '😁', '🤪', '😎', '🙌', '👌', '😏'],
  old: ['👍', '💯', '💔', '😊', '👏', '🌹', '🌸', '☺', '🤗', '💐', '✌', '😀', '🙂', '🎉', '😃', '👋', '🤝'],
};
const SETS = Object.fromEntries(Object.entries(EMOJI_SETS).map(([k, v]) => [k, new Set(v.map(emojiKey))]));

// words and phrases, matched as whole words in lowercased text
export const SLANG = {
  // born 2013 on: the brainrot vocabulary. Gen Z uses some of it ironically, which still reads young
  alpha: ['skibidi', 'gyat', 'gyatt', 'sigma', 'what the sigma', 'fanum tax', 'mewing', 'mog', 'mogging', 'mogged', 'looksmaxxing',
    'looksmaxing', '6 7', '6-7', 'six seven', 'chat is this real', 'brainrot', 'aura', 'aura farming', '+aura', '-aura', 'crashout', 'crash out',
    'crashing out', 'tuff', 'chopped', 'huzz', 'glazing', 'glaze', 'rizzler', 'bombastic', 'sybau', 'pmo', 'icl', 'gng', 'lil bro',
    'bro thinks', 'npc', 'sigma boy', 'blud', 'zesty', 'its tuff', 'oil up'],
  young: ['fr', 'frfr', 'ngl', 'lowkey', 'highkey', 'deadass', 'no cap', 'cap', 'bussin', 'slay', 'ate that', 'mid', 'rizz', 'delulu', 'iykyk',
    'istg', 'ong', 'bffr', 'periodt', 'bestie', 'its giving', 'im dead', 'im crying', 'be so fr', 'vibe check',
    'sus', 'goated', 'ratio', 'based', 'pookie', 'cooked', 'oomf', 'idc', 'smth', 'rn'],
  mid: ['omg', 'tbh', 'bae', 'totally', 'literally', 'adulting', 'yolo', 'awesome', 'dude', 'ttyl', 'brb', 'btw', 'imo', 'fomo', 'epic',
    'legit', 'squad', 'goals', 'on fleek', 'cray', 'hangry', 'i cant even', 'jk', 'lmk', 'gtg', 'g2g', 'k', 'kk', 'np', 'ty', 'tho', 'cuz'],
  old: ['kindly', 'noted', 'regards', 'god bless', 'take care', 'good morning', 'good night', 'gm', 'cheers', 'will do',
    'congratulations', 'congrats to you', 'many happy returns', 'have a nice day', 'blessed', 'thank you so much', 'well done', 'okay.', 'ok.',
    'hello dear', 'lots of love', 'same to you', 'pls call', 'call me', 'sorry for late reply', 'fyi', 'asap', 'as well'],
};
// Sri Lankan Tamil and Sinhala, and Indian Hindi, Marathi and Kannada, in their own scripts and romanised.
// Older: the good-morning and blessing culture documented across South Asia. Younger: romanised
// compressions and slang of Singlish/Tanglish and Hinglish/Kanglish chat (no profanity: these words can
// appear on a card).
export const LOCAL = {
  old: ['காலை வணக்கம்', 'இனிய காலை', 'இனிய இரவு', 'இரவு வணக்கம்', 'வணக்கம்', 'நன்றி', 'வாழ்த்துக்கள்', 'வாழ்த்துகள்', 'கடவுள்',
    'ஆசீர்வாதம்', 'இறைவன்', 'சுபம்', 'vanakkam', 'nandri', 'valthukkal', 'vazhthukkal',
    'සුභ උදෑසනක්', 'සුබ උදෑසනක්', 'සුභ රාත්‍රියක්', 'සුබ රාත්‍රියක්', 'සුභ රාත්රියක්', 'සුබ රාත්රියක්', 'සුභ පැතුම්', 'සුබ පැතුම්',
    'තෙරුවන් සරණයි', 'තෙරුවන් සරණ', 'ස්තුතියි', 'බොහොම ස්තුතියි', 'ජය වේවා', 'දෙවි පිහිටයි', 'ආයුබෝවන්', 'ඔබතුමා', 'ඔබතුමිය',
    'suba udesanak', 'subha udesanak', 'suba udasanak', 'subha udasanak', 'suba rathriyak', 'theruwan saranai', 'jaya wewa', 'ayubowan', 'obathuma',
    // India: good-morning-ji culture, greetings and blessings (Hindi, Marathi, Kannada)
    'good morning ji', 'gm ji', 'good night ji', 'namaste ji', 'jai shri ram', 'jai shree ram', 'jai shri krishna', 'jai shree krishna',
    'radhe radhe', 'ram ram', 'har har mahadev', 'jai mata di', 'shubh prabhat', 'suprabhat', 'shubh ratri', 'pranam', 'dhanyavad', 'dhanyawad',
    'shubh sakal', 'namaskar', 'namaskara', 'shubhodaya', 'god bless you beta',
    'सुप्रभात', 'शुभ प्रभात', 'शुभ रात्रि', 'जय श्री राम', 'जय श्री कृष्ण', 'राधे राधे', 'नमस्ते', 'प्रणाम', 'धन्यवाद', 'शुभ सकाळ', 'नमस्कार',
    'ಶುಭೋದಯ', 'ನಮಸ್ಕಾರ', 'ಧನ್ಯವಾದಗಳು', 'ಶುಭ ರಾತ್ರಿ',
    // Indian Tamil (Chennai)
    'kaalai vanakkam', 'iniya kaalai vanakkam', 'iniya iravu', 'iravu vanakkam', 'nalvazhthukkal', 'iniya nalvazhthukkal',
    'murugan thunai', 'om namah shivaya', 'om muruga', 'kadavul aasirvadham', 'ellam avan seyal',
    'காலை வணக்கம்', 'இனிய காலை வணக்கம்', 'நல்வாழ்த்துக்கள்', 'முருகன் துணை', 'ஓம் நமசிவாய', 'எல்லாம் அவன் செயல்'],
  young: ['bn', 'mn', 'mkd', 'mokd', 'mkdd', 'nh', 'ehenm', 'thma', 'mta', 'oyt', 'choon', 'supiri', 'gammac', 'gammak', 'ela', 'hutto', 'ado',
    'enna da', 'dei', 'mokka', 'vera level', 'loosu', 'ponga da', 'sema',
    // Hinglish, Bombay and Bengaluru chat
    'kya scene', 'scene kya hai', 'pakka', 'chill maar', 'ded', 'sed', 'bhai pls', 'op bhai', 'abe', 'oye', 'bindaas', 'jhakaas',
    'maga', 'macha', 'sakkath', 'swalpa adjust',
    // Chennai Tanglish
    'machi', 'semma', 'gethu', 'bayangaram', 'kalakkal', 'nanba', 'enna pa', 'po da', 'vaa da', 'scene ah', 'chumma', 'mokkai'],
};
const phraseRe = (list) => new RegExp(`(?:^|[^\\p{L}\\p{N}])(${list.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?=$|[^\\p{L}\\p{N}])`, 'gu');
const SLANG_RE = Object.fromEntries(Object.entries(SLANG).map(([k, v]) => [k, phraseRe(v)]));
const LOCAL_RE = Object.fromEntries(Object.entries(LOCAL).map(([k, v]) => [k, phraseRe(v)]));

const LETTER = /\p{L}/u;
const LATIN = /[A-Za-z]/g;
// everyday English words: how much of someone's typing is English decides how far English-only signals count
const EN = new Set('the and you to is it me my that what for are with this was not have so just but like can do be on in of we your know will how why when there they she he him her our all get got was were been yes no'.split(' '));
const EMOTICON = /(?:^|\s)(?:[:;=8][-o^']?[)(\]\[dDpP\/\\|*3oO]|[xX][dD]|<3|\^_\^|:'\(|-_-)(?=$|\s|[.,!?])/g;
const NOSE = /[:;][-o][)(dDpP]/;
const ELONG = /(\p{L})\1{2,}/u;                       // sooo, pleaseee, nooo
const KEYSMASH = /\b(?:[asdfghjkl]{6,}|(?:sk){3,}s?|(?:ks){3,})\b/gi;
const EMOJI_ONLY = /^[\p{Extended_Pictographic}\u{FE0F}\u{200D}\u{1F3FB}-\u{1F3FF}\s]+$/u;
const TXTSPK = /(?:^|\s)(?:u|ur|r|pls|plz|thx|tx|n|2day|2moro|gr8|b4|wat|wats|coz|bcoz)(?=$|\s|[.,!?])/gi;

export function createStyle() {
  const c = {
    msgs: 0, words: 0, en: 0, latin: 0, letters: 0,
    withLetters: 0, lowerStart: 0, capStart: 0, allLower: 0,
    multiWord: 0, endPeriod: 0, endNothing: 0, ellipsis: 0, multiExcl: 0, multiQ: 0, exclaim: 0,
    capsShort: 0, capsLong: 0, emoticon: 0, nose: 0, doubleSpace: 0, elong: 0, keysmash: 0, txtspk: 0,
    emoji: 0, emojiYoung: 0, emojiMid: 0, emojiOld: 0, emojiRepeat: 0, emojiOnly: 0,
    lmao: 0, lol: 0, lolCaps: 0, haha: 0, hahaLong: 0, hehe: 0, haSpaced: 0, laughEmoji: 0, skullCry: 0,
    slangAlpha: 0, slangYoung: 0, slangMid: 0, slangOld: 0, emojiAlpha: 0, localOld: 0, localYoung: 0, oneWord: 0, longMsg: 0,
    burst: 0, gapped: 0,
  };
  const hits = { alpha: new Map(), young: new Map(), mid: new Map(), old: new Map(), localOld: new Map(), localYoung: new Map() };

  return {
    // text: what they typed; t: timestamp (ms); prevMine: whether the message before this, in the
    // same chat, was also theirs; prevT: its time
    add(text, t, prevMine, prevT) {
      const s = text.trim();
      if (!s) return;
      c.msgs++;
      const words = s.split(/\s+/).filter((w) => LETTER.test(w));
      c.words += words.length;
      for (const w of words) if (EN.has(w.toLowerCase().replace(/[^a-z]/g, ''))) c.en++;
      if (words.length <= 1) c.oneWord++;
      if (words.length >= 25) c.longMsg++;
      const lat = (s.match(LATIN) || []).length;
      c.latin += lat;
      c.letters += [...s].filter((ch) => LETTER.test(ch)).length;

      if (prevMine && prevT && t - prevT >= 0) { if (t - prevT <= 60000) c.burst++; else c.gapped++; }

      const lower = s.toLocaleLowerCase();
      if (words.length) {
        c.withLetters++;
        const firstLetter = [...s].find((ch) => LETTER.test(ch));
        const hasCase = firstLetter && firstLetter.toLocaleLowerCase() !== firstLetter.toLocaleUpperCase();
        if (hasCase) {
          if (firstLetter === firstLetter.toLocaleLowerCase()) c.lowerStart++; else c.capStart++;
          if (s === lower && lat >= 3) c.allLower++;
        }
        const up = s.replace(/[^\p{L}]/gu, '');
        if (up.length >= 3 && up === up.toLocaleUpperCase() && up !== up.toLocaleLowerCase()) {
          if (words.length <= 4) c.capsShort++; else if (words.length >= 6) c.capsLong++;
        }
      }
      if (words.length >= 3) {
        c.multiWord++;
        const tail = s.replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}\u{1F3FB}-\u{1F3FF}\s]+$/u, '');
        if (/[^.]\.$/.test(tail) && !/\.\.$/.test(tail)) c.endPeriod++;
        else if (/[\p{L}\p{N}]$/u.test(tail)) c.endNothing++;
      }
      if (/\.{2,}|…/.test(s)) c.ellipsis++;
      if (/!{2,}/.test(s)) c.multiExcl++; else if (/!/.test(s)) c.exclaim++;
      if (/\?{2,}/.test(s)) c.multiQ++;
      const emo = s.match(EMOTICON);
      if (emo) { c.emoticon++; if (emo.some((e) => NOSE.test(e))) c.nose++; }
      if (/[.!?] {2,}\S/.test(s)) c.doubleSpace++;
      if (ELONG.test(lower.replace(/https?:\S+|w{3,}/g, '').replace(/\b(?:ha|he|lo|xo|ja|ka|wk)+\b/g, ''))) c.elong++;
      if ((s.match(KEYSMASH) || []).some((m) => new Set(m.toLowerCase()).size >= 4 || /^(?:sk|ks)+s?$/i.test(m))) c.keysmash++;
      if (lat && TXTSPK.test(lower)) c.txtspk++;
      TXTSPK.lastIndex = 0;

      // laughing
      if (/\blmf?a+o+\b/.test(lower)) c.lmao++;
      if (/\bLOL\b/.test(s)) c.lolCaps++;
      else if (/\blo+l+\b/.test(lower)) c.lol++;
      if (/\b(?:ha){4,}h?\b/.test(lower)) c.hahaLong++;
      else if (/\b(?:ha){2,3}h?\b/.test(lower)) c.haha++;
      if (/\b(?:he){2,}h?\b/.test(lower)) c.hehe++;
      if (/\bha(?: ha){1,}\b/.test(lower)) c.haSpaced++;

      // emoji
      const es = emojiIn(s);
      if (es.length) {
        c.emoji += es.length;
        let prev = '', run = 1, repeated = false;
        for (const e of es) {
          const k = emojiKey(e);
          if (SETS.alpha.has(k)) c.emojiAlpha++;
          if (SETS.young.has(k)) c.emojiYoung++;
          if (SETS.mid.has(k)) c.emojiMid++;
          if (SETS.old.has(k)) c.emojiOld++;
          if (k === '😂' || k === '🤣') c.laughEmoji++;
          if (k === '💀' || k === '😭') c.skullCry++;
          run = k === prev ? run + 1 : 1;
          if (run >= 3) repeated = true;
          prev = k;
        }
        if (repeated) c.emojiRepeat++;
        if (EMOJI_ONLY.test(s)) c.emojiOnly++;
      }

      for (const [k, key] of [['old', 'localOld'], ['young', 'localYoung']]) {
        const seen = new Set();
        for (const m of lower.matchAll(LOCAL_RE[k])) seen.add(m[1]);
        if (seen.size) { c[key]++; for (const w of seen) hits[key].set(w, (hits[key].get(w) || 0) + 1); }
      }
      // slang: count each phrase once per message
      for (const k of ['alpha', 'young', 'mid', 'old']) {
        const seen = new Set();
        for (const m of lower.matchAll(SLANG_RE[k])) seen.add(m[1]);
        if (seen.size) {
          c[`slang${k[0].toUpperCase()}${k.slice(1)}`]++;
          for (const w of seen) hits[k].set(w, (hits[k].get(w) || 0) + 1);
        }
      }
    },
    result() {
      const top = (m) => [...m].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([w, n]) => ({ w, n }));
      return { ...c, slangTop: { localOld: top(hits.localOld), localYoung: top(hits.localYoung), alpha: top(hits.alpha), young: top(hits.young), mid: top(hits.mid), old: top(hits.old) } };
    },
  };
}
