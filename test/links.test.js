import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { checkPlaceLinks, cleanLink, cleanPlaces, fabricated, nameMatchesLink, splitPlace, tieFinds, withLinks } from '../src/links.js';
import { cleanPlan, isOwn, mainText, siteFacts } from '../src/plan.js';

// A plan the live site made for https://flisk.sh on 2026-11-24, before this fix: glued subreddits, a bare
// /comments/ link, and an r/SideProject "find them" on an email to a DevOps engineer.
const FLISK = JSON.parse(readFileSync(new URL('./fixtures/flisk-sh-plan.json', import.meta.url), 'utf8'));

// A link a page may show: one subreddit, no spaces, no list path with nothing after it.
const bad = (u) => /%20|\s/.test(u) || /\/comments\/?$/.test(u) || (/reddit[.]com/.test(u) && !/^https:\/\/www[.]reddit[.]com\/(r\/[A-Za-z0-9_]{2,21}\/(comments\/[a-z0-9]+\/)?)?$/i.test(u));
const MAKER = /r\/SideProject|Show HN|r\/startups|Indie ?Hackers|under 50 stars/i;

describe('place links', () => {
  test('one subreddit per link, no encoded spaces, no bare /comments/', () => {
    expect(cleanLink('https://www.reddit.com/r/devops/comments/')).toBe('https://www.reddit.com/r/devops/');
    expect(cleanLink('https://reddit.com/r/devops/comments/1abcde/some_title')).toBe('https://www.reddit.com/r/devops/comments/1abcde/');
    expect(cleanLink('https://old.reddit.com/r/docker/top/')).toBe('https://www.reddit.com/r/docker/');
    expect(cleanLink('https://www.reddit.com/r/docker%20and%20r/k8s')).toBe('');
    expect(cleanLink('https://www.reddit.com/r/docker/%20and%20https://www.reddit.com/r/k8s/')).toBe('');
    expect(cleanLink('https://example.com/forum%20page')).toBe('');
    expect(cleanLink('javascript:alert(1)')).toBe('');
    expect(cleanLink('https://forum.example.com/t/')).toBe('https://forum.example.com/');
    expect(cleanLink('https://stackoverflow.com/questions/tagged/devops')).toBe('https://stackoverflow.com/questions/tagged/devops');
  });

  test('glued subreddits are split into one place each', () => {
    const why = 'Containers';
    for (const url of ['https://www.reddit.com/r/docker%20and%20r/k8s', 'https://www.reddit.com/r/docker/%20and%20https://www.reddit.com/r/k8s/', '']) {
      const out = splitPlace({ name: 'Containerization subreddits r/docker and r/k8s', why, url });
      expect(out.map((p) => p.url)).toEqual(['https://www.reddit.com/r/docker/', 'https://www.reddit.com/r/k8s/']);
      expect(out.map((p) => p.name)).toEqual(['r/docker', 'r/k8s']);
    }
    // A subreddit named only in the name gets its link.
    expect(splitPlace({ name: 'r/selfhosted', why, url: '' })[0].url).toBe('https://www.reddit.com/r/selfhosted/');
  });

  test('the same link is not listed twice', () => {
    const out = cleanPlaces([{ name: 'DevOps', why: 'a', url: 'https://www.reddit.com/r/devops/' }, { name: 'DevOps tools', why: 'b', url: 'https://www.reddit.com/r/devops/comments/' }]);
    expect(out).toHaveLength(1);
  });

  test('a page that is gone loses its link; a site that refuses servers keeps it', async () => {
    const places = [{ name: 'a', url: 'https://gone.example/' }, { name: 'b', url: 'https://refuses.example/' }, { name: 'c', url: 'https://nohost.example/' }, { name: 'd', url: 'https://www.reddit.com/r/devops/' }];
    const calls = [];
    const f = async (u) => { calls.push(u); const host = new URL(u).hostname; if (host === 'nohost.example') throw new TypeError('fetch failed'); return new Response('', { status: host === 'gone.example' ? 404 : 403 }); };
    await checkPlaceLinks(places, f);
    expect(places.map((p) => p.url)).toEqual(['', 'https://refuses.example/', '', 'https://www.reddit.com/r/devops/']);
    expect(calls).not.toContain('https://www.reddit.com/r/devops/'); // Reddit blocks servers; a clean subreddit link is kept
  });
});

