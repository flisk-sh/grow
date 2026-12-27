// src/openapi.json says what the API answers.
import { expect, test } from 'bun:test';
import { handle } from '../src/index.js';
import { doc, expectDescribed, undescribed } from './described.js';
import { makeApp } from './fixtures.js';

test('every address is described, or belongs to our own pages', () => {
  const own = ['/api/clicks', '/api/feedback', '/api/me', '/api/sites', '/api/leads', '/api/listings', '/api/submit', '/api/plan/example'];
  expect(undescribed(['src/index.js', 'src/cabinet.js', 'src/clicks.js', 'src/feedback.js'], own)).toEqual([]);
});

test('it is served, and llms.txt links it', async () => {
  const { get } = makeApp();
  expect(await (await get('/openapi.json')).json()).toEqual(doc);
  expect(await (await get('/llms.txt')).text()).toContain('https://grow.flisk.si/openapi.json');
});

test('the answers fit their descriptions', async () => {
  const { env, deps, get, post } = makeApp({ PLANS_PER_VISITOR: '1', REWRITES_PER_VISITOR: '1' });
  await expectDescribed(await get('/api/plan/example'), '/api/plan/{id}', 200);
  await expectDescribed(await get('/api/plan/000000000000'), '/api/plan/{id}', 404);
  const made = await expectDescribed(await post('https://thing.test/'), '/api/plan', 200, 'post');
  await expectDescribed(await get(`/api/plan/${made.id}`), '/api/plan/{id}', 200);
  await expectDescribed(await post('no link'), '/api/plan', 400, 'post');
  await expectDescribed(await post('https://www.linkedin.com/in/ada'), '/api/plan', 422, 'post');
  const refused = await post('https://other.test/');
  expect(Number(refused.headers.get('retry-after'))).toBeGreaterThan(0);
  await expectDescribed(refused, '/api/plan', 429, 'post');

  const rewrite = (body, d = deps) => handle(new Request('https://grow.flisk.si/api/rewrite', { method: 'POST', body: JSON.stringify(body) }), env, d);
  const item = { choices: [{ message: { content: JSON.stringify({ item: { to: 'Agency', subject: 'New', body: 'Hi,\nshort.\n[your name]' } }) } }] };
  const model = { ...deps, fetch: async () => Response.json(item) };
  await expectDescribed(await rewrite({ id: made.id, kind: 'email', index: 0 }, model), '/api/rewrite', 200, 'post');
  await expectDescribed(await rewrite({}), '/api/rewrite', 400, 'post');
  const again = await rewrite({ id: made.id, kind: 'email', index: 0 }, model);
  expect(Number(again.headers.get('retry-after'))).toBeGreaterThan(0);
  await expectDescribed(again, '/api/rewrite', 429, 'post');
});

test('a plan for followers fits its description', async () => {
  const { post } = makeApp();
  await expectDescribed(await post('https://x.com/ada'), '/api/plan', 200, 'post');
});
