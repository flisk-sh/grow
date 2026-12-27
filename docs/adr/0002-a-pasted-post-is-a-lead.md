# 0002. A pasted post on X or Bluesky is a card to answer

- Status: Accepted (2026-12-28, asked for by the owner)
- Uses flisk-sh/link-preview [ADR 0001](https://github.com/flisk-sh/link-preview/blob/main/docs/adr/0001-a-post-becomes-a-card.md)

## Context

Grow draws the posts it drafts for you as X and Bluesky cards. The posts of real people, in "People talking about it", were plain rows. And none of them came from X: Grow searches Hacker News, Bluesky and GitHub, because X has no free search. A person who finds a good post on X had no place to put it.

## Decision

1. The cabinet takes the link of one post on X or Bluesky. The post joins "People talking about it", to answer, mark or skip like the rest.
2. link-preview.flisk.si reads the post, through a service binding. Grow does not talk to X itself.
3. A real post from X or Bluesky is shown in the same card as the drafts. It has no typing animation and no heart to press, so nobody takes a real person's words for a draft.
4. The clean-up of loose matches leaves a pasted post alone. `found` is minus the time it was pasted, so the table does not change, and the newest paste comes first in the list, however old the post is.

## Considered options

- **Put link-preview's card in a frame.** Good for a page with one quote. Rejected here: a list of frames is slow, and the buttons belong inside the card.
- **Search X.** Rejected: its search API is paid.
- **Keep the plain rows and only add the link field.** Rejected: the same post would look different two screens apart.

## Consequences

- Grow keeps the author's name, the text and the link until the person removes the site, as it already does for posts it finds. A post deleted on X stays in the list until then.
- When link-preview or X does not answer, only adding a post fails. The rest of the cabinet works.
- The card shows a letter, not the profile picture: the network's open address does not give one.
