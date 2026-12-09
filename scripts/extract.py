#!/usr/bin/env python3
"""Afterscroll '26 — reads a raw Instagram data export and writes src/data.json
plus a curated set of images into public/media/.

Independent of any other extractor in this repo. Read-only on the export.

usage: python3 scripts/extract.py [path-to-export] [year]
"""
import json, re, sys, shutil, glob, os
from collections import Counter, defaultdict
from datetime import datetime, timezone, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
EXPORT = Path(sys.argv[1]) if len(sys.argv) > 1 else next(ROOT.parent.glob('instagram-*'))
YEAR = int(sys.argv[2]) if len(sys.argv) > 2 else 2026
TZ = timezone(timedelta(hours=5, minutes=30))  # Asia/Colombo, no DST
OUT = ROOT / 'src' / 'data.json'
MEDIA_OUT = ROOT / 'public' / 'media'

EMOJI_RE = re.compile(
    '[\U0001F300-\U0001FAFF\U00002600-\U000027BF\U0001F000-\U0001F2FF\U00002B50\U00002764]')
TAG_RE = re.compile(r'#([\w؀-ۿ]+)', re.UNICODE)
STOP = set('''a an the and or but if to of in on at for with is are was were be been it its this that
i you he she we they me my your our his her them us im i'm u ur r k ok okay da di la na ne
so no yes ya yeah yea not do did done have has had will can just like what why how when who
oh ah lol haha hahaha hehe hmm ha he hi hey bro machan pa ah aa sent attachment reacted to message
there then than too also all one get got go going come came know dont don't its it's that's
up out about from as by be am pm 1 2 3 4 5'''.split())


def fix(s):
    """Instagram exports UTF-8 bytes as latin-1 code points."""
    if not isinstance(s, str):
        return s
    try:
        return s.encode('latin-1').decode('utf-8')
    except (UnicodeEncodeError, UnicodeDecodeError):
        return s


def load(rel):
    p = EXPORT / rel
    if not p.exists():
        return None
    with open(p, encoding='utf-8') as f:
        return json.load(f)


def dt(ts):
    if ts > 10**11:
        ts = ts / 1000
    return datetime.fromtimestamp(ts, TZ)


def in_year(ts):
    return dt(ts).year == YEAR


def lv(item, label):
    for x in item.get('label_values', []):
        if x.get('label') == label:
            return fix(x.get('value', ''))
    return ''


def owner(item):
    for x in item.get('label_values', []):
        if x.get('title') == 'Owner':
            for d in x.get('dict', []):
                for y in d.get('dict', []):
                    if y.get('label') == 'Username' and y.get('value'):
                        return fix(y['value'])
    url = lv(item, 'URL')
    m = re.search(r'instagram\.com/stories/([^/]+)/', url)
    return m.group(1) if m else None


def tags(item):
    out = []
    for x in item.get('label_values', []):
        if x.get('title') == 'Hashtags':
            for d in x.get('dict', []):
                for y in d.get('dict', [d]) if isinstance(d, dict) else []:
                    v = fix(y.get('value', '')) if isinstance(y, dict) else ''
                    if v:
                        out.append(v.lstrip('#').lower())
    out += [t.lower() for t in TAG_RE.findall(lv(item, 'Caption'))]
    return set(out)


def top(counter, n, key='handle'):
    return [{key: k, 'count': v} for k, v in counter.most_common(n)]


hourly = defaultdict(lambda: Counter())
weekday = Counter()
daily = Counter()
monthly = defaultdict(Counter)


def stamp(ts, kind):
    d = dt(ts)
    hourly[d.hour][kind] += 1
    weekday[d.weekday()] += 1
    daily[d.strftime('%Y-%m-%d')] += 1
    monthly[d.month][kind] += 1


windows = {}


def activity_list(rel, kind, full_year=True):
    """full_year=False: Instagram only retains a few weeks of this log, so it is
    kept out of the time charts and its retention window is recorded instead."""
    data = load(rel) or []
    items = [x for x in data if in_year(x.get('timestamp', 0))]
    if full_year:
        for x in items:
            stamp(x['timestamp'], kind)
    elif items:
        first = min(x['timestamp'] for x in items)
        last = max(x['timestamp'] for x in items)
        windows[kind] = {'from': dt(first).strftime('%b %d'), 'days': max(1, round((last - first) / 86400))}
    return items


