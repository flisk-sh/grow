import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';

const menu = readFileSync(new URL('../web/src/Menu.jsx', import.meta.url), 'utf8');
// The rule itself, read from the file: Menu.jsx imports the kit, which only the web build can load.
const isScreen = new Function(`return ${/export const isScreen = ([\s\S]*?);\n/.exec(menu)[1]}`)();

describe('menu links', () => {
  test('the example and a saved plan change without a page load, in the open language only', () => {
    expect(isScreen('')('/example')).toBe(true);
    expect(isScreen('/lv')('/lv/p/0123456789ab')).toBe(true);
    for (const [prefix, path] of [['', '/lv/example'], ['/lv', '/example'], ['', '/'], ['/lv', '/lv/'], ['', '/me']]) expect(isScreen(prefix)(path)).toBe(false);
  });
});
