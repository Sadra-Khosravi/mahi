import { AnimatePresence, motion } from 'motion/react';
import { ArrowDownUp, Bell, Check, ChevronDown, Pencil, Plus, Search, SkipForward, X } from 'lucide-react';
import { useState } from 'react';
import { dow, fromISO } from '../../lib/engine';
import { L, N, cycleName, dayLine, mName, money, nameOf, nf, rel, tmoney, fmtDate, DAYS, isFa } from '../../lib/format';
import { clearDemo, editDraft, openAlerts, openSheet, pay, skip } from '../../lib/actions';
import { alerts, billed, byDay, filterOn, heroData, isThisMonth, items, monthRange, nowParts, settled, shown, total, unseen } from '../../lib/select';
import { S, setSettings, setUI, useStore } from '../../lib/store';
import type { Item } from '../../lib/types';
import { cn } from '../../lib/cn';
import { Btn, CheckDot, Empty, Fish, Hold, IconBtn, Rolling, SPRING, SwipeRow, Tile, TitleBar, Tom, bubbles, comma, useScrolled } from '../ui/kit';
import { Paper } from '../ui/Paper';
import { focusSearch } from './Subs';

export function ItemRow({ i, inset, dateless }: { i: Item; inset?: boolean; dateless?: boolean }) {
  const paid = i.st === 'done', el = () => document.querySelector(`[data-row="${i.s.id}-${i.d}"]`), doPay = () => { if (!paid) bubbles(el()); pay(i.s.id, i.d); };
  const sub = i.st === 'late' ? <span className="font-medium text-bad">{L('عقب‌افتاده، ', 'Overdue, ')}{rel(i.d)}</span> : i.st === 'skip' ? L('این دوره رد شد', 'Skipped this time') : i.s.trialEnd && fromISO(i.s.trialEnd) === i.d ? <span className="font-medium text-warn">{L('پایان دورهٔ رایگان، ', 'Trial ends ')}{rel(i.d)}</span> : dateless ? cycleName(i.s) : dayLine(i.d);
  return <Hold items={[{ label: paid ? L('پرداخت نشده', 'Mark as unpaid') : L('پرداخت شد', 'Mark as paid'), icon: <Check />, run: doPay }, { label: i.st === 'skip' ? L('برگرداندن این دوره', 'Restore this one') : L('رد کردن این دوره', 'Skip this one'), icon: <SkipForward />, run: () => skip(i.s.id, i.d) }, { label: L('ویرایش', 'Edit'), icon: <Pencil />, run: () => openSheet({ name: 'form', draft: editDraft(i.s.id) }), line: true }]}>
    <div data-row={`${i.s.id}-${i.d}`}><SwipeRow onOpen={() => openSheet({ name: 'sub', id: i.s.id })} start={{ label: paid ? L('نشده', 'Unpaid') : L('پرداخت', 'Paid'), icon: <Check />, color: '#1f9d57', run: doPay }} end={{ label: i.st === 'skip' ? L('برگردان', 'Restore') : L('رد کن', 'Skip'), icon: <SkipForward />, color: '#8b8b92', run: () => skip(i.s.id, i.d) }}>
      <span className={cn('relative', inset && 'ms-3')}><Tile s={i.s} size={inset ? 36 : 44} className={cn(i.st === 'skip' && 'opacity-40')} />{paid && <CheckDot className="absolute -end-1 -bottom-1 ring-2 ring-bg" />}</span>
      <span className="min-w-0 flex-1"><b className="block truncate text-[16.500px] font-semibold">{nameOf(i.s)}</b><span className="block truncate text-[14px] text-mute">{sub}</span></span>
      <span className="shrink-0 text-end"><b className={cn('num block text-[16px] font-semibold', settled(i) && 'text-mute')}>{money(i.amount, i.cur)}</b>{i.cur !== 'IRT' && <span className="num block text-[12.500px] text-mute">{tmoney(i.t)}</span>}</span>
    </SwipeRow></div></Hold>;
}
/* Several renewals on one day travel as one row, and open into their own rows. */
function DayGroup({ l }: { l: Item[] }) {
  const [open, set] = useState(false), d = l[0].d;
  return <div><button type="button" aria-expanded={open} onClick={() => set(!open)} className="flex w-full items-center gap-3.5 py-2.5 text-start active:opacity-60">
    <span className="relative size-11 shrink-0">{[...l.slice(0, 3)].map((i, j) => ({ i, j })).reverse().map(({ i, j }) => <motion.span key={i.s.id} className="absolute" initial={false} animate={open ? { x: 0, y: 0, scale: .86 - j * .1, opacity: j ? 0 : 1 } : { x: isFa() ? 1 - j * 4 : j * 4 - 1, y: -j * 3 + 2, scale: .88 - j * .07, opacity: 1 }} transition={SPRING}><Tile s={i.s} size={44} className="shadow-[0_1px_4px_#00000033]" /></motion.span>)}</span>
    <span className="min-w-0 flex-1"><b className="block truncate text-[16.500px] font-semibold">{L(`${N(l.length)} اشتراک`, `${l.length} subscriptions`)}</b><span className="block truncate text-[14px] text-mute">{dayLine(d)}</span></span>
    <span className="shrink-0 text-end"><b className="num block text-[16px] font-semibold">{tmoney(total(billed(l)))}</b></span>
    <motion.span animate={{ rotate: open ? 180 : 0 }} transition={SPRING} className="text-faint"><ChevronDown className="size-5" /></motion.span></button>
    <AnimatePresence initial={false}>{open && <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={SPRING} className="overflow-hidden">{l.map((i, k) => <motion.div key={i.s.id} initial={{ y: -22 * (k + 1) }} animate={{ y: 0 }} transition={SPRING}><ItemRow i={i} inset dateless /></motion.div>)}</motion.div>}</AnimatePresence></div>;
}

