import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import dicts from '../web/src/i18n.json';

describe('web dictionaries (web/src/i18n.json)', () => {
  test('every language has exactly the English keys and no empty value', () => {
    expect(Object.keys(dicts).sort()).toEqual(['en', 'hi', 'lv', 'uk']);
    const keys = Object.keys(dicts.en).sort();
    expect(keys.length).toBe(45);
    for (const lang of ['lv', 'hi', 'uk']) expect(Object.keys(dicts[lang]).sort()).toEqual(keys);
    for (const d of Object.values(dicts)) for (const v of Object.values(d)) expect(typeof v === 'string' && v.length > 0).toBe(true);
  });

  test('values are unchanged', () => {
    expect(dicts.en.h1).toBe('Find your first customers.');
    expect(dicts.en.making).toBe('Making your plan…');
    expect(dicts.lv.h1).toBe('Atrodi savus pirmos klientus.');
    expect(dicts.hi.h1).toBe('अपने पहले ग्राहक खोजें।');
    expect(dicts.hi.proTitle).toBe('AI के साथ गहरा, अनुकूलित प्लान पाने के लिए Flisk Chat खोलें');
  });

  test('i18n.js keeps only logic and imports the JSON', () => {
    const js = readFileSync(new URL('../web/src/i18n.js', import.meta.url), 'utf8');
    expect(js).toContain("from './i18n.json'");
    expect(js).not.toContain('navCabinet');
  });
});
