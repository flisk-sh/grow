import { describe, expect, test } from 'bun:test';
import { nextPage } from '../src/next.js';
import { LANGS, SHELL, fromBrowser, splitLang } from '../src/i18n.js';
import { handle } from '../src/index.js';
import { makeApp } from './fixtures.js';

const setup = makeApp;

const byCode = (a, b) => a.localeCompare(b);

// The full hreflang set every home page carries, whichever language it is in.
const expectHreflangs = (h) => {
  for (const [c, u] of [['en', '/'], ['lv', '/lv/'], ['hi', '/hi/'], ['uk', '/uk/'], ['x-default', '/']]) expect(h).toContain(`hreflang="${c}" href="https://grow.flisk.si${u}"`);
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

  describe.each([['lv', 'Latvian'], ['hi', 'Hindi'], ['uk', 'Ukrainian']])('/%s/ (%s)', (code) => {
    test('serves the language, the bare path redirects to it, and / shows a browser its language in place', async () => {
      const s = setup();
      const page = await s.get(`/${code}/`);
      expect(page.status).toBe(200);
      expect(await page.text()).toContain(`<html lang="${code}">`);
      const bare = await s.get(`/${code}`);
      expect(bare.status).toBe(301);
      expect(bare.headers.get('location')).toBe(`/${code}/`);
      const own = await handle(new Request('https://grow.flisk.si/', { headers: { 'accept-language': `${code}-IN,${code};q=0.9` } }), s.env, s.deps);
      expect(own.status).toBe(200);
      expect(await own.text()).toContain(`<html lang="${code}">`);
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

  describe('an address without a language follows the visitor (docs/adr/0001)', () => {
    const langOf = async (path, headers = {}) => {
      const s = setup();
      const res = await handle(new Request('https://grow.flisk.si' + path, { headers }), s.env, s.deps);
      return /<html lang="([a-z]+)"/.exec(await res.text())[1];
    };
    test('the address, then ?lang=, then the choice, then the browser, then English', async () => {
      const all = { cookie: 'flisk_lang=hi', 'accept-language': 'uk' };
      expect(await langOf('/lv/?lang=en', all)).toBe('lv');
      expect(await langOf('/?lang=en', all)).toBe('en');
      expect(await langOf('/', all)).toBe('hi');
      expect(await langOf('/', { 'accept-language': 'uk' })).toBe('uk');
      expect(await langOf('/')).toBe('en');
    });

    test('the shared choice comes last in the cookie header and counts; one we do not have leaves it to the browser', async () => {
      expect(await langOf('/', { cookie: 'a=1; flisk_lang=lv; flisk_lang=uk' })).toBe('uk');
      expect(await langOf('/', { cookie: 'flisk_lang=nl', 'accept-language': 'lv' })).toBe('lv');
      expect(await langOf('/', { cookie: 'my_flisk_lang=uk' })).toBe('en');
    });

    test('the example, a plan, the cabinet and a missing page do the same', async () => {
      for (const path of ['/example', '/p/0123456789ab', '/p/none', '/me', '/no-such-page']) expect(await langOf(path, { cookie: 'flisk_lang=uk' })).toBe('uk');
    });

    test('no shared cache keeps a page that depends on the visitor', async () => {
      const s = setup();
      const own = await s.get('/');
      expect(own.headers.get('cache-control')).toBe('private, max-age=300');
      expect(own.headers.get('vary')).toBe('Accept-Language, Cookie');
      expect((await s.get('/uk/')).headers.get('cache-control')).toBe('public, max-age=300');
    });

    test('the browser list is read by weight', () => {
      expect(fromBrowser('nl, uk;q=0.8, en;q=0.9')).toBe('en');
      expect(fromBrowser('uk-UA,uk;q=0.9,en;q=0.8')).toBe('uk');
      for (const none of [null, '', 'nl', 'uk;q=0', 'uk;q=x', '*']) expect(fromBrowser(none)).toBe('');
    });
  });
});
