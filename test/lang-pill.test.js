import { describe, expect, test } from 'bun:test';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { LANGS } from '../src/i18n.js';
import { LANG_NAMES, LANG_ORDER, choiceCookies, closeIfOutside, closeOnEscape, keepEnglish, langRows, withoutLang } from '../web/src/langs.js';

const read = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
const css = read('../web/src/app.css');
// The body of the first rule whose selector is exactly `sel` (the { right after it), e.g. decl('.top-bar').
const decl = (sel) => {
  const i = css.indexOf(sel + '{');
  expect(i).toBeGreaterThanOrEqual(0);
  return css.slice(i + sel.length + 1, css.indexOf('}', i));
};

describe('header language picker: data', () => {
  test('lists exactly the languages the site serves, English first', () => {
    expect(LANG_ORDER).toEqual(LANGS);
    expect(LANG_ORDER[0]).toBe('en');
    expect(langRows('en').map((r) => r.code)).toEqual(LANGS);
    expect(langRows('en').map((r) => r.name)).toEqual(LANGS.map((l) => LANG_NAMES[l]));
    expect(langRows('en').map((r) => r.name)).toEqual(['English', 'Latviešu', 'हिन्दी', 'Українська']);
  });

  test('marks only the current language', () => {
    for (const cur of LANGS) {
      const rows = langRows(cur);
      expect(rows.filter((r) => r.current).map((r) => r.code)).toEqual([cur]);
    }
  });

  test('links to the same page in each language, and to the home where the page has no route', () => {
    expect(langRows('en', '/').map((r) => r.href)).toEqual(['/?lang=en', '/lv/', '/hi/', '/uk/']);
    expect(langRows('lv', '/example').map((r) => r.href)).toEqual(['/example?lang=en', '/lv/example', '/hi/example', '/uk/example']);
    expect(langRows('hi', '/p/0123456789ab').map((r) => r.href)).toEqual(['/p/0123456789ab?lang=en', '/lv/p/0123456789ab', '/hi/p/0123456789ab', '/uk/p/0123456789ab']);
  });

  test('the picker never looks at the browser language', () => {
    for (const f of ['../web/src/langs.js', '../web/src/LangPill.jsx']) {
      expect(read(f)).not.toMatch(/navigator|accept-language|Accept-Language/);
    }
  });
});

describe('header language picker: the choice', () => {
  test('is one cookie for every flisk.si site, and the older one of this site goes first', () => {
    expect(choiceCookies('uk', { hostname: 'grow.flisk.si', protocol: 'https:' })).toEqual([
      'flisk_lang=; Path=/; Max-Age=0',
      'flisk_lang=uk; Path=/; Max-Age=31536000; SameSite=Lax; Domain=.flisk.si; Secure',
    ]);
    for (const hostname of ['localhost', 'notflisk.si']) expect(choiceCookies('lv', { hostname, protocol: 'http:' })).toEqual(['flisk_lang=lv; Path=/; Max-Age=31536000; SameSite=Lax']);
  });

  test('a page reads its own address with and without the language in it', () => {
    expect(withoutLang('/uk/p/0123456789ab', '/uk')).toBe('/p/0123456789ab');
    expect(withoutLang('/p/0123456789ab', '/uk')).toBe('/p/0123456789ab');
    expect(withoutLang('/example', '')).toBe('/example');
  });
});

test('an English link keeps its language on the next page, unless English is already the choice', () => {
  expect(keepEnglish('?lang=en', '')).toBe('?lang=en');
  expect(keepEnglish('?lang=en', 'flisk_lang=uk')).toBe('?lang=en');
  expect(keepEnglish('?lang=en', 'a=1; flisk_lang=en')).toBe('');
  expect(keepEnglish('', '')).toBe('');
});

describe('header language picker: open and close', () => {
  // A minimal stand-in for the <details> element: open flag plus contains().
  const box = (open, inside = []) => ({ open, contains: (t) => inside.includes(t) });

  test('a click outside closes an open picker', () => {
    const b = box(true, ['summary', 'row']);
    expect(closeIfOutside(b, 'elsewhere')).toBe(false);
    expect(b.open).toBe(false);
  });

  test('a click inside the picker (summary or a row) keeps it open', () => {
    const b = box(true, ['summary', 'row']);
    expect(closeIfOutside(b, 'summary')).toBe(true);
    expect(closeIfOutside(b, 'row')).toBe(true);
    expect(b.open).toBe(true);
  });

  test('a click while closed changes nothing', () => {
    const b = box(false);
    closeIfOutside(b, 'elsewhere');
    expect(b.open).toBe(false);
  });

  test('Escape closes an open picker and reports it, so focus can return to the summary', () => {
    const b = box(true);
    expect(closeOnEscape(b, 'Escape')).toBe(true);
    expect(b.open).toBe(false);
  });

  test('other keys do not close it, and Escape on a closed picker is a no-op', () => {
    const b = box(true);
    expect(closeOnEscape(b, 'Enter')).toBe(false);
    expect(b.open).toBe(true);
    expect(closeOnEscape(box(false), 'Escape')).toBe(false);
  });
});

