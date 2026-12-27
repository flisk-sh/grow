// Languages of the page shell. English is the default at /, every other language lives under /<code>/.
// An address without a prefix is shown in the visitor's language (langFor below, docs/adr/0001).
// The strings the Worker renders before the app loads are here; the app's own strings are in web/src/i18n.js.
export const LANGS = ['en', 'lv', 'hi', 'uk'];
export const SITE = 'https://grow.flisk.si';

export const SHELL = {
  en: {
    missingPage: 'Page not found',
    missingPageDesc: 'This page may have moved, or the address may be incorrect.',
    homeLink: 'Go to Flisk Grow',
    title: 'Flisk Grow: find your first customers',
    desc: 'Who would buy it, where they are, and what to send them. Free, no sign-in.',
    heading: 'Find your first customers.',
    placeholder: 'https://your-site.com',
    ariaLink: 'Link to your site',
    paste: 'Paste',
    needsJs: 'Turn on JavaScript to make a plan.',
    cabinet: 'My cabinet · Flisk Grow',
    planFor: (host) => `Grow plan for ${host}`,
    example: 'an example',
    planDesc: 'Who would buy it, where they are, and what to send them.',
    barText: 'Find your first customers with a plan made from your link.',
  },
  lv: {
    missingPage: 'Lapa nav atrasta',
    missingPageDesc: 'Iespējams, lapa ir pārvietota vai adrese ir nepareiza.',
    homeLink: 'Uz Flisk Grow sākumlapu',
    title: 'Flisk Grow: atrodi savus pirmos klientus',
    desc: 'Kas to pirks, kur viņi ir un ko viņiem nosūtīt. Bez maksas, bez reģistrēšanās.',
    heading: 'Atrodi savus pirmos klientus.',
    placeholder: 'https://tava-vietne.lv',
    ariaLink: 'Saite uz tavu vietni',
    paste: 'Ielīmēt',
    needsJs: 'Lai izveidotu plānu, ieslēdz JavaScript.',
    cabinet: 'Mans kabinets · Flisk Grow',
    planFor: (host) => `Grow plāns vietnei ${host}`,
    example: 'piemērs',
    planDesc: 'Kas to pirks, kur viņi ir un ko viņiem nosūtīt.',
    barText: 'Atrodi savus pirmos klientus ar plānu, kas veidots no tavas saites.',
  },
  hi: {
    missingPage: 'पेज नहीं मिला',
    missingPageDesc: 'हो सकता है कि पेज का पता बदल गया हो या दिया गया पता गलत हो।',
    homeLink: 'Flisk Grow के होम पेज पर जाएँ',
    title: 'Flisk Grow: अपने पहले ग्राहक खोजें',
    desc: 'कौन खरीदेगा, वे कहाँ हैं और उन्हें क्या भेजना है। मुफ़्त, साइन-इन की ज़रूरत नहीं।',
    heading: 'अपने पहले ग्राहक खोजें।',
    placeholder: 'https://aapki-site.com',
    ariaLink: 'आपकी साइट का लिंक',
    paste: 'चिपकाएँ',
    needsJs: 'प्लान बनाने के लिए JavaScript चालू करें।',
    cabinet: 'मेरा कैबिनेट · Flisk Grow',
    planFor: (host) => `${host} के लिए Grow प्लान`,
    example: 'उदाहरण',
    planDesc: 'कौन खरीदेगा, वे कहाँ हैं और उन्हें क्या भेजना है।',
    barText: 'अपने लिंक से बने प्लान के साथ अपने पहले ग्राहक खोजें।',
  },
  uk: {
    missingPage: 'Сторінку не знайдено',
    missingPageDesc: 'Можливо, сторінку перенесли або адреса неправильна.',
    homeLink: 'До Flisk Grow',
    title: 'Flisk Grow: знайди своїх перших клієнтів',
    desc: 'Хто це купить, де ці люди і що їм надіслати. Безкоштовно, без входу.',
    heading: 'Знайди своїх перших клієнтів.',
    placeholder: 'https://your-site.com',
    ariaLink: 'Посилання на твій сайт',
    paste: 'Вставити',
    needsJs: 'Увімкни JavaScript, щоб скласти план.',
    cabinet: 'Мій кабінет · Flisk Grow',
    planFor: (host) => `План Grow для ${host}`,
    example: 'прикладу',
    planDesc: 'Хто це купить, де ці люди і що їм надіслати.',
    barText: 'Знайди своїх перших клієнтів за планом, складеним із твого посилання.',
  },
};

// '/lv/example' -> { lang: 'lv', path: '/example' }; a path with no language prefix is English.
export function splitLang(pathname) {
  const m = /^\/([a-z]{2})(\/.*)?$/.exec(pathname);
  if (m && m[1] !== 'en' && LANGS.includes(m[1])) return { lang: m[1], path: m[2] || '/' };
  return { lang: 'en', path: pathname };
}

const known = (s) => {
  const code = String(s || '').trim().toLowerCase().split('-')[0];
  return LANGS.includes(code) ? code : '';
};

// "lv-LV,lv;q=0.9,en;q=0.8" -> the language of ours with the highest weight, '' when there is none.
export function fromBrowser(header) {
  let best = { code: '', q: 0 };
  for (const part of String(header || '').split(',')) {
    const [tag, ...params] = part.split(';');
    const weight = params.map((p) => p.trim()).find((p) => p.startsWith('q='));
    const q = weight ? Number(weight.slice(2)) : 1;
    const code = known(tag);
    if (code && q > best.q) best = { code, q };
  }
  return best.code;
}

// The language of a page: the address (/lv/), else ?lang=, else the choice made on any flisk.si site (the flisk_lang cookie),
// else the browser, else English. The page is shown in place, never a redirect (flisk-sh/.github ADR 0016 and 0017).
export function langFor(req, url) {
  const inAddress = splitLang(url.pathname).lang;
  if (inAddress !== 'en') return inAddress;
  // An older cookie of one site and the shared one can both be there: the shared one comes last.
  const chosen = [...(req.headers.get('cookie') || '').matchAll(/(?:^|;\s*)flisk_lang=([a-z]{2})/g)].pop()?.[1];
  return known(url.searchParams.get('lang')) || known(chosen) || fromBrowser(req.headers.get('accept-language')) || 'en';
}

export const prefixOf = (lang) => (lang === 'en' ? '' : '/' + lang);

// The hreflang links for the home page: every language, plus x-default pointing at English.
export function hreflangLinks() {
  const one = (code, href) => `<link rel="alternate" hreflang="${code}" href="${href}">`;
  return LANGS.map((l) => one(l, SITE + (l === 'en' ? '/' : `/${l}/`))).concat(one('x-default', SITE + '/')).join('');
}
