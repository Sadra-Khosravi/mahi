/* Everything a person can do. Each one that changes data comes with an undo. */
import { flushSync } from 'react-dom';
import { toast } from 'sonner';
import { CAT_BY_ID } from './catalog';
import { Cal, STEP, fromISO, occurrences, priceAt, toISO, todayJDN } from './engine';
import { buildCSV, buildICS, buildJSON } from './exports';
import { L, N, latin, mine, money, monthlyOf, myPrice, nameOf, plain, startOfWeek, tmoney, toman } from './format';
import { clearPhone, haptic, pushDue, saveFile, sendText } from './platform';
import { isThisMonth, item, items, live, nextOf, settled } from './select';
import { DEFAULTS, S, change, cleanData, cleanSub, demoSubs, save, setSettings, setUI, uid, useStore, type Draft, type Sheet } from './store';
import type { Base, Settings, Sub } from './types';

export const say = (msg: string) => { toast(msg); };
function act(fn: (subs: Sub[]) => Sub[] | void, msg: string, set?: Partial<Settings>) {
  const undo = change(fn, set); pushDue();
  toast(msg, { duration: 6500, action: { label: L('برگردان', 'Undo'), onClick: () => { undo(); haptic('tick'); pushDue(); } } });
}
const edit = (id: string, fn: (s: Sub) => void, msg: string) => act(l => { const s = l.find(x => x.id === id); if (s) fn(s); }, msg);

/* ── Sheets ── */
export const openSheet = (s: Sheet) => { haptic('tick'); setUI({ sheets: [...S().sheets, s], bubble: null }); };
export const backSheet = () => setUI({ sheets: S().sheets.slice(0, -1) });
export const closeSheets = () => {
  if (S().sheets.some(s => s.name === 'onboard') && !S().set.onboarded) setSettings({ onboarded: true });   // leaving setup early keeps the sample data
  setUI({ sheets: [] });
};

/** The back button of a phone: one step out of whatever is open. Returns false when there is nothing left to close. */
export function goBack(): boolean {
  const s = S();
  if (s.story) setUI({ story: null }); else if (s.bubble) setUI({ bubble: null }); else if (s.sheets.length > 1) backSheet(); else if (s.sheets.length) closeSheets(); else if (s.tab !== 'cal') setUI({ tab: 'cal' }); else return false;
  return true;
}

/* ── One renewal ── */
export function pay(id: string, d: number) {
  const s = S().subs.find(x => x.id === id); if (!s) return; const k = toISO(d), i = item(s, d), was = i.st === 'done'; haptic(was ? 'tap' : 'success');
  edit(id, x => { x.skipped = x.skipped.filter(v => v !== k); x.paid[k] = was ? false : { a: i.amount, c: i.cur, t: toman(i.amount, i.cur) }; }, was ? L('برگشت به پرداخت‌نشده', 'Marked as unpaid') : L(`${s.fa} پرداخت شد`, `${s.en} is paid`));
}
export function skip(id: string, d: number) {
  const s = S().subs.find(x => x.id === id); if (!s) return; const k = toISO(d), on = s.skipped.includes(k); haptic();
  edit(id, x => { x.skipped = on ? x.skipped.filter(v => v !== k) : [...x.skipped, k]; delete x.paid[k]; }, on ? L('این دوره برگشت', 'Restored') : L(`این دورهٔ ${s.fa} رد شد`, `Skipped ${s.en} this time`));
}

