import { describe, expect, test } from 'bun:test';
import { handle } from '../src/index.js';
import { fakeD1 } from './fake-d1.js';
import { apiCall, sessionCookie, signedCookie } from './fixtures.js';
import { auth } from '../src/cabinet.js';
import { makeKeys, signToken } from './login-signer.js';

const O = 'https://grow.flisk.si';
const deps = { fetch: async () => new Response('no', { status: 500 }), cache: null };
const setup = async () => {
  const keys = await makeKeys();
  const other = await makeKeys();
  return { keys, other, env: { DB: fakeD1(), SESSION_SECRET: 'test-secret', LOGIN_PUBLIC_KEY: keys.publicKey } };
};
// Start sign-in and return the state grow put in the cookie and in the return link.
const start = async (env) => {
  const r = await handle(new Request(`${O}/auth/start`), env, deps);
  const loc = new URL(r.headers.get('location'));
  const back = new URL(loc.searchParams.get('return'));
  return { r, loc, back, s: back.searchParams.get('s'), cookie: r.headers.get('set-cookie').split(';')[0] };
};
const done = (env, cookie, s, token) => handle(new Request(`${O}/auth/done?s=${s}&flisk_token=${encodeURIComponent(token)}`, { headers: { cookie } }), env, deps);

describe('sign-in through login.flisk.si', () => {
  test('start sends the visitor to login with a return link on this site, and no GitHub app is needed', async () => {
    const { env } = await setup();
    const { loc, back, s } = await start(env);
    expect(loc.origin + loc.pathname).toBe('https://login.flisk.si/start');
    expect(back.origin + back.pathname).toBe(`${O}/auth/done`);
    expect(s.length).toBeGreaterThan(8);
  });

  test('a good token signs the person in and moves browser sites into the account', async () => {
    const { env, keys } = await setup();
    const browser = await sessionCookie(env, deps);
    await apiCall(env, browser, '/api/sites', { url: 'https://mine.example/' }, deps);
    const st = await start(env);
    const token = await signToken(keys.signingKey, { login: 'octo', id: 42, aud: O });
    const r = await done(env, `${browser}; ${st.cookie}`, st.s, token);
    expect(r.status).toBe(302);
    expect(r.headers.get('location')).toBe('/me');
    const signed = r.headers.getSetCookie().find((x) => x.startsWith('__Host-flisk_grow=')).split(';')[0];
    const api = await (await apiCall(env, signed, '/api/me', undefined, deps)).json();
    expect(api.user.login).toBe('octo');
    expect(api.sites.map((x) => x.url)).toEqual(['https://mine.example/']);
    // The browser's anonymous cookie is dropped: its sites are in the account now.
    expect(r.headers.getSetCookie().some((x) => x.startsWith('grow_s=;') && x.includes('Max-Age=0'))).toBe(true);
    expect(r.headers.getSetCookie().some((x) => x.startsWith('__Host-flisk_grow_state=;') && x.includes('Max-Age=0'))).toBe(true);
  });

  test('the account is the same in another browser, and signing out goes back to an empty anonymous cabinet', async () => {
    const { env, keys } = await setup();
    const browser = await sessionCookie(env, deps);
    await apiCall(env, browser, '/api/sites', { url: 'https://mine.example/' }, deps);
    const st = await start(env);
    const r = await done(env, `${browser}; ${st.cookie}`, st.s, await signToken(keys.signingKey, { login: 'octo', id: 42, aud: O }));
    const other = r.headers.getSetCookie().find((x) => x.startsWith('__Host-flisk_grow=')).split(';')[0];
    expect((await (await apiCall(env, other, '/api/me', undefined, deps)).json()).sites).toHaveLength(1);
    const out = await handle(new Request(`${O}/auth/signout`, { headers: { cookie: other } }), env, deps);
    const cleared = out.headers.getSetCookie();
    expect(cleared.some((x) => x.startsWith('__Host-flisk_grow=;') && x.includes('Max-Age=0'))).toBe(true);
    const after = await sessionCookie(env, deps);
    expect((await (await apiCall(env, after, '/api/me', undefined, deps)).json()).sites).toEqual([]);
  });

  test('a signed-in person keeps no anonymous id, and an old cookie that held an account id is no session', async () => {
    const { env } = await setup();
    const me = await signedCookie(env);
    const r = await handle(new Request(`${O}/me`, { headers: { cookie: me } }), env, deps);
    expect(r.headers.get('set-cookie')).toBeNull();
    const secret = new TextEncoder().encode('test-secret');
    const key = await crypto.subtle.importKey('raw', secret, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const mac = Buffer.from(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`gh_42.${Math.floor(Date.now() / 1000)}`))).toString('base64url');
    const old = `grow_s=${encodeURIComponent(`gh_42.${Math.floor(Date.now() / 1000)}.${mac}`)}`;
    expect((await apiCall(env, old, '/api/me', undefined, deps)).status).toBe(401);
  });

  test('the session cookie is for this site only: another site\'s cookie of the same name is no session', async () => {
    const { env } = await setup();
    const elsewhere = (await auth.cookie({ ...env, PUBLIC_ORIGIN: 'https://chat.flisk.si' }, { login: 'octo', id: 42 })).split(';')[0];
    expect((await apiCall(env, elsewhere, '/api/me', undefined, deps)).status).toBe(401);
  });

  const fails = async (mutate) => {
    const { env, keys, other } = await setup();
    const st = await start(env);
    const a = await mutate({ env, keys, other, st });
    const r = await done(env, a.cookie ?? st.cookie, a.s ?? st.s, a.token);
    expect(r.headers.get('location')).toBe('/me?signin=failed');
    expect(r.headers.getSetCookie().some((x) => x.startsWith('__Host-flisk_grow='))).toBe(false);
  };
  test('a token for another site is refused', () => fails(async ({ keys }) => ({ token: await signToken(keys.signingKey, { login: 'x', id: 1, aud: 'https://chat.flisk.si' }) })));
  test('a token signed by another key is refused', () => fails(async ({ other }) => ({ token: await signToken(other.signingKey, { login: 'x', id: 1, aud: O }) })));
  test('an expired token is refused', () => fails(async ({ keys }) => ({ token: await signToken(keys.signingKey, { login: 'x', id: 1, aud: O }, Date.now() - 3600e3) })));
  test('a tampered token is refused', () => fails(async ({ keys }) => { const t = await signToken(keys.signingKey, { login: 'x', id: 1, aud: O }); return { token: 'A' + t.slice(1) }; }));
  test('a wrong state is refused (login CSRF)', () => fails(async ({ keys }) => ({ s: 'forged', token: await signToken(keys.signingKey, { login: 'x', id: 1, aud: O }) })));
  test('a missing state cookie is refused', () => fails(async ({ keys }) => ({ cookie: '', token: await signToken(keys.signingKey, { login: 'x', id: 1, aud: O }) })));

  test('without LOGIN_PUBLIC_KEY, /auth/done does nothing and /auth/start says sign-in is not set up', async () => {
    const env = { DB: fakeD1(), SESSION_SECRET: 'test-secret' };
    expect((await handle(new Request(`${O}/auth/start`), env, deps)).status).toBe(503);
    const r = await handle(new Request(`${O}/auth/done?s=a&flisk_token=b`, { headers: { cookie: '__Host-flisk_grow_state=a.%2Fme' } }), env, deps);
    expect(r.headers.get('location')).toBe('/me?signin=failed');
  });
});

