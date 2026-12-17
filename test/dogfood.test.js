// Faults found by using the live site.
import {describe, expect, test} from 'bun:test';
import {readFileSync} from 'node:fs';

const read = (f) => readFileSync(new URL('../web/src/' + f, import.meta.url), 'utf8');
const css = read('app.css');
const app = read('App.jsx');

describe('found by using the site', () => {
  test('the app takes the height left under the shared bar, so its end can be reached', () => {
    expect(css).not.toMatch(/html,body,#root\{height:100%/);
    expect(css).toContain('body{overflow:hidden;display:flex;flex-direction:column}');
    expect(css).toContain('#root{display:flex;flex-direction:column;flex:1;min-height:0}');
    expect(css).toContain('#root .astryx-app-shell{flex:1;min-height:0;height:auto!important}');
  });

  test('the cabinet takes a link without https://', () => {
    expect(read('Cabinet.jsx')).toContain('<form onSubmit={add} noValidate>');
  });

  test('a new link clears the message about the old one', () => {
    expect(app).toContain("useEffect(() => { setErr(''); }, [url]);");
  });

  test('the plan step names are not squeezed on a phone', () => {
    expect(css).toContain('.steps-seg button { flex-shrink: 0; }');
    expect(css).toContain('.steps-seg > * { width: max-content; max-width: none; }');
    // Forcing the row to the full width stretched the tabs on a desktop.
    expect(css).not.toContain('.steps-seg > * { width: max-content; min-width: 100%; }');
  });

  test('a new link clears the cabinet message about the old one', () => {
    expect(read('Cabinet.jsx')).toContain("useEffect(() => { setSt((s) => (s.bad ? {text: '', bad: false} : s)); }, [url]);");
  });

  test('what was typed before the app loaded is kept', () => {
    const main = read('main.jsx');
    expect(main).toContain("document.querySelector('.url-skeleton input')");
    expect(main.indexOf('url-skeleton input')).toBeLessThan(main.indexOf('createRoot(document'));
    expect(app).toContain("useState(BOOT.typed || BOOT.prefill || '')");
    // The server still sends the field that main.jsx looks for.
    expect(readFileSync(new URL('../src/next.js', import.meta.url), 'utf8')).toContain('class="url-field url-skeleton"><input');
  });
});