/* ── One subscription ── */
const today = () => toISO(S().today);
export const used = (id: string) => edit(id, s => { s.lastUsed = today(); }, L('یادم ماند که امروز استفاده کردی', 'Noted. You used it today.'));
export const pause = (id: string) => { haptic(); edit(id, s => { s.pauses.push({ from: today(), to: null }); }, L(`${S().subs.find(s => s.id === id)?.fa} متوقف شد`, `${S().subs.find(s => s.id === id)?.en} is paused`)); };
export const resume = (id: string) => { haptic(); edit(id, s => {
  if (s.cancelledAt) { s.pauses.push({ from: s.cancelledAt, to: today() }); s.cancelledAt = null; }
  s.pauses = s.pauses.map(p => ({ from: p.from, to: p.to || today() })).filter(p => p.from !== p.to);
}, L(`${S().subs.find(s => s.id === id)?.fa} از سر گرفته شد`, `${S().subs.find(s => s.id === id)?.en} is back on`)); };
export const cancel = (id: string) => { const s = S().subs.find(x => x.id === id)!; haptic(); edit(id, x => { x.cancelledAt = today(); x.pauses = x.pauses.filter(p => p.to || p.from !== today()); }, L(`${s.fa} لغو شد؛ سالی ${tmoney(monthlyOf(s) * 12)} ماند`, `${s.en} cancelled. That’s ${tmoney(monthlyOf(s) * 12)} a year.`)); };
export const remove = (id: string) => { const s = S().subs.find(x => x.id === id)!; haptic(); setUI({ sheets: S().sheets.filter(x => !(x.name === 'sub' && x.id === id)) }); act(l => l.filter(x => x.id !== id), L(`${s.fa} حذف شد`, `${s.en} deleted`)); };
export const logPrice = (id: string, v: number) => edit(id, s => { s.history.push({ date: today(), old: s.amount, new: v, cur: s.cur, oldCur: s.cur }); s.amount = v; }, L('قیمت تازه ثبت شد', 'New price logged'));
/** Asks the others for their part of a shared price: the share sheet of a phone, or a copied message. */
export async function askShare(id: string) {
  const s = S().subs.find(x => x.id === id); if (!s) return; const part = money(myPrice(s), s.cur) + (s.cur === 'IRT' ? '' : L('، حدود ', ', about ') + tmoney(toman(myPrice(s), s.cur)));
  const how = await sendText(plain(L(`سلام! سهم تو از ${s.fa}: ${part}`, `Hi! Your share of ${s.en} is ${part}`))); if (how) say(how === 'copied' ? L('پیام کپی شد؛ برایشان بفرست', 'Message copied. Send it to them') : L('فرستاده شد', 'Sent')); else say(L('پیام فرستاده نشد', 'The message wasn’t sent'));
}
export const pauseMany = (ids: string[]) => act(l => { for (const s of l) if (ids.includes(s.id)) s.pauses.push({ from: today(), to: null }); }, L(`${N(ids.length)} اشتراک متوقف شد`, `${ids.length} paused`));

/* ── Adding and editing ── */
export function newDraft(svc: string | null, day?: number): Draft {
  const c = svc ? CAT_BY_ID[svc] : undefined, i = c && c.plans.length > 1 && c.plans[1].cycle === 'm' ? 1 : 0, p = c?.plans[i];
  const last = S().set.demo ? undefined : S().subs.filter(s => !c || (s.cur === 'IRT') === (c.cur === 'IRT')).at(-1) || S().subs.at(-1);
  return { id: '', svc: c ? svc : null, fa: c?.fa || '', en: c?.en || '', color: c?.color || '#0068b3', glyph: '', amount: p?.price || 0, cur: c?.cur || 'IRT', cycle: p?.cycle || 'm', every: 30, anchor: toISO(day ?? S().today + 30), base: c && c.cur !== 'IRT' ? 'g' : 'j',
    pay: last?.pay || '', last4: last?.last4 || '', cat: c?.cat || 'other', notes: '', auto: c?.cat !== 'home', trialEnd: null, remind: [3], share: 1, pauses: [], history: [], paid: {}, skipped: [], created: today(), lastUsed: null, cancelledAt: null, plan: i, trial: false, log: true };
}
export function editDraft(id: string): Draft {
  const s = S().subs.find(x => x.id === id)!, trial = !!s.trialEnd && fromISO(s.trialEnd) >= S().today, n = nextOf(s), next = n != null && !trial ? toISO(n) : undefined;
  return { ...structuredClone(s), trial, plan: -1, log: true, anchor: next ?? s.anchor, anchorWas: next };
}
/* The renewal day moved. Walk the new date back cycle by cycle to where the subscription began,
   so its past months stay on the calendar and in the charts, and count those as settled. */
