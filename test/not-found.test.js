import { describe, expect, test } from 'bun:test';
import { handle } from '../src/index.js';

const request = (path, method = 'GET') =>
  handle(new Request('https://grow.flisk.si' + path, { method }), {}, { cache: null });

describe('unknown routes', () => {
  for (const [prefix, lang, heading] of [
    ['', 'en', 'Page not found'],
    ['/lv', 'lv', 'Lapa nav atrasta'],
    ['/hi', 'hi', 'पेज नहीं मिला'],
  ]) {
    test(`serves a localized 404 with a way back home for ${lang}`, async () => {
      const response = await request(prefix + '/missing-page');
      expect(response.status).toBe(404);
      expect(response.headers.get('content-type')).toContain('text/html');
      expect(response.headers.get('x-robots-tag')).toBe('noindex, nofollow');
      const body = await response.text();
      expect(body).toContain(`<html lang="${lang}">`);
      expect(body).toContain(`<h1>${heading}</h1>`);
      expect(body).toContain(`<a href="${prefix}/">`);
      expect(body).not.toContain('<script');
    });
  }

  test('HEAD preserves the 404 page headers and omits the body', async () => {
    const get = await request('/lv/missing-page');
    const head = await request('/lv/missing-page', 'HEAD');
    expect(head.status).toBe(404);
    expect(Object.fromEntries(head.headers)).toEqual(Object.fromEntries(get.headers));
    expect(await head.text()).toBe('');
  });

  test('an unknown API route still returns the existing JSON error', async () => {
    const response = await request('/api/missing');
    expect(response.status).toBe(404);
    expect(response.headers.get('content-type')).toContain('application/json');
    expect(await response.json()).toEqual({ error: 'not found' });
  });

  test('asset misses and unsupported methods still return plain text', async () => {
    for (const response of [await request('/_app/missing.js'), await request('/missing-page', 'POST')]) {
      expect(response.status).toBe(404);
      expect(response.headers.get('content-type')).toBe('text/plain');
      expect(await response.text()).toBe('Not found');
    }
  });
});