function Upcoming() {
  const { today, set, m } = useStore(), [all, setAll] = useState(false), [a, b] = monthRange(), now = isThisMonth();
  // This month: overdue plus the next 30 days. Any other month: what falls inside it.
  const list = items(now ? today - 45 : a, now ? today + 30 : b, shown()).filter(i => now ? !settled(i) : i.st !== 'skip'), price = set.upSort === 'price';
  if (price) list.sort((x, y) => y.t - x.t);
  const rows = price ? list.map(i => [i]) : [...byDay(list).values()], cut = all ? rows : rows.slice(0, 6);
  return <section aria-label={L('تمدیدهای پیش رو', 'Upcoming renewals')} className="px-5">
    <div className="flex min-h-11 items-center justify-between"><h2 className="text-[19px] font-semibold">{now ? L('پیش رو', 'Upcoming') : L('در ' + mName(m), 'In ' + mName(m))}</h2>
      {list.length > 1 && <button type="button" onClick={() => setSettings({ upSort: price ? 'date' : 'price' })} className="press flex min-h-8 items-center gap-1.5 rounded-full bg-fill px-3 text-[13px] font-medium text-mute"><ArrowDownUp className="size-3.5" />{price ? L('به ترتیب مبلغ', 'By price') : L('به ترتیب تاریخ', 'By date')}</button>}</div>
    {rows.length ? <><AnimatePresence initial={false} mode="popLayout">{cut.map(l => <motion.div layout="position" key={price ? l[0].s.id + l[0].d : l[0].d} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: .94 }} transition={SPRING}>{l.length > 1 ? <DayGroup l={l} /> : <ItemRow i={l[0]} />}</motion.div>)}</AnimatePresence>
      {rows.length > 6 && <button type="button" onClick={() => setAll(!all)} className="press mt-1 min-h-11 w-full rounded-full text-[15px] font-medium text-mute">{all ? L('کمتر', 'Show less') : L(`${N(rows.length - 6)} مورد دیگر`, `${rows.length - 6} more`)}</button>}</>
      : <Quiet />}</section>;
}
const Quiet = () => S().subs.length ? <Empty title={L('همه چیز آرام است', 'All calm')} text={filterOn() ? L('با این فیلتر چیزی نیست.', 'Nothing matches this filter.') : L('چیزی برای پرداخت نیست.', 'Nothing to pay here.')}>{filterOn() && <Btn onClick={() => setUI({ f: { cat: null, cur: null, pay: null, status: null } })}>{L('پاک کردن فیلتر', 'Clear filter')}</Btn>}</Empty>
  : <Empty title={L('هنوز اشتراکی نداری', 'No subscriptions yet')} text={L('اولی را اضافه کن؛ کمتر از یک دقیقه طول می‌کشد.', 'Add the first one. It takes under a minute.')}><Btn kind="key" onClick={() => openSheet({ name: 'pick' })}><Plus />{L('افزودن اشتراک', 'Add subscription')}</Btn></Empty>;

/** Under the year: its months, one line each. */
function Months() {
  const { y, set } = useStore(), now = nowParts(), l = Array.from({ length: 12 }, (_, k) => { const i = billed(items(...monthRange(y, k + 1), shown())); return { m: k + 1, n: i.length, v: total(i) }; }), max = Math.max(1, ...l.map(x => x.v));
  return <section aria-label={L('ماه به ماه', 'Month by month')} className="px-5"><h2 className="min-h-11 pt-2 text-[19px] font-semibold">{L('ماه به ماه', 'Month by month')}</h2>
    {l.map(({ m, n, v }, i) => { const here = now.y === y && now.m === m; return <button key={m} type="button" onClick={() => { setUI({ m, week: here ? S().today : monthRange(y, m)[0], bubble: null }); setSettings({ mode: 'month' }); document.querySelector('main')?.scrollTo({ top: 0, behavior: 'smooth' }); }} className="grid w-full grid-cols-[minmax(76px,auto)_1fr_auto] items-center gap-3 py-2 text-start active:opacity-60"><span className={cn('text-[15.500px]', here ? 'font-semibold' : 'font-medium')}>{mName(m)}<span className="block text-[12.500px] font-normal text-mute">{n ? L(`${N(n)} تمدید`, `${n} renewals`) : L('خالی', 'Empty')}</span></span>
      <span className="h-2.5 rounded-full bg-fill"><motion.i className={cn('block h-full rounded-full', here ? 'bg-key' : 'bg-[light-dark(#c9c9cf,#55555a)]')} initial={{ width: 0 }} animate={{ width: v ? `${Math.max(4, v / max * 100)}%` : '0%' }} transition={{ type: 'spring', stiffness: 90, damping: 16, delay: .1 + i * .025 }} /></span><span className="num text-[14.500px] font-semibold">{tmoney(v)}</span></button>; })}<span hidden>{set.cal}</span></section>;
}

