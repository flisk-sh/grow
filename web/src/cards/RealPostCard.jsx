// A post that a real person wrote on X, Bluesky, Hacker News or Reddit, laid out as that network lays it out (ADR 0002). It is the same card as
// link-preview's /api/post?format=card, with our buttons under it. A count the network did not give is left out, never 0.
import {useState} from 'react';
import {safeHref} from '../safe.js';
import {Rich} from './shared.jsx';
import './cards.css';

const CHECK = 'M22.25 12c0-1.43-.88-2.67-2.19-3.34.46-1.39.2-2.9-.81-3.91s-2.52-1.27-3.91-.81c-.66-1.31-1.91-2.19-3.34-2.19s-2.67.88-3.33 2.19c-1.4-.46-2.91-.2-3.92.81s-1.26 2.52-.8 3.91c-1.31.67-2.2 1.91-2.2 3.34s.89 2.67 2.2 3.34c-.46 1.39-.21 2.9.8 3.91s2.52 1.26 3.91.81c.67 1.31 1.91 2.19 3.34 2.19s2.68-.88 3.34-2.19c1.39.45 2.9.2 3.91-.81s1.27-2.52.81-3.91c1.31-.67 2.19-1.91 2.19-3.34zm-11.71 4.2L6.8 12.46l1.41-1.42 2.26 2.26 4.8-5.23 1.47 1.36-6.2 6.77z';
const MARK = {
  X: 'M18.2 2.2h3.4l-7.4 8.5L23 22.2h-6.8l-5.3-7-6.1 7H1.4l7.9-9.1L1 2.2h7l4.8 6.4 5.4-6.4Zm-1.2 18h1.9L7 4.1H5l12 16.1Z',
  Bluesky: 'M5.8 3.6C8.3 5.5 11 9.3 12 11.3c1-2 3.7-5.8 6.200-7.700 1.800-1.400 4.800-2.400 4.800 1 0 .7-.4 5.700-.6 6.500-.8 2.800-3.600 3.500-6.100 3.100 4.400.7 5.500 3.200 3.100 5.700-4.600 4.700-6.600-1.200-7.100-2.700-.1-.3-.1-.4-.3-.4s-.2.1-.3.4c-.5 1.500-2.500 7.400-7.100 2.700-2.400-2.500-1.300-5 3.100-5.700-2.500.4-5.300-.3-6.100-3.100C1.400 10.300 1 5.300 1 4.600c0-3.400 3-2.400 4.800-1Z',
};
const REDDIT = 'M12 0C5.373 0 0 5.373 0 12c0 3.314 1.343 6.314 3.515 8.485l-2.286 2.286C.775 23.225 1.097 24 1.738 24H12c6.627 0 12-5.373 12-12S18.627 0 12 0Zm4.388 3.199c1.104 0 1.999.895 1.999 1.999 0 1.105-.895 2-1.999 2-.946 0-1.739-.657-1.947-1.539v.002c-1.147.162-2.032 1.15-2.032 2.341v.007c1.776.067 3.4.567 4.686 1.363.473-.363 1.064-.58 1.707-.58 1.547 0 2.802 1.254 2.802 2.802 0 1.117-.655 2.081-1.601 2.531-.088 3.256-3.637 5.876-7.997 5.876-4.361 0-7.905-2.617-7.998-5.87-.954-.447-1.614-1.415-1.614-2.538 0-1.548 1.255-2.802 2.803-2.802.645 0 1.239.218 1.712.585 1.275-.79 2.881-1.291 4.64-1.365v-.01c0-1.663 1.263-3.034 2.88-3.207.188-.911.993-1.595 1.959-1.595Zm-8.085 8.376c-.784 0-1.459.78-1.506 1.797-.047 1.016.64 1.429 1.426 1.429.786 0 1.371-.369 1.418-1.385.047-1.017-.553-1.841-1.338-1.841Zm7.406 0c-.786 0-1.385.824-1.338 1.841.047 1.017.634 1.385 1.418 1.385.785 0 1.473-.413 1.426-1.429-.046-1.017-.721-1.797-1.506-1.797Zm-3.703 4.013c-.974 0-1.907.048-2.77.135-.147.015-.241.168-.183.305.483 1.154 1.622 1.964 2.953 1.964 1.33 0 2.47-.81 2.953-1.964.057-.137-.037-.29-.184-.305-.863-.087-1.795-.135-2.769-.135Z';
const COUNTS = [
  ['replies', 'reply', 'M1.751 10c0-4.42 3.584-8 8.005-8h4.366c4.49 0 8.129 3.64 8.129 8.13 0 2.96-1.607 5.68-4.196 7.11l-8.054 4.46v-3.69h-.067c-4.49.1-8.183-3.51-8.183-8.01zm8.005-6c-3.317 0-6.005 2.69-6.005 6 0 3.37 2.77 6.08 6.138 6.01l.351-.01h1.761v2.3l5.087-2.81c1.951-1.08 3.163-3.13 3.163-5.36 0-3.39-2.744-6.13-6.129-6.13H9.756z'],
  ['reposts', 'repost', 'M4.5 3.88l4.432 4.14-1.364 1.46L5.5 7.55V16c0 1.1.896 2 2 2H13v2H7.5c-2.209 0-4-1.79-4-4V7.55L1.432 9.48.068 8.02 4.5 3.88zM16.5 6H11V4h5.5c2.209 0 4 1.79 4 4v8.45l2.068-1.93 1.364 1.46-4.432 4.14-4.432-4.14 1.364-1.46 2.068 1.93V8c0-1.1-.896-2-2-2z'],
  ['likes', 'like', 'M16.697 5.5c-1.222-.06-2.679.51-3.89 2.16l-.805 1.09-.806-1.09C9.984 6.01 8.526 5.44 7.304 5.5c-1.243.07-2.349.78-2.91 1.91-.552 1.12-.633 2.78.479 4.82 1.074 1.97 3.257 4.27 7.129 6.61 3.87-2.34 6.052-4.64 7.126-6.61 1.111-2.04 1.03-3.7.477-4.82-.561-1.13-1.666-1.84-2.908-1.91zm4.187 7.69c-1.351 2.48-4.001 5.12-8.379 7.67l-.503.3-.504-.3c-4.379-2.55-7.029-5.19-8.382-7.67-1.36-2.5-1.41-4.86-.514-6.67.887-1.79 2.647-2.91 4.601-3.01 1.651-.09 3.368.56 4.798 2.01 1.429-1.45 3.146-2.1 4.796-2.01 1.954.1 3.714 1.22 4.601 3.01.896 1.81.846 4.17-.514 6.67z'],
];
const Svg = ({d, ...rest}) => <svg viewBox="0 0 24 24" aria-hidden={rest['aria-label'] ? undefined : true} {...rest}><path d={d} /></svg>;
const short = (n) => new Intl.NumberFormat('en', {notation: 'compact', maximumFractionDigits: 1}).format(n);
// Like the networks: the year only when it is not this one.
const day = (t) => new Date(t).toLocaleDateString('en-US', {day: 'numeric', month: 'short', year: new Date(t).getUTCFullYear() === new Date().getUTCFullYear() ? undefined : 'numeric', timeZone: 'UTC'});
const handleOf = (url) => { try { return '@' + decodeURIComponent(new URL(url).pathname.split('/').filter(Boolean).pop()); } catch { return ''; } };
const extras = (card) => { try { return JSON.parse(card) || {}; } catch { return {}; } };

