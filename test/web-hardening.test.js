import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';

globalThis.location = { href: 'https://grow.flisk.si/p/abc', origin: 'https://grow.flisk.si' };
const { safeHref, withScheme } = await import('../web/src/safe.js');
const src = (f) => readFileSync(new URL('../web/src/' + f, import.meta.url), 'utf8');

describe('safeHref', () => {
  test('lets web and mail links through', () => {
    for (const u of ['https://a.com/x?y=1', 'http://a.com', 'mailto:a@b.com', '/me?site=1']) expect(safeHref(u)).toBe(u);
  });
  test('rejects script and data schemes, however they are written', () => {
    for (const u of ['javascript:alert(1)', 'JavaScript:alert(1)', ' javascript://%0aalert(1)', 'data:text/html,<b>', 'vbscript:x', 'java\nscript:alert(1)', '', null, undefined, 5]) expect(safeHref(u)).toBeUndefined();
  });
});

describe('withScheme', () => {
  test('prefixes bare hosts and keeps http(s)', () => {
    expect(withScheme(' example.com ')).toBe('https://example.com');
    expect(withScheme('http://a.com')).toBe('http://a.com');
    expect(withScheme('HTTPS://a.com')).toBe('HTTPS://a.com');
  });
  test('drops any other scheme instead of posting it', () => {
    expect(withScheme('javascript://%0aalert(1)')).toBe('');
    expect(withScheme('data://x')).toBe('');
    expect(withScheme('')).toBe('');
  });
});

describe('web/src regressions', () => {
  test('both pages use the shared helpers, not their own withScheme', () => {
    for (const f of ['App.jsx', 'Cabinet.jsx']) {
      expect(src(f)).toContain("from './safe.js'");
      expect(src(f)).not.toMatch(/const withScheme =/);
    }
  });
  test('every target=_blank has rel=noopener', () => {
    for (const f of ['App.jsx', 'Cabinet.jsx']) {
      for (const m of src(f).match(/target="_blank"[^\n]*/g) || []) expect(m).toMatch(/rel="noopener noreferrer"/);
    }
  });
  test('Reddit shows the real vote and the logo fallback is React state', () => {
    expect(src('cards/RedditCard.jsx')).toContain('<b>{vote}</b>');
    expect(src('logos.jsx')).not.toContain('replaceWith');
    expect(src('logos.jsx')).toContain('setFailed(true)');
  });
  test('the GitHub star card closes on Escape, not only through its buttons', () => {
    const app = src('App.jsx');
    const start = app.indexOf('function StarAsk()');
    const star = app.slice(start, app.indexOf('\n}\n', start));
    expect(start).toBeGreaterThanOrEqual(0);
    expect(star).toContain("document.addEventListener('keydown', onKey)");
    expect(star).toMatch(/e\.key === 'Escape'\) close\(\)/);
  });
  test('responses are checked after a safe json parse', () => {
    expect(src('App.jsx')).not.toMatch(/await r\.json\(\);/);
  });
});
