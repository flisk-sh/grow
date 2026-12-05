// Live journey check: bun scripts/e2e-live.mjs [base]. Reuses a plan made today, so it costs no model call.
// The plan page is an app: its HTML is a small shell and the plan is read from /api/plan/<id>, so this checks
// the three things a visitor needs — the shell and its bundle load, the API answers, and the plan has its parts.
const base = process.argv[2] || 'https://grow.flisk.si';
const fail = (m) => { console.error('FAIL', m); process.exit(1); };

const home = await fetch(base + '/');
const homeHtml = await home.text();
if (home.status !== 200) fail(`home page ${home.status}`);
const bundle = /<script[^>]+src="(\/_app\/app\.[0-9a-f]+\.js)"/.exec(homeHtml)?.[1];
if (!bundle) fail('home page does not load the app bundle');
const asset = await fetch(base + bundle);
if (!asset.ok) fail(`app bundle ${asset.status}`);

const r = await fetch(base + '/api/plan', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ url: 'https://citable.flisk.si/' }) });
const j = await r.json().catch(() => ({}));
if (r.status !== 200 || !j.id) fail(`POST /api/plan ${r.status} ${JSON.stringify(j)}`);
const saved = await fetch(`${base}/api/plan/${j.id}`);
if (!saved.ok) fail(`GET /api/plan/${j.id} ${saved.status}`);
const plan = (await saved.json()).plan || {};
for (const k of ['product', 'buyers', 'places', 'emails', 'check']) if (!plan[k] || (Array.isArray(plan[k]) && !plan[k].length)) fail(`plan has no ${k}`);
const page = await (await fetch(`${base}/p/${j.id}`)).text();
if (!page.includes('window.__BOOT__=')) fail('plan page has no boot data');
if (!page.includes(j.id)) fail('plan page does not name the plan');
console.log('PASS', `${base}/p/${j.id}`, `${plan.emails.length} emails, ${plan.places.length} places`);
