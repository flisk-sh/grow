# 0002. A pasted post on X, Bluesky, Hacker News or Reddit is a card to answer

- Status: Accepted (2026-12-28, asked for by the owner)
- Uses flisk-sh/link-preview [ADR 0001](https://github.com/flisk-sh/link-preview/blob/main/docs/adr/0001-a-post-becomes-a-card.md)

## Context

Grow draws the posts it drafts for you as X and Bluesky cards. The posts of real people, in "People talking about it", were plain rows. And none of them came from X: Grow searches Hacker News, Bluesky and GitHub, because X has no free search. A person who finds a good post on X had no place to put it.

## Decision

1. The cabinet takes the link of one post on X, Bluesky, Hacker News or Reddit. The post joins "People talking about it", to answer, mark or skip like the rest.
2. link-preview.flisk.si reads the post, through a service binding. Grow does not talk to X itself.
3. A real post from X or Bluesky is laid out as the network lays it out: photo, name, check, handle and date, the text, the counts. A Hacker News story and a Reddit post look like they do there. It is the card of link-preview, with our buttons under it. It has no typing animation and no heart to press, so nobody takes a real person's words for a draft.
4. The clean-up of loose matches leaves a pasted post alone. `found` is minus the time it was pasted, so the table does not change, and the newest paste comes first in the list, however old the post is.

5. The photo, the check and the counts are kept as JSON in `leads.card`, and are as old as the last search or paste. The photo is asked for through our own `/avatar`, which only takes pictures from X's and Bluesky's picture hosts, so a visitor's browser does not talk to them.
6. The `card` column is in `migrations/`, which a deploy runs before the new code. `schema.sql` cannot add a column to a table that exists.

## Considered options

- **Put link-preview's card in a frame.** Good for a page with one quote. Rejected here: a list of frames is slow, and the buttons belong inside the card.
- **Search X.** Rejected: its search API is paid.
- **Keep the plain rows and only add the link field.** Rejected: the same post would look different two screens apart.

## Consequences

- Grow keeps the author's name, the text and the link until the person removes the site, as it already does for posts it finds. A post deleted on X stays in the list until then.
- When link-preview or X does not answer, only adding a post fails. The rest of the cabinet works.
- When the network gives no photo, the card shows a letter. X gives link-preview neither photo nor counts, and Reddit no votes, so those are left out.
