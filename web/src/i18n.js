// Strings of the home page, the side menu and the top bar. English is the default and the fallback for any key a language lacks.
// The plan itself (its sections, emails and posts) is made in English for now.
import DICTS from './i18n.json';
import {keepEnglish} from './langs.js';
const EN = DICTS.en;

export const LANG = DICTS[(window.__BOOT__ || {}).lang] ? window.__BOOT__.lang : 'en';
// '' for English, '/lv' for Latvian: the prefix of the links to other pages. The page itself can be open without it.
export const PREFIX = LANG === 'en' ? '' : '/' + LANG;
const KEEP = LANG === 'en' ? keepEnglish(location.search, document.cookie) : '';
// The address of another page of Grow, in the language of this one.
export const pageAt = (path) => PREFIX + path + KEEP;
export const t = (key) => DICTS[LANG][key] ?? EN[key] ?? key;
