import { describe, expect, test } from 'bun:test';
import { handle } from '../src/index.js';
import { fakeD1 } from './fake-d1.js';

const env = { PLANS_PER_VISITOR: '3', PLANS_PER_DAY: '400' };
const call = (path, method = 'GET') => handle(new Request('https://grow.flisk.si' + path, { method }), env, { cache: null });

describe('HEAD requests', () => {
  for (const path of ['/', '/lv/', '/hi/', '/robots.txt', '/sitemap.xml', '/.well-known/security.txt', '/llms.txt', '/health']) {
    test(`HEAD ${path} matches GET status and content-type with an empty body`, async () => {
      const [g, h] = await Promise.all([call(path, 'GET'), call(path, 'HEAD')]);
      expect(h.status).toBe(g.status);
      expect(h.headers.get('content-type')).toBe(g.headers.get('content-type'));
      expect(await h.text()).toBe('');
    });
  }

  // API routes: HEAD is routed as GET, so status and headers match and only the body is dropped.
  for (const path of ['/api/plan/example', '/api/clicks?page=plan&dev=mobile', '/api/feedback', '/api/plan/000000000000', '/api/nope', '/api/plan']) {
    test(`HEAD ${path} has the same status and headers as GET, with an empty body`, async () => {
      const apiEnv = { ...env, DB: fakeD1() };
      const run = (method) => handle(new Request('https://grow.flisk.si' + path, { method }), apiEnv, { cache: null });
      const g = await run('GET'); const h = await run('HEAD');
      expect(h.status).toBe(g.status);
      expect(Object.fromEntries(h.headers)).toEqual(Object.fromEntries(g.headers));
      expect(await h.text()).toBe('');
    });
  }

  test('HEAD on the GET-only routes is a success, not a 404 or 405', async () => {
    const apiEnv = { ...env, DB: fakeD1() };
    for (const path of ['/api/plan/example', '/api/clicks?page=plan&dev=mobile', '/api/feedback']) {
      expect((await handle(new Request('https://grow.flisk.si' + path, { method: 'HEAD' }), apiEnv, { cache: null })).status).toBe(200);
    }
  });
});
