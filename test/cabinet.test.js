import { describe, expect, test } from 'bun:test';
import { handle } from '../src/index.js';
import { listen, mentions, parseKeywords } from '../src/listen.js';
import { fakeD1 } from './fake-d1.js';
import { apiCall, hostOf, sessionCookie, signedCookie } from './fixtures.js';

const now = Date.now();
const hn = { hits: [{ objectID: '1', title: 'Need a readme checker', author: 'ann', created_at_i: Math.floor(now / 1000) - 3600 }, { objectID: '2', title: 'old', author: 'bob', created_at_i: 1 }] };
const bsky = { posts: [{ uri: 'at://did:x/app.bsky.feed.post/abc', author: { handle: 'cat.bsky.social', displayName: 'Cat' }, record: { text: 'any good readme checker?', createdAt: new Date(now - 7200e3).toISOString() } }] };
const gh = { items: [{ html_url: 'https://github.com/o/r/issues/3', title: 'README checker lint', body: 'want <b>checks</b>', user: { login: 'dan', html_url: 'https://github.com/dan' }, created_at: new Date(now - 60e3).toISOString() }] };
const fakeFetch = async (u) => {
  const { hostname, pathname } = new URL(String(u));
  const body = hostname === 'hn.algolia.com' ? hn : hostname === 'api.bsky.app' ? bsky : hostname === 'api.github.com' && pathname.startsWith('/search') ? gh : null;
  return body ? new Response(JSON.stringify(body)) : new Response('no', { status: 500 });
};
const env = () => ({ DB: fakeD1(), SESSION_SECRET: 'test-secret' });
const O = 'https://grow.flisk.si';
const byText = (a, b) => a.localeCompare(b);