describe('find them fits the reader', () => {
  test('a maker community is not offered for DevOps buyers', () => {
    const places = [{ name: 'r/devops', why: 'DevOps engineers talk tooling', url: 'https://www.reddit.com/r/devops/' }, { name: 'Stack Overflow devops tag', why: 'questions', url: 'https://stackoverflow.com/questions/tagged/devops' }];
    const emails = tieFinds([{ to: 'a DevOps engineer', find: 'people asking how to get first users on r/SideProject', subject: 's', body: 'b' }], places, 'DevOps engineers who run microservices.');
    expect(emails[0].find).not.toMatch(MAKER);
    expect(emails[0].place).toBe(0);
  });

  test('for makers, maker communities stay', () => {
    const places = [{ name: 'r/SideProject', why: 'makers', url: 'https://www.reddit.com/r/SideProject/' }];
    const [e] = tieFinds([{ to: 'a solo developer', find: 'people posting on r/SideProject', subject: 's', body: 'b' }], places, 'Solo developers who just launched a side project.');
    expect(e).toMatchObject({ find: 'people posting on r/SideProject', place: 0 });
  });
});

describe('the flisk.sh fixture plan', () => {
  const plan = cleanPlan(FLISK);
  test('has no invalid links', () => {
    expect(FLISK.places.some((p) => bad(p.url))).toBe(true); // the fixture really had them
    for (const p of plan.places) if (p.url) expect(bad(p.url)).toBe(false);
    expect(plan.places.map((p) => p.url)).toContain('https://www.reddit.com/r/docker/');
    expect(plan.places.map((p) => p.url)).toContain('https://www.reddit.com/r/k8s/');
    expect(new Set(plan.places.map((p) => p.url).filter(Boolean)).size).toBe(plan.places.filter((p) => p.url).length);
  });

  test('has no audience mismatch', () => {
    expect(plan.buyers).toMatch(/DevOps/);
    for (const e of plan.emails) {
      expect(`${e.to} ${e.find}`).not.toMatch(MAKER);
      expect(plan.places[e.place]?.url).toBeTruthy();
    }
    expect(plan.emails.length).toBeGreaterThanOrEqual(4);
    const sec = plan.emails.find((e) => /r\/DevOps/.test(e.find));
    expect(plan.places[sec.place].url).toBe('https://www.reddit.com/r/devops/');
  });
});

describe('site facts', () => {
  const html = `<html><head><title>Flisk: run your app</title><meta property="og:site_name" content="Flisk CLI"></head><body>
    <header><nav><ul><li><a href="/x">Products menu item one</a></li></ul></nav></header>
    <main><h1>Run your whole app on your laptop with one command.</h1><ul><li>An MCP server lets Claude Code start it</li></ul><p>Free, MIT.</p></main>
    <footer>Footer words here</footer></body></html>`;
  test('the model sees the page, not its menus', () => {
    const t = mainText(html);
    expect(t).toContain('Run your whole app');
    expect(t).not.toContain('Products menu');
    expect(t).not.toContain('Footer words');
    expect(siteFacts(html, 'Flisk: run your app')).toEqual({ name: 'Flisk CLI', headings: ['Run your whole app on your laptop with one command.'], features: ['An MCP server lets Claude Code start it'] });
  });
});

describe("the maker's own pages", () => {
  // Plan 81a159f1614e for flisk.sh listed Flisk's own GitHub, Discord, npm and Product Hunt pages as places to find buyers.
  const own = ['https://flisk.sh/', 'https://github.com/flisk-sh/flisk-cli', 'https://discord.gg/qMu5Xn8Kaq', 'https://www.npmjs.com/package/@flisk-sh/flisk', 'https://www.producthunt.com/products/flisk'];
  test('are not places to find buyers', () => {
    expect(isOwn('https://github.com/flisk-sh/flisk-cli', own)).toBe(true);
    expect(isOwn('https://flisk.sh/docs', own)).toBe(true);
    expect(isOwn('https://www.producthunt.com/products/flisk/', own)).toBe(true);
    expect(isOwn('https://github.com/community', own)).toBe(false);
    expect(isOwn('https://www.reddit.com/r/devops/', own)).toBe(false);
    const plan = cleanPlan({ buyers: 'DevOps engineers.', places: [...own.slice(1).map((url) => ({ name: 'own', why: 'x', url })), { name: 'Reddit (r/devops)', why: 'DevOps engineers', url: 'https://www.reddit.com/r/devops/' }],
      emails: [{ to: 'AI developer who uses Claude Code', find: 'the Claude Code community on Reddit', subject: 's', body: 'b' }] }, own);
    expect(plan.places.map((p) => p.url)).toEqual(['https://www.reddit.com/r/devops/']);
    expect(plan.emails[0].place).toBe(0);
  });
});

