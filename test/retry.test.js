import { describe, expect, test } from 'bun:test';
import { makePlan } from '../src/plan.js';
import { handle } from '../src/index.js';
import { fakeD1 } from './fake-d1.js';
import { MODEL_PLAN, fakeCache, fakeFetch } from './fixtures.js';

const emails = (n) => Array.from({ length: n }, (_, i) => ({ to: 'Role ' + i, subject: 'Subject ' + i, body: 'Hi,\nnote ' + i + '.\n[your name]' }));

// A model that answers the plan/emails/posts asks with `first` emails and every later ask with `more`.
const model = (first, more) => {
  const base = fakeFetch();
  const state = { n: 0 };
  const fn = async (u, init) => {
    if (!String(u).includes('inference')) return base(u, init);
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
  const post = (env, deps, ip) => handle(new Request('https://grow.flisk.si/api/plan', { method: 'POST', headers: { 'content-type': 'application/json', 'cf-connecting-ip': ip }, body: JSON.stringify({ url: 'https://a.com/' }) }), env, deps);

  test('a plan with thin emails is not reused, so the retry is a fresh attempt', async () => {
    const env = { DB: fakeD1(), INFERENCE_KEY: 'k' };
    const a = await (await post(env, { fetch: model(4, 4), cache: fakeCache() }, '1.1.1.1')).json();
    expect(a.plan.thinEmails).toBe(true);
    const b = await (await post(env, { fetch: model(5, 5), cache: fakeCache() }, '1.1.1.1')).json();
    expect(b.reused).toBeUndefined();
    expect(b.id).not.toBe(a.id);
    expect(b.plan.thinEmails).toBeUndefined();
    const c = await (await post(env, { fetch: model(5, 5), cache: fakeCache() }, '2.2.2.2')).json();
    expect(c).toMatchObject({ id: b.id, reused: true });
  });

  test('a plan made without reading the page is not reused', async () => {
    const env = { DB: fakeD1(), INFERENCE_KEY: 'k' };
    const f = fakeFetch({ model: { ...MODEL_PLAN, emails: emails(5) } });
    const noPage = async (u, init) => (new URL(String(u)).hostname === 'a.com' ? new Response('nope', { status: 403 }) : f(u, init));
    const a = await (await post(env, { fetch: noPage, cache: fakeCache() }, '1.1.1.1')).json();
    expect(a.plan.pageRead).toBe(false);
    const b = await (await post(env, { fetch: f, cache: fakeCache() }, '1.1.1.1')).json();
    expect(b.reused).toBeUndefined();
    expect(b.id).not.toBe(a.id);
  });
});
