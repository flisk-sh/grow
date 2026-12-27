import { describe, expect, test } from 'bun:test';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import dicts from '../web/src/i18n.json';
import EXAMPLE from '../src/example.json';

const read = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
const app = read('../web/src/App.jsx');
const css = read('../web/src/app.css');
const home = app.slice(app.indexOf('function Home('), app.indexOf('// ---------- shell ----------'));

describe('start page', () => {
  test('the example plan comes right after the form, from the built-in data', () => {
    expect(home.indexOf('</form>')).toBeGreaterThan(0);
    expect(home.indexOf('<ExamplePlan />')).toBeGreaterThan(home.indexOf('</form>'));
    const ex = read('../web/src/ExamplePlan.jsx');
    expect(ex).toContain("from '../../src/example.json'");
    expect(ex).not.toContain('fetch(');
    expect(EXAMPLE.emails[1].body.length).toBeGreaterThan(0);
    expect(EXAMPLE.places.length).toBeGreaterThanOrEqual(4);
  });

  test('one filled button, no network chips, nothing floating', () => {
    expect((home.match(/variant="primary"/g) || []).length).toBe(1);
    expect(home).not.toContain('<Badge');
    expect(app).not.toContain('pro-fab');
    expect(css).not.toContain('pro-fab');
    expect(dicts.en.comingSoon).toBeUndefined();
  });

  test('the side menu is on the start page too, with the steps of the example plan', () => {
    // The menu is the kit's (web/kit), on every page of the app.
    expect(app).toContain("import {Sidebar} from '../kit/Menu.tsx';");
    expect(app).toContain('sideNav={sidebar}');
    expect(app).toContain("const isFree = !plan && (me || !id);");
    expect(app).toContain("step_(pageAt('/example'), pageAt('/example'))");
  });

  test('every step in the side menu has its own color picture', () => {
    const names = [...app.matchAll(/^ {2}\{k: '\w+', t: .*picture: '([a-z-]+)'/gm)].map((m) => m[1]);
    expect(names).toHaveLength(5);
    expect(new Set(names).size).toBe(5);
  });

  test('the GitHub star is asked for only after a plan was made', () => {
    expect(app.match(/<StarAsk \/>/g)).toHaveLength(1);
    expect(app).toContain('{made && plan && <StarAsk />}');
    expect(app).toMatch(/const onPlan = \(newId, p, isWaitedFor\) => \{.*return; \} setMade\(true\);/);
    expect(app.match(/setMade\(/g)).toHaveLength(1);
  });

  test('the first screen holds a heading, one sentence and the form, with no small print under the button', () => {
    expect(home).not.toContain('hero-note');
    expect(dicts.en.lead.split(' ').length).toBeLessThanOrEqual(20);
    for (const lang of Object.values(dicts)) expect(lang.badge).not.toContain('·');
  });

  test('page words have no em-dash', () => {
    for (const lang of Object.values(dicts)) for (const v of Object.values(lang)) expect(v).not.toContain('—');
  });
});

// The white-square bug: .logo paints a white tile, so an image that has not arrived must not be seen.
describe('company logos while they load', () => {
  test('a waiting image is invisible', () => {
    expect(css).toContain('.logo-wait{opacity:0}');
    expect(read('../web/src/logos.jsx')).toContain('onLoad={() => setShown(h)}');
  });

  // Needs the web app's dependencies; CI runs bun test without installing web/.
  const hasWeb = existsSync(new URL('../web/node_modules/react-dom/package.json', import.meta.url));
  test.skipIf(!hasWeb)('before it loads the letter shows and the image waits', async () => {
    const req = createRequire(new URL('../web/package.json', import.meta.url));
    const { Logo } = await import('../web/src/logos.jsx');
    const html = req('react-dom/server').renderToStaticMarkup(req('react').createElement(Logo, { name: 'Reddit' }));
    expect(html).toContain('class="logo logo-wait"');
    expect(html).toContain('class="logo logo-fb"');
    expect(html).toContain('>R</span>');
  });
});
