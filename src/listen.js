import { stripTags } from './textutil.js';
// Social listening: find posts from the last weeks where people talk about the problem a site solves.
// Free public search only: Hacker News (Algolia), Bluesky (public AppView) and GitHub issues. Reddit blocks
// servers, so the cabinet gives a Reddit search link instead. Nothing is posted for anyone.

const UA = 'FliskGrow/1.0 (+https://grow.flisk.si)';
const clip = (v, n) => stripTags(String(v ?? ''), ' ').replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim().slice(0, n);

// Up to 4 short phrases from a comma or line separated string.
export function parseKeywords(s) {
  return [...new Set(String(s ?? '').split(/[,\n]/).map((k) => k.replace(/[^\p{L}\p{N} .+#-]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 60)).filter((k) => k.length >= 3))].slice(0, 4);
}

// A post's text is kept short. The piece kept is the one with the phrase in it, so a phrase far down a long post
// still counts, here and every time the saved lead is read again.
function around(v, q, n = 400) {
  const all = clip(v, 20000);
  const at = all.search(phrase(q));
  if (at < 0 || at + q.length + 20 < n) return all.slice(0, n);
  return `…${all.slice(Math.max(0, at - 120), at - 120 + n - 1)}`;
}
// Ask each search for the phrase as written. Without quotes it answers with any post that has the words somewhere,
// those fill the whole page of results and mentions() below then drops every one.
const quoted = (q) => encodeURIComponent(`"${q}"`);

async function getJson(fetchImpl, url, headers = {}) {
  try {
    const r = await fetchImpl(url, { headers: { accept: 'application/json', 'user-agent': UA, ...headers }, signal: AbortSignal.timeout(8000) });
    return r.ok ? await r.json() : null;
  } catch { return null; }
}

export async function searchHN(q, since, fetchImpl) {
  const j = await getJson(fetchImpl, `https://hn.algolia.com/api/v1/search_by_date?query=${quoted(q)}&tags=(story,comment)&hitsPerPage=30&typoTolerance=false&advancedSyntax=true&numericFilters=created_at_i>${Math.floor(since / 1000)}`);
  return (j?.hits || []).map((h) => ({
    source: 'Hacker News',
    url: `https://news.ycombinator.com/item?id=${h.objectID}`,
    title: clip(h.title || h.story_title || '', 160),
    text: around(h.comment_text || h.story_text || h.title || '', q),
    author: clip(h.author, 60),
    author_url: h.author ? `https://news.ycombinator.com/user?id=${encodeURIComponent(h.author)}` : '',
    at: (h.created_at_i || 0) * 1000,
    // A comment also names its story; the points and the link belong to a story only.
    card: h.title ? postExtras({ link: h.url, likes: h.points, replies: h.num_comments }) : null,
  }));
}

// The only two places a profile picture may come from. The card asks for it at /avatar, so a visitor's browser never talks to them.
export const AVATAR = /^https:\/\/(?:pbs\.twimg\.com\/profile_images\/[\w./-]+|cdn\.bsky\.app\/img\/avatar_thumbnail\/plain\/[\w:.%-]+\/[\w@.-]+)$/;

// What makes a post card look like the real one, as JSON, or null. A count the network did not give is left out, never 0.
export function postExtras(p) {
  const out = {};
  if (typeof p.avatar === 'string' && p.avatar.length <= 300 && AVATAR.test(p.avatar)) out.avatar = p.avatar;
  if (p.verified === true) out.verified = true;
  if (typeof p.link === 'string' && p.link.length <= 500 && /^https?:\/\//i.test(p.link)) out.link = p.link;
  if (typeof p.community === 'string' && /^\w{2,30}$/.test(p.community)) out.community = p.community;
  for (const k of ['replies', 'reposts', 'likes']) if (Number.isSafeInteger(p[k]) && p[k] >= 0) out[k] = p[k];
  return Object.keys(out).length ? JSON.stringify(out) : null;
}

export async function searchBluesky(q, since, fetchImpl) {
  const j = await getJson(fetchImpl, `https://api.bsky.app/xrpc/app.bsky.feed.searchPosts?q=${quoted(q)}&limit=15&sort=latest&since=${new Date(since).toISOString()}`);
  return (j?.posts || []).map((p) => {
    const handle = clip(p.author?.handle, 80);
    return {
      source: 'Bluesky',
      url: `https://bsky.app/profile/${handle}/post/${String(p.uri || '').split('/').pop()}`,
      title: '',
      text: around([p.record?.text, p.record?.embed?.external?.title, p.record?.embed?.external?.uri].filter(Boolean).join(' '), q),
      author: clip(p.author?.displayName || handle, 60),
      author_url: `https://bsky.app/profile/${handle}`,
      at: Date.parse(p.record?.createdAt || p.indexedAt) || 0,
      card: postExtras({ avatar: p.author?.avatar?.replace('/img/avatar/', '/img/avatar_thumbnail/'), verified: p.author?.verification?.verifiedStatus === 'valid' || p.author?.verification?.trustedVerifierStatus === 'valid', replies: p.replyCount, reposts: p.repostCount, likes: p.likeCount }),
    };
  }).filter((l) => l.text);
}

export async function searchGitHub(q, since, fetchImpl) {
  const day = new Date(since).toISOString().slice(0, 10);
  const j = await getJson(fetchImpl, `https://api.github.com/search/issues?q=${encodeURIComponent(`"${q}" in:title,body is:issue created:>${day}`)}&sort=created&order=desc&per_page=10`, { accept: 'application/vnd.github+json' });
  return (j?.items || []).map((i) => ({
    source: 'GitHub',
    url: i.html_url,
    title: clip(i.title, 160),
    text: around(i.body, q),
    author: clip(i.user?.login, 60),
    author_url: i.user?.html_url || '',
    at: Date.parse(i.created_at) || 0,
  }));
}

// A post counts only when a phrase appears in it as written: its words as whole words, side by side and in
// order ("free page hosting" matches "Free page hosting!", not a post that only has "free", "page" and
// "hosting" somewhere). Search engines AND the words in any order and also
// return near misses ("flisk" -> "flicker"), so this check runs on what comes back.
const esc = (w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const SEP = '[^\\p{L}\\p{N}]+';
const phrase = (k) => {
  const body = k.toLowerCase().split(' ').filter(Boolean).map(esc).join(SEP);
  return new RegExp(`(?<![\\p{L}\\p{N}])${body}(?![\\p{L}\\p{N}])`, 'iu');
};
export function mentions(lead, keywords) {
  const hay = `${lead.title} ${lead.text}`.toLowerCase();
  return keywords.some((k) => k.trim() && phrase(k).test(hay));
}

// Copy-pasted promo posts (the same text from several accounts) count once.
const gist = (l) => `${l.title} ${l.text}`.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim().slice(0, 80);

// Your own posts and bots are not customers: drop authors you name, bots, and GitHub issues in repos
// whose owner is one you name (or starts with it, so "flisk" also drops flisk-sh).
export function notOwn(lead, { authors = [], owners = [] } = {}) {
  const a = String(lead.author).toLowerCase();
  if (/\[bot\]$|-bot$/.test(a) || authors.some((x) => x && x.toLowerCase() === a)) return false;
  const owner = lead.source === 'GitHub' ? (/^https:\/\/github\.com\/([^/]+)\//.exec(lead.url)?.[1] || '').toLowerCase() : '';
  return !(owner && owners.some((o) => o && (owner === o.toLowerCase() || owner.startsWith(`${o.toLowerCase()}-`))));
}

// All sources for all keywords, newest first, one row per post. Sources that fail just give nothing.
export async function listen(keywords, { fetch: fetchImpl, days = 30, now = Date.now(), exclude = {} } = {}) {
  const since = now - days * 864e5;
  const runs = keywords.flatMap((q) => [searchHN(q, since, fetchImpl), searchBluesky(q, since, fetchImpl), searchGitHub(q, since, fetchImpl)]);
  const seen = new Set();
  const gists = new Set();
  const out = [];
  for (const l of (await Promise.all(runs)).flat().sort((a, b) => b.at - a.at)) {
    if (!l.url || l.at < since || !mentions(l, keywords) || !notOwn(l, exclude) || seen.has(l.url)) continue;
    const g = gist(l);
    if (gists.has(g)) continue;
    seen.add(l.url);
    gists.add(g);
    out.push(l);
  }
  return out.slice(0, 60);
}

export const redditSearch = (keywords) => `https://www.reddit.com/search/?q=${encodeURIComponent(keywords.map((k) => `"${k}"`).join(' OR '))}&sort=new&t=week`;
