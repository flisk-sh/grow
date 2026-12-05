// Strings of the home page, the side menu and the top bar. English is the default and the fallback for any key a language lacks.
// The plan itself (its sections, emails and posts) is made in English for now.
import DICTS from './i18n.json';
const EN = DICTS.en;

export const LANG = DICTS[(window.__BOOT__ || {}).lang] ? window.__BOOT__.lang : 'en';
// '' for English, '/lv' for Latvian, '/hi' for Hindi: the prefix of every page address.
export const PREFIX = LANG === 'en' ? '' : '/' + LANG;
export const t = (key) => DICTS[LANG][key] ?? EN[key] ?? key;
