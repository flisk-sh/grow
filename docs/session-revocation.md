# Session revocation

A signed-in person has the shared session cookie `__Host-flisk_grow` (`src/flisk-session.js`, the same file every Flisk site uses): a JWT (HS256) for this site only, signed with `SESSION_SECRET`, valid 30 days. The anonymous cabinet of a browser has grow's own cookie `grow_s`, a stateless token `<id>.<iat>.<mac>` (`a_` ids only), where `mac` is an HMAC of `<id>.<iat>` under the same secret. The server keeps no session table, so nothing can be revoked. Today:

- New cookies live 30 days from when they were issued (`src/cabinet.js`: `MAX_AGE_S`, `userId`). A copied cookie stops working at that point.
- Anonymous cookies minted before `iat` existed (`<id>.<mac>`) are still accepted until their browser cookie expires, up to a year after issue.
- `/auth/signout` clears both cookies in the browser only. A copy taken before sign-out keeps working until it ages out.

## What real revocation needs

A per-user "valid after" time, stored server-side and checked on every request. A token is accepted only if its issue time is at or after that time. Sign-out (or "sign out everywhere") sets the time to now.

Files that would change:

- `schema.sql`: add `ALTER TABLE users ADD COLUMN valid_after INTEGER` (or a KV key instead; see below). Needs a migration for the production D1 database.
- `wrangler.toml`: only if a KV namespace is chosen instead of D1 (a new `[[kv_namespaces]]` binding).
- `src/cabinet.js`: `userId` reads the user's `valid_after` (one extra query per request) and returns `''` when the session was issued earlier (the shared file's `read` gives `since`, the sign-in time); `/auth/signout` writes the new value before clearing the cookie.
- `test/fake-d1.js` and `test/cabinet.test.js`: cover the new column and a test that a token issued before sign-out is refused.

The trade-off is one more database read per cabinet request, and a schema change. That is why it is not part of this stopgap.
