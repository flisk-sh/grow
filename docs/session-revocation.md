# Session revocation

The cabinet cookie (`grow_s`) is a stateless token: `<id>.<iat>.<mac>`, where `mac` is an HMAC of `<id>.<iat>` under `SESSION_SECRET`. The server keeps no session table, so nothing can be revoked. Today:

- New cookies live 30 days from `iat` (`src/cabinet.js`: `MAX_AGE_S`, `userId`). A copied cookie stops working at that point.
- Cookies minted before `iat` existed (`<id>.<mac>`) are still accepted until their browser cookie expires, up to a year after issue.
- `/auth/out` clears the cookie in the browser only. A copy taken before sign-out keeps working until it ages out.

## What real revocation needs

A per-user "valid after" time, stored server-side and checked on every request. A token is accepted only if its `iat` is at or after that time. Sign-out (or "sign out everywhere") sets the time to now.

Files that would change:

- `schema.sql`: add `ALTER TABLE users ADD COLUMN valid_after INTEGER` (or a KV key instead; see below). Needs a migration for the production D1 database.
- `wrangler.toml`: only if a KV namespace is chosen instead of D1 (a new `[[kv_namespaces]]` binding).
- `src/cabinet.js`: `userId` reads the user's `valid_after` (one extra query per request) and returns `''` when `iat` is earlier; `/auth/out` writes the new value before clearing the cookie; `finishSignIn` keeps the value unchanged.
- `test/fake-d1.js` and `test/cabinet.test.js`: cover the new column and a test that a token issued before sign-out is refused.

The trade-off is one more database read per cabinet request, and a schema change. That is why it is not part of this stopgap.
