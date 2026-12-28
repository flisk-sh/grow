import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';

test('a new cabinet with no site shows the three steps', () => {
  const cabinet = readFileSync(new URL('../web/src/Cabinet.jsx', import.meta.url), 'utf8');
  expect(cabinet).toContain('Your first leads in three steps');
});
