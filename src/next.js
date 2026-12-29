// The Astryx (Meta design system) look of the plan pages: /next, /next/example and /next/p/<id>.
// The app is built from web/ by scripts/embed-web.mjs into next-app.generated.js (committed, so deploys need no build step).
// The Worker serves its JS, CSS and fonts as files at /_app/<name>.<hash>.<ext>, cached for a year.
import { SHELL, SITE, hreflangLinks, prefixOf } from './i18n.js';
import APP_STRINGS from '../web/src/i18n.json';
import EXAMPLE from './example.json';
import { exampleMail, exampleMore, examplePlaces, placeName } from './example-view.js';
import { OG_IMAGE_TAGS } from './og-image.js';
import { NEXT_CSS, NEXT_CSS_PATH, NEXT_FONTS, NEXT_JS, NEXT_JS_PATH } from './vendor/next-app.generated.js';

const THEME_COLORS = '<meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)"><meta name="theme-color" content="#0b0b0c" media="(prefers-color-scheme: dark)">';
const ICONS = '<link rel="icon" href="/icon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/apple-touch-icon.png">';
const YEAR = 'public, max-age=31536000, immutable';
const OG_LOCALE = { en: 'en_US', lv: 'lv_LV', hi: 'hi_IN', uk: 'uk_UA' };
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// What the server sends for the home page, for crawlers and people without scripts: the heading, the lead, the link box
// (marked as the next action) and the example plan. The app replaces it with the same words and class names.
const skeleton = (S, T, lang) => {
  const mail = exampleMail(EXAMPLE);
  const places = examplePlaces(EXAMPLE).map((p) => `<li><span><b>${esc(placeName(p.name))}</b><span class="ex-mute">${esc(p.why)}</span></span></li>`).join('');
  return `<div class="home"><div class="hero"><h1>${esc(S.heading)}</h1><p class="hero-lead">${esc(T.lead)}</p><form class="url-row" onsubmit="return false"><div class="url-field url-skeleton"><input class="next-cta" data-next-cta autofocus type="text" inputmode="url" autocomplete="url" placeholder="${esc(S.placeholder)}" aria-label="${esc(S.ariaLink)}"></div><button type="button" class="url-skeleton-paste">${esc(S.paste)}</button></form><noscript><p class="hero-lead">${esc(S.needsJs)}</p></noscript></div>
<section class="ex" aria-labelledby="ex-title"><div class="ex-head"><h2 id="ex-title">${esc(T.exTitle)}</h2></div>
<div class="ex-window"><div class="ex-col"><h3>${esc(T.exWho)}</h3><p class="ex-big" lang="en">${esc(EXAMPLE.buyers)}</p><h3>${esc(T.exWhere)}</h3><ul class="ex-places" lang="en">${places}</ul></div>
<div class="ex-col ex-send"><h3>${esc(T.exSend)}</h3><div class="ex-mail" lang="en"><p><span class="ex-mute" lang="${lang}">${esc(T.exTo)}</span> ${esc(mail.to)}</p><p class="ex-subject">${esc(mail.subject)}</p><p>${esc(mail.body)}</p></div>
<h3>${esc(T.exLater)}</h3><div class="ex-mail" lang="en"><p>${esc(mail.followup)}</p></div></div></div>
<p class="ex-more">${esc(exampleMore(T.exMore, EXAMPLE))}</p></section>
<footer class="home-foot"><p>${esc(T.badge)}</p><p class="home-links"><a href="https://github.com/flisk-sh/grow">GitHub</a></p></footer></div>`;
};

// What the home page is, for search engines. Only what the page itself says: no rating, no price, no review.
const jsonLd = (S, url, lang) => `<script type="application/ld+json">${JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'Flisk Grow',
  url,
  description: S.desc,
  inLanguage: lang,
  applicationCategory: 'BusinessApplication',
  isAccessibleForFree: true,
  publisher: { '@type': 'Organization', name: 'Flisk', url: 'https://flisk.si/' },
  sameAs: 'https://github.com/flisk-sh/grow',
}).replace(/</g, '\\u003c')}</script>`;

