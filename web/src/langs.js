// The language list of the header picker. Plain data, no window or DOM access, so bun test can read it.
// Must match LANGS in src/i18n.js (test/lang-pill.test.js checks that). English is first and is the default at /.
export const LANG_ORDER = ['en', 'lv', 'hi'];

// Each language in its own name.
export const LANG_NAMES = { en: 'English', lv: 'Latviešu', hi: 'हिन्दी' };

// One row per language. The same page in that language is the link; the language's home is used when the page has no route there.
// pagePath: '/' (home or cabinet), '/example', or '/p/<id>'. Routes are prefixed as in splitLang(): '/lv/example', '/hi/p/<id>'.
export function langRows(current, pagePath = '/') {
  return LANG_ORDER.map((code) => ({
    code,
    name: LANG_NAMES[code],
    current: code === current,
    href: (code === 'en' ? '' : '/' + code) + (pagePath === '/' ? '/' : pagePath),
  }));
}

// Close the picker when a click lands outside it. box is the <details> element.
export function closeIfOutside(box, target) {
  if (box.open && !box.contains(target)) box.open = false;
  return box.open;
}

// Close the picker on Escape. Returns true when it closed, so the caller can move focus back to the summary.
export function closeOnEscape(box, key) {
  if (key === 'Escape' && box.open) { box.open = false; return true; }
  return false;
}
