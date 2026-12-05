import { describe, expect, test } from 'bun:test';
import { cleanPath } from '../web/src/safe.js';

describe('cleanPath', () => {
  test('keeps plain API paths and ids', () => {
    expect(cleanPath('/api/plan/0123456789ab')).toBe('/api/plan/0123456789ab');
    expect(cleanPath('/api/sites/abc-DEF_9/leads')).toBe('/api/sites/abc-DEF_9/leads');
  });
  test('drops everything that could change the target', () => {
    expect(cleanPath('/api/plan/../../x?y=1#z')).toBe('/api/plan/xy1z');
    expect(cleanPath('/api/plan/a b%2f\n:\\@')).not.toMatch(/[ %\n:\\@.?#]/);
    expect(cleanPath('//evil.example/x')).toBe('/evilexample/x');
    expect(cleanPath(null)).toBe('');
  });
});
