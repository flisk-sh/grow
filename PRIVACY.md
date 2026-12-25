# Privacy

<!-- gel:privacy facts=242398b5 -->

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

In the browser, `localStorage` (stays on the device until cleared): `grow-star-asked`, `grow:recent-urls`, `grow:plans` (the plans you opened, for the choice in the menu).

## Cookies

The app sets this cookie:

- `grow_s`: kept for 30 days

## Other services

The code calls or loads these hosts:

- analytics.flisk.si
- flisk.sh (a script: flisk.sh/a.js)
- flisk.si (a script: flisk.si/assets/bar.js)
- traces.flisk.si

The typeface, Flisk Sans, loads from GitHub (raw.githubusercontent.com, with its stylesheet from flisk.si), so GitHub receives your IP address.

## Signing in

Sign-in goes through login.flisk.si (GitHub).

## What is public

GEL found nothing here in the code it can read.

## Contact

Questions or a request to remove your data: open an issue at https://github.com/flisk-sh/grow/issues.

Last generated: 2026-12-23
