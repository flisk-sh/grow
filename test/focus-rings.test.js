import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { NEXT_CSS } from '../src/vendor/next-app.generated.js';

const css = readFileSync(new URL('../web/src/app.css', import.meta.url), 'utf8');
// The declarations of the rule whose selector is exactly `sel`, e.g. decls('.cab-select:focus-visible').
const decls = (sel) => {
  const i = css.indexOf(sel + '{');
  expect(i).toBeGreaterThanOrEqual(0);
  return css.slice(i + sel.length + 1, css.indexOf('}', i));
};

describe('focus rings on text fields (WCAG 1.4.11)', () => {
  test('a focused text field gets a 2px ring in the text colour, not the theme grey', () => {
    expect(decls('.astryx-text-input:focus-within')).toBe('box-shadow:inset 0 0 0 2px currentColor');
  });

  test('the animated URL field has an inset keyboard outline before the app mounts', () => {
    const selector = '.url-skeleton input.next-cta:focus-visible';
    expect(decls(selector)).toBe('outline:2px solid currentColor;outline-offset:-2px');
    const compiled = NEXT_CSS.split(selector + '{')[1]?.split('}')[0] ?? '';
    expect(compiled).toContain('outline-offset:-2px');
    expect(compiled).toMatch(/\boutline:2px solid(?: currentcolor)?(?:;|$)/i);
  });

  test('a select gets a 2px outline in the text colour when focused from the keyboard', () => {
    expect(decls('.cab-select:focus-visible')).toBe('outline:2px solid currentColor;outline-offset:2px');
  });

  test('the field border is not restyled by the focus rule', () => {
    expect(decls('.astryx-text-input:focus-within')).not.toMatch(/border/);
  });
});
