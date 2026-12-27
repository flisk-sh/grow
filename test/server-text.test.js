// AI crawlers and people without scripts get only the Worker's HTML: it must say what the product does.
import { describe, expect, test } from 'bun:test';
import { nextPage } from '../src/next.js';
import STRINGS from '../web/src/i18n.json';
import EXAMPLE from '../src/example.json';

const text = (s) => s.replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
const jsonLd = (h) => JSON.parse(h.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);

describe.each(['en', 'lv', 'hi', 'uk'])('server HTML of the %s home page', (lang) => {
  const html = nextPage({ index: true, lang });
  const T = STRINGS[lang];

  test('has the lead, an h2 and the example as text', () => {
    const page = text(html);
    expect(page).toContain(`<p class="hero-lead">${T.lead}</p>`);
    expect(page).toContain(`<h2 id="ex-title">${T.exTitle}</h2>`);
    for (const key of ['exWho', 'exWhere', 'exSend', 'exLater']) expect(page).toContain(`<h3>${T[key]}</h3>`);
    for (const words of [EXAMPLE.buyers, EXAMPLE.emails[1].subject, EXAMPLE.emails[1].body]) expect(page).toContain(words);
  });

  test('says what the page is in JSON-LD, with no rating or price', () => {
    const data = jsonLd(html);
    expect(data['@type']).toBe('WebApplication');
    expect(data.inLanguage).toBe(lang);
    expect(html).toContain(`<link rel="canonical" href="${data.url}">`);
    for (const key of ['aggregateRating', 'review', 'offers']) expect(data[key]).toBeUndefined();
  });
});

test('plan pages carry no start page text or JSON-LD', () => {
  const html = nextPage({ planId: '0123456789ab' });
  expect(html).toContain('<div id="root"></div>');
  expect(html).not.toContain('application/ld+json');
});
