<div align="center"><a name="readme-top"></a>

[![Flisk Grow: paste a link to what you made and get a plan to find its first customers](docs/images/banner.png)](https://grow.flisk.si)

# Flisk Grow

**Find your first customers**

Paste a link to what you made. Grow shows who would buy it, where those buyers talk, and what to send them.<br/>
One page, free, no sign-in. The plan is kept for 30 days at `/p/<id>`.

```sh
git clone https://github.com/flisk-sh/grow && cd grow && bun scripts/dev.mjs
# prints: grow dev on http://localhost:8819
```

**English** · [Official site](https://grow.flisk.si) · [Docs](#-documentation) · [API](#usage) · [Feedback][issues-link] · [Discord](https://discord.gg/qMu5Xn8Kaq) · [Sponsor](https://github.com/sponsors/flisk-sh)

<!-- SHIELD GROUP -->

[![Discord](https://img.shields.io/badge/discord-join-5865F2?labelColor=black&logo=discord&logoColor=white&style=flat-square)](https://discord.gg/qMu5Xn8Kaq)
[![Sponsor](https://img.shields.io/badge/sponsor-flisk--sh-ea4aaa?labelColor=black&logo=githubsponsors&logoColor=white&style=flat-square)](https://github.com/sponsors/flisk-sh)
[![Tests][ci-shield]][ci-link]
[![License][license-shield]][license-link]
[![Stars][stars-shield]][stars-link]
[![Forks][forks-shield]][forks-link]
[![Issues][issues-shield]][issues-link]

**Share Flisk Grow**

[![][share-x-shield]][share-x-link]
[![][share-telegram-shield]][share-telegram-link]
[![][share-reddit-shield]][share-reddit-link]
[![][share-linkedin-shield]][share-linkedin-link]

</div>

<details>
<summary><kbd>Table of contents</kbd></summary>

- [👋🏻 Getting Started](#-getting-started)
  - [What is Flisk Grow?](#what-is-flisk-grow)
  - [Prerequisites](#prerequisites)
  - [Quick start](#quick-start)
  - [Usage](#usage)
  - [Configuration](#configuration)
  - [Examples](#examples)
- [✨ Features](#-features)
  - [`Step 1` Paste a link](#step-1-paste-a-link)
  - [`Step 2` Follow the plan](#step-2-follow-the-plan)
  - [`Step 3` Send the drafts and get listed](#step-3-send-the-drafts-and-get-listed)
- [🛠 Troubleshooting](#-troubleshooting)
- [🧭 How it works](#-how-it-works)
- [🔐 Security](#-security)
- [📖 Documentation](#-documentation)
- [🗺 Roadmap](#-roadmap)
- [🤝 Contributing](#-contributing)
- [❤️ Sponsor](#️-sponsor)
- [📝 License](#-license)

<br/>

</details>

<br/>

## 👋🏻 Getting Started

### What is Flisk Grow?

Flisk Grow is for builders who made something and need its first buyers. Paste a link. One page gives you six parts:

- **Can AI search find it**: a Citable score and the top fixes.
- **Who would buy it**: a narrow first group, a one-line pitch, and one step to take today.
- **Where to find them**: 5 to 8 real places those buyers already talk.
- **Emails to send**: 5 drafts that open in Gmail or your mail app. You press Send; nothing is sent for you.
- **Posts to write**: drafts for X, Reddit and Hacker News that open the post box filled in.
- **Where to list it**: Show HN, Product Hunt, SaaSHub, AlternativeTo, BetaList, Toolradar, Uneed, DevHunt, Fazier, Dang.ai, Turbo0, LaunchIgniter, Startupbase.

A plan is kept for 30 days at `/p/<id>`. The same link gets the same plan for 24 hours.

### Prerequisites

- **Bun.** Runs the tests, the local server and the Worker deploy (`bunx wrangler@4.171.0`).
- **Node.js 20 or newer.** Set in `engines` in `package.json`.
- **Cloudflare account.** Only to deploy. Local runs need none.

### Quick start

```sh
git clone https://github.com/flisk-sh/grow && cd grow
bun install            # also turns on the git hooks in .githooks/ (same as: bun run prepare)
bun test               # 347 tests: 344 pass, 3 skip, 0 fail. D1 runs on bun:sqlite
bun scripts/dev.mjs    # prints: grow dev on http://localhost:8819
```

A good run ends with `grow dev on http://localhost:8819`. Open that address and paste a link. The page is up.

The dev server runs the real Worker code. D1 runs on `bun:sqlite`. The model is a stand-in. It needs no key and spends no model budget.

| [![Discord](https://img.shields.io/badge/discord-join-5865F2?labelColor=black&logo=discord&logoColor=white&style=for-the-badge)](https://discord.gg/qMu5Xn8Kaq) | Join the Flisk Discord to ask a question, get help picking a task, or talk to other people running Flisk. |
| :--- | :--- |
| [![Sponsor](https://img.shields.io/badge/sponsor-flisk--sh-ea4aaa?labelColor=black&logo=githubsponsors&logoColor=white&style=for-the-badge)](https://github.com/sponsors/flisk-sh) | Sponsors pay for the work behind Flisk: releases, the demo that must always run, and answers to your issues. |

> [!IMPORTANT]
>
> **Star us** if Grow helps you. To hear about new versions, use Watch, Custom, Releases ⭐️

[![Star Flisk Grow on GitHub](docs/images/star.png)](https://github.com/flisk-sh/grow/stargazers)

<details>
  <summary><kbd>Star History</kbd></summary>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=flisk-sh%2Fgrow&theme=dark&type=Date">
    <img width="100%" src="https://api.star-history.com/svg?repos=flisk-sh%2Fgrow&type=Date">
  </picture>
</details>

### Usage

The web page is at [grow.flisk.si](https://grow.flisk.si). The same plan is one API call.

```sh
curl -s https://grow.flisk.si/api/plan -H 'content-type: application/json' -d '{"url": "https://your-site.com"}'
```

It answers `{"id", "created", "plan"}`. `GET /api/plan/<id>` reads a saved plan.

**Limits.** Each plan is one call to the free model on [inference.flisk.si](https://inference.flisk.si). That model shares a daily budget with chat.flisk.si. The code defaults to 3 plans a day per visitor. It also caps all visitors at 20 a day. The settings are `PLANS_PER_VISITOR` and `PLANS_PER_DAY`. `wrangler.toml` sets the deployed values.

**Cabinet (`/me`).** `/me` keeps three things. Your sites. The people who talk about the problem each site solves. Where you listed it.

- **People talking about it**: posts from the last 14 days on Hacker News, Bluesky and GitHub issues. They match the site's search phrases, which come from its plan and can be edited. Mark each one replied or skip. Reddit blocks servers, so you get a Reddit search link instead. Grow looks at most once per site every 10 minutes. Found a post on X or Bluesky yourself? Paste its link, and it joins the list as a card.
- **Where you listed it**: status (to do, submitted, live) and the link for each directory.
- A visitor gets a cabinet in this browser at once. GitHub sign-in keeps it across browsers. A signed-in person can switch to another GitHub account; a tab opened as the first one then changes nothing. See [Configuration](#configuration).

### Configuration

Grow is a Cloudflare Worker (`flisk-grow`). It uses D1 (`flisk-grow`) and service bindings to `flisk-inference` and `citable`.

| Setting | Where | What it changes |
| --- | --- | --- |
| `PLANS_PER_VISITOR`, `PLANS_PER_DAY` | `wrangler.toml` `[vars]` | Plans a day per visitor and in all. Code defaults: 3 and 20. |
| `INFERENCE_KEY` | secret | A key from inference.flisk.si. |
| `SESSION_SECRET` | secret | A long random string. Signs the cabinet cookies: the signed-in session `__Host-flisk_grow` and the anonymous `grow_s`. |
| `LOGIN_PUBLIC_KEY` | `wrangler.toml` `[vars]` | Sign-in through login.flisk.si: the public half of its signing key. No GitHub app or secret of our own. |

Deploy:

```sh
bunx wrangler@4.171.0 d1 create flisk-grow          # once; put the id in wrangler.toml
bunx wrangler@4.171.0 d1 execute flisk-grow --remote --file schema.sql
bunx wrangler@4.171.0 secret put INFERENCE_KEY      # a key from inference.flisk.si
bunx wrangler@4.171.0 deploy
```

A deploy applies `schema.sql` and `migrations/` by itself; a new column goes in `migrations/`. By hand, the cabinet uses the same schema: `bunx wrangler@4.171.0 d1 execute flisk-grow --remote --file schema.sql`.

### Examples

Make a plan and read it back:

```sh
curl -s http://localhost:8819/api/plan -H 'content-type: application/json' -d '{"url": "https://your-site.com"}'
curl -s http://localhost:8819/api/plan/<id>
```

Open `/example` to read a finished plan without making one.

## ✨ Features

<div align="center">

### Paste a link, get a plan you can act on today

Every email and post opens already written. You press Send.

<sub>WHAT IT DOES</sub>

</div>

<table>
  <tr>
    <td width="50%" valign="top">
      <b>🔎 AI search check</b><br/>
      A Citable score tells you whether AI search can find your page, with the top fixes.
    </td>
    <td width="50%" valign="top">
      <b>🎯 A narrow first group</b><br/>
      Who would buy it, a one-line pitch, and one step to take today.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <b>✉️ Drafts, not sends</b><br/>
      5 emails and posts for X, Reddit and Hacker News. Nothing is sent for you.
    </td>
    <td width="50%" valign="top">
      <b>🗂 A cabinet for your sites</b><br/>
      Track who talks about your problem and where you listed it.
    </td>
  </tr>
</table>

### `Step 1` Paste a link

Paste the link to what you made. Add one line on who it is for if you like. No sign-in is asked.

![The Flisk Grow home page with a GitHub link and a one-line audience typed in, next to the Make my plan button](docs/images/feature-1.png)

<div align="right">

[![][back-to-top]](#readme-top)

</div>

### `Step 2` Follow the plan

The plan opens on your next step, then lists the rest. Each step has one button that does the work: open Gmail, open X, open a submit page.

![The Find buyers tab of the example plan: the list of places where those buyers already talk, each with an Open button and a check box](docs/images/feature-2.png)

<div align="right">

[![][back-to-top]](#readme-top)

</div>

### `Step 3` Send the drafts and get listed

Emails open in Gmail or your mail app with the draft filled in, and a Day 7 follow-up. Posts open the box on X, Reddit and Hacker News. Then submit to the launch sites and directories.

![Emails to send: the first two of five drafts, each with Open in Gmail, Mail app, Day 7 follow-up and Copy](docs/images/feature-3.png)

<sub>Screenshots: the real page running locally on the example plan at `/example`. The banner and star images are illustrations built from those screenshots; the star and fork counts were read from GitHub when they were made.</sub>

<div align="right">

[![][back-to-top]](#readme-top)

</div>

## 🛠 Troubleshooting

| What you see | Why, and what to do |
| --- | --- |
| `Paste a full link that starts with https://` (400) | The `url` must be a full link. Send `{"url": "https://your-site.com"}`. |
| `You made 3 plans today, the free limit.` (429) | Each visitor gets a few plans a day. Come back tomorrow (00:00 UTC). |
| `Today's 20 free plans are made.` or `The free model is out of its daily budget.` (429) | The shared daily model budget is used up. Come back tomorrow (00:00 UTC). |
| `The model took too long to answer.` (504) | Press the button again in a minute. |
| `The model did not give a usable plan.` (502) | Press the button again. |
| `The model is not set up on this server yet.` (503) | Set the `INFERENCE_KEY` secret, or run `bun scripts/dev.mjs`. |
| `This plan is not here. Plans are kept 30 days.` (404) | The plan is older than 30 days. Make a new one. |
| `This link is a GitHub repo, so there is no page of yours to check.` | The AI search check needs a website. Add yours and make the plan again. |

<div align="right">

[![][back-to-top]](#readme-top)

</div>

## 🧭 How it works

- **Worker.** `src/index.js` serves the pages and the API. Plans live in D1. The model is reached through the `INFERENCE` service binding (inference.flisk.si), and the AI search check through `CITABLE`.
- **The Astryx look (`/next`).** `/next`, `/next/example` and `/next/p/<id>` draw the plan pages with Astryx, Meta's design system, under the Flisk bar. The app is in `web/` (React). After you change it, run `cd web && bun install && bun run build`. That writes `src/vendor/next-app.generated.js`. The file is committed, so a deploy needs no build step. The Worker serves the built files at `/_app/`. No sign-in is asked except when a person presses Save. The classic page at `/` and `/p/<id>` is unchanged.
- **Git hooks.** `bun install` (or `bun run prepare`) turns on the hooks in `.githooks/`. Pre-commit checks syntax and runs `bun test`. Commit-msg needs a sign-off. Pre-push builds the Worker with `wrangler deploy --dry-run` (wrangler pinned to 4.171.0).

<div align="right">

[![][back-to-top]](#readme-top)

</div>

## 🔐 Security

Report a vulnerability privately through [GitHub Security Advisories][advisory-link]. Do not open a public issue. Include a description, steps to reproduce and the impact. We acknowledge a report within 48 hours. We aim to fix or reduce critical issues within 7 days. Only the latest release on the default branch is maintained. See [SECURITY.md](SECURITY.md).

## 📖 Documentation

- [North star](docs/north-star/README.md): why Grow has no north-star metric yet, the candidate metric, and what is measured now.
- [Brief sources](docs/brief-sources.md): where the numbers in `docs/brief.json` come from.
- [Contributing](.github/CONTRIBUTING.md): the five steps for a change.
- [Security policy](SECURITY.md): how to report a vulnerability.

## 🗺 Roadmap

The candidate metric is plans that lead to a first reply. The people who got the reply say so. Grow will promote it once it can count this without a login. That needs four weeks of data and a baseline measured the same way. The conditions and the review date are in [docs/north-star/README.md](docs/north-star/README.md). Open ideas are in the [issues][issues-link].

## 🤝 Contributing

Keep changes small and focused.

1. Run `bun install` once. It turns on the git hooks in `.githooks/`.
2. Make your change and add or update a test for it.
3. Run `bun test` before you push. Every test must pass.
4. Sign off your commits (`git commit -s`); the commit-msg hook requires it.
5. Open a pull request and fill in the template: what changed, and the test result.

Report bugs and ideas with the issue forms.

<a href="https://github.com/flisk-sh/grow/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=flisk-sh/grow">
</a>

<div align="right">

[![][back-to-top]](#readme-top)

</div>

## ❤️ Sponsor

Sponsors pay for the work behind Flisk: releases, the demo that must always run, and answers to your issues. Sponsoring goes to the flisk-sh organization, and this repository shows the same Sponsor button on GitHub.

[![Sponsor flisk-sh on GitHub](https://img.shields.io/badge/sponsor-flisk--sh%20on%20GitHub-ea4aaa?labelColor=black&logo=githubsponsors&logoColor=white&style=for-the-badge)](https://github.com/sponsors/flisk-sh) [![Join the Flisk Discord](https://img.shields.io/badge/discord-join-5865F2?labelColor=black&logo=discord&logoColor=white&style=for-the-badge)](https://discord.gg/qMu5Xn8Kaq)

<div align="right">

[![][back-to-top]](#readme-top)

</div>

## 📝 License

MIT license. See [LICENSE](LICENSE).

<!-- LINK GROUP -->

[advisory-link]: https://github.com/flisk-sh/grow/security/advisories/new
[back-to-top]: https://img.shields.io/badge/-BACK_TO_TOP-151515?style=flat-square
[ci-link]: https://github.com/flisk-sh/grow/actions/workflows/test.yml
[ci-shield]: https://img.shields.io/github/actions/workflow/status/flisk-sh/grow/test.yml?label=tests&labelColor=black&style=flat-square
[forks-link]: https://github.com/flisk-sh/grow/network/members
[forks-shield]: https://img.shields.io/github/forks/flisk-sh/grow?color=8ae8ff&labelColor=black&style=flat-square
[issues-link]: https://github.com/flisk-sh/grow/issues
[issues-shield]: https://img.shields.io/github/issues/flisk-sh/grow?color=ff80eb&labelColor=black&style=flat-square
[license-link]: https://github.com/flisk-sh/grow/blob/main/LICENSE
[license-shield]: https://img.shields.io/github/license/flisk-sh/grow?color=ff7a3d&labelColor=black&style=flat-square
[share-linkedin-link]: https://linkedin.com/feed?shareActive=true&text=Flisk%20Grow%3A%20paste%20a%20link%2C%20get%20a%20plan%20to%20find%20your%20first%20customers%20https%3A%2F%2Fgithub.com%2Fflisk-sh%2Fgrow
[share-linkedin-shield]: https://img.shields.io/badge/-share%20on%20linkedin-black?labelColor=black&logo=linkedin&logoColor=white&style=flat-square
[share-reddit-link]: https://www.reddit.com/submit?title=Flisk%20Grow%3A%20paste%20a%20link%2C%20get%20a%20plan%20to%20find%20your%20first%20customers&url=https%3A%2F%2Fgithub.com%2Fflisk-sh%2Fgrow
[share-reddit-shield]: https://img.shields.io/badge/-share%20on%20reddit-black?labelColor=black&logo=reddit&logoColor=white&style=flat-square
[share-telegram-link]: https://t.me/share/url?text=Flisk%20Grow%3A%20paste%20a%20link%2C%20get%20a%20plan%20to%20find%20your%20first%20customers&url=https%3A%2F%2Fgithub.com%2Fflisk-sh%2Fgrow
[share-telegram-shield]: https://img.shields.io/badge/-share%20on%20telegram-black?labelColor=black&logo=telegram&logoColor=white&style=flat-square
[share-x-link]: https://x.com/intent/tweet?text=Flisk%20Grow%3A%20paste%20a%20link%2C%20get%20a%20plan%20to%20find%20your%20first%20customers&url=https%3A%2F%2Fgithub.com%2Fflisk-sh%2Fgrow
[share-x-shield]: https://img.shields.io/badge/-share%20on%20x-black?labelColor=black&logo=x&logoColor=white&style=flat-square
[stars-link]: https://github.com/flisk-sh/grow/stargazers
[stars-shield]: https://img.shields.io/github/stars/flisk-sh/grow?color=ffcb47&labelColor=black&style=flat-square
