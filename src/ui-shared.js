// Browser-side logo helpers shared by the plan page and the cabinet (both inline them into a <script>).
// Raw strings: no template placeholders and no backslashes of their own, so they paste into String.raw as-is.
export const LOGO_HEAD = String.raw`const $ = (s) => document.querySelector(s);
const el = (tag, cls, txt) => { const n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; };
const LOGO_HOSTS = { 'hacker news': 'news.ycombinator.com', 'hacker news (show hn)': 'news.ycombinator.com', 'show hn': 'news.ycombinator.com', bluesky: 'bsky.app', github: 'github.com', reddit: 'reddit.com', 'product hunt': 'producthunt.com', saashub: 'saashub.com', alternativeto: 'alternativeto.net', betalist: 'betalist.com', toolradar: 'toolradar.com', uneed: 'uneed.best', devhunt: 'devhunt.org', foundrlist: 'foundrlist.com', launchamp: 'launchamp.eu', 'fazier': 'fazier.com', 'dang.ai': 'dang.ai', 'turbo0': 'turbo0.com', 'launchigniter': 'launchigniter.com', 'startupbase': 'startupbase.io', toolpotion: 'toolpotion.ai', aichief: 'aichief.com', sourceforge: 'sourceforge.net', 'x': 'x.com', twitter: 'x.com', linkedin: 'linkedin.com', 'indie hackers': 'indiehackers.com', 'dev.to': 'dev.to', discord: 'discord.com', youtube: 'youtube.com', 'stack overflow': 'stackoverflow.com', medium: 'medium.com', slack: 'slack.com', mastodon: 'joinmastodon.org', lobsters: 'lobste.rs', 'lobste.rs': 'lobste.rs', citable: 'citable.flisk.si', 'readme score': 'readme.flisk.si', 'flisk analytics': 'analytics.flisk.si' };
const logoHost = (name, url) => { const n = String(name || '').toLowerCase().trim(); const k = Object.keys(LOGO_HOSTS).find((x) => n === x || n.startsWith(x + ' ') || n.startsWith('r/') && x === 'reddit'); if (k) return LOGO_HOSTS[k]; try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; } };
const logo = (name, url) => { const h = logoHost(name, url); const i = document.createElement('img'); i.className = 'logo'; i.alt = ''; i.width = 16; i.height = 16; i.loading = 'lazy'; if (h) i.src = '/logo/' + h; else i.hidden = true; i.onerror = () => { i.hidden = true; }; return i; };
const named = (tag, cls, name, url) => { const n = el(tag, cls); n.append(logo(name, url), document.createTextNode(name)); return n; };
`;

export const LOGO_BODY = String.raw`const LOGO_RE = new RegExp('(?<![\\w.])(' + Object.keys(LOGO_WORDS).sort((a, b) => b.length - a.length).map((w) => w.replace(/\\/g, "\\\\").replace(/\./g, '\\.')).join('|') + ')(?![\\w])', 'g');
// Puts a logo before every company name in the page's text, after each render.
function logoize(root) {
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: (t) => { const p = t.parentElement; if (!p || p.closest('script,style,textarea,input,select,option,.nologo')) return NodeFilter.FILTER_REJECT; if (t.previousSibling?.classList?.contains('logo')) return NodeFilter.FILTER_REJECT; LOGO_RE.lastIndex = 0; return LOGO_RE.test(t.data) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT; } });
  const todo = []; while (walk.nextNode()) todo.push(walk.currentNode);
  for (const t of todo) {
    const frag = document.createDocumentFragment(); let last = 0; LOGO_RE.lastIndex = 0;
    for (const m of t.data.matchAll(LOGO_RE)) { frag.append(t.data.slice(last, m.index)); const i = document.createElement('img'); i.className = 'logo'; i.alt = ''; i.width = 16; i.height = 16; i.loading = 'lazy'; i.src = '/logo/' + LOGO_WORDS[m[1]]; i.onerror = () => { i.hidden = true; }; frag.append(i, m[1]); last = m.index + m[1].length; }
    frag.append(t.data.slice(last)); t.replaceWith(frag);
  }
}
let logoBusy = false;
new MutationObserver(() => { if (logoBusy) return; logoBusy = true; requestAnimationFrame(() => { logoize(document.body); logoBusy = false; }); }).observe(document.documentElement, { childList: true, subtree: true });
document.addEventListener('DOMContentLoaded', () => logoize(document.body));`;