export function rewind(rec: Sub, old: Sub, now: number, worth: (a: number, c: Sub['cur']) => number) {
  const from = fromISO(old.anchor), next = fromISO(rec.anchor), p = Cal.parts(next, rec.base);
  for (let k = 1, a = next; ; k++) {
    if (rec.cycle in STEP) { const t = Cal.add(p.y, p.m, -k * STEP[rec.cycle]); if (p.d > Cal.len(rec.base, t.y, t.m)) continue; a = Cal.jdn(rec.base, t.y, t.m, p.d); } else a = next - k * (rec.cycle === 'w' ? 7 : rec.every);
    if (a < from - 15) break; rec.anchor = toISO(a);
  }
  if (!rec.auto) for (const d of occurrences(rec, fromISO(rec.anchor), now - 1)) { const v = priceAt(rec, d), a = mine(v.amount, v.cur, rec.share); rec.paid[toISO(d)] ||= { a, c: v.cur, t: worth(a, v.cur) }; }
}
export type DraftError = { field: 'name' | 'amount'; msg: string };
export function saveDraft(D: Draft): DraftError | null {
  if (!nameOf(D).trim()) return { field: 'name', msg: L('یک اسم برایش بنویس.', 'Give it a name.') };
  if (!(D.amount > 0)) return { field: 'amount', msg: L('مبلغ را وارد کن تا جمع ماه درست دربیاید.', 'Enter an amount so the totals add up.') };
  const old = D.id ? S().subs.find(s => s.id === D.id) : undefined;
  const rec = cleanSub({ ...D, id: D.id || uid(), trialEnd: D.trial ? D.trialEnd : old?.trialEnd && fromISO(old.trialEnd) < S().today ? old.trialEnd : null })!;
  if (D.trial && D.trialEnd) rec.anchor = D.trialEnd;
  // Left the next date and rhythm alone? Keep the original anchor, so past renewals stay where they were.
  else if (old && D.anchor === D.anchorWas && old.cycle === D.cycle && old.base === D.base && old.every === D.every) rec.anchor = old.anchor;
  else if (old && old.cycle === D.cycle && fromISO(old.anchor) < fromISO(rec.anchor)) rewind(rec, old, S().today, toman);
  if (old && (old.amount !== rec.amount || old.cur !== rec.cur) && D.log) rec.history.push({ date: today(), old: old.amount, new: rec.amount, cur: rec.cur, oldCur: old.cur });
  haptic('success'); setUI({ sheets: [] });
  act(l => old ? l.map(s => s.id === old.id ? rec : s) : [...l, rec], old ? L('ذخیره شد', 'Saved') : L(`${rec.fa} رفت توی تقویم`, `${rec.en} is on the calendar`), { onboarded: true });
  return null;
}

/* ── Moving around ── */
export type Flip = (forward: boolean, turn: () => void) => void;
let flip: Flip | null = null;
/** The calendar page registers how it turns a page; without it the month simply changes. */
export const onFlip = (f: Flip | null) => { flip = f; };
const turn = (forward: boolean, p: Partial<ReturnType<typeof S>>) => { haptic('tick'); if (flip) flip(forward, () => flushSync(() => setUI({ ...p, bubble: null }))); else setUI({ ...p, bubble: null }); };
export function step(n: 1 | -1) {
  const s = S();
  if (s.set.mode === 'week') { const w = s.week + 7 * n, p = Cal.parts(startOfWeek(w) + 3, s.set.cal); return turn(n > 0, { week: w, y: p.y, m: p.m }); }
  const t = s.set.mode === 'year' ? { y: s.y + n, m: s.m } : Cal.add(s.y, s.m, n); if (t.y < 1200 || t.y > (s.set.cal === 'j' ? 1600 : 2250)) return;
  const [a, b] = Cal.range(s.set.cal, t.y, t.m); turn(n > 0, { y: t.y, m: t.m, week: s.today >= a && s.today <= b ? s.today : a });
}
export function goTo(d: number) {
  const s = S(), p = Cal.parts(d, s.set.cal), diff = s.set.mode === 'week' ? startOfWeek(d) - startOfWeek(s.week) : s.set.mode === 'year' ? p.y - s.y : p.y * 12 + p.m - s.y * 12 - s.m, next = { y: p.y, m: p.m, week: d };
  diff ? turn(diff > 0, next) : setUI(next);
}
/** Opens the calendar on the page that has this day. */
export function showDay(d: number) { const s = S(); if (s.tab !== 'cal') setUI({ tab: 'cal' }); if (s.set.mode === 'year') setSettings({ mode: 'month' }); goTo(d); }
export function setCal(cal: Base) {
  const s = S(), [a, b] = Cal.range(s.set.cal, s.y, s.m), p = Cal.parts(s.today >= a && s.today <= b ? s.today : a + 14, cal);
  const go = () => { setUI({ y: p.y, m: p.m, bubble: null }); setSettings({ cal }); };
  if (flip && s.tab === 'cal') { haptic('tick'); flip(cal === 'g', () => flushSync(go)); } else go();
}

