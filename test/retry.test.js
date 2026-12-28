import { describe, expect, test } from 'bun:test';
import { isLocal, makePlan } from '../src/plan.js';
import { handle } from '../src/index.js';
import { fakeD1 } from './fake-d1.js';
import { MODEL_PLAN, VISITOR_2, emailDrafts, fakeCache, fakeFetch, hostOf, planRequest } from './fixtures.js';

const emails = emailDrafts;

// A model that answers the plan/emails/posts asks with `first` emails and every later ask with `more`.
const model = (first, more) => {
  const base = fakeFetch();
  const state = { n: 0 };
  const fn = async (u, init) => {
    if (hostOf(u) !== 'inference.flisk.si') return base(u, init);
    state.n++;
    const content = state.n <= 3 ? { ...MODEL_PLAN, emails: emails(first) } : { emails: emails(more) };
    return Response.json({ choices: [{ message: { content: JSON.stringify(content) } }] });
  };
  fn.state = state;
  return fn;
};

const run = (m) => makePlan('https://a.com/', { fetch: fakeFetch(), model: m, citable: fakeFetch(), key: 'k' });

describe('thin email answers', () => {
  test.each([1, 2, 3, 4])('%i drafts are asked again, and a retry that adds nothing is flagged', async (n) => {
    const m = model(n, n);
    const out = await run(m);
    expect(m.state.n).toBe(4);
    expect(out.plan.emails.length).toBe(n);
    expect(out.plan.thinEmails).toBe(true);
  });

  test('a retry that lifts three drafts to four is still flagged', async () => {
    const out = await run(model(3, 4));
    expect(out.plan.emails.length).toBe(4);
    expect(out.plan.thinEmails).toBe(true);
  });

  test('a retry that reaches five clears the flag, five drafts are not asked again', async () => {
    const lifted = await run(model(3, 5));
    expect(lifted.plan.emails.length).toBe(5);
    expect(lifted.plan.thinEmails).toBeUndefined();
    const m = model(5, 5);
    const full = await run(m);
    expect(m.state.n).toBe(3);
    expect(full.plan.thinEmails).toBeUndefined();
  });
});

describe('pressing the button again after a weaker plan', () => {
  const post = (env, deps, ip) => handle(planRequest('https://a.com/', ip), env, deps);

  test('a plan with thin emails is not reused, so the retry is a fresh attempt', async () => {
    const env = { DB: fakeD1(), INFERENCE_KEY: 'k' };
    const a = await (await post(env, { fetch: model(4, 4), cache: fakeCache() }, '127.0.0.1')).json();
    expect(a.plan.thinEmails).toBe(true);
    const b = await (await post(env, { fetch: model(5, 5), cache: fakeCache() }, '127.0.0.1')).json();
    expect(b.reused).toBeUndefined();
    expect(b.id).not.toBe(a.id);
    expect(b.plan.thinEmails).toBeUndefined();
    const c = await (await post(env, { fetch: model(5, 5), cache: fakeCache() }, VISITOR_2)).json();
    expect(c).toMatchObject({ id: b.id, reused: true });
  });

  test('a plan made without reading the page is not reused', async () => {
    const env = { DB: fakeD1(), INFERENCE_KEY: 'k' };
    const f = fakeFetch({ model: { ...MODEL_PLAN, emails: emails(5) } });
    const noPage = async (u, init) => (new URL(String(u)).hostname === 'a.com' ? new Response('nope', { status: 403 }) : f(u, init));
    const a = await (await post(env, { fetch: noPage, cache: fakeCache() }, '127.0.0.1')).json();
    expect(a.plan.pageRead).toBe(false);
    const b = await (await post(env, { fetch: f, cache: fakeCache() }, '127.0.0.1')).json();
    expect(b.reused).toBeUndefined();
    expect(b.id).not.toBe(a.id);
  });
});

