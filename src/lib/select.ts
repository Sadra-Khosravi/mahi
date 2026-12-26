/* Everything the screens ask about the data. Nothing here changes it. */
import { Cal, fromISO, occurrences, priceAt, toISO } from './engine';
import { L, N, mine, money, monthlyOf, myPrice, payOf, rel, tmoney, toman } from './format';
import { S } from './store';
import type { DueState, Item, Status, Sub } from './types';

export const isPaused = (s: Sub) => s.pauses.some(p => !p.to);
export const statusOf = (s: Sub): Status => s.cancelledAt && fromISO(s.cancelledAt) <= S().today ? 'cancelled' : isPaused(s) ? 'paused' : s.trialEnd && fromISO(s.trialEnd) >= S().today ? 'trial' : 'active';
export const isLive = (s: Sub) => ['active', 'trial'].includes(statusOf(s));
export const live = () => S().subs.filter(isLive);
export const byId = (id: string) => S().subs.find(s => s.id === id);
export const inScope = (s: Sub) => S().set.scope === 'all' || s.cat !== 'home';

export function stateOn(s: Sub, d: number): DueState {
  const k = toISO(d), today = S().today;
  if (s.skipped.includes(k)) return 'skip';
  if (k in s.paid) return s.paid[k] ? 'done' : d < today ? 'late' : d === today ? 'due' : 'soon';
  if (d < today) return s.auto || d < fromISO(s.created) ? 'done' : 'late';
  return d === today ? 'due' : 'soon';
}
export function item(s: Sub, d: number): Item {
  const rec = s.paid[toISO(d)], v = priceAt(s, d), cur = rec ? rec.c : v.cur, amount = rec ? rec.a : mine(v.amount, v.cur, s.share);
  return { s, d, st: stateOn(s, d), amount, cur, t: rec ? rec.t : toman(amount, cur) };
}
export function items(from: number, to: number, subs: Sub[] = S().subs): Item[] {
  const out: Item[] = []; for (const s of subs) for (const d of occurrences(s, from, to)) out.push(item(s, d));
  return out.sort((a, b) => a.d - b.d || b.t - a.t);
}
export const sum = <T,>(l: T[], f: (x: T) => number) => l.reduce((n, x) => n + f(x), 0);
export const total = (l: Item[]) => sum(l, x => x.t);
export const billed = (l: Item[]) => l.filter(x => x.st !== 'skip');
export const settled = (i: Item) => i.st === 'done' || i.st === 'skip';
export const byDay = (l: Item[]) => { const m = new Map<number, Item[]>(); for (const i of l) { const x = m.get(i.d); x ? x.push(i) : m.set(i.d, [i]); } return m; };

export const nextOf = (s: Sub) => { for (const d of occurrences(s, S().today, S().today + 800)) { const st = stateOn(s, d); if (st === 'due' || st === 'soon') return d; } return null; };
/** The renewal that needs attention: an overdue one first, otherwise the next. */
export const currentOf = (s: Sub) => { const late = items(S().today - 45, S().today, [s]).find(i => i.st === 'late'); if (late) return late; const n = nextOf(s); return n == null ? null : item(s, n); };

export const matches = (s: Sub) => { const f = S().f; return (!f.cat || s.cat === f.cat) && (!f.cur || s.cur === f.cur) && (!f.pay || payOf(s) === f.pay) && (!f.status || statusOf(s) === f.status); };
export const filterOn = () => Object.values(S().f).some(Boolean);
/* With the "paused" filter on, paused renewals come back so they can still be found on the calendar. */
export const shown = () => S().subs.filter(matches).map(s => S().f.status === 'paused' ? { ...s, pauses: s.pauses.filter(p => p.to) } : s);

const idleDays = (s: Sub) => S().today - fromISO(s.lastUsed || s.created);
export { idleDays };
export const isZombie = (s: Sub) => isLive(s) && !['home', 'net'].includes(s.cat) && idleDays(s) >= 60;
export const similar = (d: Pick<Sub, 'id' | 'svc' | 'fa' | 'en'>) => S().subs.filter(s => s.id !== d.id && statusOf(s) !== 'cancelled' && ((d.svc && s.svc === d.svc) || (d.fa.trim() && s.fa.trim().toLowerCase() === d.fa.trim().toLowerCase()) || (d.en.trim() && s.en.trim().toLowerCase() === d.en.trim().toLowerCase())));

export const monthRange = (y = S().y, m = S().m) => Cal.range(S().set.cal, y, m);
/** What the paper on the first page shows: a month, or a whole year. */
export const yearRange = (y = S().y): [number, number] => [Cal.jdn(S().set.cal, y, 1, 1), monthRange(y, 12)[1]];
export const nowParts = () => Cal.parts(S().today, S().set.cal);
export const thisMonth = () => { const p = nowParts(); return monthRange(p.y, p.m); };
export const isThisMonth = () => { const p = nowParts(); return p.y === S().y && p.m === S().m; };
export const monthTotal = (scoped: boolean) => total(billed(items(...thisMonth(), scoped ? S().subs.filter(inScope) : S().subs)));

export function heroData() {
  const year = S().set.mode === 'year', span = year ? yearRange() : monthRange(), all = billed(items(...span)), paid = total(all.filter(i => i.st === 'done')), tot = total(all);
  return { total: tot, paid, left: tot - paid, year, now: year ? S().y === nowParts().y : isThisMonth(), past: span[1] < S().today };
}
export function last12() {
  const p = nowParts(), subs = S().subs.filter(inScope);
  return Array.from({ length: 12 }, (_, k) => { const t = Cal.add(p.y, p.m, k - 11); return { ...t, v: total(billed(items(...monthRange(t.y, t.m), subs))), now: k === 11 }; });
}

