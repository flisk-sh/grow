import { auth } from '../src/cabinet.js';
import { expect } from 'bun:test';
import { handle } from '../src/index.js';
import { fakeD1 } from './fake-d1.js';

// Visitor addresses for tests, all loopback so no real address appears in the suite.
export const VISITOR = '127.0.0.1';
export const VISITOR_2 = '127.0.0.2';
export const VISITOR_3 = '127.0.0.3';
export const VISITOR_4 = '127.0.0.4';
export const VISITOR_5 = '127.0.0.5';
export const VISITOR_6 = '127.0.0.6';

// The host of a URL or Request URL, so fakes route by host and not by substring.
export const hostOf = (u) => new URL(String(u)).hostname;

export const MODEL_PLAN = {
  product: 'A tool that does a thing.',
  buyers: 'Small agencies that build sites for clients. They lose hours on setup.',
  pitch: 'Set up a client site in minutes.',
  today: 'Write to five agencies.',
  places: [{ name: 'r/webdev', why: 'Agency developers', url: 'https://www.reddit.com/r/webdev/' }, { name: 'Bad <b>place</b>', why: 'x', url: 'javascript:alert(1)' }],
  emails: [{ to: 'Agency owner', subject: 'Quick question', body: 'Hi,\nshort note.\n[your name]' }],
  posts: [{ where: 'X', title: 'Shipped', body: 'It is out.' }, { where: 'Mastodon', title: 'Other', body: 'b' }],
};

// A fetch that answers the page, Citable and the model, and records what was called.
export function fakeFetch({ model = MODEL_PLAN, modelStatus = 200, modelError } = {}) {
  const calls = [];
  const fn = async (u, init = {}) => {
    const url = String(u);
    const host = hostOf(url);
    calls.push({ url, init });
    if (host === 'citable.flisk.si') return Response.json({ score: 62, grade: 'C', checks: [{ status: 'fail', title: 'No llms.txt', summary: 'Add one.' }, { status: 'pass', title: 'ok' }] });
    if (host === 'inference.flisk.si') {
      if (modelStatus !== 200) return Response.json({ error: { message: modelError || 'boom' } }, { status: modelStatus });
      return Response.json({ choices: [{ message: { content: '```json\n' + JSON.stringify(model) + '\n```' } }] });
    }
    return new Response('<html><head><title>Thing</title><meta name="description" content="Does a thing"></head><body><script>x()</script><p>Hello &amp; welcome</p></body></html>', { headers: { 'content-type': 'text/html' } });
  };
  fn.calls = calls;
  return fn;
}

// The Cache API, in memory.
export function fakeCache() {
  const m = new Map();
  return { match: async (k) => (m.has(k.url) ? new Response(m.get(k.url)) : undefined), put: async (k, r) => { m.set(k.url, await r.text()); } };
}

// n email drafts with distinct subjects, as the model would give them.
export const emailDrafts = (n) => Array.from({ length: n }, (_, i) => ({ to: 'Role ' + i, subject: 'Subject ' + i, body: 'Hi,\nnote ' + i + '.\n[your name]' }));

// A POST /api/plan request for a link, from one visitor address, with any extra body fields (links, brief).
export const planRequest = (url, ip = VISITOR, extra = {}) => new Request('https://grow.flisk.si/api/plan', { method: 'POST', headers: { 'content-type': 'application/json', 'cf-connecting-ip': ip }, body: JSON.stringify({ url, ...extra }) });

// The app wired to a fake database, fake fetch and cache: env, deps, the fetch fake `f`, and get/post helpers.
export function makeApp(vars = {}) {
  const f = fakeFetch();
  const env = { DB: fakeD1(), INFERENCE_KEY: 'k', ...vars };
  const deps = { fetch: f, cache: fakeCache() };
  const get = (p) => handle(new Request('https://grow.flisk.si' + p), env, deps);
  const post = (url, ip = VISITOR, extra = {}) => handle(planRequest(url, ip, extra), env, deps);
  return { env, deps, f, get, post };
}

// The page script of /classic (the one that defines draw()), as text.
export async function classicMainScript() {
  const html = await (await handle(new Request('https://grow.flisk.si/classic'), {})).text();
  // Split on the literal tags (no regexp over HTML): every piece after an opening <script> runs up to its closing tag.
  const main = html.split('<script>').slice(1).map((part) => part.slice(0, part.indexOf('</script>'))).find((code) => code.includes('function draw('));
  expect(main).toBeDefined();
  return main;
}

const ORIGIN = 'https://grow.flisk.si';

// A browser session: GET /me and keep the cookie it sets.
export async function sessionCookie(env, deps) {
  const r = await handle(new Request(ORIGIN + '/me'), env, deps ?? { cache: null });
  expect(r.status).toBe(200);
  return r.headers.get('set-cookie').split(';')[0];
}

// A signed-in person's session cookie (what login.flisk.si's sign-in ends with), as the shared file makes it.
export async function signedCookie(env, login = 'octo', id = 42) {
  return (await auth.cookie({ PUBLIC_ORIGIN: ORIGIN, ...env }, { login, id })).split(';')[0];
}

// An API call as that visitor: a same-origin JSON POST when there is a body, else a GET.
export const apiCall = (env, cookie, path, body, deps) => handle(new Request(ORIGIN + path, body ? { method: 'POST', headers: { cookie, 'content-type': 'application/json', origin: ORIGIN }, body: JSON.stringify(body) } : { headers: { cookie } }), env, deps ?? { cache: null });

// A model that answers "daily budget used".
export const budgetOut = async () => new Response(JSON.stringify({ error: { message: 'Daily budget used' } }), { status: 429, headers: { 'content-type': 'application/json' } });

// A TRACES binding that pushes every row it is sent onto `sent`.
export const fakeTraces = (sent) => ({ fetch: async (u, init) => { sent.push(JSON.parse(init.body)); return new Response('{}'); } });
