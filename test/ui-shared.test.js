import { describe, expect, test } from 'bun:test';
import { cabinetPage } from '../src/cabinet.js';
import { page } from '../src/page.js';
import { LOGO_BODY, LOGO_HEAD } from '../src/ui-shared.js';

const html = async (r) => (typeof r === 'string' ? r : r.text());

describe('shared logo script', () => {
  test('defines the logo helpers and the in-page logoizer', () => {
    expect(LOGO_HEAD).toContain('const logoHost = (name, url)');
    expect(LOGO_HEAD).toContain('const named = (tag, cls, name, url)');
    expect(LOGO_BODY).toContain('function logoize(root)');
    expect(LOGO_BODY.endsWith("document.addEventListener('DOMContentLoaded', () => logoize(document.body));")).toBe(true);
  });

  test('the plan page and the cabinet both inline it verbatim', async () => {
    for (const out of [await html(page({ planId: 'x' })), await html(await cabinetPage())]) {
      expect(out).toContain(LOGO_HEAD);
      expect(out).toContain(LOGO_BODY);
    }
  });
});
