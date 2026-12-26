import { beforeEach, describe, expect, test, vi } from 'vitest';

const calls: { msg: string; undo?: () => void }[] = [];
vi.mock('sonner', () => ({ toast: (msg: string, o?: { action?: { onClick(): void } }) => { calls.push({ msg, undo: o?.action?.onClick }); } }));

import * as A from '../src/lib/actions';
import { CATALOG } from '../src/lib/catalog';
import { Cal, fromISO, toISO } from '../src/lib/engine';
import { buildCSV, buildICS, buildJSON } from '../src/lib/exports';
import { alerts, items, monthRange, nextOf, statusOf, total, billed } from '../src/lib/select';
import { DEFAULTS, KEY, S, cleanData, cleanSub, demoSubs, setSettings, useStore } from '../src/lib/store';

const undo = () => calls.at(-1)!.undo!();
const T = fromISO('2026-12-26'), day = (n: number) => toISO(T + n);
const add = (o: Partial<ReturnType<typeof A.newDraft>> = {}) => { const e = A.saveDraft({ ...A.newDraft('spotify'), ...o }); expect(e).toBeNull(); return S().subs.at(-1)!; };
const get = (id: string) => S().subs.find(s => s.id === id)!;
beforeEach(() => { calls.length = 0; localStorage.clear(); const p = Cal.parts(T, 'j'); useStore.setState({ today: T, subs: [], set: { ...DEFAULTS, demo: false, onboarded: true, budget: 0 }, y: p.y, m: p.m, week: T, sheets: [] }); });

describe('adding and editing', () => {
  test('a name and an amount are required', () => {
    expect(A.saveDraft({ ...A.newDraft(null), fa: ' ', en: '' })?.field).toBe('name');
    expect(A.saveDraft({ ...A.newDraft(null), fa: 'باشگاه', en: '', amount: 0 })?.field).toBe('amount'); expect(S().subs).toHaveLength(0);
  });
  test('saved, stored on the device, and undone', () => {
    const s = add(); expect(JSON.parse(localStorage.getItem(KEY)!).subs[0].id).toBe(s.id); undo(); expect(S().subs).toHaveLength(0); expect(JSON.parse(localStorage.getItem(KEY)!).subs).toHaveLength(0);
  });
  test('a new price is logged and past months keep the old one', () => {
    const s = add({ amount: 10, cur: 'USD', anchor: day(-60), base: 'g' }); A.saveDraft({ ...A.editDraft(s.id), amount: 14 });
    expect(get(s.id).history).toHaveLength(1); expect(items(T - 62, T - 58, [get(s.id)])[0].amount).toBe(10); expect(items(T, T + 32, [get(s.id)])[0].amount).toBe(14);
  });
  test('moving the renewal day keeps the past on the calendar', () => {
    const s = add({ anchor: day(-90), base: 'g' }), before = items(T - 95, T - 1, [s]).length; A.saveDraft({ ...A.editDraft(s.id), anchor: day(9) });
    expect(nextOf(get(s.id))).toBe(T + 9); expect(items(T - 95, T - 1, [get(s.id)]).length).toBeGreaterThanOrEqual(before - 1);
  });
  test('a free trial costs nothing until it ends', () => {
    const s = add({ trial: true, trialEnd: day(5) }); expect(statusOf(s)).toBe('trial'); expect(items(T - 30, T + 4, [s])).toHaveLength(0); expect(nextOf(s)).toBe(T + 5);
    expect(alerts().some(a => a.id.startsWith('trial:'))).toBe(true);
  });
});

describe('one renewal', () => {
  test('pay, undo, and unpay', () => {
    const s = add({ anchor: day(0), auto: false }); A.pay(s.id, T); expect(items(T, T, S().subs)[0].st).toBe('done'); undo(); expect(items(T, T, S().subs)[0].st).toBe('due');
    A.pay(s.id, T); A.pay(s.id, T); expect(items(T, T, S().subs)[0].st).toBe('due');
  });
  test('what was paid stays at that day’s rate', () => {
    const s = add({ amount: 10, cur: 'USD', anchor: day(0) }); A.pay(s.id, T); setSettings({ usd: DEFAULTS.usd * 2 }); expect(items(T, T, [get(s.id)])[0].t).toBe(10 * DEFAULTS.usd);
  });
  test('a skipped renewal leaves the total', () => { const s = add({ anchor: day(0) }); A.skip(s.id, T); expect(total(billed(items(T, T)))).toBe(0); A.skip(s.id, T); expect(total(billed(items(T, T)))).toBeGreaterThan(0); });
  test('a manual one becomes late', () => { const s = add({ anchor: day(-2), auto: false, created: day(-40) } as never); expect(items(T - 3, T, [s])[0].st).toBe('late'); expect(alerts()[0].id).toMatch(/^late:/); });
});

