import { describe, expect, test } from 'bun:test';
import { EXAMPLE } from '../src/example.js';

describe('EXAMPLE plan', () => {
  test('has the plan fields', () => {
    expect(Object.keys(EXAMPLE)).toEqual(['url', 'site', 'product', 'queries', 'buyers', 'pitch', 'today', 'places', 'emails', 'posts', 'check', 'listings', 'promo', 'tools', 'ranker']);
  });
  test('key values', () => {
    expect(EXAMPLE.url).toBe('https://github.com/flisk-sh/grow/tree/main');
    expect(EXAMPLE.site).toBe('https://grow.flisk.si/');
    expect(EXAMPLE.queries).toHaveLength(3);
    expect(EXAMPLE.places).toHaveLength(8);
    expect(EXAMPLE.places[0]).toEqual({ name: 'GitHub blog', why: 'to reach product managers at small startups', url: 'https://github.blog/' });
    expect(EXAMPLE.ranker.badge).toBe('https://ranker.flisk.si/badge/flisk-sh-grow.svg');
  });
  test('survives a JSON round trip', () => {
    expect(JSON.parse(JSON.stringify(EXAMPLE))).toEqual(EXAMPLE);
  });
});
