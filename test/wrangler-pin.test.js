import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dir, '..');
const files = ['package.json', 'README.md', 'wrangler.toml', '.githooks/pre-push'];

describe('wrangler version is pinned', () => {
  for (const f of files) {
    test(`${f} has no unpinned wrangler@ reference`, () => {
      const refs = readFileSync(join(root, f), 'utf8').match(/wrangler@\S+/g) ?? [];
      for (const r of refs) expect(r).toMatch(/^wrangler@\d+\.\d+\.\d+(?![\w.-])/);
    });
  }

  test('every bunx/npx wrangler invocation carries an exact version', () => {
    for (const f of files) {
      const text = readFileSync(join(root, f), 'utf8');
      expect(text.match(/(?:bunx|npx)\s+wrangler(?!@\d+\.\d+\.\d+)/g)).toBeNull();
    }
  });
});
