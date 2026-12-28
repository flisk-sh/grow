// The menu is about one chosen plan, as in every Flisk portal (flisk-sh/portal-template, ADR 0005). The step is in the address after
// the # sign, so Back, a reload and a shared link keep it.
export const NEXT = -1;
export const stepAt = (hash) => { const m = /^#step-([1-5])$/.exec(hash); return m ? +m[1] - 1 : NEXT; };
export const stepHash = (step) => (step === NEXT ? '#next' : '#step-' + (step + 1));

const KEY = 'grow:plans';
const DAYS_30 = 30 * 86400000;
const isPlan = (x) => x && /^[0-9a-f]{12}$/.test(x.id) && typeof x.name === 'string' && x.at > 0;

/** The plans opened in this browser, newest first. Grow keeps a plan for 30 days, so an older one is left out. */
export function plansSeen(store, now = Date.now()) {
  try { const all = JSON.parse(store.getItem(KEY) || '[]'); return Array.isArray(all) ? all.filter((x) => isPlan(x) && now - x.at < DAYS_30).slice(0, 10) : []; } catch { return []; }
}
const write = (store, all) => { try { store.setItem(KEY, JSON.stringify(all)); } catch { /* storage blocked */ } return all; };

/** Remembers a plan and gives the new list. A plan that is in the list keeps its place, so the menu does not jump. */
export function sawPlan(store, id, name, now = Date.now()) {
  const all = plansSeen(store, now);
  if (!isPlan({ id, name, at: now }) || all.some((x) => x.id === id)) return all;
  return write(store, [{ id, name, at: now }, ...all].slice(0, 10));
}
/**
 * What each of the five steps would answer, in the order of STEPS: what is left to fix on the page, then how much of each list is ticked off.
 * `done` holds the ids of the ticks: mail0, post1, list2, place3. A step without a list says nothing.
 */
export function stepSignals(plan, done) {
  const left = plan.check?.fixes ? plan.check.fixes.filter((f) => f.status !== 'pass').length : undefined;
  const ticks = (id, list) => {
    const all = list?.length ?? 0, n = Array.from({ length: all }, (_, i) => done.has(id + i)).filter(Boolean).length;
    return all ? { text: `${n}/${all}`, tone: n === all ? 'good' : 'quiet' } : undefined;
  };
  return [left === undefined ? undefined : left ? { text: `${left} to fix`, tone: 'warn' } : { text: 'Ready', tone: 'good' },
    ticks('place', plan.places), ticks('mail', plan.emails), ticks('post', plan.posts), ticks('list', plan.listings)];
}
export const forgetPlan = (store, id) => write(store, plansSeen(store).filter((x) => x.id !== id));