describe('one of the three model calls fails', () => {
  // The first three calls are who buys, the emails and the posts. fail: call number -> status; every later call is a second try.
  const flaky = (fail, message = 'the free models are busy; try again in a minute') => {
    const base = fakeFetch();
    const state = { n: 0 };
    const fn = async (u, init) => {
      if (hostOf(u) !== 'inference.flisk.si') return base(u, init);
      const status = fail[++state.n];
      if (status === 'broken') throw new TypeError('the connection broke');
      if (status) return Response.json({ error: { message } }, { status });
      return Response.json({ choices: [{ message: { content: JSON.stringify({ ...MODEL_PLAN, emails: emails(5) }) } }] });
    };
    fn.state = state;
    return fn;
  };

  test.each([1, 2, 3])('call %i is tried once more, alone, and the plan is whole', async (n) => {
    const m = flaky({ [n]: 503 });
    const out = await run(m);
    expect(m.state.n).toBe(4);
    expect(out.error).toBeUndefined();
    expect(out.plan.emails).toHaveLength(5);
    expect(out.plan.missing).toBeUndefined();
  });

  test.each([1, 2, 3])('call %i that never got an answer is tried once more too', async (n) => {
    const m = flaky({ [n]: 'broken' });
    const out = await run(m);
    expect(m.state.n).toBe(4);
    expect(out.error).toBeUndefined();
    expect(out.plan.missing).toBeUndefined();
    expect((await run(flaky({ 1: 'broken', 4: 'broken' }))).error).toBe('model');
  });

  test('emails that fail twice are general ones, and the buyers and places stay', async () => {
    const m = flaky({ 2: 503, 4: 500 });
    const out = await run(m);
    expect(m.state.n).toBe(4);
    expect(out.plan.generic).toBeUndefined();
    expect(out.plan.buyers).toBe(MODEL_PLAN.buyers);
    expect(out.plan).toMatchObject({ missing: true, thinEmails: true });
    expect(out.plan.emails.length).toBeGreaterThan(0);
  });

  test('without the buyers there is only the general plan, and a used-up day is not asked again', async () => {
    const twice = flaky({ 1: 503, 4: 503 });
    expect((await run(twice)).error).toBe('busy');
    const day = flaky({ 1: 429, 2: 429, 3: 429 }, 'Daily limit reached');
    expect((await run(day)).error).toBe('busy');
    expect(day.state.n).toBe(3);
  });

  test('a plan with general parts is not reused for the next visitor', async () => {
    const env = { DB: fakeD1(), INFERENCE_KEY: 'k' };
    const go = (m, ip) => handle(planRequest('https://a.com/', ip), env, { fetch: m, cache: fakeCache() }).then((r) => r.json());
    const a = await go(flaky({ 3: 503, 4: 503 }), '127.0.0.1');
    expect(a.plan.missing).toBe(true);
    expect((await go(flaky({}), VISITOR_2)).id).not.toBe(a.id);
  });
});

describe('a place with a street address', () => {
  const salon = '<html><head><title>Salon Lena</title></head><body><h1>Salon Lena</h1><p>Haircut: 25 euro</p><address>Mestni trg 5, 1000 Ljubljana</address></body></html>';
  const page = async (u, init) => (hostOf(u) === 'salon.example' ? new Response(salon, { headers: { 'content-type': 'text/html' } }) : fakeFetch()(u, init));
  test('gets maps and local pages, not launch lists for software', async () => {
    for (const m of [fakeFetch(), fakeFetch({ modelStatus: 429, modelError: 'Daily limit reached' })]) {
      const out = await makePlan('https://salon.example/', { fetch: page, model: m, citable: fakeFetch(), key: 'k' });
      const plan = out.plan ?? out.fallback;
      expect(plan.listings[0].name).toBe('Google Business Profile');
      expect(JSON.stringify([plan.listings, plan.promo])).not.toMatch(/Product Hunt|SaaS|SourceForge/);
    }
  });
  test('an address in a footer does not make a software company a shop', () => {
    expect(isLocal(salon)).toBe(true);
    expect(isLocal('<main>An app</main><footer><address>Street 5</address></footer>')).toBe(false);
    expect(isLocal('<address>write to hello@a.com</address>')).toBe(false);
    expect(isLocal('<script type="application/ld+json">{"@type": "Restaurant"}</script>')).toBe(true);
  });
  test('an address in a plain paragraph counts, a street in a sentence or a footer does not', () => {
    const p = (text) => isLocal(`<main><p>${text}</p></main>`);
    for (const yes of ['Mestni trg 5, 1000 Ljubljana', 'Find us at 123 Main Street, Springfield, IL 62701', 'Hauptstraße 12a, 10115 Berlin', '10 Downing Street, London SW1A 2AA', 'Rue de Rivoli 12, 75001 Paris', 'Hauptstraße 12A, 10115 Berlin', '12A Main Street, Springfield, IL 62701', 'Baker Street 5 is old. Now: 221B Baker Street, London NW1 6XE']) expect([yes, p(yes)]).toEqual([yes, true]);
    for (const no of ['We started on 5 Main Street with nothing.', 'We started on 5 Main Street with nothing in 2026.', 'We moved to 5 Main Street in 2026.', 'Used by 12000 teams in 2026', 'Top 10 ways to grow, 2026 edition', 'The 3 step drive to 10000 users']) expect([no, p(no)]).toEqual([no, false]);
    expect(isLocal('<main>An app</main><footer><p>Mestni trg 5, 1000 Ljubljana</p></footer>')).toBe(false);
    expect(isLocal('<main><span itemprop="streetAddress">Market 1</span></main>')).toBe(true);
  });
});

test('a very long word on a page does not slow down the search for an address', () => {
  const start = performance.now();
  expect(isLocal(`<p>${'A'.repeat(20_000)}</p>`)).toBe(false);
  expect(performance.now() - start).toBeLessThan(200); // 430 ms before, under 1 ms now
});
