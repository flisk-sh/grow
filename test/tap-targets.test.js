import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../web/src/app.css', import.meta.url), 'utf8');
// Every @media block with exactly this query, joined: media('(max-width:760px)').
const media = (query) => {
  const blocks = [];
  for (let i = css.indexOf('@media ' + query + '{'); i >= 0; i = css.indexOf('@media ' + query + '{', i + 1)) {
    let depth = 0;
    for (let j = i + query.length + 7; j < css.length; j++) {
      if (css[j] === '{') depth++;
      if (css[j] === '}' && --depth === 0) { blocks.push(css.slice(i, j + 1)); break; }
    }
  }
  expect(blocks.length).toBeGreaterThan(0);
  return blocks.join('\n');
};

describe('tap and click targets', () => {
  test('touch widths give buttons, inputs and menu links at least 40px', () => {
    const block = media('(max-width:760px)');
    expect(block).toMatch(/\.astryx-button[^{]*\{min-height:40px\}/);
    expect(block).toMatch(/\.astryx-text-input[^{]*\{min-height:40px\}/);
    expect(block).toMatch(/\.lang-menu a[^{]*\{min-height:40px\}/);
    expect(block).toMatch(/\.astryx-button[^{]*\{min-width:40px\}/);
  });

  test('the language pill grows its hit area without changing its size', () => {
    expect(css).toMatch(/\.lang-pill>summary\{position:relative\}/);
    expect(media('(max-width:760px)')).toMatch(/\.lang-pill>summary::after\{content:"";position:absolute;inset:-6px -8px\}/);
    expect(media('(min-width:761px)')).toMatch(/\.lang-pill>summary::after\{content:"";position:absolute;inset:-2px 0\}/);
  });

  test('desktop gives buttons and inputs at least 32px', () => {
    const block = media('(min-width:761px)');
    expect(block).toMatch(/\.astryx-button[^{]*\{min-height:32px\}/);
    expect(block).toMatch(/\.astryx-text-input[^{]*\{min-height:32px\}/);
  });
});