/* ── Notices, data, files ── */
export const openAlerts = (ids: string[]) => { openSheet({ name: 'alerts' }); setTimeout(() => setSettings({ seen: [...new Set([...S().set.seen, ...ids])].slice(-300) }), 1200); };
const fresh = (): Partial<Settings> => S().set.budget === DEFAULTS.budget ? { budget: 0 } : {};                       // the sample limit leaves with the sample data
export const clearDemo = () => { act(l => l.filter(s => !s.id.startsWith('demo-')), L('نمونه‌ها پاک شد', 'Sample data cleared'), { demo: false, onboarded: true, ...fresh() }); };
export const addDemo = () => act(l => [...l.filter(s => !s.id.startsWith('demo-')), ...demoSubs(S().today, S().set.usd, S().set.lang === 'en')], L('دادهٔ نمونه اضافه شد', 'Sample data added'), { demo: true });
export const wipe = () => { setUI({ sheets: [] }); act(() => [], L('همه چیز پاک شد', 'Everything deleted'), { demo: false }); clearPhone(); };
export function finishSetup(drafts: Draft[]) {
  change(l => [...l.filter(s => !s.id.startsWith('demo-')), ...drafts.map(d => cleanSub({ ...d, id: uid() })!)], { demo: false, onboarded: true, ...fresh() });
  setUI({ tab: 'cal' }); goTo(S().today);
}
export async function download(kind: 'ics' | 'csv' | 'json') {
  const stamp = today(), [name, data, type] = kind === 'ics' ? ['mahi-calendar.ics', buildICS(), 'text/calendar;charset=utf-8'] : kind === 'csv' ? ['mahi-subscriptions.csv', buildCSV(), 'text/csv;charset=utf-8'] : [`mahi-backup-${stamp}.json`, buildJSON(), 'application/json'];
  try { if (await saveFile(name, data, type)) say(L('فایل آماده شد', 'File saved')); } catch { say(L('فایل ذخیره نشد', 'The file wasn’t saved')); }
}
export async function restore(file: File) {
  try {
    const raw = JSON.parse(await file.text()); if (!Array.isArray(raw?.subs)) throw 0;
    const next = cleanData(raw), p = Cal.parts(S().today, next.set.cal); setUI({ y: p.y, m: p.m });
    act(() => next.subs, L(`${N(next.subs.length)} اشتراک برگشت`, `${next.subs.length} subscriptions restored`), { ...next.set, onboarded: true });
  } catch { say(L('این فایل پشتیبان ماهی نیست', 'That isn’t a Mahi backup')); }
}
/** A window left open overnight must notice the new day. */
export function tick() {
  const t = todayJDN(); if (t !== S().today) { const was = isThisMonth(); useStore.setState({ today: t }); if (was) { const p = Cal.parts(t, S().set.cal); setUI({ y: p.y, m: p.m, week: t }); } }
  pushDue();
}
export const nextDue = () => items(S().today, S().today + 400, live()).find(i => !settled(i));

/** Thousand separators while typing, with the caret kept in place. Returns the plain number. */
export function groupInput(el: HTMLInputElement, fmt: (n: number) => string): number {
  const digits = (s: string) => s.replace(/[^\d۰-۹٠-٩.٫]/g, ''), before = digits(el.value.slice(0, el.selectionStart ?? 0)).length, clean = latin(digits(el.value)).replace(/٫/g, '.'), [i, ...f] = clean.split('.');
  let out = i ? fmt(+i.slice(0, 13)) : f.length ? N('0') : ''; if (f.length) out += L('٫', '.') + N(f.join('').slice(0, 2));
  el.value = out; let p = 0, n = 0; while (n < before && p < out.length) if (/[\d۰-۹.٫]/.test(out[p++])) n++; el.setSelectionRange(p, p);
  return parseFloat(clean) || 0;
}
export { save };
