import { describe, expect, test } from 'vitest';
import { Cal, d2g, d2j, dow, fromISO, g2d, isISO, j2d, jLeap, occurrences, perMonth, priceAt, toISO } from '../src/lib/engine';
import type { Sub } from '../src/lib/types';

const sub = (o: Partial<Sub>) => ({ anchor: '2026-01-31', cycle: 'm', every: 30, base: 'g', pauses: [], history: [], amount: 1, cur: 'USD', cancelledAt: null, trialEnd: null, ...o }) as unknown as Sub;
const iso = (s: Sub, a: string, b: string) => occurrences(s, fromISO(a), fromISO(b)).map(toISO);

test('every day of 1300 to 1499 matches the platform’s own Persian calendar', () => {
  const f = new Intl.DateTimeFormat('en-u-ca-persian-nu-latn', { year: 'numeric', month: 'numeric', day: 'numeric', timeZone: 'UTC' });
  let wrong = 0, n = 0;
  for (let d = j2d(1300, 1, 1); d < j2d(1500, 1, 1); d++, n++) {
    const g = d2g(d), at = new Date(Date.UTC(g.y, g.m - 1, g.d)), p = Object.fromEntries(f.formatToParts(at).map(x => [x.type, x.value])), j = d2j(d);
    if (+p.year !== j.y || +p.month !== j.m || +p.day !== j.d || (at.getUTCDay() + 6) % 7 !== dow(d) || j2d(j.y, j.m, j.d) !== d || g2d(g.y, g.m, g.d) !== d) wrong++;
  }
  expect(n).toBe(73049); expect(wrong).toBe(0);
});
test('leap years and month lengths', () => {
  expect([1399, 1403, 1408, 1404, 1405].map(jLeap)).toEqual([true, true, true, false, false]);
  expect([Cal.len('j', 1403, 12), Cal.len('j', 1405, 12), Cal.len('g', 2028, 2), Cal.len('g', 2100, 2)]).toEqual([30, 29, 29, 28]);
  expect(toISO(j2d(1405, 10, 5))).toBe('2026-12-26'); expect(dow(j2d(1405, 10, 5))).toBe(5);
});
test('only real dates are accepted', () => { expect(['2026-02-28', '2026-02-30', '2026-13-01', '26-1-1', null].map(isISO)).toEqual([true, false, false, false, false]); });

describe('renewals', () => {
  test('the 31st falls back in short months and returns', () => {
    expect(iso(sub({}), '2026-01-01', '2026-04-30')).toEqual(['2026-01-31', '2026-02-28', '2026-03-31', '2026-04-30']);
    expect(occurrences(sub({ base: 'j', anchor: toISO(j2d(1405, 6, 31)) }), j2d(1405, 6, 1), j2d(1406, 1, 31)).map(d => { const p = d2j(d); return p.m + '/' + p.d; })).toEqual(['6/31', '7/30', '8/30', '9/30', '10/30', '11/30', '12/29', '1/31']);
  });
  test('across a new year', () => expect(iso(sub({}), '2026-12-01', '2027-02-28')).toEqual(['2026-12-31', '2027-01-31', '2027-02-28']));
  test('pause, cancel and free trial leave the right gaps', () => {
    expect(iso(sub({ pauses: [{ from: '2026-02-10', to: '2026-04-01' }] }), '2026-01-01', '2026-04-30')).toEqual(['2026-01-31', '2026-04-30']);
    expect(iso(sub({ cancelledAt: '2026-03-01' }), '2026-01-01', '2026-12-30')).toEqual(['2026-01-31', '2026-02-28']);
    expect(iso(sub({ trialEnd: '2026-03-15' }), '2026-01-01', '2026-04-30')).toEqual(['2026-03-31', '2026-04-30']);
  });
  test('weekly, every N days, quarterly, yearly', () => {
    expect(iso(sub({ cycle: 'w' }), '2026-02-01', '2026-02-20')).toEqual(['2026-02-07', '2026-02-14']);
    expect(iso(sub({ cycle: 'c', every: 10 }), '2026-02-01', '2026-02-28')).toEqual(['2026-02-10', '2026-02-20']);
    expect(iso(sub({ cycle: 'q' }), '2026-01-01', '2027-01-31')).toEqual(['2026-01-31', '2026-04-30', '2026-07-31', '2026-10-31', '2027-01-31']);
    expect(iso(sub({ cycle: 'y', anchor: '2024-02-29' }), '2024-01-01', '2028-12-31')).toEqual(['2024-02-29', '2025-02-28', '2026-02-28', '2027-02-28', '2028-02-29']);
  });
});
test('price on a past day, and monthly averages', () => {
  const s = sub({ amount: 20, history: [{ date: '2026-05-01', old: 15, new: 18, cur: 'USD', oldCur: 'USD' }, { date: '2026-08-01', old: 18, new: 20, cur: 'USD', oldCur: 'USD' }] });
  expect(['2026-04-30', '2026-06-01', '2026-08-01'].map(d => priceAt(s, fromISO(d)).amount)).toEqual([15, 18, 20]);
  expect(perMonth({ cycle: 'y', every: 30 }) * 12).toBeCloseTo(1); expect(perMonth({ cycle: 'w', every: 30 })).toBeCloseTo(4.348, 2);
});