describe('made-up places', () => {
  test('placeholder ids and unverifiable group ids are not links', () => {
    for (const u of ['https://www.facebook.com/groups/123456789/', 'https://www.facebook.com/groups/9876543210', 'https://facebook.com/groups/555222111', 'https://www.linkedin.com/groups/1234567/', 'https://forum.acme.com/c/000000', 'https://x.com/example', 'https://discord.gg/your-community', 'https://acme.com/t/xxxx/1'])
      expect([u, fabricated(u), cleanLink(u)]).toEqual([u, true, '']);
    for (const u of ['https://www.facebook.com/groups/devopsengineers/', 'https://news.ycombinator.com/', 'https://stackoverflow.com/questions/tagged/devops', 'https://www.reddit.com/r/devops/'])
      expect([u, fabricated(u)]).toEqual([u, false]);
  });

  test('withLinks drops a place with no link, keeps emails pointing at the right one, and tops up from the plan\'s queries', () => {
    const plan = {
      queries: ['agency client setup', 'wordpress handoff'],
      places: [{ name: 'a', why: 'w', url: 'https://a.example.org/' }, { name: 'b', why: 'w', url: '' }, { name: 'c', why: 'w', url: 'https://c.example.org/' }],
      emails: [{ place: 2, find: 'c' }, { place: 1, find: 'Look for people like this in b: w' }, { place: 0, find: 'a' }],
    };
    withLinks(plan, 5, 8);
    expect(plan.places.every((p) => /^https:\/\//.test(p.url))).toBe(true);
    expect(plan.places.length).toBe(5);
    expect(plan.places.slice(0, 2).map((p) => p.name)).toEqual(['a', 'c']);
    expect(plan.places[4].url).toBe('https://www.quora.com/search?q=agency%20client%20setup');
    expect(plan.places[2].url).toBe('https://www.reddit.com/search/?q=agency%20client%20setup');
    expect(plan.places[3].url).toBe('https://hn.algolia.com/?q=agency%20client%20setup');
    expect(plan.emails.map((e) => e.place)).toEqual([1, undefined, 0]);
    expect(plan.emails[1].find).toBe('');
  });

  test('withLinks never exceeds eight places and leaves a full list alone', () => {
    const places = Array.from({ length: 10 }, (_, i) => ({ name: 'p' + i, why: 'w', url: `https://p${i}.example.org/` }));
    const plan = withLinks({ queries: ['q'], places, emails: [] });
    expect(plan.places).toHaveLength(8);
    expect(plan.places.some((p) => /search/.test(p.url))).toBe(false);
  });
});

describe('a place name and its address agree', () => {
  test('a name that says it is on a known site needs an address on that site', () => {
    expect(nameMatchesLink('GitHub subreddit', 'https://github.com/r')).toBe(false);
    expect(nameMatchesLink('r/webdev', 'https://github.com/r')).toBe(false);
    expect(nameMatchesLink('Hacker News thread', 'https://www.reddit.com/r/devops/')).toBe(false);
    expect(nameMatchesLink('Stack Overflow', 'https://github.com/')).toBe(false);
    expect(nameMatchesLink('Agency founders Facebook group', 'https://www.linkedin.com/groups/devops/')).toBe(false);
    expect(nameMatchesLink("Reddit's r/learnprogramming", 'https://www.reddit.com/r/learnprogramming/')).toBe(true);
    expect(nameMatchesLink('r/devops', 'https://old.reddit.com/r/devops/')).toBe(true);
    expect(nameMatchesLink('Show HN on Hacker News', 'https://news.ycombinator.com/show')).toBe(true);
    expect(nameMatchesLink('Stack Overflow', 'https://serverfault.com/')).toBe(true);
    expect(nameMatchesLink('Reddit or Hacker News', 'https://news.ycombinator.com/')).toBe(true);
  });

  test('a name that names no known site is left alone, so are github.com names with a github.com address', () => {
    expect(nameMatchesLink('Smashing forum', 'https://www.smashingmagazine.com/')).toBe(true);
    expect(nameMatchesLink('GitHub Project Management community', 'https://github.com/project-management')).toBe(true);
    expect(nameMatchesLink('GitHub Open Source Guides', 'https://guides.github.com/')).toBe(true);
    expect(nameMatchesLink('Anything', 'not a url')).toBe(true);
  });

  test('cleanPlaces drops the link of a place whose name and address disagree', () => {
    const out = cleanPlaces([
      { name: 'GitHub subreddit', why: 'x', url: 'https://github.com/r' },
      { name: 'r/devops', why: 'x', url: 'https://www.reddit.com/r/devops/' },
    ]);
    expect(out.map((p) => p.url)).toEqual(['', 'https://www.reddit.com/r/devops/']);
  });
});
