import { describe, expect, test } from 'bun:test';
import { handle } from '../src/index.js';

const get = (path) => handle(new Request('https://grow.flisk.si' + path), {}, { cache: null });

describe('share card', () => {
  for (const [path, url] of [['/', '/'], ['/lv/', '/lv/'], ['/example', '/example'], ['/classic', '/']]) {
    test(`${path} names the image, the url and a large card`, async () => {
      const html = await (await get(path)).text();
      expect(html).toContain('<meta property="og:image" content="https://grow.flisk.si/og.png">');
      expect(html).toContain(`<meta property="og:url" content="https://grow.flisk.si${url}">`);
      expect(html).toContain('<meta name="twitter:card" content="summary_large_image">');
      expect(html.match(/name="twitter:card"/g)).toHaveLength(1);
    });
  }

  test('/og.png is a 1200x630 PNG', async () => {
    const res = await get('/og.png');
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('image/png');
    const view = new DataView(await res.arrayBuffer());
    expect([view.getUint32(16), view.getUint32(20)]).toEqual([1200, 630]);
  });
});