# ---------- profile ----------
pi = load('personal_information/personal_information/personal_information.json')
smd = pi['profile_user'][0]['string_map_data']
username = fix(smd['Username']['value'])
full_name = fix(smd['Name']['value'])
bio = fix(smd.get('Bio', {}).get('value', ''))
avatar_src = pi['profile_user'][0].get('media_map_data', {}).get('Profile Photo', {}).get('uri')

followers = load('connections/followers_and_following/followers_1.json') or []
following = (load('connections/followers_and_following/following.json') or {}).get('relationships_following', [])
close_friends = load('connections/followers_and_following/close_friends.json') or []
unfollowed = load('connections/followers_and_following/recently_unfollowed_profiles.json') or {}
new_follows = [f for f in following if in_year(f['string_list_data'][0].get('timestamp', 0))]
new_followers = [f for f in followers if in_year(f['string_list_data'][0].get('timestamp', 0))]

# ---------- likes, watches, saves ----------
liked = activity_list('your_instagram_activity/likes/liked_posts.json', 'likes')
watched = activity_list('ads_information/ads_and_topics/videos_watched.json', 'watched', False)
saved = activity_list('your_instagram_activity/saved/saved_posts.json', 'saved')
story_views = activity_list('your_instagram_activity/story_interactions/stories_viewed.json', 'storyViews', False)
story_likes = activity_list('your_instagram_activity/story_interactions/story_likes.json', 'storyLikes')
emoji_reacts = [x for x in (load('your_instagram_activity/story_interactions/emoji_story_reactions.json') or []) if in_year(x['timestamp'])]
polls = [x for x in (load('your_instagram_activity/story_interactions/polls.json') or []) if in_year(x['timestamp'])]
quizzes_raw = load('your_instagram_activity/story_interactions/quizzes.json') or []
quizzes = [x for x in (quizzes_raw if isinstance(quizzes_raw, list) else [quizzes_raw]) if in_year(x.get('timestamp', 0))]
liked_comments = [x for x in (load('your_instagram_activity/likes/liked_comments.json') or {}).get('likes_comment_likes', [])
                  if in_year(x['string_list_data'][0].get('timestamp', 0))]
posts_viewed = activity_list('ads_information/ads_and_topics/posts_viewed.json', 'postsSeen', False)
ads_viewed = activity_list('ads_information/ads_and_topics/ads_viewed.json', 'adsSeen', False)

reels_liked = sum(1 for x in liked if '/reel/' in lv(x, 'URL'))

liked_by = Counter(o for o in map(owner, liked) if o)
watched_by = Counter(o for o in map(owner, watched) if o)
saved_by = Counter(o for o in map(owner, saved) if o)
stories_by = Counter(o for o in map(owner, story_views) if o)
story_liked_by = Counter(o for o in map(owner, story_likes) if o)
tag_feed = Counter(t for x in liked for t in tags(x))
tag_saved = Counter(t for x in saved for t in tags(x))
react_emoji = Counter(lv(x, 'Emoji') for x in emoji_reacts if lv(x, 'Emoji'))

# loyalty: creator you liked in the most distinct months
months_per_creator = defaultdict(set)
for x in liked:
    o = owner(x)
    if o:
        months_per_creator[o].add(dt(x['timestamp']).month)
loyal = sorted(months_per_creator.items(), key=lambda kv: (-len(kv[1]), -liked_by[kv[0]]))[:1]

# ---------- comments ----------
comments = []
for rel in ['your_instagram_activity/comments/post_comments_1.json']:
    for c in load(rel) or []:
        s = c.get('string_map_data', {})
        ts = s.get('Time', {}).get('timestamp', 0)
        if in_year(ts):
            comments.append(fix(s.get('Comment', {}).get('value', '')))