describe('the standard sign-in button', () => {
  test('the cabinet offers "Start free with GitHub" with the no-card line and utm tags', async () => {
    const { env } = await setup();
    const page = await (await handle(new Request(`${O}/classic/me`), env, deps)).text();
    expect(page).toContain("'Start free with GitHub'");
    expect(page).toContain('No card. Free to start.');
    expect(page).toContain('/auth/start?utm_source=grow&utm_medium=cta&utm_campaign=free-key');
    expect(page).not.toContain('Sign in with GitHub');
  });
  test('/api/me says sign-in is ready with the Flisk login key, and not without it', async () => {
    const { env } = await setup();
    const meSignIn = async (e) => {
      const cookie = await sessionCookie(e, deps);
      return (await (await apiCall(e, cookie, '/api/me', undefined, deps)).json()).signIn;
    };
    expect(await meSignIn(env)).toBe(true);
    expect(await meSignIn({ DB: fakeD1(), SESSION_SECRET: 'x' })).toBe(false);
  });
  test('/auth/start ignores the utm tags', async () => {
    const { env } = await setup();
    const r = await handle(new Request(`${O}/auth/start?utm_source=grow&utm_medium=cta&utm_campaign=free-key`), env, deps);
    expect(r.status).toBe(302);
    expect(r.headers.get('location')).not.toContain('utm_');
  });
});