// A built file, or null when the path is not one.
export function nextAsset(path) {
  if (path === NEXT_JS_PATH) return new Response(NEXT_JS, { headers: { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': YEAR } });
  if (path === NEXT_CSS_PATH) return new Response(NEXT_CSS, { headers: { 'content-type': 'text/css; charset=utf-8', 'cache-control': YEAR } });
  const f = NEXT_FONTS[path];
  if (f) return new Response(Uint8Array.from(atob(f), (c) => c.charCodeAt(0)), { headers: { 'content-type': 'font/woff2', 'cache-control': YEAR } });
  return null;
}

// The page shell: meta for people who share a link, the Flisk bar, then the app. No sign-in and no session is asked for here.
export function nextPage({ planId = '', prefill = '', share = null, index = false, bare = false, lang = 'en' } = {}) {
  const S = SHELL[lang] || SHELL.en;
  const T = APP_STRINGS[lang] || APP_STRINGS.en;
  const title = bare ? S.cabinet : share ? S.planFor(share.host) : S.title;
  const desc = share ? (share.summary || S.planDesc) : S.desc;
  const boot = JSON.stringify({ planId, prefill, lang }).replace(/</g, '\\u003c');
  // Only the home page has a translation to point at; it is its own canonical page.
  const home = !planId && !share && !bare;
  const canonical = SITE + (home && lang !== 'en' ? prefixOf(lang) + '/' : '/');
  const shareUrl = SITE + (planId === 'example' ? prefixOf(lang) + '/example' : planId ? prefixOf(lang) + '/p/' + esc(planId) : canonical.slice(SITE.length));
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
${THEME_COLORS}
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:type" content="website">${OG_LOCALE[lang] ? `<meta property="og:locale" content="${OG_LOCALE[lang]}">` : ''}<meta property="og:url" content="${shareUrl}">${OG_IMAGE_TAGS}
${index ? '' : '<meta name="robots" content="noindex, nofollow">'}<link rel="canonical" href="${canonical}">${index && home ? hreflangLinks() : ''}
${ICONS}
<link rel="stylesheet" href="https://flisk.si/assets/fonts/flisk-sans.css?v=2"><link rel="stylesheet" href="${NEXT_CSS_PATH}">${home ? jsonLd(S, canonical, lang) : ''}
<script src="/api/trace.js"></script><script defer data-domain="grow.flisk.si" src="https://flisk.sh/a.js"></script></head><body>
<script src="https://flisk.si/assets/bar.js" data-product="Grow" data-icon="grow" data-accent="#22c55e" data-siblings="Cilytics,Ranker" data-text="${esc(S.barText)}" defer></script>
<div id="root">${planId || share || bare ? '' : skeleton(S, T, lang)}</div>
<script>window.__BOOT__=${boot};</script>
<script type="module" src="${NEXT_JS_PATH}"></script>
</body></html>`;
}

// A recovery page shares the Grow identity without booting the plan editor.
export function notFoundPage(lang) {
  const S = SHELL[lang];
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
${THEME_COLORS}<title>${esc(S.missingPage)} · Flisk Grow</title><meta name="robots" content="noindex, nofollow">${ICONS}
<link rel="stylesheet" href="https://flisk.si/assets/fonts/flisk-sans.css?v=2">
<style>
:root{color-scheme:light dark;font:100%/1.5 "Flisk Sans",system-ui,sans-serif}
body{margin:0;background:light-dark(#fff,#0b0b0c);color:light-dark(#181818,#f4f4f5)}
main{max-width:34rem;margin:clamp(3rem,12vh,9rem) auto 0;padding:0 1.5rem 2rem}
h1{margin:.5rem 0;font-size:clamp(2rem,8vw,3rem);line-height:1.2;font-weight:450;letter-spacing:-.016em}
a{color:light-dark(#126136,#7be4a3);display:inline-block;padding:.6rem 0;text-underline-offset:.19em}
a:focus-visible{outline:2px solid currentColor;outline-offset:3px}
</style></head><body><main><img src="/icon.svg" width="40" height="40" alt="">
<h1>${esc(S.missingPage)}</h1><p>${esc(S.missingPageDesc)}</p>
<a href="${prefixOf(lang)}/">${esc(S.homeLink)}</a></main></body></html>`;
}
