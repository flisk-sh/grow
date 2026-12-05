import { describe, expect, test } from 'bun:test';
import { removeUrls, stripBlocks, stripTags, trimEndChars } from '../src/textutil.js';
import { unlink } from '../src/plan.js';
import { splitPlace } from '../src/links.js';

// OLD = the regexes as they were on main (Sonar S5852, super-linear backtracking).
const OLD = {
  b64: (s) => s.replace(/=+$/, ''),
  slashes: (s) => s.replace(/\/+$/, ''),
  routeTest: (s) => /^\/(lv\/)?p\/[^/]+\/+$/.test(s),
  urlTrail: (s) => s.replace(/[.)]+$/, ''),
  linkKeyTrail: (s) => s.replace(/[/?#]+$/, ''),
  tags: (s) => s.replace(/<[^>]+>/g, ' '),
  blocks: (s) => s.replace(/<(script|style|noscript|svg|title|template)\b[\s\S]*?<\/\1>/gi, ' '),
  unlink: (t) => String(t).replace(/\s*https?:[/][/]\S+/g, '').trim(),
};
const route = (p) => { const bare = trimEndChars(p, '/'); return bare !== p && /^\/(lv\/)?p\/[^/]+$/.test(bare) ? bare : p; };
const routeOld = (p) => (OLD.routeTest(p) ? OLD.slashes(p) : p);

const corpus = [
  '', ' ', '=', '==', 'abc', 'abc=', 'abc==', '=abc', 'a=b==', '/', '//', '/p/x', '/p/x/', '/p/x//', '/lv/p/x/', '/lv/p/x', '/p//', '/p/', '/lv/p//', '/lv/p/a/b/', '/p/a b/', '/x/p/y/',
  'http://a.com.', 'http://a.com).', '(http://a.com)', '...', ')', 'a.)b.)', ['https://x', 'io/a?b#'].join('.'), ['HTTPS://WWW', 'X', 'IO///'].join('.'), '/?#', '?#/x/?#',
  '<b>hi</b>', '<>', '<<>', '<a<b>c>', 'a < b > c', '<a', 'a>', '<<<', '>>>', '<>x<y>', '<a>><b>', '<!-- c -->', '<a href="x>y">z</a>', 'é<ü>ß', '😀<😀>😀', '<\n>', '<\n\n>',
  '<script>x</script>', '<SCRIPT>x</script>', '<script>x', '<script>x</scriptx>', '<scripts>x</script>', '<script x>a</script>y<style>b</style>', '<title>t</title><svg><g/></svg>t',
  '<script>a<style>b</script>c</style>', '<script>a</script><script>b', '<template>1</template><template>2</TEMPLATE>', '<noscript>a</noscript>', '<script>\n</script>', '<script_x>a</script_x></script_x>',
  '<scrİpt>x</script>', '<ſcript>x</script>', '<style>a<style>b</style>c</style>',
  'see http://a.com now', 'http://a.com', '  http://a.com  ', 'x   https://a.com/p?q y', 'http:// x', 'http://', 'a http://b.c', 'a\thttp://b\nhttps://c d', 'httphttp://x', 'http://http://x',
  'a   http://x', 'plain text', 'ftp://x', 'a　http://x　b', 'xhttp://a http://b', '  \n http://a http://b http://c ',
];

describe('textutil matches the regexes it replaced', () => {
  for (const s of corpus) {
    test(JSON.stringify(s).slice(0, 50), () => {
      expect(trimEndChars(s, '=')).toBe(OLD.b64(s));
      expect(trimEndChars(s, '/')).toBe(OLD.slashes(s));
      expect(trimEndChars(s, '.)')).toBe(OLD.urlTrail(s));
      expect(trimEndChars(s, '/?#')).toBe(OLD.linkKeyTrail(s));
      expect(route(s)).toBe(routeOld(s));
      expect(stripTags(s, ' ')).toBe(OLD.tags(s));
      expect(stripBlocks(s, ' ')).toBe(OLD.blocks(s));
      expect(stripTags(stripBlocks(s, ' '), ' ')).toBe(OLD.tags(OLD.blocks(s)));
      expect(removeUrls(s)).toBe(s.replace(/\s*https?:[/][/]\S+/g, ''));
      expect(unlink(s)).toBe(OLD.unlink(s));
    });
  }

  test('random strings over a small alphabet', () => {
    const alpha = ['<', '>', '/', 'a', ' ', '=', '.', ')', '?', '#', 'script', '</script>', '<style>', '</style>', 'http://', 'https://', '\n', 'é', '<SCRIPT>', '</SCRIPT>'];
    let seed = 12345; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
    for (let n = 0; n < 4000; n++) {
      let s = ''; const len = Math.floor(rnd() * 14);
      for (let i = 0; i < len; i++) s += alpha[Math.floor(rnd() * alpha.length)];
      expect([s, trimEndChars(s, '=')]).toEqual([s, OLD.b64(s)]);
      expect([s, trimEndChars(s, '/?#')]).toEqual([s, OLD.linkKeyTrail(s)]);
      expect([s, trimEndChars(s, '.)')]).toEqual([s, OLD.urlTrail(s)]);
      expect([s, route(s)]).toEqual([s, routeOld(s)]);
      expect([s, stripTags(s, ' ')]).toEqual([s, OLD.tags(s)]);
      expect([s, stripBlocks(s, ' ')]).toEqual([s, OLD.blocks(s)]);
      expect([s, unlink(s)]).toEqual([s, OLD.unlink(s)]);
    }
  });
});

describe('public callers', () => {
  test('splitPlace trims trailing punctuation from each url', () => {
    const out = splitPlace({ name: 'Two', url: 'https://a.com/x). https://b.com/y.' });
    expect(out.length).toBeGreaterThan(0);
    expect(JSON.stringify(out)).not.toContain(').');
  });
  test('unlink drops links with their leading space', () => {
    expect(unlink('Read this https://a.com/x and   https://b.com now')).toBe('Read this and now');
  });
});

describe('pathological 50k-char inputs finish quickly', () => {
  const N = 50000, budget = 200;
  const time = (f) => { const t = performance.now(); f(); return performance.now() - t; };
  const cases = {
    'trailing =': () => trimEndChars('='.repeat(N) + 'x', '='),
    'trailing /': () => route('/p/' + 'a'.repeat(N) + '/'.repeat(N) + 'x'),
    'trailing .)': () => trimEndChars('.)'.repeat(N / 2) + 'x', '.)'),
    'trailing /?#': () => trimEndChars('/?#'.repeat(N / 3) + 'x', '/?#'),
    'many <': () => stripTags('<'.repeat(N), ' '),
    'many "<a"': () => stripTags('<a'.repeat(N / 2), ' '),
    'many <script': () => stripBlocks('<script '.repeat(N / 8), ' '),
    'mixed unclosed blocks': () => stripBlocks('<script><style><svg><title>'.repeat(N / 28), ' '),
    'whitespace before non-url': () => removeUrls(' '.repeat(N) + 'x'),
    'unlink whitespace': () => unlink(' '.repeat(N) + 'httpx'),
    'unlink many urls': () => unlink('http://a '.repeat(N / 9)),
  };
  for (const [name, f] of Object.entries(cases)) test(name, () => { expect(time(f)).toBeLessThan(budget); });
});
