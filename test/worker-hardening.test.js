import { describe, expect, test } from 'bun:test';
import { handle } from '../src/index.js';
import { httpUrl, rewriteItem, signEmails } from '../src/plan.js';
import { findRepo, postJobs } from '../src/jobs.js';
import { listen } from '../src/listen.js';
import { fakeD1 } from './fake-d1.js';

const O = 'https://grow.flisk.si';
const stub = async () => new Response('{}');
const opts = { fetch: stub, cache: null };
const cookieFor = async (e) => (await handle(new Request(`${O}/me`), e, opts)).headers.get('set-cookie').split(';')[0];
const post = (e, cookie, path, raw) => handle(new Request(O + path, { method: 'POST', headers: { cookie, 'content-type': 'application/json', origin: O }, body: raw }), e, opts);

describe('cabinet input handling', () => {
  test('a JSON null or scalar body is a 400, not a 500', async () => {
    const e = { DB: fakeD1(), SESSION_SECRET: 's' };
    const cookie = await cookieFor(e);
    for (const raw of ['null', '5', '[]', '"x"', 'not json']) {
      expect((await post(e, cookie, '/api/sites', raw)).status).toBe(400);
      expect((await post(e, cookie, '/api/leads', raw)).status).toBe(400);
    }
  });
  test('a malformed %-escape in the cookie is no session, not a 500', async () => {
    const e = { DB: fakeD1(), SESSION_SECRET: 's' };
    const r = await handle(new Request(`${O}/api/me`, { headers: { cookie: 'grow_s=%E0%A4%A' } }), e, opts);
    expect(r.status).toBe(401);
  });
  test('sign-in without SESSION_SECRET answers 503, and /auth/done starts no session', async () => {
    const e2 = { DB: fakeD1(), LOGIN_PUBLIC_KEY: 'k' };
    expect((await handle(new Request(`${O}/auth/start`), e2, opts)).status).toBe(503);
    const r = await handle(new Request(`${O}/auth/done?s=z&flisk_token=t`, { headers: { cookie: '__Host-flisk_grow_state=z.%2Fme' } }), e2, opts);
    expect(r.headers.get('location')).toBe('/me?signin=failed');
    expect(r.headers.getSetCookie().some((x) => x.startsWith('__Host-flisk_grow='))).toBe(false);
  });
});

describe('jobs', () => {
  test('postJobs keeps the jobs that went through when another fails', async () => {
    const f = async (u, init) => JSON.parse(init.body).kind === 'bad' ? new Response('{"error":"nope"}', { status: 500 }) : Response.json({ job: { id: 'j1' } }, { status: 201 });
    const out = await postJobs([{ kind: 'ok', title: 'a' }, { kind: 'bad', title: 'b' }], 'k', { fetch: f });
    expect(out.posted.map((p) => p.kind)).toEqual(['ok']);
    expect(out.errors).toEqual(['nope']);
  });
  test('findRepo times out its fetch and skips private hosts', async () => {
    let signal; let calls = 0;
    const f = async (u, init) => { calls++; signal = init.signal; return new Response(''); };
    await findRepo('https://shop.example/', { fetch: f });
    expect(signal).toBeInstanceOf(AbortSignal);
    expect(await findRepo('http://169.254.169.254/', { fetch: f })).toBe('');
    expect(calls).toBe(1);
  });
});

describe('plan helpers', () => {
  test('httpUrl rejects IP literals, localhost and internal names', () => {
    for (const u of ['http://127.0.0.1/', 'http://169.254.169.254/latest', 'http://10.0.0.1/', 'http://192.168.1.1/', 'http://[::1]/', 'http://localhost/', 'http://app.localhost/', 'http://db.internal/', 'http://printer.local/']) expect(httpUrl(u)).toBe('');
    expect(httpUrl('https://shop.example/a')).toBe('https://shop.example/a');
    expect(httpUrl('https://github.com/a/b')).toBe('https://github.com/a/b');
  });
  test('a name with $ patterns is inserted literally', () => {
    const emails = [{ body: 'Hi [your name]', followup: '' }];
    signEmails(emails, "Al $& $' $$ Bo");
    expect(emails[0].body).toBe("Hi Al $& $' $$ Bo");
  });
  test('rewriting a post when the model returns a string does not throw', async () => {
    const plan = { url: 'https://shop.example/', posts: [{ where: 'r/x', title: 't', body: 'b' }] };
    const model = async () => Response.json({ choices: [{ message: { content: '{"item": "just text"}' } }] });
    const r = await rewriteItem(plan, 'post', 0, { model, key: 'k' });
    expect(r.error).toBe('model');
  });
});

describe('index and listen', () => {
  test('/logo/ on a POST does not write to the cache', async () => {
    let puts = 0;
    const cache = { match: async () => undefined, put: async () => { puts++; throw new TypeError('PUT unsupported'); } };
    const f = async () => new Response('icon', { headers: { 'content-type': 'image/png' } });
    const r = await handle(new Request(`${O}/logo/shop.example`, { method: 'POST' }), { DB: fakeD1() }, { fetch: f, cache });
    expect(r.status).toBe(200);
    expect(puts).toBe(0);
  });
  test('listen keeps one row per url and per gist', async () => {
    const hit = { objectID: '1', title: 'need a growth tool', url: 'https://a.example/1', created_at_i: Math.floor(Date.now() / 1000), author: 'u' };
    const f = async (u) => String(u).includes('hn.algolia') ? Response.json({ hits: [hit, { ...hit, objectID: '2' }] }) : new Response('{}');
    const out = await listen(['growth tool'], { fetch: f });
    expect(new Set(out.map((l) => l.url)).size).toBe(out.length);
  });
});
