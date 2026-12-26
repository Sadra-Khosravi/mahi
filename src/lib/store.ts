/* The one place that holds data. Everything lives in localStorage on this device; there is no server. */
import { create } from 'zustand';
import { CATS, CAT_BY_ID } from './catalog';
import { Cal, d2j, isISO, occurrences, toISO, todayJDN } from './engine';
import type { CatKey, Cur, Data, Settings, Status, Sub } from './types';

export const KEY = 'mahi.v1';
/* ?preview: the live phone on the landing page. It shows sample data and never touches what is saved. */
export const PREVIEW = typeof location !== 'undefined' && new URLSearchParams(location.search).has('preview');

export const DEFAULTS: Settings = {
  lang: 'fa', cal: 'j', theme: 'auto', usd: 287750, eur: 308200, rateAt: '2026-12-26',
  budget: 35000000, scope: 'subs', onboarded: false, demo: true, upSort: 'date', listSort: 'date',
  notify: false, seen: [], notified: [], mode: 'month'
};

export type Tab = 'cal' | 'subs' | 'ins' | 'set';
export type Sheet =
  | { name: 'sub'; id: string } | { name: 'pick'; day?: number } | { name: 'form'; draft: Draft }
  | { name: 'alerts' } | { name: 'share' } | { name: 'wipe' } | { name: 'onboard' };
export interface Filters { cat: CatKey | null; cur: Cur | null; pay: string | null; status: Status | null }
/** A subscription being typed in, before it is checked and saved. */
export type Draft = Sub & { plan: number; trial: boolean; anchorWas?: string; log: boolean };

export interface UI {
  tab: Tab; y: number; m: number; week: number; f: Filters; sheets: Sheet[]; bubble: { day: number; rect: DOMRect } | null; hero: 'left' | 'paid' | 'total';
  /** the month being told as a story, and the circle it grew out of */
  story: { y: number; m: number; x: number; y0: number } | null;
}
export interface Store extends Data, UI { today: number; storageOK: boolean }

const uid = () => 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
export { uid };
const str = (v: unknown, n: number) => typeof v === 'string' ? v.slice(0, n) : '';
const posNum = (v: unknown) => Number.isFinite(+(v as number)) && +(v as number) >= 0 ? Math.min(+(v as number), 1e13) : 0;
const one = <T,>(v: unknown, opts: readonly T[], d: T): T => opts.includes(v as T) ? v as T : d;
const arr = (a: unknown): any[] => Array.isArray(a) ? a : [];

/* Everything read from storage or a backup file goes through here, so a damaged or hand-edited
   file can never put impossible values on the page. */
