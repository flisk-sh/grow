// /example is the plan the start page sends visitors to: it must be readable and must not show a stale outage.
import {describe, expect, test} from 'bun:test';
import {readFileSync} from 'node:fs';
import EXAMPLE from '../src/example.json';

const css = readFileSync(new URL('../web/src/app.css', import.meta.url), 'utf8');

describe('example plan', () => {
  test('the saved AI-search check is not one that failed to reach the site', () => {
    expect(EXAMPLE.check.score).toBeGreaterThan(50);
    for (const f of EXAMPLE.check.fixes) expect(f.summary).not.toMatch(/answered 5\d\d/);
  });

  // --color-background is not a token of the theme: it always fell back to white, under white text in dark mode.
  test('the score and the cabinet select are filled with a theme colour', () => {
    expect(css).not.toMatch(/var\(--color-background[,)]/);
    for (const rule of ['.ring b', '.cab-select']) {
      const body = css.slice(css.indexOf(rule + '{')).split('}')[0];
      expect(body).toContain('background:var(--color-background-card)');
    }
  });
});