// Rendered markup: needs the web app's dependencies (react, heroicons). CI runs bun test without installing web/, so these run only where they are installed.
const webDeps = new URL('../web/node_modules/react-dom/package.json', import.meta.url);
const hasWeb = existsSync(webDeps);
const webRequire = createRequire(new URL('../web/package.json', import.meta.url));
const LangPill = hasWeb ? (await import('../web/src/LangPill.jsx')).default : null;

describe.skipIf(!hasWeb)('header language picker: rendered markup', () => {
  const React = hasWeb ? webRequire('react') : null;
  const { renderToStaticMarkup } = hasWeb ? webRequire('react-dom/server') : { renderToStaticMarkup: null };
  const render = (current, pagePath) => renderToStaticMarkup(React.createElement(LangPill, { current, pagePath }));
  const rowsOf = (html) => [...html.matchAll(/<a [^>]*>/g)].map((m) => m[0]);
  // React writes hrefLang; HTML attribute names are case-insensitive, so match either spelling.
  const attr = (tag, name) => (tag.match(new RegExp(' ' + name + '="([^"]*)"', 'i')) || [])[1];

  test('the summary is labelled Language and shows the globe and current label, with no chevron', () => {
    const html = render('lv', '/');
    expect(html).toContain('<details class="lang-pill"');
    expect(html).toMatch(/<summary aria-label="Language"[^>]*>/);
    expect(html).toContain('>LV<');
    // Two icons only: the globe in the summary and the check on the current row. A chevron would add a third.
    expect((html.match(/<svg/g) || []).length).toBe(2);
  });

  test('each row carries hreflang and lang, and only the current row has aria-current="true"', () => {
    const rows = rowsOf(render('lv', '/example'));
    expect(rows.map((r) => attr(r, 'hreflang'))).toEqual(LANGS);
    expect(rows.map((r) => attr(r, 'lang'))).toEqual(LANGS);
    expect(rows.map((r) => attr(r, 'aria-current'))).toEqual([undefined, 'true', undefined, undefined]);
    expect(rows.map((r) => attr(r, 'href'))).toEqual(['/example?lang=en', '/lv/example', '/hi/example', '/uk/example']);
  });

  test('the rows are written in each language’s own name, English first', () => {
    const html = render('en', '/');
    for (const name of ['English', 'Latviešu', 'हिन्दी', 'Українська']) expect(html).toContain('>' + name + '<');
    expect(html.indexOf('>English<')).toBeLessThan(html.indexOf('>Latviešu<'));
  });
});

describe('header language picker: CSS', () => {
  test('the header bar never wraps: nowrap on the bar and on the title group', () => {
    expect(decl('.top-bar')).toMatch(/display:flex/);
    expect(decl('.top-bar')).toMatch(/flex-wrap:nowrap/);
    expect(decl('.top-bar-start')).toMatch(/flex-wrap:nowrap/);
    expect(decl('.top-bar-start')).toMatch(/min-width:0/);
    expect(decl('.top-bar-start>*')).toMatch(/text-overflow:ellipsis/);
    expect(decl('.top-bar-start>*')).toMatch(/min-width:0/);
  });

  test('the pill keeps its width (flex:none) and its label never wraps', () => {
    expect(decl('.lang-pill')).toMatch(/flex:none/);
    expect(decl('.lang-pill>summary')).toMatch(/white-space:nowrap/);
  });

  // The title is the only item allowed to shrink, so at any width the pill (flex:none) keeps its size and the title gives way.
  test('only the title shrinks: it may collapse and clip, the pill may not', () => {
    expect(decl('.top-bar-start')).toMatch(/flex:1 1 auto/);
    expect(decl('.top-bar-start>*')).toMatch(/overflow:hidden/);
    expect(decl('.top-bar-start>*')).toMatch(/white-space:nowrap/);
    expect(decl('.lang-pill')).not.toMatch(/flex:[^;]*shrink|flex:1/);
  });

  test('the dropdown uses the Astryx popover token, not the undefined --color-background', () => {
    expect(decl('.lang-menu')).toMatch(/background:var\(--color-background-popover/);
    expect(decl('.lang-menu')).not.toMatch(/--color-background,/);
  });

  test('borders come from the site tokens, and the dark-theme border follows light-dark()', () => {
    expect(decl('.lang-menu')).toMatch(/border:1px solid var\(--color-border/);
    expect(decl('.lang-pill>summary')).toMatch(/light-dark\(var\(--color-border-emphasized/);
    expect(decl('.lang-pill>summary')).toMatch(/rgba\(255,255,255,\.2\)/);
    expect(css).not.toMatch(/rgba\(127,127,127,\.35\)/);
    expect(css).not.toMatch(/@media \(prefers-color-scheme:dark\)\{\.lang-pill/);
  });
});
