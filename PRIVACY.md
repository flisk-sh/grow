# Privacy

<!-- gel:privacy facts=2f91c0bc -->

This page says what this app stores and who it talks to. GEL wrote it from what the code does, so it only lists what the code shows. Where GEL could not read a fact, the page says so.

## What is stored

The database holds these tables and fields:

- `clicks`: day, dev, kind, page, target, x, y
- `days`: day, n
- `feedback`: day, item, kind, plan, value
- `leads`: at, author, author_url, found, site_id, source, status, text, title, url
- `listings`: link, place, site_id, status, updated
- `plans`: created, data, id, url
- `posted`: at, job_id, kind, link, site_id, title
- `sites`: created, id, keywords, listened, plan_id, url, user_id
- `users`: created, id, login

In the browser, `localStorage` (stays on the device until cleared): `grow-star-asked`, `grow:recent-urls`.

## Cookies

The app sets this cookie:

- `grow_s`: kept for 30 days

## Other services

The code calls or loads these hosts:

- flisk.sh (a script: flisk.sh/a.js)
- flisk.si (a script: flisk.si/assets/bar.js)
- traces.flisk.si
- flisk.si and raw.githubusercontent.com (the typeface Flisk Sans: the stylesheet comes from flisk.si, the font files from GitHub, so GitHub receives your IP address)

## Signing in

Sign-in goes through login.flisk.si (GitHub).

## What is public

GEL found nothing here in the code it can read.

## Contact

Questions or a request to remove your data: open an issue at https://github.com/flisk-sh/grow/issues.

Last generated: 2026-12-22
