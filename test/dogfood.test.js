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
    expect(css).toContain('.steps-seg button { flex: 1 0 auto; }');
  });
});
