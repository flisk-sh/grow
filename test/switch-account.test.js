// Switching accounts (flisk-sh/connectors ADR 0133 and 0163): a page that was opened as one account does nothing for another.
import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { auth } from '../src/cabinet.js';
import { handle } from '../src/index.js';
import { fakeD1 } from './fake-d1.js';
import { makeKeys } from './login-signer.js';

const O = 'https://grow.flisk.si';
const deps = { fetch: async () => new Response('no', { status: 500 }), cache: null };
const setup = async () => {
  const env = { DB: fakeD1(), SESSION_SECRET: 'test-secret', PUBLIC_ORIGIN: O, LOGIN_PUBLIC_KEY: (await makeKeys()).publicKey };
  for (const [id, login] of [['gh_1', 'ada'], ['gh_2', 'ben']]) await env.DB.prepare('INSERT INTO users (id, login, created) VALUES (?, ?, 1)').bind(id, login).run();
  const cookieOf = async (login, id) => (await auth.cookie(env, { login, id })).split(';')[0];
  return { env, ada: await cookieOf('ada', 1), ben: await cookieOf('ben', 2) };
};
const call = (env, cookie, path, { as, body } = {}) => handle(new Request(O + path, { method: body ? 'POST' : 'GET', headers: { cookie, origin: O, 'content-type': 'application/json', ...(as ? { 'x-flisk-account': as } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }), env, deps);
const sites = async (env, cookie) => (await (await call(env, cookie, '/api/me')).json()).sites.length;

test('Switch account opens the account picker, also for a signed-in person', async () => {
  const { env, ada } = await setup();
  const to = new URL((await call(env, ada, '/auth/start?switch=1')).headers.get('location'));
  expect(to.origin).toBe('https://login.flisk.si');
  expect(to.searchParams.get('prompt')).toBe('select_account');
});

test('a tab opened as ada changes and reads nothing after a switch to ben', async () => {
  const { env, ada, ben } = await setup();
  expect((await (await call(env, ada, '/api/me')).json()).user).toEqual({ login: 'ada', id: 1 });
  for (const [path, body] of [['/api/sites', { url: 'https://ada.example/' }], ['/api/leads', { site: 'x' }], ['/api/listings', { site: 'x' }], ['/api/me']]) {
    const res = await call(env, ben, path, { as: '1', body });
    expect(res.status).toBe(409);
    expect((await res.json()).error).toContain('Reload this page');
  }
  expect(await sites(env, ben)).toBe(0);
  // ben's own tab, and a page from before this check, go on.
  expect((await call(env, ben, '/api/sites', { as: '2', body: { url: 'https://ben.example/' } })).status).toBe(200);
  expect((await call(env, ben, '/api/sites', { body: { url: 'https://ben.example/2' } })).status).toBe(200);
  expect(await sites(env, ben)).toBe(2);
});

test('a tab opened as ada saves nothing to the anonymous cabinet after a sign-out', async () => {
  const { env } = await setup();
  const guest = (await handle(new Request(`${O}/me`), env, deps)).headers.get('set-cookie').split(';')[0];
  const res = await call(env, guest, '/api/sites', { as: '1', body: { url: 'https://ada.example/' } });
  expect(res.status).toBe(409);
  expect((await res.json()).error).toContain('You are signed out');
  expect(await sites(env, guest)).toBe(0);
});

test('Sign out of an old tab signs nobody out', async () => {
  const { env, ben } = await setup();
  const old = await call(env, ben, '/auth/signout?as=1');
  expect(old.status).toBe(409);
  expect(old.headers.getSetCookie()).toEqual([]);
  expect(await old.text()).toContain('You are still signed in');
  for (const path of ['/auth/signout?as=2', '/auth/signout']) expect((await call(env, ben, path)).status).toBe(302);
});

test('both cabinets offer Switch account, and tell the header and the server which account they are for', async () => {
  const { env, ada } = await setup();
  const classic = await (await call(env, ada, '/classic/me')).text();
  for (const src of [classic, readFileSync(new URL('../web/src/Cabinet.jsx', import.meta.url), 'utf8')]) {
    for (const part of ['Switch account', '/auth/start?switch=1', '/auth/signout?as=', 'data-flisk-as', 'x-flisk-account']) expect(src).toContain(part);
  }
});
