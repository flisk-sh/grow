// A post draft shown as an X post: avatar, the text typing in, a character ring, and reply/repost/like icons that react.
import {SocialPostCard} from './SocialPostCard.jsx';

const LIMIT = 280;

const ring = (text) => (
  <>
    <span>📊</span>
    <span className="x-ring" title={text.length + ' of ' + LIMIT + ' characters'} style={{'--u': Math.min(1, text.length / LIMIT), '--c': text.length > LIMIT ? '#f4212e' : '#1d9bf0'}} />
  </>
);

export function XCard(props) {
  return <SocialPostCard {...props} kind="x" logo="X" handle="@you · now" meter={ring} />;
}
