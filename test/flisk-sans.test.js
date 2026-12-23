import { describe, expect, test } from 'bun:test';
import { existsSync, readFileSync } from 'node:fs';
import { handle } from '../src/index.js';
import { cabinetPage } from '../src/cabinet.js';
import { page } from '../src/page.js';
import { notFoundPage, nextPage } from '../src/next.js';

const LINK = '<link rel="stylesheet" href="https://flisk.si/assets/fonts/flisk-sans.css?v=2">';

describe('Flisk Sans', () => {
  test('every page kind links the stylesheet', () => {
    for (const html of [page(), cabinetPage(), nextPage(), notFoundPage('en')]) expect(html).toContain(LINK);
    expect(readFileSync(new URL('../public/privacy/index.html', import.meta.url), 'utf8')).toContain(LINK);
  });
  test('the old self-hosted text fonts are gone and the code font comes from the shared stylesheet', () => {
    const html = page() + cabinetPage();
    expect(html).not.toMatch(/fonts-(bff13003|d5314eeb)/);
    expect(html).not.toContain('jetbrainsmono');
    expect(existsSync(new URL('../public/fonts/fonts-jetbrainsmono.css', import.meta.url))).toBe(false);
    expect(existsSync(new URL('../public/fonts/jetbrainsmono-normal-500-latin.woff2', import.meta.url))).toBe(false);
    expect(existsSync(new URL('../public/fonts/dmsans-normal-400-latin.woff2', import.meta.url))).toBe(false);
    expect(existsSync(new URL('../public/fonts/fraunces-normal-700-latin.woff2', import.meta.url))).toBe(false);
    expect(page()).not.toMatch(/Fraunces|DM Sans|Source Serif|Playfair/);
  });
  test('the page policy lets the font load from GitHub', async () => {
    const r = await handle(new Request('https://grow.flisk.si/'), {});
    expect(r.headers.get('content-security-policy')).toMatch(/font-src [^;]*https:\/\/raw\.githubusercontent\.com/);
    expect(r.headers.get('content-security-policy')).toMatch(/style-src [^;]*https:\/\/flisk\.si/);
  });
  test('the privacy page says GitHub receives the IP address', () => {
    expect(readFileSync(new URL('../public/privacy/index.html', import.meta.url), 'utf8')).toContain('GitHub receives your IP address');
    expect(readFileSync(new URL('../PRIVACY.md', import.meta.url), 'utf8')).toContain('GitHub receives your IP address');
  });
});
