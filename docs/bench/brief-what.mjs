#!/usr/bin/env node
// Brief "what": how many of the six parts the README promises a live plan really fills.
//   node docs/bench/brief-what.mjs            prints the result as JSON
//   node docs/bench/brief-what.mjs --write    also writes docs/bench/brief-what.json
// One call to POST /api/plan for a fixed public sample. The same link gets the same plan for 24 hours, so a re-run inside a
// day is served from the cache. A plan costs one of the 20 free model calls a day, so this is not a CI job: run it by hand.
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const BASE = process.env.GROW || 'https://grow.flisk.si';
const SAMPLE = 'https://ranker.flisk.si';
const filled = (s) => typeof s === 'string' && s.trim().split(/\s+/).length >= 3;
const t0 = Date.now();
const r = await fetch(`${BASE}/api/plan`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ url: SAMPLE }), signal: AbortSignal.timeout(120000) });
if (!r.ok) throw new Error(`/api/plan answered ${r.status}: ${(await r.text()).slice(0, 120)}`);
const { id, plan } = await r.json();
const seconds = Math.round((Date.now() - t0) / 100) / 10;
// Show HN is a post, not a directory: it counts when the plan lists it or drafts a Hacker News post.
const names = new Set([...(plan.listings ?? []).map((l) => String(l.name).toLowerCase()), ...((plan.posts ?? []).some((p) => /hacker news/i.test(p.where)) ? ['show hn'] : [])]);
const parts = {
  'Can AI search find it (Citable score and fixes)': Number.isFinite(plan.check?.score) && (plan.check?.fixes?.length ?? 0) > 0,
  'Who would buy it (buyers, pitch, a step for today)': filled(plan.buyers) && filled(plan.pitch) && filled(plan.today),
  'Where to find them (5 to 8 places with a link)': Array.isArray(plan.places) && plan.places.length >= 5 && plan.places.length <= 8 && plan.places.every((p) => /^https?:\/\//.test(p.url)),
  'Emails to send (5 drafts)': Array.isArray(plan.emails) && plan.emails.length >= 5 && plan.emails.every((e) => typeof e.body === 'string' && filled(e.body)),
  'Posts to write (X, Reddit and Hacker News)': ['x', 'reddit', 'hacker news'].every((w) => (plan.posts ?? []).some((p) => String(p.where).toLowerCase().includes(w))),
  'Where to list it (the eight directories)': ['show hn', 'product hunt', 'saashub', 'alternativeto', 'betalist', 'toolradar', 'uneed', 'devhunt'].every((n) => [...names].some((x) => x.includes(n))),
};
const value = Object.values(parts).filter(Boolean).length;
const result = { value, unit: 'parts of 6 filled', parts, sample: SAMPLE, planId: id, seconds, measuredAt: new Date().toISOString(), run: 'local' };
console.log(JSON.stringify(result, null, 2));
if (process.argv.includes('--write')) writeFileSync(join(dirname(fileURLToPath(import.meta.url)), 'brief-what.json'), JSON.stringify(result, null, 2) + '\n');
