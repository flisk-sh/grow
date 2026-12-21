# Where the brief numbers come from

Read on 2026-11-29 with the flisk-analytics `site_stats` tool, site `grow.flisk.si`, range `30d`:

| Field | Value |
| --- | --- |
| visitors | 53 |
| visits | 135 |
| pageviews | 540 |
| viewsPerVisit | 4 |
| bounceRate | 41 |
| channels (visitors) | Direct 48, Referral 15 |

How the six numbers in `brief.json` are derived:

- who: `visitors` = 53.
- why: `viewsPerVisit` = 4.
- where: visitors who did not arrive Direct = 15.
- when: `visits` / `visitors` = 135 / 53 = 2.55.
- what: `docs/bench/brief-what.json` (`node docs/bench/brief-what.mjs --write`): 5 of the 6 promised plan parts filled.
- how: `bun test` at commit 687d274 ran 169 tests, 0 failed; CI run: https://github.com/flisk-sh/grow/actions/runs/46287387242
