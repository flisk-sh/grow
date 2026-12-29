// A visitor can type as soon as the page opens. One input a page, or the page would jump.
import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { nextPage } from '../src/next.js';

const src = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

test('the link box has the cursor when the front page opens, before and after the app starts', () => {
  const served = nextPage({ index: true }).replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, '');
  expect(served.match(/<[^>]*\sautofocus[\s>]/g)).toHaveLength(1);
  expect(served).toMatch(/<input class="next-cta" data-next-cta autofocus /);
  expect(src('web/src/App.jsx')).toMatch(/htmlName="url"[^\n]* hasAutoFocus \/>/);
});

test('the cabinet starts in the box that adds a site', () => {
  expect(src('src/cabinet.js')).toContain('<input id="addurl" autofocus ');
});
