// The language list of the header picker. Plain data, no window or DOM access, so bun test can read it.
// Must match LANGS in src/i18n.js (test/lang-pill.test.js checks that). English is first and is the default at /.
export const LANG_ORDER = ['en', 'lv', 'hi', 'uk'];

// Each language in its own name.
export const LANG_NAMES = { en: 'English', lv: 'Latviešu', hi: 'हिन्दी', uk: 'Українська' };

// One row per language. The same page in that language is the link; the language's home is used when the page has no route there.
// pagePath: '/' (home or cabinet), '/example', or '/p/<id>'. Routes are prefixed as in splitLang(): '/lv/example', '/hi/p/<id>'. An address without a prefix follows
// the visitor, so the English link names its language: '/?lang=en'.
export function langRows(current, pagePath = '/') {
  return LANG_ORDER.map((code) => ({
    code,
    name: LANG_NAMES[code],
    current: code === current,
    href: code === 'en' ? pagePath + '?lang=en' : '/' + code + pagePath,
  }));
}

// The cookies that remember a picked language for a year, one choice for every flisk.si site (flisk-sh/.github ADR 0017).
// First the one this site alone may have goes, then the shared one is written. Off flisk.si (local) there is only one.
export function choiceCookies(code, { hostname, protocol }) {
  const shared = /(^|\.)flisk\.si$/.test(hostname);
  const choice = `flisk_lang=${code}; Path=/; Max-Age=31536000; SameSite=Lax${shared ? '; Domain=.flisk.si' : ''}${protocol === 'https:' ? '; Secure' : ''}`;
  return shared ? ['flisk_lang=; Path=/; Max-Age=0', choice] : [choice];
}

// What to add to the links of a page that was opened as '?lang=en' by someone who has not picked English: without it the next
// page would follow their browser again. English is the only language without a prefix.
export const keepEnglish = (search, cookies) => (new URLSearchParams(search).get('lang') === 'en'
  && [...cookies.matchAll(/(?:^|;\s*)flisk_lang=([a-z]{2})/g)].pop()?.[1] !== 'en' ? '?lang=en' : '');

// A page address without its language: '/uk/example' and '/example' are both '/example'. '/me' has no prefix.
export const withoutLang = (pathname, prefix) => (prefix && pathname.startsWith(prefix + '/') ? pathname.slice(prefix.length) : pathname);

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