rc = load('your_instagram_activity/comments/reels_comments.json') or {}
for c in rc.get('comments_reels_comments', []) if isinstance(rc, dict) else []:
    s = c.get('string_map_data', {})
    if in_year(s.get('Time', {}).get('timestamp', 0)):
        comments.append(fix(s.get('Comment', {}).get('value', '')))
comment_emoji = Counter(e for c in comments for e in EMOJI_RE.findall(c))
emoji_only_comments = sum(1 for c in comments if c.strip() and not re.sub(EMOJI_RE, '', c).strip(' ️‍'))

# ---------- your own stories & posts ----------
st = (load('your_instagram_activity/media/stories.json') or {}).get('ig_stories', [])
my_stories = [s for s in st if in_year(s.get('creation_timestamp', 0))]
for s in my_stories:
    stamp(s['creation_timestamp'], 'stories')
cam = Counter()
for s in my_stories:
    md = s.get('media_metadata', {})
    ex = (md.get('photo_metadata') or md.get('video_metadata') or {}).get('exif_data', [{}])
    cam[(ex[0] if ex else {}).get('camera_position', 'unknown') or 'unknown'] += 1
story_month = Counter(dt(s['creation_timestamp']).month for s in my_stories)

posts = []
for p in load('your_instagram_activity/media/posts_1.json') or []:
    media = p.get('media', [])
    ts = p.get('creation_timestamp') or (media[0].get('creation_timestamp') if media else 0)
    if in_year(ts):
        posts.append({'ts': ts, 'caption': fix(p.get('title') or (media[0].get('title') if media else '') or ''),
                      'media': [m['uri'] for m in media]})
posts.sort(key=lambda p: p['ts'])

# ---------- messages ----------
me = full_name
threads = []
dm_sent = dm_recv = reels_out = reels_in = 0
my_emoji = Counter()
my_words = Counter()
my_reactions = Counter()
laughs = 0
dm_day = Counter()
late_night_sent = 0
first_msg = None
voice_notes = photos_sent = 0
for tdir in glob.glob(str(EXPORT / 'your_instagram_activity/messages/inbox/*')):
    files = sorted(glob.glob(tdir + '/message_*.json'))
    if not files:
        continue
    title = None
    parts = []
    t = {'sent': 0, 'received': 0, 'reels': 0, 'months': set()}
    for f in files:
        d = json.load(open(f, encoding='utf-8'))
        title = fix(d.get('title', '')) or title
        parts = d.get('participants', parts)
        for m in d.get('messages', []):
            ts = m['timestamp_ms']
            if not in_year(ts):
                continue
            mine = fix(m.get('sender_name')) == me
            content = fix(m.get('content', '')) or ''
            link = (m.get('share') or {}).get('link', '')
            is_reel = '/reel' in link
            stamp(ts, 'dms')
            dm_day[dt(ts).strftime('%Y-%m-%d')] += 1
            t['months'].add(dt(ts).month)
            if is_reel:
                t['reels'] += 1
            for r in m.get('reactions', []):
                if fix(r.get('actor')) == me:
                    my_reactions[fix(r.get('reaction'))] += 1
            if mine:
                t['sent'] += 1
                dm_sent += 1
                reels_out += is_reel
                if m.get('audio_files'):
                    voice_notes += 1
                if m.get('photos'):
                    photos_sent += 1
                h = dt(ts).hour
                if 0 <= h < 4:
                    late_night_sent += 1
                if content and 'sent an attachment' not in content and 'reacted' not in content:
                    my_emoji.update(EMOJI_RE.findall(content))
                    low = content.lower()
                    laughs += len(re.findall(r'\b(?:ha){2,}h?\b|\blol+\b|\blmao+\b|😂|🤣', low))
                    for w in re.findall(r"[a-z؀-ۿ']{3,}", low):
                        if w not in STOP:
                            my_words[w] += 1
                if first_msg is None or ts < first_msg['ts']:
                    first_msg = {'ts': ts, 'text': content[:80]}
            else:
                t['received'] += 1
                dm_recv += 1
                reels_in += is_reel
    total = t['sent'] + t['received']
    if total:
        threads.append({'name': title or 'Unknown', 'total': total, 'sent': t['sent'], 'received': t['received'],
                        'reels': t['reels'], 'group': len(parts) > 2, 'months': len(t['months'])})
