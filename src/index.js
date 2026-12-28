// grow.flisk.si: paste a link, get a plan to find the first customers. No sign-in. Plans are kept 30 days at /p/<id>.
import { AVATAR } from './listen.js';
import OPENAPI from './openapi.json' with { type: 'json' };
import { trimEndChars } from './textutil.js';
import { TWEAKS, cleanBrief, cleanLinks, genericFollowers, githubRepo, httpUrl, makePlan, profileOf, rankerFor, rewriteItem, soonNetwork } from './plan.js';
import { feedback } from './feedback.js';
import { EXAMPLE } from './example.js';
import { page } from './page.js';
import { LANGS, SHELL, SITE, langFor, splitLang } from './i18n.js';
import { nextAsset, nextPage, notFoundPage } from './next.js';
import { cabinet } from './cabinet.js';
import { clicks } from './clicks.js';
import { withSecurityHeaders } from './security-headers.js';
import { ICON_SVG, TOUCH_PNG_BASE64 } from './icon.js';
import { OG_IMAGE_PNG } from './og-image.js';
import { cleanMessage, sendTrace, traced } from './trace.js';

const DAY_MS = 864e5;
// The limits a day start again at 00:00 UTC.
const untilTomorrow = () => ({ 'retry-after': String(Math.ceil((DAY_MS - (Date.now() % DAY_MS)) / 1000)) });
// Static crawler files: a day of browser/CDN caching saves a Worker invocation on every crawl.
const STATIC_CACHE = 'public, max-age=86400';
const json = (status, body, extra = {}) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'access-control-allow-origin': '*', ...extra } });
const html = (body, extra = {}, status = 200) => new Response(body, { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'self'; script-src 'self' 'unsafe-inline' https://flisk.si https://flisk.sh; style-src 'self' 'unsafe-inline' https://flisk.si; font-src 'self' https://flisk.si https://raw.githubusercontent.com; img-src 'self' data: https://flisk.si https://ranker.flisk.si; connect-src 'self' https://flisk.si https://*.flisk.si https://flisk.sh https://analytics.flisk.si; frame-ancestors https://analytics.flisk.si", ...extra } });
// The Astryx page serves its own script, styles and fonts, so font-src allows 'self'.
const nextHtml = (body, extra = {}) => html(body, { ...extra, 'content-security-policy': "default-src 'self'; script-src 'self' 'unsafe-inline' https://flisk.si https://flisk.sh; style-src 'self' 'unsafe-inline' https://flisk.si; font-src 'self' https://flisk.si https://raw.githubusercontent.com; img-src 'self' data: https://flisk.si https://ranker.flisk.si; connect-src 'self' https://flisk.si https://*.flisk.si https://flisk.sh https://analytics.flisk.si; frame-ancestors https://analytics.flisk.si" });
const today = () => new Date().toISOString().slice(0, 10);
const newId = () => [...crypto.getRandomValues(new Uint8Array(6))].map((b) => b.toString(16).padStart(2, '0')).join('');

const homeUrl = (l) => SITE + (l === 'en' ? '/' : `/${l}/`);
// Each language home lists every language, so search engines pair the translations.
const SITEMAP = '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">'
  + LANGS.map((l) => `<url><loc>${homeUrl(l)}</loc>${LANGS.map((a) => `<xhtml:link rel="alternate" hreflang="${a}" href="${homeUrl(a)}"/>`).join('')}<xhtml:link rel="alternate" hreflang="x-default" href="${SITE}/"/></url>`).join('')
  + '</urlset>';
const ROBOTS = 'User-agent: *\nAllow: /$\nAllow: /lv/$\nAllow: /hi/$\nAllow: /uk/$\nDisallow: /llms.txt\nDisallow: /p/\nDisallow: /lv/p/\nDisallow: /hi/p/\nDisallow: /uk/p/\nDisallow: /me\nDisallow: /auth/\nDisallow: /api/\nDisallow: /*?\n\nSitemap: https://grow.flisk.si/sitemap.xml\n';
const SECURITY_TXT = `Contact: https://github.com/flisk-sh/grow/security/advisories/new
Expires: 2028-06-01T00:00:00Z
Preferred-Languages: en
Canonical: https://grow.flisk.si/.well-known/security.txt
`;
const LLMS = `# Flisk Grow

> Paste a link to something you made and get a plan to find its first customers: who would buy it, where they are,
> 5 email drafts, 3 post drafts, whether AI search can read the page, and where to list it. Free, no sign-in.
> Nothing is sent for you.

- [Home](https://grow.flisk.si/)
- API: POST https://grow.flisk.si/api/plan with {"url": "https://..."} answers {"id", "plan"}; GET /api/plan/<id> reads a saved plan.
- [Description of the API](https://grow.flisk.si/openapi.json): OpenAPI 3.1, every call with its answers
- Saved plans live at https://grow.flisk.si/p/<id> for 30 days.
`;
const TOUCH_ICON_PNG = Uint8Array.from(atob(TOUCH_PNG_BASE64), (c) => c.charCodeAt(0));

// Per-visitor limit kept in the Cache API (free, no writes counted). Not exact under races, which is fine for a guard.
// What a shared plan's page shows before it loads: the host and a one-line summary. Null when the plan is gone or old.
async function shareOf(env, planId) {
  const row = await env.DB.prepare('SELECT url, data, created FROM plans WHERE id = ?').bind(planId).first();
  if (!row || Date.now() - row.created > 30 * DAY_MS) return null;
  let host = row.url; try { host = new URL(row.url).host; } catch { /* keep the link */ }
  let summary = ''; try { const d = JSON.parse(row.data); summary = String(d.product || d.account || '').slice(0, 200); } catch { /* no summary */ }
  return { host, summary };
}

async function visitorCount(ip, add, cache) {
  if (!cache) return 0;
  const key = new Request(`https://grow.flisk.si/__ip/${encodeURIComponent(ip)}/${today()}`);
  const hit = await cache.match(key);
  const n = hit ? Number(await hit.text()) || 0 : 0;
  if (add) await cache.put(key, new Response(String(n + 1), { headers: { 'cache-control': 'max-age=86400' } }));
  return n;
}

// The model: inference.flisk.si through its service binding, else a plain fetch with INFERENCE_KEY. Null when no key.
function modelFor(env, fetchImpl) {
  if (!env.INFERENCE_KEY) return null;
  return env.INFERENCE ? (u, init) => env.INFERENCE.fetch(u, init) : fetchImpl;
}

async function route(req, env, deps = {}) {
  const url = new URL(req.url);
  // /p/<id>/ is the same plan as /p/<id>.
  const bare = trimEndChars(url.pathname, '/');
  const path = bare !== url.pathname && /^\/(lv\/)?p\/[^/]+$/.test(bare) ? bare : url.pathname;
  const fetchImpl = deps.fetch || fetch;
  const cache = deps.cache === undefined ? globalThis.caches?.default : deps.cache;

  if (req.method === 'OPTIONS') return new Response(null, { headers: { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET, POST', 'access-control-allow-headers': 'content-type' } });
  if (path === '/robots.txt') return new Response(ROBOTS, { headers: { 'content-type': 'text/plain', 'cache-control': STATIC_CACHE } });
  if (path === '/.well-known/security.txt') return new Response(SECURITY_TXT, { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=86400' } });
  if (path === '/sitemap.xml') return new Response(SITEMAP, { headers: { 'content-type': 'application/xml', 'cache-control': STATIC_CACHE } });
  if (path === '/openapi.json') return new Response(JSON.stringify(OPENAPI), { headers: { 'content-type': 'application/json; charset=utf-8', 'access-control-allow-origin': '*', 'cache-control': 'public, max-age=300' } });
  if (path === '/llms.txt') return new Response(LLMS, { headers: { 'content-type': 'text/plain; charset=utf-8' } });
  if (path === '/icon.svg' || path === '/favicon.ico') return new Response(ICON_SVG, { headers: { 'content-type': 'image/svg+xml', 'cache-control': 'max-age=86400' } });
  if (path === '/apple-touch-icon.png') return new Response(TOUCH_ICON_PNG, { headers: { 'content-type': 'image/png', 'cache-control': 'public, max-age=86400' } });
  if (path === '/og.png') return new Response(OG_IMAGE_PNG, { headers: { 'content-type': 'image/png', 'cache-control': STATIC_CACHE } });
  if (path === '/health') return json(200, { ok: true });
  // A company's logo, fetched once and cached, so visitors' browsers only talk to grow.flisk.si.
  const lm = /^\/logo\/([a-z0-9.-]{3,80})$/.exec(path);
  if (lm) {
    const cacheable = cache && req.method === 'GET'; // the Cache API only stores GET answers
    const hit = cacheable && await cache.match(req);
    if (hit) return hit;
    const r = await fetchImpl(`https://icons.duckduckgo.com/ip3/${lm[1]}.ico`, { signal: AbortSignal.timeout(4000) }).catch(() => null);
    const res = new Response(r?.ok ? r.body : ICON_SVG, { headers: { 'content-type': r?.ok ? (r.headers.get('content-type') || 'image/x-icon') : 'image/svg+xml', 'cache-control': 'public, max-age=604800' } });
    if (cacheable && r?.ok) await cache.put(req, res.clone());
    return res;
  }
  // The photo on a post card, the same way: only from X's and Bluesky's own picture hosts, and only a picture.
  if (path === '/avatar' && req.method === 'GET') {
    const from = url.searchParams.get('u') || '';
    if (from.length > 300 || !AVATAR.test(from)) return new Response(null, { status: 404 });
    const hit = cache && await cache.match(req);
    if (hit) return hit;
    const r = await fetchImpl(from, { redirect: 'manual', signal: AbortSignal.timeout(4000) }).catch(() => null);
    const type = /^image\/(?:jpeg|png|webp)(?=;|$)/.exec(r?.headers.get('content-type') || '')?.[0];
    if (!r?.ok || !type) return new Response(null, { status: 404 });
    const res = new Response(r.body, { headers: { 'content-type': type, 'cache-control': 'public, max-age=86400', 'x-content-type-options': 'nosniff' } });
    if (cache) await cache.put(req, res.clone());
    return res;
  }
  const ck = await clicks(req, env); if (ck) return ck;
  const fb = await feedback(req, env); if (fb) return fb;
  const cab = await cabinet(req, env, { fetch: fetchImpl });
  if (cab) return cab;

  // The old /next preview now lives at /: send old links to the same page there.
  if (req.method === 'GET' || req.method === 'HEAD') {
    const old = /^\/next(\/example|\/p\/[0-9a-f]{12})?$/.exec(path);
    if (old) return new Response(null, { status: 301, headers: { location: (old[1] || '/') + url.search } });
  }

  // /lv -> /lv/ so each language home has one address.
  if ((req.method === 'GET' || req.method === 'HEAD') && LANGS.some((l) => l !== 'en' && path === '/' + l)) return new Response(null, { status: 301, headers: { location: path + '/' + url.search } });

  // The Astryx look: /, /example and /p/<id> (the built files live at /_app/).
  if (req.method === 'GET' || req.method === 'HEAD') {
    const asset = path.startsWith('/_app/') ? nextAsset(path) : null;
    if (asset) return asset;
    // A language lives under its own prefix (/lv/, /lv/example, /lv/p/<id>); an address without one follows the visitor.
    const lp = splitLang(path).path;
    const lang = langFor(req, url);
    if (lp === '/example') return nextHtml(nextPage({ planId: 'example', share: { host: SHELL[lang].example, summary: EXAMPLE.product }, index: false, lang }));
    if (lp === '/') {
      // A link with ?url= only fills the box: a plan costs a model call, so a person presses the button.
      // A filled-in or tracked link is never indexed: the page says so in a meta tag and, for crawlers that read only headers, here.
      const body = nextPage({ prefill: httpUrl(url.searchParams.get('url')), index: !url.search, lang });
      const head = req.method === 'HEAD';
      if (url.search) return nextHtml(head ? null : body, { 'x-robots-tag': 'noindex, nofollow' });

      const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(body));
      const tag = '"' + Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('') + '"';
      // Without a prefix the page depends on the visitor, so no shared cache may keep it.
      const headers = lp === path
        ? { 'cache-control': 'private, max-age=300', vary: 'Accept-Language, Cookie', etag: `W/${tag}` }
        : { 'cache-control': 'public, max-age=300', etag: `W/${tag}` };
      const matches = req.headers.get('if-none-match')?.split(',').some((value) => {
        const candidate = value.trim();
        return candidate === '*' || candidate.replace(/^W\//, '') === tag;
      });
      const response = nextHtml(matches || head ? null : body, headers);
      return matches ? new Response(null, { status: 304, headers: response.headers }) : response;
    }
    const np = /^\/p\/([0-9a-f]{12})$/.exec(lp);
    if (np) {
      const share = await shareOf(env, np[1]);
      return nextHtml(nextPage({ planId: np[1], share, index: false, lang }));
    }
    // Any other /p/ address: the home page with a 404 status, not bare text.
    if (/^\/p\/[^/]+$/.test(lp)) {
      const r = nextHtml(nextPage({ prefill: '', index: false, lang }));
      return new Response(r.body, { status: 404, headers: { ...Object.fromEntries(r.headers), 'x-robots-tag': 'noindex, nofollow' } });
    }
  }

  if (req.method === 'GET' && path === '/api/plan/example') return json(200, { id: 'example', created: 0, plan: EXAMPLE });

  // The previous design, kept at /classic (never indexed) while the new one beds in.
  if (req.method === 'GET' || req.method === 'HEAD') {
    if (path === '/classic/example') return html(page({ planId: 'example', share: { host: 'an example', summary: EXAMPLE.product } }), { 'x-robots-tag': 'noindex, nofollow' });
    const cm = /^\/classic(?:\/p\/([0-9a-f]{12}))?$/.exec(path);
    if (cm) {
      const planId = cm[1] || '';
      const share = planId ? await shareOf(env, planId) : null;
      return html(page({ planId, share, prefill: httpUrl(url.searchParams.get('url')) }), { 'x-robots-tag': 'noindex, nofollow' });
    }
  }

  const m = /^\/api\/plan\/([0-9a-f]{12})$/.exec(path);
  if (req.method === 'GET' && m) {
    const row = await env.DB.prepare('SELECT data, created FROM plans WHERE id = ?').bind(m[1]).first();
    if (!row || Date.now() - row.created > 30 * DAY_MS) return json(404, { error: 'This plan is not here. Plans are kept 30 days.' });
    return json(200, { id: m[1], created: row.created, plan: JSON.parse(row.data) });
  }

  // The path exists but takes only POST. Tell callers with a wrong method
  // apart from a path that does not exist at all.
  if (path === '/api/plan' && req.method !== 'POST')
    return json(405, { error: 'Send a POST to /api/plan with {"url": "https://..."}' }, { allow: 'POST' });

  if (req.method === 'POST' && path === '/api/plan') {
    let body;
    try { body = await req.json(); } catch { return json(400, { error: 'Send JSON: {"url": "https://..."}' }); }
    const link = httpUrl(body?.url);
    if (!link) return json(400, { error: 'Paste a full link that starts with https://' });
    const soon = soonNetwork(link);
    if (soon) return json(422, { error: `${soon} profile plans are coming soon. For now paste an X, Bluesky or Instagram profile, or the link to a site you built.`, soon });

    const about = String(body?.about ?? '').replace(/[\u0000-\u001f]+/g, ' ').trim().slice(0, 300);
    // The same link within a day gets the plan already made: no second model call (unless the owner added a line).
    // A saved general guide, a plan with thin emails and a plan made without reading the page are never reused:
    // the banners tell the maker to press again, and that has to start a fresh attempt.
    // Extra links (GitHub, X, docs ...) from the links bar: they make a new plan that reads them too.
    const links = profileOf(link) ? [] : cleanLinks(body?.links, link);
    // Who it is for, the price, the maker's name: asked before the plan, each optional.
    const brief = profileOf(link) ? null : cleanBrief(body?.brief);
    const known = about || links.length || brief ? null : await env.DB.prepare("SELECT id, data, created FROM plans WHERE url = ? AND created > ? AND data NOT LIKE '%\"generic\":true%' AND data NOT LIKE '%\"thinEmails\":true%' AND data NOT LIKE '%\"missing\":true%' AND data NOT LIKE '%\"pageRead\":false%' ORDER BY created DESC LIMIT 1").bind(link, Date.now() - DAY_MS).first();
    if (known) return json(200, { id: known.id, created: known.created, plan: JSON.parse(known.data), reused: true });

    const perVisitor = Number(env.PLANS_PER_VISITOR) || 3;
    const perDay = Number(env.PLANS_PER_DAY) || 20;
    const ip = req.headers.get('cf-connecting-ip') || 'local';
    if (await visitorCount(ip, false, cache) >= perVisitor) return json(429, { error: `You made ${perVisitor} plans today, the free limit. Come back tomorrow (00:00 UTC).` }, untilTomorrow());
    const used = (await env.DB.prepare('SELECT n FROM days WHERE day = ?').bind(today()).first())?.n ?? 0;
    if (used >= perDay) return json(429, { error: `Today's ${perDay} free plans are made. Come back tomorrow (00:00 UTC).` }, untilTomorrow());
    if (!env.INFERENCE_KEY) return json(503, { error: 'The model is not set up on this server yet.' });

    const model = modelFor(env, fetchImpl);
    const citable = env.CITABLE ? (u, init) => env.CITABLE.fetch(u, init) : fetchImpl;
    const ranker = env.RANKER ? (u, init) => env.RANKER.fetch(u, init) : fetchImpl;
    // Every plan shown gets an id and a /p/<id> link to share, the general guide too. Only model-written plans count toward the day's limit.
    const keep = async (plan) => {
      const id = newId(), created = Date.now();
      try { await env.DB.prepare('INSERT INTO plans (id, url, data, created) VALUES (?, ?, ?, ?)').bind(id, link, JSON.stringify(plan), created).run(); } catch { return { plan }; }
      return { id, created, plan };
    };
    const [out, rank] = await Promise.all([makePlan(link, { fetch: fetchImpl, model, citable, key: env.INFERENCE_KEY, about, links, brief }), rankerFor(githubRepo(link) ? link : links.find(githubRepo) || link, ranker)]);
    if (rank) for (const x of [out.plan, out.fallback]) if (x) x.ranker = rank;
    if (out.error === 'timeout' && profileOf(link)) return json(200, { ...(await keep({ url: link, ...genericFollowers(profileOf(link), about), tools: [] })), generic: true, slow: true });
    if (out.error === 'timeout' && out.fallback) return json(200, { ...(await keep(out.fallback)), generic: true, slow: true });
    if (out.error === 'timeout') return json(504, { error: 'The model took too long to answer. Press the button again in a minute.' });
    // Any other model failure also gives the general playbook: an owner gets something to do, and the trace keeps the fault visible.
    if (out.error) sendTrace(env, deps.ctx, { route: '/api/plan', kind: out.error === 'busy' ? 'capped' : 'error', why: out.error === 'busy' ? `${/daily|budget/i.test(out.message) ? 'the model budget is used up' : 'the free models are busy'}: served the general playbook` : `${cleanMessage(out.message)}: served the general playbook`, status: 200, expected: 'model', actual: 'playbook' });
    const general = out.error === 'busy' ? { generic: true } : { generic: true, slow: true };
    if (out.error && profileOf(link)) return json(200, { ...(await keep({ url: link, ...genericFollowers(profileOf(link), about), tools: [] })), ...general });
    if (out.error && out.fallback) return json(200, { ...(await keep(out.fallback)), ...general });
    if (out.error) return json(502, { error: 'The model did not give a usable plan. Press the button again.', detail: out.message });

    const id = newId(), created = Date.now();
    await env.DB.batch([
      env.DB.prepare('INSERT INTO plans (id, url, data, created) VALUES (?, ?, ?, ?)').bind(id, link, JSON.stringify(out.plan), created),
      env.DB.prepare('INSERT INTO days (day, n) VALUES (?, 1) ON CONFLICT(day) DO UPDATE SET n = n + 1').bind(today()),
    ]);
    await visitorCount(ip, true, cache);
    return json(200, { id, created, plan: out.plan });
  }

  // Rewrite one email, post or place of a saved plan; the rest of the plan stays. A small model call, so it has
  // its own limits: per visitor a day, and for the whole site a day.
  if (req.method === 'POST' && path === '/api/rewrite') {
    let b; try { b = await req.json(); } catch { return json(400, { error: 'Send JSON' }); }
    const id = String(b?.id || ''), kind = String(b?.kind || ''), index = Number(b?.index);
    if (!/^[0-9a-f]{12}$/.test(id) || !['email', 'post', 'place'].includes(kind) || !Number.isInteger(index) || index < 0 || index > 9) return json(400, { error: 'id, kind (email, post or place) and index are needed' });
    const row = await env.DB.prepare('SELECT data, created FROM plans WHERE id = ?').bind(id).first();
    if (!row || Date.now() - row.created > 30 * DAY_MS) return json(404, { error: 'This plan is not here. Plans are kept 30 days.' });
    const plan = JSON.parse(row.data);
    if (plan.generic) return json(400, { error: 'This is the general guide. Make a plan for your link first.' });
    const ip = req.headers.get('cf-connecting-ip') || 'local';
    const perVisitor = Number(env.REWRITES_PER_VISITOR) || 20, perDay = Number(env.REWRITES_PER_DAY) || 300;
    if (await visitorCount('rw:' + ip, false, cache) >= perVisitor) return json(429, { error: `You rewrote ${perVisitor} items today, the free limit. Come back tomorrow (00:00 UTC).` }, untilTomorrow());
    const used = (await env.DB.prepare('SELECT n FROM days WHERE day = ?').bind('rw:' + today()).first())?.n ?? 0;
    if (used >= perDay) return json(429, { error: "Today's free rewrites are used. Come back tomorrow (00:00 UTC)." }, untilTomorrow());
    const model = modelFor(env, fetchImpl);
    if (!model) return json(503, { error: 'The model is not set up on this server yet.' });
    const tweak = b?.tweak ? (Object.hasOwn(TWEAKS, b.tweak) ? TWEAKS[b.tweak] : null) : String(b?.note ?? '').replace(/[\u0000-\u001f]+/g, ' ').trim().slice(0, 120);
    if (tweak === null) return json(400, { error: 'Unknown change. Pick one from the list.' });
    const out = await rewriteItem(plan, kind, index, { model, key: env.INFERENCE_KEY, note: b?.note, tweak });
    if (out.error) return json(502, { error: 'The model did not give a usable rewrite. Press again.', detail: out.message });
    const field = { email: 'emails', post: 'posts', place: 'places' }[kind];
    plan[field][index] = out.item;
    await env.DB.batch([
      env.DB.prepare('UPDATE plans SET data = ? WHERE id = ?').bind(JSON.stringify(plan), id),
      env.DB.prepare('INSERT INTO days (day, n) VALUES (?, 1) ON CONFLICT(day) DO UPDATE SET n = n + 1').bind('rw:' + today()),
    ]);
    await visitorCount('rw:' + ip, true, cache);
    return json(200, { item: out.item, plan });
  }

  if (path.startsWith('/api/')) return json(404, { error: 'not found' });
  if (req.method === 'GET' && path !== '/api' && !path.startsWith('/_app/')) {
    return html(notFoundPage(langFor(req, url)), { 'x-robots-tag': 'noindex, nofollow' }, 404);
  }
  return new Response('Not found', { status: 404, headers: { 'content-type': 'text/plain' } });
}

// Every response, whatever route made it, leaves with the baseline security headers.
export async function handle(req, env, deps = {}) {
  // HEAD is routed exactly as GET (same status and headers, whatever the route), then the body is dropped.
  const head = req.method === 'HEAD';
  const res = withSecurityHeaders(await route(head ? new Request(req, { method: 'GET' }) : req, env, deps));
  if (head) return new Response(null, { status: res.status, statusText: res.statusText, headers: res.headers });
  return res;
}

// A problem goes to traces.flisk.si, also one of a page in the visitor's browser (src/trace.js).
const handler = traced((req, env, ctx) => handle(req, env, { ctx }), { browser: true });

export default {
  fetch: async (req, env, ctx) => withSecurityHeaders(await handler(req, env, ctx)),
  // Daily: drop plans older than 30 days and old day counters.
  async scheduled(_e, env) {
    await env.DB.batch([
      env.DB.prepare('DELETE FROM plans WHERE created < ?').bind(Date.now() - 30 * DAY_MS),
      env.DB.prepare('DELETE FROM days WHERE substr(day, -10) < ?').bind(new Date(Date.now() - 30 * DAY_MS).toISOString().slice(0, 10)),
      env.DB.prepare('DELETE FROM feedback WHERE day < ?').bind(new Date(Date.now() - 365 * DAY_MS).toISOString().slice(0, 10)),
    ]);
  },
};
