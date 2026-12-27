// A post that a real person wrote on X or Bluesky, in the same card as the drafts (ADR 0002). Nothing is typed in and there
// is no heart to press: the words and the author are theirs, and the answer is written on the network itself.
import {Logo} from '../logos.jsx';
import {safeHref} from '../safe.js';
import {Rich} from './shared.jsx';
import './cards.css';

const day = (t) => new Date(t).toLocaleDateString('en-GB', {day: 'numeric', month: 'short', year: 'numeric'});
const handleOf = (url) => { try { return '@' + decodeURIComponent(new URL(url).pathname.split('/').filter(Boolean).pop()); } catch { return ''; } };

export function RealPostCard({post, actions}) {
  const bsky = post.source === 'Bluesky';
  return (
    <article className={'rc in rc-real rc-' + (bsky ? 'bluesky' : 'x') + (post.status === 'new' ? '' : ' is-done')}>
      <div className="x-head">
        <span className={'rc-avatar' + (bsky ? ' bsky' : '')} aria-hidden="true">{([...String(post.author || '?')][0]).toUpperCase()}</span>
        <div className="x-who">
          <a href={safeHref(post.author_url)} target="_blank" rel="noopener noreferrer"><b>{post.author}</b></a>
          <span className="rc-mute">{handleOf(post.author_url)} · {day(post.at)}</span>
        </div>
        <Logo name={post.source} url={post.url} size={18} />
      </div>
      <p className="x-text"><Rich text={post.text} /></p>
      <div className="rc-foot"><div className="rc-actions">{actions}</div></div>
    </article>
  );
}
