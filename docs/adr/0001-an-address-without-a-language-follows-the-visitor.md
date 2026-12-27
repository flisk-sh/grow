# 0001. An address without a language follows the visitor

- Status: Accepted. The owner agreed to do Platform and Grow next (2026-12-27)
- Follows flisk-sh/.github [ADR 0016](https://github.com/flisk-sh/.github/blob/main/docs/adr/0016-the-browser-picks-the-language-the-country-picks-the-cities.md) and [ADR 0017](https://github.com/flisk-sh/.github/blob/main/docs/adr/0017-one-language-choice-for-every-flisk-si-site.md)

## Context

Grow had English at `/`, Latvian at `/lv/` and Hindi at `/hi/`. The browser's language was ignored on purpose: a redirect hides pages from search engines and from people. So a visitor had to find the menu, and a language picked on another Flisk site was not known here.

## Decision

1. The language comes from the address (`/lv/`), else `?lang=`, else the shared `flisk_lang` cookie, else the browser's list, else English. The country is not used.
2. The page is shown in place. There is still no redirect, and `/lv/`, `/hi/` and `/uk/` keep their own addresses for search engines. A crawler sends no language, so `/` stays the English page there.
3. This holds for `/`, `/example`, `/p/<id>`, `/me` and a missing page.
4. A click in the menu writes the cookie for every flisk.si site. The English link is `/?lang=en`, so it also works when cookies are off.
5. `/` is kept only by the visitor's own browser (`private`, `Vary: Accept-Language, Cookie`).
6. Ukrainian is added: the home page, the menu and the page titles. A plan itself is still written in English, in every language.

## Considered options

- **Redirect `/` to `/lv/`.** Rejected, as before.
- **Leave Ukrainian for later.** Rejected: flisk.si and Platform have it, and a person who picked it there would get English here.

## Consequences

- A link to `/p/<id>` shows its menu in the reader's language, not in the sender's. A link with a prefix keeps the sender's.
- A new language needs its texts in `src/i18n.js` and `web/src/i18n.json`, and its name in `web/src/langs.js`. The tests say what is missing.
