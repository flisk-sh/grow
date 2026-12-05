// A post draft shown as a Bluesky post, with the butterfly and the 300-character limit.
import {SocialPostCard} from './SocialPostCard.jsx';

const LIMIT = 300;

const count = (text) => <span className="rc-mute">{text.length}/{LIMIT}</span>;

export function BlueskyCard(props) {
  return <SocialPostCard {...props} kind="bsky" logo="Bluesky" avatarClass=" bsky" handle="@you.bsky.social · now" meter={count} />;
}