const deps = { fetch: fakeFetch, cache: null };
const session = (e) => sessionCookie(e, deps);
const call = (e, cookie, path, body) => apiCall(e, cookie, path, body, deps);
// The HMAC the server puts on a token, made here so a test can issue a token with any issued-at time.
const macOf = async (secret, value) => {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(value)));
  return btoa(String.fromCharCode(...sig)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
// A cookie for `id` issued at unix time `iat` (seconds), signed with the test secret.
const forged = async (secret, id, iat) => `grow_s=${encodeURIComponent(`${id}.${iat}.${await macOf(secret, `${id}.${iat}`)}`)}`;

describe('listen', () => {
  test('merges sources, drops old posts, newest first, strips HTML', async () => {
    const out = await listen(['readme checker'], { fetch: fakeFetch, now });
    expect(out.map((l) => l.source)).toEqual(['GitHub', 'Hacker News', 'Bluesky']);
    expect(out[0].text).toBe('want checks');
    expect(out[2].url).toBe('https://bsky.app/profile/cat.bsky.social/post/abc');
  });
  test('drops near misses, bots and your own repos', async () => {
    const f = async (u) => new Response(JSON.stringify(hostOf(u) === 'api.github.com' ? { items: [
      { html_url: 'https://github.com/flisk-sh/x/issues/1', title: 'flisk ci', body: '', user: { login: 'me' }, created_at: new Date(now).toISOString() },
      { html_url: 'https://github.com/o/r/issues/2', title: 'flisk run', body: '', user: { login: 'github-actions[bot]' }, created_at: new Date(now).toISOString() },
      { html_url: 'https://github.com/o/r/issues/3', title: 'flisk crashes', body: '', user: { login: 'zed' }, created_at: new Date(now).toISOString() },
    ] } : hostOf(u) === 'hn.algolia.com' ? { hits: [{ objectID: '9', title: 'OLED flicker', author: 'x', created_at_i: Math.floor(now / 1000) }] } : {}));
    const out = await listen(['flisk'], { fetch: f, now, exclude: { owners: ['flisk'] } });
    expect(out.map((l) => l.url)).toEqual(['https://github.com/o/r/issues/3']);
  });
  test('a phrase must appear together, in order; scattered words do not count', () => {
    const k = ['free page hosting', 'share code as link'];
    const m = (text) => mentions({ title: '', text }, k);
    expect(m('Looking for free page hosting for a demo')).toBe(true);
    expect(m('Free Page-Hosting, anyone?')).toBe(true);
    expect(m('We made a FREE 16-page Thanksgiving Hosting Guide with a little inspiration for your table')).toBe(false);
    expect(m('I hope hosting becomes free and the page spam goes away')).toBe(false);
    expect(m('Opening a ChatGPT share link could run code as you')).toBe(false);
  });
  test('the same promo text from several accounts counts once', async () => {
    const post = (h) => ({ uri: `at://x/app.bsky.feed.post/${h}`, author: { handle: h }, record: { text: 'free page hosting, use coupon code BLUESKY26', createdAt: new Date(now).toISOString() } });
    const f = async (u) => new Response(JSON.stringify(hostOf(u) === 'api.bsky.app' ? { posts: [post('a'), post('b')] } : {}));
    expect((await listen(['free page hosting'], { fetch: f, now })).length).toBe(1);
  });
  test('keeps the newest copy of a lead across sources', async () => {
    const title = 'Need a readme checker';
    const newer = 'https://github.com/o/r/issues/4';
    const f = async (u) => {
      const host = new URL(u).hostname;
      if (host === 'hn.algolia.com') {
        return Response.json({ hits: [{ objectID: '7', title, author: 'ann', created_at_i: Math.floor(now / 1000) - 3600 }] });
      }
      if (host === 'api.github.com') {
        return Response.json({ items: [{ html_url: newer, title, body: title, user: { login: 'dan' }, created_at: new Date(now).toISOString() }] });
      }
      return Response.json({});
    };
    const out = await listen(['readme checker'], { fetch: f, now });
    expect(out.map((l) => l.url)).toEqual([newer]);
  });
  test('a failing source gives nothing, not an error', async () => {
    expect(await listen(['x y z'], { fetch: async () => { throw new Error('down'); }, now })).toEqual([]);
  });
  test('parseKeywords keeps up to 4 clean phrases', () => {
    expect(parseKeywords('readme, a, <script>x</script>, one,two,three,four')).toEqual(['readme', 'script x script', 'one', 'two']);
  });
});

describe('cabinet', () => {
  test('a pasted post joins the list and stays, though it uses none of the phrases', async () => {
    const asked = [];
    let answer = () => Response.json({ url: 'https://x.com/ann/status/1', network: 'x', author: 'Ann', handle: 'ann', authorUrl: 'https://x.com/ann', text: 'loading is now thinking\n\nhi', date: '2025-09-05', avatar: 'https://pbs.twimg.com/profile_images/1/a_bigger.jpg', verified: true, replies: 0, likes: 9812 });
    const e = { ...env(), LINK_PREVIEW: { fetch: async (u) => { asked.push(String(u)); return answer(); } } };
    const c = await session(e);
    const { id } = await (await call(e, c, '/api/sites', { url: 'https://readme.flisk.si/' })).json();
    expect((await call(e, c, `/api/sites/${id}/leads`, { url: 'https://twitter.com/ann/status/1?s=20' })).status).toBe(200);
    expect(asked).toEqual(['https://link-preview.flisk.si/api/post?url=https%3A%2F%2Ftwitter.com%2Fann%2Fstatus%2F1%3Fs%3D20']);
    await call(e, c, `/api/sites/${id}/listen`, {});
    const mine = (await (await call(e, c, `/api/sites/${id}/leads`)).json()).leads.filter((l) => l.source === 'X');
    expect(mine).toHaveLength(1);
    expect(mine[0]).toMatchObject({ url: 'https://x.com/ann/status/1', author: 'Ann', text: 'loading is now thinking\n\nhi', at: Date.parse('2025-09-05'), status: 'new' });
    expect(JSON.parse(mine[0].card)).toEqual({ avatar: 'https://pbs.twimg.com/profile_images/1/a_bigger.jpg', verified: true, replies: 0, likes: 9812 });

    answer = () => Response.json({ error: 'gone' }, { status: 404 });
    expect((await call(e, c, `/api/sites/${id}/leads`, { url: 'https://x.com/ann/status/2' })).status).toBe(404);
    answer = () => new Response('<html>', { status: 200 });
    expect((await call(e, c, `/api/sites/${id}/leads`, { url: 'https://x.com/ann/status/2' })).status).toBe(502);
    const other = await session(e);
    expect((await call(e, other, `/api/sites/${id}/leads`, { url: 'https://x.com/ann/status/3' })).status).toBe(404);
  });
  test('a database from before the card column gets it, and keeps its posts', async () => {
    const e = env();
    const c = await session(e);
    const { id } = await (await call(e, c, '/api/sites', { url: 'https://readme.flisk.si/' })).json();
    e.DB.raw.exec('ALTER TABLE leads DROP COLUMN card');
    e.DB.raw.query("INSERT INTO leads (site_id, url, source, title, text, author, at, status, found) VALUES (?, 'https://b/1', 'Bluesky', '', 'x', 'x', ?, 'replied', 1)").run(id, now);
    const { leads } = await (await call(e, c, `/api/sites/${id}/leads`)).json();
    expect(leads).toHaveLength(1);
    expect(leads[0].card).toBeNull();
  });
  test('/avatar gives a picture from X or Bluesky and nothing else', async () => {
    const asked = [];
    let type = 'image/jpeg';
    const get = (u) => handle(new Request('https://grow.flisk.si/avatar?u=' + encodeURIComponent(u)), env(), { fetch: async (x) => { asked.push(x); return new Response('x', { headers: { 'content-type': type } }); } });
    expect((await get('https://pbs.twimg.com/profile_images/1/a_bigger.jpg')).headers.get('content-type')).toBe('image/jpeg');
    expect((await get('https://cdn.bsky.app/img/avatar_thumbnail/plain/did:plc:1/abc')).status).toBe(200);
    type = 'image/svg+xml';
    expect((await get('https://pbs.twimg.com/profile_images/1/a.svg')).status).toBe(404);
    asked.length = 0;
    for (const bad of ['', 'https://evil.example/a.jpg', 'https://pbs.twimg.com.evil.example/profile_images/a.jpg', 'https://pbs.twimg.com/profile_images/a.jpg?x=https://e', 'http://127.0.0.1/']) expect((await get(bad)).status).toBe(404);
    expect(asked).toEqual([]);
  });
  test('an old post is seen after pasting, also when 300 newer ones are in the list', async () => {
    const posts = { 1: '2020-01-01', 2: '2019-01-01' };
    const e = { ...env(), LINK_PREVIEW: { fetch: async (u) => { const n = String(u).slice(-1); return Response.json({ url: `https://x.com/ann/status/${n}`, network: 'x', author: 'Ann', authorUrl: 'https://x.com/ann', text: 'old', date: posts[n] }); } } };
    const c = await session(e);
    const { id } = await (await call(e, c, '/api/sites', { url: 'https://readme.flisk.si/' })).json();
    await e.DB.batch(Array.from({ length: 300 }, (_, i) => e.DB.prepare("INSERT INTO leads (site_id, url, source, title, text, author, author_url, at, status, found) VALUES (?, ?, 'Bluesky', '', 'x', 'x', '', ?, 'replied', ?)").bind(id, `https://b/${i}`, now, now)));
    const top = async () => (await (await call(e, c, `/api/sites/${id}/leads`)).json()).leads.map((l) => l.url);
    await call(e, c, `/api/sites/${id}/leads`, { url: 'https://x.com/ann/status/1' });
    expect((await top())[0]).toBe('https://x.com/ann/status/1');
    await Bun.sleep(2);
    await call(e, c, `/api/sites/${id}/leads`, { url: 'https://x.com/ann/status/2' });
    expect((await top()).slice(0, 2)).toEqual(['https://x.com/ann/status/2', 'https://x.com/ann/status/1']);
    await Bun.sleep(2);
    await call(e, c, `/api/sites/${id}/leads`, { url: 'https://x.com/ann/status/1' });
    expect((await top())[0]).toBe('https://x.com/ann/status/1');
  });
  test('a visitor gets a cabinet, adds a site, finds people, marks one, tracks a listing', async () => {
    const e = env(); const c = await session(e);
    expect((await (await call(e, c, '/api/me')).json()).sites).toEqual([]);
    const add = await call(e, c, '/api/sites', { url: 'https://readme.flisk.si/' });
    const { id } = await add.json();
    expect(id).toMatch(/^[0-9a-f]{12}$/);
    const l = await (await call(e, c, `/api/sites/${id}/listen`, {})).json();
    expect(l.added).toBe(3);
    expect((await (await call(e, c, `/api/sites/${id}/listen`, {})).json()).next).toBeGreaterThan(0);
    const d = await (await call(e, c, `/api/sites/${id}/leads`)).json();
    expect(d.leads).toHaveLength(3);
    expect(d.reddit).toContain('reddit.com/search');
    expect((await call(e, c, '/api/leads', { site: id, url: d.leads[0].url, status: 'replied' })).status).toBe(200);
    expect((await call(e, c, '/api/listings', { site: id, place: 'Product Hunt', status: 'live', link: 'https://www.producthunt.com/posts/x' })).status).toBe(200);
    const me = await (await call(e, c, '/api/me')).json();
    expect(me.sites[0].new_leads).toBe(2);
    expect(me.sites[0].listed).toBe(1);
  });
  test('old loose matches vanish when the list is read, answered ones stay', async () => {
    const e = env(); const c = await session(e);
    const { id } = await (await call(e, c, '/api/sites', { url: 'https://hosting.example/' })).json();
    await call(e, c, `/api/sites/${id}/keywords`, { keywords: 'free page hosting' });
    const ins = (url, text, status) => e.DB.prepare("INSERT INTO leads (site_id, url, source, title, text, author, author_url, at, status, found) VALUES (?, ?, 'Bluesky', '', ?, 'x', '', ?, ?, ?)").bind(id, url, text, now, status, now).run();
    await ins('https://b/1', 'Slave tortured, use coupon code BLUESKY26', 'new');
    await ins('https://b/2', 'Looking for free page hosting for my demo', 'new');
    await ins('https://b/3', 'Unrelated but I already replied', 'replied');
    const d = await (await call(e, c, `/api/sites/${id}/leads`)).json();
    expect(d.leads.map((l) => l.url).sort(byText)).toEqual(['https://b/2', 'https://b/3']);
    expect((await e.DB.prepare('SELECT COUNT(*) AS n FROM leads WHERE site_id = ?').bind(id).first()).n).toBe(2);
  });
  test('another visitor cannot read or change my site', async () => {
    const e = env(); const a = await session(e); const b = await session(e);
    const { id } = await (await call(e, a, '/api/sites', { url: 'https://a.example/' })).json();
    expect((await call(e, b, `/api/sites/${id}/leads`)).status).toBe(404);
    expect((await call(e, b, `/api/sites/${id}/delete`, {})).status).toBe(404);
  });
  test('the cabinet cookie lasts 30 days, not a year', async () => {
    const e = env();
    const r = await handle(new Request(`${O}/me`), e, deps);
    const set = r.headers.get('set-cookie');
    expect(set).toContain('Max-Age=2592000');
  });
  test('a cookie is refused once it is 30 days old by its issued-at time, and a fresh one works', async () => {
    const e = env();
    const day = 86400;
    const nowS = Math.floor(Date.now() / 1000);
    const fresh = await session(e);
    expect(fresh.split('.').length).toBe(3); // grow_s=<id>.<iat>.<mac>
    expect((await call(e, fresh, '/api/me')).status).toBe(200);
    const old = await forged('test-secret', 'a_abc', nowS - 30 * day - 60);
    expect((await call(e, old, '/api/me')).status).toBe(401);
    const justInside = await forged('test-secret', 'a_abc', nowS - 29 * day);
    expect((await call(e, justInside, '/api/me')).status).toBe(200);
    const future = await forged('test-secret', 'a_abc', nowS + 3600);
    expect((await call(e, future, '/api/me')).status).toBe(401);
  });
  test('a legacy cookie with no issued-at still works (until its own browser expiry)', async () => {
    const e = env();
    const legacy = `grow_s=${encodeURIComponent('a_abc.' + await macOf('test-secret', 'a_abc'))}`;
    expect((await call(e, legacy, '/api/me')).status).toBe(200);
  });
  test('sign-out clears the cookie with the same attributes it was set with, and the token stops working', async () => {
    const e = env();
    const issued = (await handle(new Request(`${O}/me`), e, deps)).headers.get('set-cookie');
    const c = issued.split(';')[0];
    const out = await handle(new Request(`${O}/auth/out`, { headers: { cookie: c } }), e, deps);
    expect(out.status).toBe(302);
    const cleared = out.headers.getSetCookie().find((x) => x.startsWith('grow_s='));
    const attrs = (s) => s.split(';').slice(1).map((a) => a.trim()).filter((a) => !a.startsWith('Max-Age')).sort();
    expect(cleared.split(';')[0]).toBe('grow_s=');
    expect(attrs(cleared)).toEqual(attrs(issued));
    expect(cleared).toContain('Max-Age=0');
  });
  test('a forged cookie and a cross-site write are refused', async () => {
    const e = env();
    expect((await call(e, 'grow_s=a_123.bad', '/api/me')).status).toBe(401);
    const c = await session(e);
    const r = await handle(new Request(`${O}/api/sites`, { method: 'POST', headers: { cookie: c, origin: 'https://evil.example', 'content-type': 'application/json' }, body: '{"url":"https://x.example/"}' }), e, { fetch: fakeFetch, cache: null });
    expect(r.status).toBe(403);
  });
  test('the site takes its search phrases from its plan', async () => {
    const e = env(); const c = await session(e);
    await e.DB.prepare('INSERT INTO plans (id, url, data, created) VALUES (?, ?, ?, ?)').bind('aaaaaaaaaaaa', 'https://p.example/', JSON.stringify({ queries: ['ci is slow', 'flaky tests'] }), now).run();
    const { id } = await (await call(e, c, '/api/sites', { url: 'https://p.example/' })).json();
    const d = await (await call(e, c, `/api/sites/${id}/leads`)).json();
    expect(d.site.keywords).toBe('ci is slow, flaky tests');
    expect(d.site.plan_id).toBe('aaaaaaaaaaaa');
  });
  test('a write with no Origin and no Referer is refused, one from this site works', async () => {
    const e = env();
    const c = await session(e);
    const bare = await handle(new Request(`${O}/api/sites`, { method: 'POST', headers: { cookie: c, 'content-type': 'application/json' }, body: '{"url":"https://x.example/"}' }), e, { fetch: fakeFetch, cache: null });
    expect(bare.status).toBe(403);
    expect((await call(e, c, '/api/sites', { url: 'https://x.example/' })).status).toBe(200);
  });
  test('writes work with the shared session cookie', async () => {
    const e = env();
    const c = await signedCookie(e);
    expect((await call(e, c, '/api/sites', { url: 'https://mine.example/' })).status).toBe(200);
    expect((await (await call(e, c, '/api/me')).json()).sites.map((x) => x.url)).toEqual(['https://mine.example/']);
  });
});

test('the searches are asked for the phrase as written', async () => {
  const asked = [];
  await listen(['air quality'], { fetch: async (u) => { asked.push(new URL(u)); return new Response('{}'); } });
  const q = (host, name) => asked.find((u) => u.hostname === host).searchParams.get(name);
  expect(q('hn.algolia.com', 'query')).toBe('"air quality"');
  expect(q('hn.algolia.com', 'advancedSyntax')).toBe('true');
  expect(q('api.bsky.app', 'q')).toBe('"air quality"');
  expect(q('api.github.com', 'q')).toStartWith('"air quality" in:title,body');
});

test('a phrase far down a long post is kept and still counts when the lead is read again', async () => {
  const body = `${'word '.repeat(300)}we need better air quality at school. ${'more '.repeat(100)}`;
  const items = [{ html_url: 'https://github.com/a/b/issues/1', title: 'Plan', body, created_at: new Date().toISOString(), user: { login: 'x' } }];
  const found = await listen(['air quality'], { fetch: async (u) => Response.json(new URL(u).hostname === 'api.github.com' ? { items } : {}) });
  expect(found).toHaveLength(1);
  expect(found[0].text.length).toBeLessThanOrEqual(400);
  expect(mentions(found[0], ['air quality'])).toBe(true);
});