threads.sort(key=lambda x: -x['total'])
busiest_dm_day = dm_day.most_common(1)[0] if dm_day else (None, 0)
# one value per calendar day, Jan 1 to the last day in the export
dm_daily = []
if dm_day:
    d0 = datetime(YEAR, 1, 1, tzinfo=TZ)
    last = max(dm_day)
    while d0.strftime('%Y-%m-%d') <= last:
        dm_daily.append(dm_day.get(d0.strftime('%Y-%m-%d'), 0))
        d0 += timedelta(days=1)

# ---------- discovery & algorithm ----------
searches = (load('logged_information/recent_searches/word_or_phrase_searches.json') or {}).get('searches_keyword', [])
search_terms = [fix(s['string_map_data']['Search']['value']) for s in searches]
music = []
for s in load('your_instagram_activity/saved/saved_music.json') or []:
    if not in_year(s.get('timestamp', 0)):
        continue
    music.append({'title': lv(s, 'Title'), 'artist': lv(s, 'Artist').replace(';', ', ')})
cats = load('ads_information/instagram_ads_and_businesses/other_categories_used_to_reach_you.json') or {}
ad_cats = [fix(v['value']) for x in cats.get('label_values', []) for v in x.get('vec', [])]
loc = load('personal_information/information_about_you/locations_of_interest.json') or {}
places = [fix(v['value']) for x in loc.get('label_values', []) for v in x.get('vec', [])]
links = [x for x in (load('logged_information/link_history/link_history.json') or []) if in_year(x.get('timestamp', 0))]
link_domains = Counter()
for x in links:
    m = re.match(r'https?://(?:www\.)?([^/?#]+)', lv(x, 'Website link that you visited'))
    if m:
        link_domains[m.group(1)] += 1

# ---------- time shape ----------
def hour_total(h):
    return sum(hourly[h].values())
peak_hour = max(range(24), key=hour_total)
quiet_hour = min(range(24), key=hour_total)
night = sum(hour_total(h) for h in (22, 23, 0, 1, 2, 3))
all_events = sum(hour_total(h) for h in range(24))
busiest_day = daily.most_common(1)[0]
active_days = len(daily)
WD = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

# ---------- media curation ----------
if MEDIA_OUT.exists():
    shutil.rmtree(MEDIA_OUT)
(MEDIA_OUT / 'stories').mkdir(parents=True)
(MEDIA_OUT / 'posts').mkdir(parents=True)
if avatar_src and (EXPORT / avatar_src).exists():
    shutil.copy(EXPORT / avatar_src, MEDIA_OUT / 'avatar.jpg')
jpg_stories = sorted([s for s in my_stories if s['uri'].endswith('.jpg') and (EXPORT / s['uri']).exists()],
                     key=lambda s: s['creation_timestamp'])
picked = []
if jpg_stories:
    step = max(1, len(jpg_stories) / 18)
    picked = [jpg_stories[int(i * step)] for i in range(min(18, len(jpg_stories)))]
story_media = []
for i, s in enumerate(picked):
    name = f'stories/s{i:02d}.jpg'
    shutil.copy(EXPORT / s['uri'], MEDIA_OUT / name)
    story_media.append({'src': f'/media/{name}', 'date': dt(s['creation_timestamp']).strftime('%b %d')})
post_media = []
for i, p in enumerate(posts):
    imgs = []
    for j, u in enumerate([u for u in p['media'] if u.endswith('.jpg')][:6]):
        name = f'posts/p{i}_{j}.jpg'
        if (EXPORT / u).exists():
            shutil.copy(EXPORT / u, MEDIA_OUT / name)
            imgs.append(f'/media/{name}')
    post_media.append({'date': dt(p['ts']).strftime('%b %d'), 'caption': p['caption'],
                       'count': len(p['media']), 'images': imgs})

