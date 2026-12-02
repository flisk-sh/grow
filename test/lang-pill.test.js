import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { LANGS } from '../src/i18n.js';
import { LANG_NAMES, LANG_ORDER, langRows } from '../web/src/langs.js';

describe('header language picker', () => {
  test('lists exactly the languages the site serves, English first', () => {
    expect(LANG_ORDER).toEqual(LANGS);
    expect(LANG_ORDER[0]).toBe('en');
    expect(langRows('en').map((r) => r.code)).toEqual(LANGS);
    expect(langRows('en').map((r) => r.name)).toEqual(LANGS.map((l) => LANG_NAMES[l]));
    expect(langRows('en').map((r) => r.name)).toEqual(['English', 'Latviešu', 'हिन्दी']);
  });

  test('marks only the current language', () => {
    for (const cur of LANGS) {
      const rows = langRows(cur);
      expect(rows.filter((r) => r.current).map((r) => r.code)).toEqual([cur]);
    }
  });

  test('links to the same page in each language, and to the home where the page has no route', () => {
    expect(langRows('en', '/').map((r) => r.href)).toEqual(['/', '/lv/', '/hi/']);
    expect(langRows('lv', '/example').map((r) => r.href)).toEqual(['/example', '/lv/example', '/hi/example']);
    expect(langRows('hi', '/p/0123456789ab').map((r) => r.href)).toEqual(['/p/0123456789ab', '/lv/p/0123456789ab', '/hi/p/0123456789ab']);
  });

  test('the picker never looks at the browser language', () => {
    for (const f of ['../web/src/langs.js', '../web/src/LangPill.jsx']) {
      const src = readFileSync(new URL(f, import.meta.url), 'utf8');
      expect(src).not.toMatch(/navigator|accept-language|Accept-Language/);
    }
  });
});