function Agenda() {
  const { y, m, today, set } = useStore(), [a, b] = monthRange(y, m), by = [...byDay(items(a, b, shown()))];
  return <section className="px-5">{by.length ? by.map(([d, l]) => <div key={d} className="pt-3"><h3 className={cn('flex justify-between text-[13.500px] font-medium', d === today ? 'text-ink' : 'text-mute')}><span>{DAYS[set.lang][dow(d)]}{comma()}{fmtDate(d)}</span><span className="num">{tmoney(total(billed(l)))}</span></h3>{l.map(i => <ItemRow key={i.s.id} i={i} dateless />)}</div>) : <Quiet />}</section>;
}

export function CalendarView() {
  const { set, hero, y, m, subs } = useStore(), h = heroData(), n = unseen(), kind = h.now ? hero : h.past ? (hero === 'left' ? 'paid' : hero) : (hero === 'paid' ? 'total' : hero === 'left' ? 'total' : hero), v = h[kind];
  const cap = h.year ? { left: L('مانده تا آخر ' + N(y), 'Remaining in ' + y), paid: L('پرداخت‌شده در ' + N(y), 'Paid in ' + y), total: L('کل ' + N(y), 'All of ' + y) }[kind] : { left: L('مانده تا آخر ' + mName(m), 'Remaining this month'), paid: h.now ? L('پرداخت‌شده در این ماه', 'Paid this month') : L('پرداخت‌شده در ' + mName(m), 'Paid in ' + mName(m)), total: h.now ? L('کل این ماه', 'This month’s total') : L('سررسید ' + mName(m), 'Due in ' + mName(m)) }[kind];
  const y0 = useScrolled();
  return <><TitleBar y={y0} at={104}><Fish className="flip-x size-[19px]" /><span className="num">{nf(Math.round(v))}</span><small className="text-[13px] font-medium text-mute"><Tom /></small></TitleBar><header className="flex items-center justify-between px-3"><IconBtn label={L('جستجو', 'Search')} onClick={() => { focusSearch(); setUI({ tab: 'subs' }); }}><Search strokeWidth={1.9} /></IconBtn>
      <h1 className="flex items-center gap-1.5 text-[17px] font-semibold"><Fish className="flip-x size-[22px]" />{L('ماهی', 'Mahi')}</h1>
      <IconBtn label={L('اعلان‌ها', 'Notifications') + (n ? L(`، ${N(n)} تازه`, `, ${n} new`) : '')} onClick={() => openAlerts(alerts().map(a => a.id))}><Bell strokeWidth={1.9} />{n > 0 && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="num absolute end-1 top-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-[#d92f1c] px-1 pt-px text-[11px] leading-none font-bold text-white ring-2 ring-bg">{N(n)}</motion.span>}</IconBtn></header>
    <div className="lg:grid lg:grid-cols-[430px_1fr] lg:items-start lg:gap-8"><div className="lg:sticky lg:top-0"><button type="button" onClick={() => setUI({ hero: hero === 'left' ? 'paid' : hero === 'paid' ? 'total' : 'left' })} className="press mx-auto mt-3 block rounded-2xl px-4 py-1 text-center" aria-live="polite">
      <span className="flex items-baseline justify-center gap-1.5 text-[46px] leading-none font-bold tight"><Rolling text={nf(Math.round(v))} boot /><small className="text-[17px] font-semibold tracking-normal text-mute"><Tom /></small></span>
      <AnimatePresence mode="wait" initial={false}><motion.span key={cap} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: .16 }} className="mt-1 block text-[14.500px] text-mute">{cap}</motion.span></AnimatePresence></button>
    <div className="mx-6 mt-7"><Paper /></div></div>
    <div className="mt-9 lg:mt-8">{set.mode === 'list' ? <Agenda /> : set.mode === 'year' ? <Months /> : <Upcoming />}
    {set.demo && subs.length > 0 && <div className="mx-5 mt-5 flex items-center gap-2 rounded-[18px] bg-fill p-3 ps-4 text-[14px]"><span className="flex-1 text-mute">{L('این‌ها نمونه‌اند.', 'This is sample data.')}</span><button type="button" onClick={() => openSheet({ name: 'onboard' })} className="press min-h-9 rounded-full bg-key px-3.5 font-semibold text-onkey">{L('شروع با مال خودم', 'Start with mine')}</button><IconBtn label={L('پاک کردن نمونه‌ها', 'Clear sample data')} className="size-9 [&>svg]:size-[18px]" onClick={clearDemo}><X /></IconBtn></div>}</div></div>
  </>;
}
