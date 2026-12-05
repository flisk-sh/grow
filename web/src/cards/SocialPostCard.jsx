// The part X and Bluesky post drafts share: avatar and handle, the text typing in, and the icon row with a like button.
import {useState} from 'react';
import {Logo} from '../logos.jsx';
import {Caret, Foot, Rich, Shell, useSeen, useTyping} from './shared.jsx';

export function SocialPostCard({kind, logo, avatarClass = '', handle, meter, id, done, toggle, rewrite, post, actions}) {
  const [ref, seen] = useSeen();
  const [liked, setLiked] = useState(false);
  const text = post.body || post.title || '';
  const t = useTyping(text, seen);
  return (
    <Shell kind={kind} id={id} done={done} seen={seen} innerRef={ref} rewrite={rewrite}>
      <div className="x-head">
        <span className={'rc-avatar' + avatarClass}>You</span>
        <div className="x-who"><b>You</b><span className="rc-mute">{handle}</span></div>
        <Logo name={logo} size={18} />
      </div>
      <p className="x-text"><Rich text={t.shown} /><Caret on={t.typing} /></p>
      <div className="x-icons" aria-hidden="true">
        <span>💬</span><span>🔁</span>
        <button type="button" className={'x-like' + (liked ? ' on' : '')} onClick={() => setLiked(!liked)} tabIndex={-1}>{liked ? '♥' : '♡'}</button>
        {meter(text)}
      </div>
      <Foot id={id} done={done} toggle={toggle} title={text.slice(0, 40)} actions={actions} />
    </Shell>
  );
}
