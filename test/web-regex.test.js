import { test, expect } from 'bun:test';
import { trimTrailingSlashes } from '../web/src/trimSlashes.js';

const old = (s) => s.replace(/\/+$/, '');
const alphabet = ['/', 'a', 'me', '\n', ' '];

test('trimTrailingSlashes matches the old regex on generated inputs', () => {
  const inputs = ['', '/', '//', '/me', '/me/', '/me///', 'a//b/', '/a\n/', '/me/ ', '///a///'];
  let seed = 12345;
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let i = 0; i < 3000; i++) {
    let s = '';
    const n = Math.floor(rnd() * 12);
    for (let j = 0; j < n; j++) s += alphabet[Math.floor(rnd() * alphabet.length)];
    inputs.push(s);
  }
  for (const s of inputs) expect(trimTrailingSlashes(s)).toBe(old(s));
});

test('trimTrailingSlashes is linear on malicious input', () => {
  const s = '/'.repeat(200000) + 'x' + '/'.repeat(200000) + 'y';
  const t = Date.now();
  expect(trimTrailingSlashes(s)).toBe(s);
  expect(trimTrailingSlashes('/'.repeat(1e6))).toBe('');
  expect(Date.now() - t).toBeLessThan(500);
});
