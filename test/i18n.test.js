import { describe, expect, test } from 'bun:test';
import { nextPage } from '../src/next.js';
import { LANGS, SHELL, splitLang } from '../src/i18n.js';
import { handle } from '../src/index.js';
import { makeApp } from './fixtures.js';

const setup = makeApp;

const byCode = (a, b) => a.localeCompare(b);

// The full hreflang set every home page carries, whichever language it is in.
const expectHreflangs = (h) => {
  for (const [c, u] of [['en', '/'], ['lv', '/lv/'], ['hi', '/hi/'], ['x-default', '/']]) expect(h).toContain(`hreflang="${c}" href="https://grow.flisk.si${u}"`);
};

describe('languages', () => {
  test('English stays the default at / and says so in hreflang', () => {
    const h = nextPage({ index: true });
    expect(h).toContain('<html lang="en">');
    expect(h).toContain('<link rel="canonical" href="https://grow.flisk.si/">');
    expectHreflangs(h);
  });

  test('the Latvian home is its own canonical page with the same hreflang set', () => {
    const h = nextPage({ index: true, lang: 'lv' });
    expect(h).toContain('<html lang="lv">');
    expect(h).toContain('<link rel="canonical" href="https://grow.flisk.si/lv/">');
    expectHreflangs(h);
    expect(h).toContain('<h1>Atrodi savus pirmos klientus.</h1>');
    expect(h).toContain('"lang":"lv"');
  });

  test('the Hindi home is its own canonical page with hreflang for every language', () => {
    const h = nextPage({ index: true, lang: 'hi' });
    expect(h).toContain('<html lang="hi">');
    expect(h).toContain('<title>Flisk Grow: अपने पहले ग्राहक खोजें</title>');
    expect(h).toContain('<meta name="description" content="कौन खरीदेगा');
    expect(h).toContain('<link rel="canonical" href="https://grow.flisk.si/hi/">');
    expectHreflangs(h);
    expect(h).toContain('<h1>अपने पहले ग्राहक खोजें।</h1>');
    expect(h).toContain('<meta property="og:locale" content="hi_IN">');
    expect(h).toContain('"lang":"hi"');
  });



  test('plan pages carry no hreflang and stay out of the index', () => {
    const h = nextPage({ planId: 'example', share: { host: 'x', summary: '' }, index: false, lang: 'lv' });
    expect(h).not.toContain('hreflang');
    expect(h).toContain('noindex');
  });

  test('every language has every shell string', () => {
    for (const l of LANGS) expect(Object.keys(SHELL[l]).sort(byCode)).toEqual(Object.keys(SHELL.en).sort(byCode));
  });

  describe.each([['lv', 'Latvian'], ['hi', 'Hindi']])('/%s/ (%s)', (code) => {
    test('serves the language, the bare path redirects to it, and the browser language never redirects', async () => {
      const s = setup();
      const page = await s.get(`/${code}/`);
      expect(page.status).toBe(200);
      expect(await page.text()).toContain(`<html lang="${code}">`);
      const bare = await s.get(`/${code}`);
      expect(bare.status).toBe(301);
      expect(bare.headers.get('location')).toBe(`/${code}/`);
      const en = await handle(new Request('https://grow.flisk.si/', { headers: { 'accept-language': `${code}-IN,${code};q=0.9` } }), s.env, s.deps);
      expect(en.status).toBe(200);
      expect(await en.text()).toContain('<html lang="en">');
      expect((await s.get('/fr/')).status).not.toBe(200);
    });

    test('the sitemap lists the home with its alternate; robots allows it and blocks its plans', async () => {
      const s = setup();
      const x = await (await s.get('/sitemap.xml')).text();
      expect(x).toContain(`<loc>https://grow.flisk.si/${code}/</loc>`);
      expect(x).toContain(`hreflang="${code}" href="https://grow.flisk.si/${code}/"`);
      const r = await (await s.get('/robots.txt')).text();
      expect(r).toContain(`Allow: /${code}/$`);
      expect(r).toContain(`Disallow: /${code}/p/`);
    });
  });

  test('splitLang reads the prefix and leaves English alone', () => {
    expect(splitLang('/lv/p/abc')).toEqual({ lang: 'lv', path: '/p/abc' });
    expect(splitLang('/lv')).toEqual({ lang: 'lv', path: '/' });
    expect(splitLang('/example')).toEqual({ lang: 'en', path: '/example' });
    expect(splitLang('/en/')).toEqual({ lang: 'en', path: '/en/' });
    expect(splitLang('/me')).toEqual({ lang: 'en', path: '/me' });
  });


});
