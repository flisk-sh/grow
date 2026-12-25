// The menu of a chosen plan: its step is in the address, and the plans opened in this browser can be chosen again.
import {expect, test} from 'bun:test';
import {NEXT, forgetPlan, plansSeen, sawPlan, stepAt, stepHash} from '../web/src/plan-menu.js';

const store = (text) => { let kept = text ?? null; return {getItem: () => kept, setItem: (_, v) => { kept = v; }}; };
const A = 'aaaaaaaaaaaa', B = 'bbbbbbbbbbbb', DAY = 86400000, NOW = 100 * DAY;

test('a step and its address say the same', () => {
  for (const step of [NEXT, 0, 1, 2, 3, 4]) expect(stepAt(stepHash(step))).toBe(step);
  for (const other of ['', '#', '#step-0', '#step-6', '#step-12', '#other']) expect(stepAt(other)).toBe(NEXT);
});

test('a new plan goes first, one that is known keeps its place, and one that is gone is left out', () => {
  const s = store();
  sawPlan(s, A, 'a.com', NOW);
  expect(sawPlan(s, B, 'b.com', NOW + 1).map((x) => x.id)).toEqual([B, A]);
  expect(sawPlan(s, A, 'a.com', NOW + 2).map((x) => x.id)).toEqual([B, A]);
  expect(plansSeen(s, NOW + 31 * DAY)).toEqual([]);
  sawPlan(s, A, 'a.com'); sawPlan(s, B, 'b.com');
  expect(forgetPlan(s, B).map((x) => x.id)).toEqual([A]);
});

test('the guide, the example and broken or blocked storage add nothing', () => {
  for (const id of ['guide', 'example', '']) expect(sawPlan(store(), id, 'x', NOW)).toEqual([]);
  for (const s of [store('{'), store('{"id":1}'), store('[null,{"id":"../x","name":"x","at":1}]'), null]) expect(plansSeen(s, NOW)).toEqual([]);
  expect(sawPlan(null, A, 'a.com', NOW).map((x) => x.id)).toEqual([A]);
});
