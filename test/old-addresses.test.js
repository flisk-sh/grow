// The old sign-out address goes on working after the move to one address for one kind of page (flisk-sh/.github docs/adr/0019).
import { expect, test } from 'bun:test';
import { handle } from '../src/index.js';
import { fakeD1 } from './fake-d1.js';

const O = 'https://grow.flisk.si';

test('/auth/signout and the old /auth/out both sign out', async () => {
  for (const path of ['/auth/signout', '/auth/out']) {
    const env = { DB: fakeD1(), SESSION_SECRET: 'test-secret', PUBLIC_ORIGIN: O };
    const res = await handle(new Request(O + path, { method: 'POST', headers: { origin: O } }), env, { fetch: async () => new Response('no', { status: 500 }), cache: null });
    expect(res.status).toBeLessThan(400);
    expect(res.headers.get('set-cookie')).toContain('Max-Age=0');
  }
});
