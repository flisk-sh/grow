# North Star: Flisk Grow

Serves the org North Star: [docs/NORTH_STAR.md](https://github.com/flisk-sh/.github/blob/main/docs/NORTH_STAR.md).

**There is no `north_star` yet, on purpose.** Grow's promise is "a plan to find your first customers". Whether a plan led to a
customer cannot be measured from outside, with no login. What can be measured is the plan itself, and every try costs a call to
the free model on inference.flisk.si, which shares 20 plans a day with chat.flisk.si (`PLANS_PER_DAY`). A bench that runs often
would eat the budget of the product it measures, and a one-off time or score has no honest baseline: no alternative
can be run the same way. So, as the `north-star` guard allows, Grow declares a `north_star_candidate` with state `not-measured`,
owner `odykyi`, review by 2027-02-27, and the conditions to promote it (see `docs/gel.json`).

**Candidate metric:** plans that lead to a first reply, from the people who say so. Promote when Grow can count that without
a login, over four weeks, and a baseline can be measured the same way.

**What is measured now (the brief, not the north star):** `docs/bench/brief-what.mjs` makes one `POST /api/plan` for
`https://ranker.flisk.si` and counts how many of the six parts the README promises come back filled
(`docs/bench/brief-what.json`). First run: 5 of 6. The part that failed is "Where to find them": one of the 8 places came without a link,
and two of them carry made-up ids (`linkedin.com/groups/123456789/`, `facebook.com/groups/123456789/`). That is a real
product finding, kept in the number rather than fixed by hand.

**Limits:** one sample, one model run (the same link gets the same plan for 24 hours); "filled" means present and well formed,
not good. Plans were not read for quality.

**Brief numbers:** `docs/brief.json`. Visitors, visits, pages per visit and non-direct visitors come from the Flisk analytics
tool `site_stats` (30 days, read on 2026-11-29), recorded in `docs/brief-sources.md`. The test count is from the CI run linked there.
