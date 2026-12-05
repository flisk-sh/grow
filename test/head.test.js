import { describe, expect, test } from 'bun:test';
import { handle } from '../src/index.js';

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
});