export function cleanSub(r: any): Sub | null {
  if (!r || typeof r !== 'object' || !isISO(r.anchor)) return null;
  const cur = (c: unknown) => one<Cur>(c, ['IRT', 'USD', 'EUR'], 'IRT'), iso = (d: unknown) => isISO(d) ? d : null;
  const paid: Sub['paid'] = {};
  for (const [k, v] of Object.entries<any>(r.paid || {})) if (isISO(k)) paid[k] = v === false ? false : { a: posNum(v?.a), c: cur(v?.c), t: posNum(v?.t) };
  return {
    id: /^[\w-]{1,40}$/.test(r.id) ? r.id : uid(), svc: Object.hasOwn(CAT_BY_ID, r.svc) ? r.svc : null,
    fa: str(r.fa, 60) || str(r.en, 60) || '؟', en: str(r.en, 60) || str(r.fa, 60) || '?', color: /^#[0-9a-f]{6}$/i.test(r.color) ? r.color : '#5b6b73', glyph: str(r.glyph, 24),
    amount: posNum(r.amount), cur: cur(r.cur), cycle: one(r.cycle, ['w', 'm', 'q', 'h', 'y', 'c'] as const, 'm'), every: Math.max(1, Math.min(3650, Math.round(posNum(r.every)) || 30)),
    anchor: r.anchor, base: r.base === 'g' ? 'g' : 'j', pay: str(r.pay, 40), last4: /^\d{4}$/.test(r.last4) ? r.last4 : '',
    cat: Object.hasOwn(CATS, r.cat) ? r.cat : 'other', notes: str(r.notes, 500), auto: r.auto !== false, trialEnd: iso(r.trialEnd),
    remind: arr(r.remind).filter(n => [1, 3, 7].includes(n)), created: iso(r.created) || toISO(todayJDN()), lastUsed: iso(r.lastUsed), cancelledAt: iso(r.cancelledAt),
    pauses: arr(r.pauses).filter(p => isISO(p?.from)).map(p => ({ from: p.from, to: iso(p.to) })),
    history: arr(r.history).filter(h => isISO(h?.date)).map(h => ({ date: h.date, old: posNum(h.old), new: posNum(h.new), cur: cur(h.cur), oldCur: cur(h.oldCur || h.cur) })),
    paid, skipped: arr(r.skipped).filter(isISO), share: Math.max(1, Math.min(20, Math.round(posNum(r.share)) || 1))
  };
}
export function cleanData(raw: any): Data {
  const s = { ...DEFAULTS, ...(raw?.set || {}) };
  return {
    v: 1, subs: arr(raw?.subs).map(cleanSub).filter((x): x is Sub => !!x).slice(0, 500),
    set: {
      lang: one(s.lang, ['fa', 'en'], 'fa'), cal: one(s.cal, ['j', 'g'], 'j'), theme: one(s.theme, ['auto', 'light', 'dark'], 'auto'),
      usd: posNum(s.usd) || DEFAULTS.usd, eur: posNum(s.eur) || DEFAULTS.eur, rateAt: isISO(s.rateAt) ? s.rateAt : DEFAULTS.rateAt, budget: posNum(s.budget),
      scope: one(s.scope, ['subs', 'all'], 'subs'), onboarded: !!s.onboarded, demo: !!s.demo, upSort: one(s.upSort, ['date', 'price'], 'date'),
      listSort: one(s.listSort, ['date', 'price', 'name'], 'date'), notify: !!s.notify, mode: one(s.mode, ['month', 'week', 'year', 'list'], 'month'),
      seen: arr(s.seen).map(String).slice(-300), notified: arr(s.notified).map(String).slice(-300)
    }
  };
}

/* Sample data: fixed days of the current Jalali month, with a year of history behind them. */
export function demoSubs(today: number, usd = DEFAULTS.usd, en = false): Sub[] {
  const t = d2j(today), ago = (n: number) => toISO(today - n);
  const mk = (svc: string, plan: number, day: number, o: Partial<Sub> & { back?: number } = {}) => {
    const c = CAT_BY_ID[svc], p = c.plans[plan], start = Cal.add(t.y, t.m, -(o.back ?? 12));
    return cleanSub({ id: 'demo-' + svc, svc, fa: c.fa, en: c.en, color: c.color, glyph: c.glyph, amount: p.price, cur: c.cur, cycle: p.cycle, cat: c.cat,
      base: c.cur === 'IRT' ? 'j' : 'g', anchor: toISO(Cal.jdn('j', start.y, start.m, Math.min(day, Cal.len('j', start.y, start.m)))),
      pay: c.cur === 'IRT' ? en ? 'Bank Mellat' : 'بانک ملت' : en ? 'Virtual Visa' : 'ویزا مجازی', last4: c.cur === 'IRT' ? '4417' : '0932', auto: true, remind: [3], created: ago(420), lastUsed: ago(4), ...o })!;
  };
  const list = [
    mk('rent', 0, 1, { auto: false, pay: en ? 'Saman Bank' : 'بانک سامان', last4: '7781', remind: [3, 7], lastUsed: null }),
    mk('building', 0, 3, { auto: false, created: ago(Math.min(420, t.d + 20)), lastUsed: null }),
    mk('filimo', 0, 4), mk('icloud', 1, 6, { base: 'g' }), mk('shatel', 0, 9),
    mk('spotify', 1, 12, { lastUsed: ago(0) }), mk('chatgpt', 1, 14, { lastUsed: ago(1) }),
    mk('snappplus', 0, 17), mk('telegram', 0, 17), mk('taaghche', 0, 17, { lastUsed: ago(83) }),
    mk('netflix', 1, 20, { share: 2, history: [{ date: ago(24), old: 17.99, new: 19.99, cur: 'USD', oldCur: 'USD' }] }),
    mk('loan', 0, 22, { auto: false, pay: en ? 'Bank Melli' : 'بانک ملی', last4: '2290', lastUsed: null }),
    mk('digiplus', 0, 25), mk('notion', 0, 27, { lastUsed: ago(71) }),
    mk('gym', 1, 28, { auto: false }), mk('gapgpt', 1, 15, { pauses: [{ from: ago(34), to: null }] }),
    mk('domain', 0, 11, { back: 9 })
  ];
  // A trial that turns into a paid plan in three days.
  const y = mk('youtube', 1, 1, { trialEnd: toISO(today + 3), created: ago(27), lastUsed: ago(2) }); y.anchor = y.trialEnd!; list.push(y);
  // Everything already due counts as settled, except this month's building charge.
  for (const s of list) if (!s.auto) for (const d of occurrences(s, today - 420, today - 1))
    if (s.svc !== 'building' || d < today - t.d + 1) s.paid[toISO(d)] = { a: s.amount, c: s.cur, t: s.amount * (s.cur === 'USD' ? usd : 1) };
  return list;
}

