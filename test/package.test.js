import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

describe('package.json metadata', () => {
  const pkg = JSON.parse(readFileSync(join(import.meta.dir, '..', 'package.json'), 'utf8'));

  test('declares engines.node >= 20', () => {
    expect(pkg.engines?.node).toBe('>=20');
  });

  test('declares non-empty description and repository.url', () => {
    expect(typeof pkg.description).toBe('string');
    expect(pkg.description.trim().length).toBeGreaterThan(0);
    expect(pkg.repository?.url).toContain('flisk-sh/grow');
  });
});