test('pause, resume, cancel, delete', () => {
  const s = add({ anchor: day(3) }); A.pause(s.id); expect(statusOf(get(s.id))).toBe('paused'); expect(nextOf(get(s.id))).toBeNull();
  A.resume(s.id); expect(statusOf(get(s.id))).toBe('active'); A.cancel(s.id); expect(statusOf(get(s.id))).toBe('cancelled'); undo(); expect(statusOf(get(s.id))).toBe('active');
  A.remove(s.id); expect(S().subs).toHaveLength(0); undo(); expect(S().subs).toHaveLength(1);
});
test('the back button closes one thing at a time', () => {
  useStore.setState({ tab: 'ins', sheets: [{ name: 'alerts' }, { name: 'share' }] }); expect(A.goBack()).toBe(true); expect(S().sheets).toHaveLength(1); A.goBack(); expect(S().sheets).toHaveLength(0); expect(S().tab).toBe('ins'); A.goBack(); expect(S().tab).toBe('cal'); expect(A.goBack()).toBe(false);
});
test('months turn, and stop at the ends of the calendar', () => {
  const m = S().m; A.step(1); expect(S().m).toBe(m % 12 + 1); A.step(-1); expect(S().m).toBe(m); useStore.setState({ y: 1600, m: 12 }); A.step(1); expect([S().y, S().m]).toEqual([1600, 12]);
});
test('switching calendars stays on the month that holds today', () => { A.setCal('g'); expect([S().y, S().m]).toEqual([2026, 12]); A.setCal('j'); expect([S().y, S().m]).toEqual([1405, 10]); });

describe('files', () => {
  test('calendar file: CRLF, folded lines, one event for each renewal', () => {
    add({ fa: 'تست، با; نشانه', anchor: day(1), remind: [1, 3] }); const t = buildICS(), enc = new TextEncoder();
    expect(t.replace(/\r\n/g, '')).not.toMatch(/[\r\n]/); expect(t.split('\r\n').every(l => enc.encode(l).length <= 75)).toBe(true);
    expect(t.match(/BEGIN:VEVENT/g)!.length).toBe(t.match(/END:VEVENT/g)!.length); expect(t.match(/BEGIN:VEVENT/g)!.length).toBe(items(T, T + 366).length); expect(t.replace(/\r\n /g, '')).toContain('تست، با\\; نشانه');
  });
  test('spreadsheet cells can’t run as formulas', () => { add({ fa: '=1+1', notes: '@x "y"' }); expect(buildCSV()).toContain(`"'=1+1"`); expect(buildCSV()).toContain(`"'@x ""y"""`); });
  test('a backup comes back the same', async () => {
    useStore.setState({ subs: demoSubs(T) }); const f = new File([buildJSON()], 'b.json'), was = structuredClone(S().subs); A.wipe(); expect(S().subs).toHaveLength(0); await A.restore(f); expect(S().subs).toEqual(was);
    const n = S().subs.length; await A.restore(new File(['{"a":1}'], 'x.json')); await A.restore(new File(['nope'], 'x.json')); expect(S().subs).toHaveLength(n);
  });
  test('damaged data never reaches the page', () => {
    expect(cleanSub({ anchor: '2026-02-31' })).toBeNull();
    const d = cleanData({ subs: [{ anchor: '2026-01-01', amount: 'NaN', cycle: 'x', color: 'red;}', id: '"><script>', svc: 'constructor', cat: '__proto__', every: -4, pauses: 'x', paid: { bad: 1 } }, 7, null], set: { usd: -3, lang: 'zz', mode: 'x' } });
    expect(d.subs).toHaveLength(1); expect(d.subs[0]).toMatchObject({ amount: 0, cycle: 'm', color: '#5b6b73', svc: null, cat: 'other', pauses: [], paid: {} }); expect(d.subs[0].id).toMatch(/^[\w-]+$/); expect(d.set).toMatchObject({ usd: DEFAULTS.usd, lang: 'fa', mode: 'month' });
  });
});
test('clearing the samples keeps what the person added', () => { useStore.setState({ subs: demoSubs(T) }); const s = add({ id: '' }); A.clearDemo(); expect(S().subs.map(x => x.id)).toEqual([s.id]); });
test('the catalog is complete', () => {
  expect(new Set(CATALOG.map(c => c.id)).size).toBe(CATALOG.length); expect(CATALOG.length).toBeGreaterThanOrEqual(60);
  for (const c of CATALOG) { expect(c.fa && c.en, c.id).toBeTruthy(); expect(c.plans.length, c.id).toBeGreaterThan(0); for (const p of c.plans) expect(p.price > 0 || c.plans.length === 1, c.id).toBe(true); }   // free services have one plan with no price, and the form asks for the amount
});
test('the sample month looks right on any day of the year', () => { for (let d = T; d < T + 366; d += 7) { useStore.setState({ today: d, subs: demoSubs(d) }); const p = Cal.parts(d, 'j'); expect(billed(items(...monthRange(p.y, p.m))).length).toBeGreaterThan(12); } });