const Out = ({href, children}) => <a href={safeHref(href)} target="_blank" rel="noopener noreferrer">{children}</a>;
const several = (n, one) => n + ' ' + one + (n === 1 ? '' : 's');
const siteOf = (link) => { try { return new URL(link).hostname.replace(/^www\./, ''); } catch { return ''; } };

function HackerNews({post, more}) {
  const points = Number.isInteger(more.likes);
  // A search brings a comment together with the title of its story.
  const text = post.text === post.title ? '' : post.text;
  return <>
    <div className="hn-bar"><span className="hn-y" aria-hidden="true">Y</span><b>Hacker News</b></div>
    <div className="rp-hn">
      {post.title && <p className="rp-hn-title"><i aria-hidden="true">▲</i> {post.title}{siteOf(more.link) && <small> ({siteOf(more.link)})</small>}</p>}
      <p className="rp-hn-sub">{points && several(more.likes, 'point') + ' by '}<Out href={post.author_url}>{post.author}</Out> on {day(post.at)}{Number.isInteger(more.replies) && ' | ' + several(more.replies, 'comment')}</p>
      {text && <p className="rp-text">{text}</p>}
    </div>
  </>;
}

function Reddit({post, more}) {
  return <div className="rp-rd">
    <div className="rp-rd-head"><Svg d={REDDIT} className="rp-rd-face" role="img" aria-label="Reddit" /><div><b>{more.community ? 'r/' + more.community : 'Reddit'}</b><span className="rc-mute">u/{post.author}</span></div></div>
    <p className="rp-rd-title">{post.title}</p>
    {post.text && <p className="rp-text">{post.text}</p>}
  </div>;
}

export function RealPostCard({post, actions}) {
  const [noFace, setNoFace] = useState(false);
  const bsky = post.source === 'Bluesky';
  const more = extras(post.card);
  const Own = {'Hacker News': HackerNews, Reddit}[post.source];
  if (Own) return (
    <article className={'rc in rc-real ' + (Own === Reddit ? 'rc-rd' : 'rc-hn') + (post.status === 'new' ? '' : ' is-done')}>
      <Own post={post} more={more} />
      <div className="rc-foot"><div className="rc-actions">{actions}</div></div>
    </article>
  );
  const counts = COUNTS.filter(([key]) => Number.isInteger(more[key]));
  return (
    <article className={'rc in rc-real rc-' + (bsky ? 'bluesky' : 'x') + (post.status === 'new' ? '' : ' is-done')}>
      <div className="rp">
        {more.avatar && !noFace
          ? <img className="rp-face" src={'/avatar?u=' + encodeURIComponent(more.avatar)} alt="" width="40" height="40" loading="lazy" onError={() => setNoFace(true)} />
          : <span className="rp-face" aria-hidden="true">{([...String(post.author || '?')][0]).toUpperCase()}</span>}
        <div className="rp-main">
          <div className="rp-head">
            <a href={safeHref(post.author_url)} target="_blank" rel="noopener noreferrer"><b>{post.author}</b></a>
            {more.verified && <Svg d={CHECK} className="rp-check" role="img" aria-label="Verified account" />}
            <span className="rp-at">{handleOf(post.author_url)}</span><span>·</span><time>{day(post.at)}</time>
            <Svg d={bsky ? MARK.Bluesky : MARK.X} className="rp-mark" role="img" aria-label={post.source} />
          </div>
          <p className="rp-text"><Rich text={post.text} /></p>
          {counts.length > 0 && <div className="rp-counts">{counts.map(([key, one, d]) => (
            <span key={key} role="img" aria-label={more[key] + ' ' + (more[key] === 1 ? one : key)}><Svg d={d} />{short(more[key])}</span>
          ))}</div>}
        </div>
      </div>
      <div className="rc-foot"><div className="rc-actions">{actions}</div></div>
    </article>
  );
}
