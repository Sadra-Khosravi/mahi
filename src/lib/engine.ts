/* Calendar engine.
   Every date is a Julian Day Number (an integer), so there are no time zones in the maths.
   Jalali conversion follows the jalaali algorithm (Borkowski), valid for years −61…3177. */
import type { Base, Cur, Cycle, Sub } from './types';

export interface Parts { y: number; m: number; d: number }

const div = (a: number, b: number) => ~~(a / b), mod = (a: number, b: number) => a - ~~(a / b) * b;
const BREAKS = [-61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192, 2262, 2324, 2394, 2456, 3178];
function jalCal(jy: number) {
  const gy = jy + 621; let leapJ = -14, jp = BREAKS[0], jump = 0;
  if (jy < jp || jy >= BREAKS[BREAKS.length - 1]) throw new RangeError('Jalali year ' + jy);
  for (let i = 1; i < BREAKS.length; i++) {
    const jm = BREAKS[i]; jump = jm - jp;
    if (jy < jm) break;
    leapJ += div(jump, 33) * 8 + div(mod(jump, 33), 4); jp = jm;
  }
  let n = jy - jp;
  leapJ += div(n, 33) * 8 + div(mod(n, 33) + 3, 4);
  if (mod(jump, 33) === 4 && jump - n === 4) leapJ++;
  const leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150;
  const march = 20 + leapJ - leapG;
  if (jump - n < 6) n = n - jump + div(jump + 4, 33) * 33;
  let leap = mod(mod(n + 1, 33) - 1, 4); if (leap === -1) leap = 4;
  return { leap, gy, march };
}
export function g2d(gy: number, gm: number, gd: number) {
  let d = div((gy + div(gm - 8, 6) + 100100) * 1461, 4) + div(153 * mod(gm + 9, 12) + 2, 5) + gd - 34840408;
  return d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752;
}
export function d2g(jdn: number): Parts {
  let j = 4 * jdn + 139361631; j += div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
  const i = div(mod(j, 1461), 4) * 5 + 308, gm = mod(div(i, 153), 12) + 1;
  return { y: div(j, 1461) - 100100 + div(8 - gm, 6), m: gm, d: div(mod(i, 153), 5) + 1 };
}
export function j2d(jy: number, jm: number, jd: number) { const r = jalCal(jy); return g2d(r.gy, 3, r.march) + (jm - 1) * 31 - div(jm, 7) * (jm - 7) + jd - 1; }
export function d2j(jdn: number): Parts {
  const gy = d2g(jdn).y; let jy = gy - 621; const r = jalCal(jy); let k = jdn - g2d(gy, 3, r.march);
  if (k >= 0) { if (k <= 185) return { y: jy, m: 1 + div(k, 31), d: mod(k, 31) + 1 }; k -= 186; }
  else { jy--; k += 179; if (r.leap === 1) k++; }
  return { y: jy, m: 7 + div(k, 30), d: mod(k, 30) + 1 };
}
export const jLeap = (jy: number) => jalCal(jy).leap === 0;
/* One interface for both calendars: c is 'j' or 'g'. */
export const Cal = {
  parts: (jdn: number, c: Base): Parts => c === 'j' ? d2j(jdn) : d2g(jdn),
  jdn: (c: Base, y: number, m: number, d: number) => c === 'j' ? j2d(y, m, d) : g2d(y, m, d),
  len: (c: Base, y: number, m: number): number => c === 'j' ? (m <= 6 ? 31 : m <= 11 ? 30 : jLeap(y) ? 30 : 29) : [31, (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0 ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1],
  add: (y: number, m: number, n: number) => { const t = y * 12 + m - 1 + n; return { y: Math.floor(t / 12), m: ((t % 12) + 12) % 12 + 1 }; },
  range: (c: Base, y: number, m: number): [number, number] => { const a = Cal.jdn(c, y, m, 1); return [a, a + Cal.len(c, y, m) - 1]; }
};
export const dow = (jdn: number) => jdn % 7;                       // 0 Monday … 5 Saturday, 6 Sunday
export const pad = (n: number) => String(n).padStart(2, '0');
export const toISO = (jdn: number) => { const g = d2g(jdn); return g.y + '-' + pad(g.m) + '-' + pad(g.d); };
export const fromISO = (s: string) => { const [y = 0, m = 0, d = 0] = s.split('-').map(Number); return g2d(y, m, d); };
export const isISO = (s: unknown): s is string => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && toISO(fromISO(s)) === s;
export const todayJDN = () => { const n = new Date(); return g2d(n.getFullYear(), n.getMonth() + 1, n.getDate()); };

/* Renewal dates of a subscription between two days, both included.
   Month-based cycles are always counted from the anchor, so "the 31st" falls back to the
   last day of a short month and returns to the 31st afterwards. */
export const STEP: Record<string, number> = { m: 1, q: 3, h: 6, y: 12 };
type Repeats = Pick<Sub, 'anchor' | 'cycle' | 'every' | 'base' | 'cancelledAt' | 'trialEnd' | 'pauses'>;
export function occurrences(s: Repeats, from: number, to: number): number[] {
  const out: number[] = [], anchor = fromISO(s.anchor);
  const stop = s.cancelledAt ? Math.min(to, fromISO(s.cancelledAt) - 1) : to;
  const trial = s.trialEnd ? fromISO(s.trialEnd) : 0;
  const push = (d: number) => {
    if (d < from || d > stop || d < trial) return;
    if (s.pauses.some(p => d >= fromISO(p.from) && (!p.to || d < fromISO(p.to)))) return;
    out.push(d);
  };
  if (s.cycle === 'w' || s.cycle === 'c') {
    const step = s.cycle === 'w' ? 7 : Math.max(1, s.every || 30);
    for (let d = anchor + Math.max(0, Math.ceil((from - anchor) / step)) * step; d <= stop; d += step) push(d);
    return out;
  }
  const step = STEP[s.cycle], a = Cal.parts(anchor, s.base), f = Cal.parts(Math.max(from, anchor), s.base);
  let k = Math.max(0, Math.floor(((f.y - a.y) * 12 + f.m - a.m) / step) - 1);
  for (; ; k++) {
    const t = Cal.add(a.y, a.m, k * step), d = Cal.jdn(s.base, t.y, t.m, Math.min(a.d, Cal.len(s.base, t.y, t.m)));
    if (d > stop) break;
    push(d);
  }
  return out;
}
/* Average number of renewals in one month. */
export const perMonth = (s: { cycle: Cycle; every: number }): number => ({ w: 365.2425 / 7 / 12, m: 1, q: 1 / 3, h: 1 / 6, y: 1 / 12 } as Record<string, number>)[s.cycle] ?? 30.436875 / Math.max(1, s.every || 30);
/* What it cost on a given day, read back through the price log. */
export function priceAt(s: Pick<Sub, 'amount' | 'cur' | 'history'>, jdn: number): { amount: number; cur: Cur } {
  let v = { amount: s.amount, cur: s.cur };
  for (const h of [...s.history].sort((a, b) => a.date < b.date ? 1 : -1)) if (fromISO(h.date) > jdn) v = { amount: h.old, cur: h.oldCur || s.cur };
  return v;
}