function initial(): Store {
  const today = todayJDN(); let data: Data | null = null, storageOK = true;
  if (!PREVIEW) try {
    const raw = localStorage.getItem(KEY);
    if (raw) try { data = cleanData(JSON.parse(raw)); } catch { localStorage.setItem(KEY + '.damaged', raw); }   // unreadable, but not thrown away
  } catch { storageOK = false; }
  const q = new URLSearchParams(location.search), en = q.get('lang') === 'en', fresh = !data;
  data ??= { v: 1, subs: demoSubs(today, DEFAULTS.usd, en), set: { ...DEFAULTS } };
  if (fresh && en) data.set = { ...data.set, lang: 'en', cal: 'g' };                               // coming from the English landing page
  if (PREVIEW) {
    data.set = { ...data.set, onboarded: true, lang: en ? 'en' : 'fa', cal: en ? 'g' : 'j', theme: q.get('theme') === 'dark' ? 'dark' : 'light' };
  }
  const p = Cal.parts(today, data.set.cal);
  return { ...data, today, storageOK, tab: 'cal', y: p.y, m: p.m, week: today, f: { cat: null, cur: null, pay: null, status: null }, sheets: [], bubble: null, hero: 'left', story: null };
}

export const useStore = create<Store>()(initial);
export const S = () => useStore.getState();
export const setUI = (p: Partial<UI>) => useStore.setState(p);

export const dataOf = (s: Store): Data => ({ v: 1, subs: s.subs, set: s.set });
let lastSaved = '';
export function save() {
  if (PREVIEW) return;
  try { lastSaved = JSON.stringify(dataOf(S())); localStorage.setItem(KEY, lastSaved); } catch { if (S().storageOK) useStore.setState({ storageOK: false }); }
}
/* Two open tabs stay in step, unless the person is in the middle of something here. */
if (typeof addEventListener !== 'undefined' && !PREVIEW) addEventListener('storage', e => {
  if (e.key !== KEY || !e.newValue || e.newValue === lastSaved || S().sheets.length) return;
  try { useStore.setState(cleanData(JSON.parse(e.newValue))); } catch { /* a half-written value: ignore it */ }
});

export const setSettings = (p: Partial<Settings>) => { useStore.setState(s => ({ set: { ...s.set, ...p } })); save(); };

/** Change the subscriptions on a copy. Returns a function that puts everything back. */
export function change(fn: (subs: Sub[]) => Sub[] | void, set?: Partial<Settings>): () => void {
  const before = dataOf(S()), copy = structuredClone(before.subs), next = fn(copy) || copy;
  useStore.setState(s => ({ subs: next, set: { ...s.set, ...set } })); save();
  return () => { useStore.setState({ subs: before.subs, set: { ...before.set, lang: S().set.lang, cal: S().set.cal, theme: S().set.theme } }); save(); };
}
