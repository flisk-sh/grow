import { describe, expect, test } from 'bun:test';
import { fileURLToPath } from 'node:url';


describe('parseJson repairs what small models write', () => {
  test('line breaks inside strings and trailing commas', async () => {
    const { parseJson } = await import('../src/plan.js');
    expect(parseJson('{"emails": [\n  {"to": "a", "body": "Hi,\nline two\tend"},\n]}')).toEqual({ emails: [{ to: 'a', body: 'Hi,\nline two\tend' }] });
    expect(parseJson('{"a": "x \\" y"}')).toEqual({ a: 'x " y' });
    expect(parseJson('not json')).toBe(null);
  });
});

// Org rule: every model call goes through inference.flisk.si. No Workers AI anywhere in product code.
describe('inference only', () => {
  const read = (p) => Bun.file(new URL(p, import.meta.url)).text();
  const srcFiles = () => [...new Bun.Glob('**/*.js').scanSync(fileURLToPath(new URL('../src', import.meta.url)))].map((f) => `../src/${f}`);

  test('src/ and wrangler.toml never use Workers AI', async () => {
    const banned = /env\.AI\b|\bai\.run\b|@cf\/|^\s*\[ai\]/m;
    for (const p of [...srcFiles(), '../wrangler.toml']) expect([p, banned.test(await read(p))]).toEqual([p, false]);
  });

  test('the guard scans real files', () => {
    expect(srcFiles().length).toBeGreaterThan(1);
  });
});
