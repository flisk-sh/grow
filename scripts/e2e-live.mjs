// Live journey check: bun scripts/e2e-live.mjs [base]. Reuses a plan made today, so it costs no model call.
// The plan page is an app: its HTML is a small shell and the plan is read from /api/plan/<id>, so this checks
// the three things a visitor needs — the shell and its bundle load, the API answers, and the plan has its parts.
// The target is picked from a fixed list, never built from the argument, so a typo or a hostile argument cannot
// aim this script (and the plan it creates) at another host.
// The target is chosen by a switch that returns literals, so nothing from the command line reaches a request.
const targetFor = (name) => {
  switch (name) {
    case 'https://grow.flisk.si': return 'https://grow.flisk.si';
    case 'http://localhost:8787': return 'http://localhost:8787';
    case 'http://127.0.0.1:8787': return 'http://127.0.0.1:8787';
    default: return null;
  }
};
// Trailing slashes dropped with a loop: the regex `/\/+$/` backtracks super-linearly.
const trimSlashes = (s) => { let end = s.length; while (end > 0 && s[end - 1] === '/') end--; return s.slice(0, end); };
const base = targetFor(trimSlashes(process.argv[2] || 'https://grow.flisk.si'));
// One line only: control characters and line breaks in anything logged are replaced.
const clean = (v) => String(v).replace(/[\u0000-\u001f\u007f]/g, ' ').slice(0, 300);
const fail = (m) => { console.error('FAIL', clean(m)); process.exit(1); };
if (!base) fail('unknown target, use https://grow.flisk.si, http://localhost:8787 or http://127.0.0.1:8787');

const home = await fetch(new URL('/', base));
const homeHtml = await home.text();
if (home.status !== 200) fail(`home page ${home.status}`);
const bundle = /<script[^>]+src="(\/_app\/app\.[0-9a-f]+\.js)"/.exec(homeHtml)?.[1];
if (!bundle) fail('home page does not load the app bundle');
// Rebuilt from a fixed alphabet like the plan id below, so no page text is ever copied into a request URL.
const PATH_CHARS = '/_app.0123456789abcdefjs';
const bundlePath = Array.from(bundle, (c) => PATH_CHARS.charAt(PATH_CHARS.indexOf(c))).join('');
const asset = await fetch(new URL(bundlePath, base));
if (!asset.ok) fail(`app bundle ${asset.status}`);

const r = await fetch(new URL('/api/plan', base), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ url: 'https://citable.flisk.si/' }) });
const j = await r.json().catch(() => ({}));
if (r.status !== 200 || !j.id) fail(`POST /api/plan ${r.status}`);
// The id comes from the response: only the shape the Worker makes goes into a URL.
if (!/^[0-9a-f]{12}$/.test(String(j.id))) fail('plan id has an unexpected shape');
// Rebuilt from a fixed alphabet, one literal character at a time, so no response text is ever copied into a URL.
const HEX = '0123456789abcdef';
const id = Array.from(String(j.id), (c) => HEX.charAt(HEX.indexOf(c))).join('');
const saved = await fetch(new URL(`/api/plan/${id}`, base));
if (!saved.ok) fail(`GET plan ${saved.status}`);
const plan = (await saved.json()).plan || {};
for (const k of ['product', 'buyers', 'places', 'emails', 'check']) if (!plan[k] || (Array.isArray(plan[k]) && !plan[k].length)) fail(`plan has no ${k}`);
const page = await (await fetch(new URL(`/p/${id}`, base))).text();
if (!page.includes('window.__BOOT__=')) fail('plan page has no boot data');
if (!page.includes(id)) fail('plan page does not name the plan');
console.log('PASS', clean(`${base}/p/${id}`), clean(`${plan.emails.length} emails, ${plan.places.length} places`));
