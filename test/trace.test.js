// A problem of Grow reaches Flisk Traces, also one of a page in the visitor's browser (flisk-sh/gel ADR 0098). src/trace.js is GEL's shared
// reporter and is tested there; this holds how Grow uses it.
import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import worker from '../src/index.js';

test('the pages load the reporter, and a report becomes one row without the words of the message', async () => {
  for (const page of ['page', 'next', 'cabinet']) expect(readFileSync(new URL(`../src/${page}.js`, import.meta.url), 'utf8')).toContain('<script src="/api/trace.js"></script>');
  const rows = [], work = [];
  const env = { TRACES: { report: async (row) => (rows.push(row), { ok: true }) } };
  const ctx = { waitUntil: (p) => work.push(p) };
  const script = await worker.fetch(new Request('https://grow.flisk.si/api/trace.js'), env, ctx);
  expect(await script.text()).toContain("sendBeacon('/api/trace'");
  expect(script.headers.get('strict-transport-security')).toBeTruthy();
  const body = JSON.stringify({ name: 'TypeError', message: 'privateDraft42 is not a function', file: 'https://grow.flisk.si/app.js', line: 1, col: 2, page: '/' });
  const res = await worker.fetch(new Request('https://grow.flisk.si/api/trace', { method: 'POST', headers: { origin: 'https://grow.flisk.si', 'content-length': String(body.length) }, body }), env, ctx);
  await Promise.all(work);
  expect(res.status).toBe(204);
  expect(rows.map((r) => r.why)).toEqual(['browser: TypeError: is not a function']);
});
