// Live journey check: bun scripts/e2e-live.mjs [base]. Reuses a plan made today, so it costs no model call.
// The plan page is an app: its HTML is a small shell and the plan is read from /api/plan/<id>, so this checks
// the three things a visitor needs — the shell and its bundle load, the API answers, and the plan has its parts.
// The target is picked from a fixed list, never built from the argument, so a typo or a hostile argument cannot
// aim this script (and the plan it creates) at another host.
const TARGETS = { 'https://grow.flisk.si': 'https://grow.flisk.si', 'http://localhost:8787': 'http://localhost:8787', 'http://127.0.0.1:8787': 'http://127.0.0.1:8787' };
const asked = (process.argv[2] || 'https://grow.flisk.si').replace(/\/+$/, '');
const base = Object.hasOwn(TARGETS, asked) ? TARGETS[asked] : null;
// One line, printable characters only: nothing from the network or the command line can forge a log line.
const clean = (v) => String(v).replace(/[^\x20-\x7e]+/g, ' ').slice(0, 300);
const fail = (m) => { console.error('FAIL', clean(m)); process.exit(1); };
if (!base) fail(`unknown target, use one of: ${Object.keys(TARGETS).join(', ')}`);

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
// The id comes from the response: only the shape the Worker makes goes into a URL.
const id = /^[0-9a-f]{12}$/.exec(String(j.id))?.[0];
if (!id) fail(`plan id has an unexpected shape: ${j.id}`);
const saved = await fetch(`${base}/api/plan/${id}`);
if (!saved.ok) fail(`GET /api/plan/${id} ${saved.status}`);
const plan = (await saved.json()).plan || {};
for (const k of ['product', 'buyers', 'places', 'emails', 'check']) if (!plan[k] || (Array.isArray(plan[k]) && !plan[k].length)) fail(`plan has no ${k}`);
const page = await (await fetch(`${base}/p/${id}`)).text();
if (!page.includes('window.__BOOT__=')) fail('plan page has no boot data');
if (!page.includes(id)) fail('plan page does not name the plan');
console.log('PASS', clean(`${base}/p/${id}`), clean(`${plan.emails.length} emails, ${plan.places.length} places`));
