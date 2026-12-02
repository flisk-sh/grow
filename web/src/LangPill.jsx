import {useEffect, useRef} from 'react';
import {GlobeAltIcon, CheckIcon} from '@heroicons/react/24/outline';
import {langRows} from './langs.js';

// The language picker in the header: a pill with a globe and the current short label. Opens a list of the site's languages.
// A real <details>/<summary>: the keyboard works, Escape and a click outside close it. Links only, never a redirect by browser language.
export default function LangPill({current, pagePath}) {
  const ref = useRef(null);
  useEffect(() => {
    const box = ref.current;
    if (!box) return undefined;
    const outside = (e) => { if (box.open && !box.contains(e.target)) box.open = false; };
    const escape = (e) => {
      if (e.key === 'Escape' && box.open) { box.open = false; box.querySelector('summary').focus(); }
    };
    document.addEventListener('click', outside);
    document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('click', outside); document.removeEventListener('keydown', escape); };
  }, []);
  return (
    <details className="lang-pill" ref={ref}>
      <summary aria-label="Language"><GlobeAltIcon className="lang-globe" aria-hidden="true" /><span>{current.toUpperCase()}</span></summary>
      <ul className="lang-menu">
        {langRows(current, pagePath).map((r) => (
          <li key={r.code}>
            <a href={r.href} hreflang={r.code} lang={r.code} aria-current={r.current ? 'true' : undefined}>
              <span>{r.name}</span>{r.current && <CheckIcon className="lang-check" aria-hidden="true" />}
            </a>
          </li>
        ))}
      </ul>
    </details>
  );
}
