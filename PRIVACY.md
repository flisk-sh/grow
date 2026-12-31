# Privacy

<!-- gel:privacy facts=f1defe4c -->

This page says what this app stores and who it talks to. GEL wrote it from what the code does, so it only lists what the code shows. Where GEL could not read a fact, the page says so.

## What is stored

The database holds these tables and fields:

- `clicks`: day, dev, kind, page, target, x, y
- `days`: day, n
- `feedback`: day, item, kind, plan, value
- `leads`: at, author, author_url, card, found, site_id, source, status, text, title, url
- `listings`: link, place, site_id, status, updated
- `plans`: created, data, id, url
- `posted`: at, job_id, kind, link, site_id, title
- `sites`: created, id, keywords, listened, plan_id, url, user_id
- `users`: created, id, login

In the browser, `sessionStorage` (cleared when the tab closes): `portal_reloaded`.

In the browser, `localStorage` (stays on the device until cleared): `grow-star-asked`, `grow:recent-urls`, `grow:plans` (the plans you opened, for the choice in the menu).

## When something breaks

If Grow answers with an error, is very slow or refuses a request because of a limit, or if a script of one of its pages fails in your browser, it writes a row to traces.flisk.si: the first part of the path, what kind of error it was, the place in our code, the version of Grow and, for an error on our server, the status, the time it took and a short message with quoted text, addresses, emails and keys taken out. It holds no name and no IP address, Grow does not read what you typed into the page, and the row is deleted after 14 days.

## Cookies

The app sets these cookies:

- `__Host-flisk_grow`: kept for 30 days
- `__Host-flisk_grow_state`: kept for 10 minutes
- `flisk_lang`: the language you pick in the menu, for every flisk.si site, kept for a year
- `grow_s`: kept for 30 days

## Other services

The code calls or loads these hosts:

- analytics.flisk.si
- flisk.sh (a script: flisk.sh/a.js)
- flisk.si (a script: flisk.si/assets/bar.js)
- link-preview.flisk.si

The typeface, Flisk Sans, loads from GitHub (raw.githubusercontent.com, with its stylesheet from flisk.si), so GitHub receives your IP address.

## Signing in

Sign-in goes through login.flisk.si (GitHub).

## What is public

GEL found nothing here in the code it can read.

## Contact

Questions or a request to remove your data: open an issue at https://github.com/flisk-sh/grow/issues.

Last generated: 2026-12-31

<!-- gel:wrote 0431cd8e 399c5dee 54135730 effc03e1 7748873f 5143a317 15558b5a ff5399a0 fc6b91c6 862823d8 55f5d110 c6ac71bc ab2dc7d0 9ad54772 fb88dccd 3ec476a8 9850c2ca cf3a8dd7 3e01d269 3baf2d24 34e6f63c 6678c2c7 752380ae bab86649 b3b64530 201e0b66 e0e09c5e 780c9a20 84cb2cdf 21a7eeaf 834b1946 f3f89b96 79737c4f 7e8acf54 a623f2ff -->