/** One month told in a few numbers. */
export function review(y: number, m: number) {
  const c = S().set.cal, l = billed(items(...Cal.range(c, y, m))), sum = total(l), p = Cal.add(y, m, -1), before = total(billed(items(...Cal.range(c, p.y, p.m)))), days = [...byDay(l)], cats = new Map<string, number>();
  for (const i of l) cats.set(i.s.cat, (cats.get(i.s.cat) ?? 0) + i.t);
  const by = [...l].sort((a, b) => b.t - a.t);
  return { list: l, sum, before, prev: p, top: by.find(i => i.s.cat !== 'home') ?? by[0], cats: [...cats].sort((a, b) => b[1] - a[1]).slice(0, 5) as [Sub['cat'], number][], busy: days.sort((a, b) => b[1].length - a[1].length || total(b[1]) - total(a[1]))[0] };
}

export interface Alert { id: string; p: number; s?: Sub; d: number; tone?: 'bad' | 'warn'; push?: boolean; title: string; text: string }
/* Alerts are worked out from the data every time; only the ids already seen are stored. */
export function alerts(): Alert[] {
  const out: Alert[] = [], TODAY = S().today;
  for (const s of S().subs) {
    const st = statusOf(s); if (st === 'cancelled' || st === 'paused') continue;
    for (const i of items(TODAY - 45, TODAY + 7, [s])) {
      const k = s.id + ':' + toISO(i.d), trialDay = !!s.trialEnd && i.d === fromISO(s.trialEnd);
      if (i.st === 'late') out.push({ id: 'late:' + k, p: 0, s, tone: 'bad', d: i.d, title: L(`${s.fa} عقب افتاده`, `${s.en} is overdue`), text: L(`موعدش ${rel(i.d)} بود، ${money(i.amount, i.cur)}`, `It was due ${rel(i.d)}, ${money(i.amount, i.cur)}`) });
      else if (trialDay && !settled(i)) continue;
      else if (i.st === 'due') out.push({ id: 'due:' + k, p: 1, s, d: i.d, push: true, title: L(`امروز نوبت ${s.fa} است`, `${s.en} renews today`), text: money(i.amount, i.cur) });
      else if (i.st === 'soon' && s.remind.length && i.d - TODAY <= Math.max(...s.remind)) out.push({ id: 'soon:' + k + ':' + Math.min(...s.remind.filter(r => r >= i.d - TODAY)), p: 2, s, d: i.d, push: true, title: L(`${s.fa}، ${rel(i.d)}`, `${s.en} renews ${rel(i.d)}`), text: money(i.amount, i.cur) + (payOf(s) ? L('، از ', ', from ') + payOf(s) : '') });
    }
    if (s.trialEnd) { const d = fromISO(s.trialEnd); if (d >= TODAY && d - TODAY <= 7) out.push({ id: 'trial:' + s.id + s.trialEnd, p: 1, s, d, tone: 'warn', push: true, title: L(`دورهٔ رایگان ${s.fa} ${rel(d)} تمام می‌شود`, `${s.en} trial ends ${rel(d)}`), text: L(`بعدش ${money(myPrice(s), s.cur)} کم می‌شود. نمی‌خواهی؟ الان لغوش کن.`, `Then it costs ${money(myPrice(s), s.cur)}. Cancel now if you don’t want it.`) }); }
    const h = [...s.history].sort((a, b) => a.date < b.date ? 1 : -1)[0];
    if (h && TODAY - fromISO(h.date) <= 45 && TODAY >= fromISO(h.date) && toman(h.new, h.cur) > toman(h.old, h.oldCur)) out.push({ id: 'price:' + s.id + h.date, p: 3, s, d: fromISO(h.date), tone: 'warn', title: L(`${s.fa} گران شد`, `${s.en} went up`), text: L(`از ${money(h.old, h.oldCur)} به ${money(h.new, h.cur)}`, `From ${money(h.old, h.oldCur)} to ${money(h.new, h.cur)}`) });
    if (isZombie(s)) out.push({ id: 'zombie:' + s.id + (s.lastUsed || ''), p: 4, s, d: TODAY, title: L(`هنوز ${s.fa} را لازم داری؟`, `Still need ${s.en}?`), text: L(`${N(idleDays(s))} روز است سراغش نرفته‌ای. لغو یعنی سالی ${tmoney(monthlyOf(s) * 12)} کمتر.`, `Unused for ${idleDays(s)} days. Cancelling saves ${tmoney(monthlyOf(s) * 12)} a year.`) });
  }
  const tot = monthTotal(true), p = nowParts(), B = S().set.budget;
  if (B && tot > B) out.push({ id: `budget:${p.y}-${p.m}:${B}`, p: 1, tone: 'bad', d: TODAY, title: L('از بودجهٔ این ماه رد شدی', 'You’re over this month’s budget'), text: L(`${tmoney(tot - B)} بیشتر از سقفی که گذاشتی`, `${tmoney(tot - B)} above your limit`) });
  return out.sort((a, b) => a.p - b.p || a.d - b.d);
}
export const unseen = () => alerts().filter(a => !S().set.seen.includes(a.id)).length;