# ---------- write ----------
month_names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
last_month = max(monthly) if monthly else 12
data = {
    'year': YEAR,
    'generatedFrom': EXPORT.name,
    'profile': {'username': username, 'name': full_name, 'bio': bio, 'avatar': '/media/avatar.jpg',
                'followers': len(followers), 'following': len(following), 'closeFriends': len(close_friends),
                'newFollows': len(new_follows), 'newFollowers': len(new_followers)},
    'totals': {
        'likes': len(liked), 'reelsLiked': reels_liked, 'postsLiked': len(liked) - reels_liked,
        'watched': len(watched), 'saved': len(saved), 'storyViews': len(story_views),
        'storyLikes': len(story_likes), 'emojiReactions': len(emoji_reacts), 'polls': len(polls),
        'quizzes': len(quizzes), 'comments': len(comments), 'likedComments': len(liked_comments),
        'postsSeen': len(posts_viewed), 'adsSeen': len(ads_viewed), 'linksOpened': len(links),
        'stories': len(my_stories), 'posts': len(posts),
        'dmSent': dm_sent, 'dmReceived': dm_recv, 'dmTotal': dm_sent + dm_recv,
        'reelsSent': reels_out, 'reelsReceived': reels_in, 'threads': len(threads),
        'voiceNotes': voice_notes, 'photosSent': photos_sent, 'laughs': laughs,
        'lateNightSent': late_night_sent, 'activeDays': active_days,
    },
    'monthly': [{'m': month_names[i - 1], 'likes': monthly[i]['likes'], 'dms': monthly[i]['dms'],
                 'stories': monthly[i]['stories'], 'saved': monthly[i]['saved'],
                 'all': sum(monthly[i].values())} for i in range(1, last_month + 1)],
    'hourly': [{'h': h, 'all': hour_total(h), 'dms': hourly[h]['dms'], 'likes': hourly[h]['likes']} for h in range(24)],
    'weekday': [{'d': WD[i], 'n': weekday[i]} for i in range(7)],
    'windows': windows,
    'peakHour': peak_hour, 'quietHour': quiet_hour,
    'nightShare': round(night / all_events, 3) if all_events else 0,
    'busiestDay': {'date': busiest_day[0], 'n': busiest_day[1]},
    'busiestDmDay': {'date': busiest_dm_day[0], 'n': busiest_dm_day[1]},
    'dmDaily': dm_daily,
    'creators': {'liked': top(liked_by, 8), 'watched': top(watched_by, 8), 'saved': top(saved_by, 6),
                 'stories': top(stories_by, 6), 'storyLiked': top(story_liked_by, 5),
                 'loyal': {'handle': loyal[0][0], 'months': len(loyal[0][1]), 'likes': liked_by[loyal[0][0]]} if loyal else None,
                 'distinctLiked': len(liked_by)},
    'tags': {'feed': top(tag_feed, 14, 'tag'), 'saved': top(tag_saved, 12, 'tag')},
    'threads': threads[:8],
    'groups': sum(1 for t in threads if t['group']),
    'emoji': {'dm': top(my_emoji, 8, 'e'), 'comments': top(comment_emoji, 5, 'e'),
              'reactions': top(my_reactions, 5, 'e'), 'stories': top(react_emoji, 5, 'e'),
              'emojiOnlyComments': emoji_only_comments},
    'words': top(my_words, 20, 'w'),
    'firstMessage': {'date': dt(first_msg['ts']).strftime('%b %d, %H:%M'), 'text': first_msg['text']} if first_msg else None,
    'camera': dict(cam), 'storyMonths': [story_month.get(i, 0) for i in range(1, 13)],
    'searches': search_terms[:10],
    'music': music[:8],
    'adCategories': ad_cats,
    'places': places,
    'linkDomains': top(link_domains, 5, 'd'),
    'storyMedia': story_media,
    'posts': post_media,
}
OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(json.dumps(data, ensure_ascii=False, indent=1))
print(f'wrote {OUT} ({OUT.stat().st_size // 1024} KB), {len(story_media)} stories, {len(post_media)} posts')
