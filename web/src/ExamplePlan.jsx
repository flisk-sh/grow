// The result, shown under the home form before anyone types: part of a real plan, the one /example shows in full.
// The data is src/example.json, built into the app, so this asks the server for nothing.
import EXAMPLE from '../../src/example.json';
import {Logo} from './logos.jsx';
import {LANG, PREFIX, t} from './i18n.js';

// "Reddit - r/startups" reads better as "r/startups" next to the Reddit logo.
const placeName = (n) => n.replace(/^Reddit - (?=r\/)/, '');

export default function ExamplePlan() {
  const mail = EXAMPLE.emails[1];
  const more = t('exMore')
    .replace('{emails}', EXAMPLE.emails.length).replace('{posts}', EXAMPLE.posts.length)
    .replace('{places}', EXAMPLE.places.length).replace('{listings}', EXAMPLE.listings.length);
  return (
    <section className="ex" aria-labelledby="ex-title">
      <div className="ex-head">
        <h2 id="ex-title">{t('exTitle')}</h2>
        <a href={PREFIX + '/example'}>{t('example')} <span aria-hidden="true">→</span></a>
      </div>
      {/* The plan itself is written in English, whatever the language of the page: its parts say so. */}
      <div className="ex-window">
        <div className="ex-col">
          <h3>{t('exWho')}</h3>
          <p className="ex-big" lang="en">{EXAMPLE.pitch}</p>
          <p className="ex-mute" lang="en">{EXAMPLE.buyers}</p>
        </div>
        <div className="ex-col">
          <h3>{t('exWhere')}</h3>
          <ul className="ex-places" lang="en">
            {EXAMPLE.places.slice(0, 4).map((p) => (
              <li key={p.name}><Logo name={p.name} url={p.url} size={20} /><span><b>{placeName(p.name)}</b><span className="ex-mute">{p.why}</span></span></li>
            ))}
          </ul>
        </div>
        <div className="ex-col">
          <h3>{t('exSend')}</h3>
          <div className="ex-mail" lang="en">
            <p><span className="ex-mute" lang={LANG}>{t('exTo')}</span> {mail.to}</p>
            <p className="ex-subject">{mail.subject}</p>
            <p>{mail.body}</p>
          </div>
        </div>
      </div>
      <p className="ex-more">{more}</p>
    </section>
  );
}
