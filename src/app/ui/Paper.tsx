/* The month (or week) on a sheet of paper with rings on top. */
import { motion } from 'motion/react';
import { ChevronLeft, ChevronRight, CalendarDays, CalendarRange, Check, Filter, List, RefreshCw, RotateCcw, Rows3, Share } from 'lucide-react';
import { DropdownMenu } from 'radix-ui';
import { useEffect, useMemo, useRef } from 'react';
import { flushSync } from 'react-dom';
import { cn } from '../../lib/cn';
import { Cal, dow, fromISO } from '../../lib/engine';
import { DAYS, DAYS1, L, N, catName, curName, fmtDate, isFa, mName, nameOf, startOfWeek, tmoney, weekStart } from '../../lib/format';
import { goTo, onFlip, openSheet, setCal, step } from '../../lib/actions';
import { haptic } from '../../lib/platform';
import { byDay, filterOn, isThisMonth, items, monthRange, settled, shown, total, billed } from '../../lib/select';
import { S, setSettings, setUI, useStore } from '../../lib/store';
import type { Item } from '../../lib/types';
import { Tile, comma } from './kit';
import { pageTurner, type Turning } from './curl';

const Ring = () => <svg width="11" height="23" viewBox="0 0 11 23" aria-hidden><defs><linearGradient id="ringS" x1="0" x2="1"><stop offset="0" stopColor="#6d6e72" /><stop offset=".32" stopColor="#fbfbfc" /><stop offset=".58" stopColor="#c3c4c8" /><stop offset="1" stopColor="#5f6064" /></linearGradient><linearGradient id="ringT" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".55" /><stop offset=".3" stopColor="#fff" stopOpacity="0" /><stop offset=".8" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".34" /></linearGradient></defs>
  <ellipse cx="5.5" cy="19" rx="5.2" ry="3.6" fill="#000" opacity=".22" /><rect x="1.7" y="1" width="7.6" height="20" rx="3.8" fill="url(#ringS)" /><rect x="1.7" y="1" width="7.6" height="20" rx="3.8" fill="url(#ringT)" /></svg>;

/** Up to three tiles, fanned like cards, with the date on a small label. */
function Fan({ l, n }: { l: Item[]; n: string }) {
  const top = l.slice(0, 3), done = l.every(settled), late = l.some(i => i.st === 'late'), k = isFa() ? -1 : 1, one = top.length === 1;
  return <span className="fan">{top.map((i, j) => ({ i, j })).reverse().map(({ i, j }) => <Tile key={i.s.id} s={i.s} size={29} className={cn(i.st === 'skip' && 'opacity-45')} style={{ transform: one ? `rotate(${(i.s.id.length * 7 + i.d) % 2 ? -6 : 5}deg)` : `translateX(${k * (j * 4.5 - 2.5)}px) rotate(${k * (j * 5 - 5)}deg) scale(${1 - j * .06})` }} />)}
    <span className={cn('badge num', late && 'text-bad')}>{done && <Check strokeWidth={4} className="size-[9px] text-good" />}{n}</span></span>;
}
export function MonthPaper({ y, m, live = true }: { y: number; m: number; live?: boolean }) {
  const st = useStore(), [a, b] = monthRange(y, m), start = startOfWeek(a), weeks = Math.ceil((b - start + 1) / 7), by = byDay(items(a, b, shown())), o = weekStart();
  return <><Head title={<>{mName(m)} <span className="font-normal text-mute">{N(y)}</span></>} other={otherRange(a, b)} away={!isThisMonth()} />
    <div className="mb-1 grid grid-cols-7 text-center text-[12px] text-mute" aria-hidden>{[0, 1, 2, 3, 4, 5, 6].map(k => <span key={k}>{DAYS1[st.set.lang][(o + k) % 7]}</span>)}</div>
    <div className="grid grid-cols-7" style={{ '--rh': 212 / weeks + 'px' } as React.CSSProperties}>{Array.from({ length: weeks * 7 }, (_, k) => {
      const d = start + k, n = N(Cal.parts(d, st.set.cal).d), l = by.get(d); if (d < a || d > b) return <span key={d} className="day out" aria-hidden>{n}</span>;
      const open = live && st.bubble?.day === d, trial = l?.some(i => i.s.trialEnd && fromISO(i.s.trialEnd) === d);
      return <button key={d} type="button" data-day={d} aria-current={d === st.today ? 'date' : undefined} className={cn('day', d === st.today && 'now')}
        aria-label={fmtDate(d, { wd: true }) + (l ? ': ' + l.map(i => nameOf(i.s)).join(comma()) + comma() + tmoney(total(billed(l))) + (l.every(settled) ? L('، پرداخت‌شده', ', paid') : l.some(i => i.st === 'late') ? L('، عقب‌افتاده', ', overdue') : trial ? L('، پایان دورهٔ رایگان', ', trial ends') : '') : '')}
        onClick={e => { haptic('tick'); setUI({ bubble: { day: d, rect: e.currentTarget.getBoundingClientRect() } }); }}>
        {l ? <motion.span className="block" initial={false} animate={{ scale: open ? .3 : 1, opacity: open ? 0 : 1 }} transition={{ duration: .2 }}><Fan l={l} n={n} /></motion.span> : <span className="n num">{n}</span>}</button>; })}</div></>;
}
function WeekPaper() {
  const st = useStore(), a = startOfWeek(st.week), by = byDay(items(a, a + 6, shown())), pa = Cal.parts(a, st.set.cal), pb = Cal.parts(a + 6, st.set.cal), t = total(billed([...by.values()].flat()));
  const to = L('تا', 'to'), title = pa.m === pb.m ? isFa() ? `${N(pa.d)} ${to} ${N(pb.d)} ${mName(pa.m)}` : `${mName(pa.m)} ${pa.d} ${to} ${pb.d}` : `${fmtDate(a, { short: true })} ${to} ${fmtDate(a + 6, { short: true })}`;
  return <><Head title={<span className="text-[17px]">{title}</span>} other={otherRange(a, a + 6, true)} away={startOfWeek(st.today) !== a} />
    <div className="-mt-1">{Array.from({ length: 7 }, (_, k) => { const d = a + k, l = by.get(d) || []; return <button key={d} type="button" data-day={d} onClick={e => { const c = e.currentTarget.querySelector('[data-c]')!; setUI({ bubble: { day: d, rect: c.getBoundingClientRect() } }); }} aria-label={fmtDate(d, { wd: true }) + (l.length ? ': ' + l.map(i => nameOf(i.s)).join(comma()) : '')} className="flex h-[36px] w-full items-center gap-3 border-t border-line text-start first:border-0">
      <span data-c className={cn('num grid size-[28px] shrink-0 place-items-center rounded-full text-[14px] font-semibold', d === st.today && 'bg-key text-onkey')}>{N(Cal.parts(d, st.set.cal).d)}</span><span className="flex-1 text-[14px] text-mute">{DAYS[st.set.lang][dow(d)]}</span>
      <span className="flex -space-x-1.5 rtl:space-x-reverse">{l.slice(0, 5).map(i => <Tile key={i.s.id} s={i.s} size={25} className={cn('ring-2 ring-card', settled(i) && 'opacity-45')} />)}</span></button>; })}</div>
    <p className="mt-0.5 border-t border-line pt-1.5 text-center text-[13px] text-mute">{L('جمع هفته: ', 'Week total: ')}{tmoney(t)}</p></>;
}

/** The same days in the other calendar: "دسامبر تا ژانویهٔ ۲۰۲۷" under a Jalali month, "آذر تا دی ۱۴۰۵" under a Gregorian one. */
function otherRange(a: number, b: number, days = false) {
  const c = S().set.cal === 'j' ? 'g' : 'j', p = Cal.parts(a, c), q = Cal.parts(b, c), to = L(' تا ', ' to '); if (days) return fmtDate(a, { c, short: true }) + to + fmtDate(b, { c, short: true });
  return (p.m === q.m ? '' : mName(p.m, c) + to) + mName(q.m, c) + ' ' + N(q.y);
}
function Head({ title, other, away }: { title: React.ReactNode; other: string; away: boolean }) {
  const cal = useStore(s => s.set.cal);
  return <div className="flex items-center pb-1"><span className="min-w-0"><ViewMenu><button type="button" className="press flex min-h-8 items-center gap-1 rounded-xl px-2 text-[19.500px] font-semibold tight"><span aria-live="polite">{title}</span><svg viewBox="0 0 10 6" className="mt-0.5 h-1.5 w-2.5 text-mute" aria-hidden><path d="m1 1 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg><span className="sr-only">{L('نما و فیلتر', 'View and filters')}</span></button></ViewMenu>
      <button type="button" data-cal onClick={() => { haptic('tick'); setCal(cal === 'j' ? 'g' : 'j'); }} aria-label={(cal === 'j' ? L('رفتن به تقویم میلادی', 'Switch to the Gregorian calendar') : L('رفتن به تقویم شمسی', 'Switch to the Jalali calendar')) + (isFa() ? '، ' : ', ') + other} className="press flex min-h-6 items-center gap-1 rounded-lg px-2 text-[12.500px] text-mute"><RefreshCw className="size-3" strokeWidth={2.4} aria-hidden /><span className="num truncate">{other}</span></button></span>
    <span className="flex-1" />{away && <button type="button" onClick={() => goTo(S().today)} className="press rounded-full bg-fill2 px-2.5 py-1 text-[12.500px] font-semibold">{L('امروز', 'Today')}</button>}
    <button type="button" data-step="-1" onClick={() => step(-1)} aria-label={L('قبلی', 'Previous')} className="press grid size-10 place-items-center text-mute"><ChevronLeft className="flip-x size-[23px]" strokeWidth={1.9} /></button>
    <button type="button" data-step="1" onClick={() => step(1)} aria-label={L('بعدی', 'Next')} className="press -me-2 grid size-10 place-items-center text-mute"><ChevronRight className="flip-x size-[23px]" strokeWidth={1.9} /></button></div>;
}
function ViewMenu({ children }: { children: React.ReactNode }) {
  const { set, subs, f } = useStore(), D = DropdownMenu, dir = isFa() ? 'rtl' : 'ltr';
  const pick = (on: boolean, label: string, icon: React.ReactNode, run: () => void) => <D.Item key={label} onSelect={run}><span className="w-4">{on && <Check className="size-4" strokeWidth={3} />}</span><span className="flex-1">{label}</span><span className="text-mute [&>svg]:size-[19px]">{icon}</span></D.Item>;
  const cats = [...new Set(subs.map(s => s.cat))], curs = [...new Set(subs.map(s => s.cur))];
  return <D.Root dir={dir}><D.Trigger asChild>{children}</D.Trigger><D.Portal><D.Content className="menu scroller max-h-[70vh]" align="start" sideOffset={4}>
    {pick(set.mode === 'month', L('ماه', 'Month'), <CalendarDays />, () => setSettings({ mode: 'month' }))}{pick(set.mode === 'week', L('هفته', 'Week'), <CalendarRange />, () => { const [a, b] = monthRange(); if (S().week < a || S().week > b) setUI({ week: a }); setSettings({ mode: 'week' }); })}{pick(set.mode === 'list', L('فهرست', 'List'), <List />, () => setSettings({ mode: 'list' }))}
    <D.Separator />
    {pick(set.cal === 'j', L('تقویم شمسی', 'Jalali calendar'), 'ش', () => setCal('j'))}{pick(set.cal === 'g', L('تقویم میلادی', 'Gregorian calendar'), 'G', () => setCal('g'))}
    <D.Separator />
    <D.Sub><D.SubTrigger><span className="w-4">{filterOn() && <Check className="size-4" strokeWidth={3} />}</span><span className="flex-1">{L('فیلتر', 'Filter')}</span><Filter className="size-[19px] text-mute" /></D.SubTrigger><D.Portal><D.SubContent className="menu scroller max-h-[60vh]" sideOffset={-40} alignOffset={20}>
      {filterOn() && pick(false, L('پاک کردن فیلتر', 'Clear filter'), <RotateCcw />, () => setUI({ f: { cat: null, cur: null, pay: null, status: null } }))}
      {pick(f.status === 'paused', L('متوقف‌ها', 'Paused'), <Rows3 />, () => setUI({ f: { ...f, status: f.status === 'paused' ? null : 'paused' } }))}{pick(f.status === 'trial', L('رایگان‌ها', 'Trials'), <Rows3 />, () => setUI({ f: { ...f, status: f.status === 'trial' ? null : 'trial' } }))}
      <D.Separator />{curs.map(c => pick(f.cur === c, curName(c), '', () => setUI({ f: { ...f, cur: f.cur === c ? null : c } })))}
      <D.Separator />{cats.map(c => pick(f.cat === c, catName(c), '', () => setUI({ f: { ...f, cat: f.cat === c ? null : c } })))}
    </D.SubContent></D.Portal></D.Sub>
    {pick(false, L('کارت این ماه', 'Share this month'), <Share />, () => openSheet({ name: 'share' }))}
  </D.Content></D.Portal></D.Root>;
}

export function Paper() {
  const { y, m, set } = useStore(), pad = useRef<HTMLDivElement>(null), paper = useRef<HTMLDivElement>(null), turner = useMemo(() => pageTurner(pad, paper), []);
  useEffect(() => { onFlip(turner.flip); return () => { turner.stop(); onFlip(null); }; }, [turner]);
  /* Pulling the page sideways turns it under the finger. */
  const drag = useRef<{ x: number; y: number; t: Turning | null; fwd: boolean; id: number; at: number } | null>(null), WIDTH = 230;
  const down = (e: React.PointerEvent) => { if (e.button === 0 && !(e.target as Element).closest(e.pointerType === 'mouse' ? '.menu, [aria-haspopup=menu]' : '.menu')) drag.current = { x: e.clientX, y: e.clientY, t: null, fwd: true, id: e.pointerId, at: 0 }; };
  const move = (e: React.PointerEvent) => {
    const g = drag.current; if (!g || g.id !== e.pointerId) return; if (!e.buttons && !g.t) { drag.current = null; return; } const dx = e.clientX - g.x, ahead = dx * (isFa() ? 1 : -1);
    if (!g.t) {
      if (Math.abs(dx) < 11 || Math.abs(dx) < Math.abs(e.clientY - g.y) * 1.3) return; pad.current!.setPointerCapture(e.pointerId); g.fwd = ahead > 0;
      const was = { y: S().y, m: S().m, week: S().week }, wk = S().set.mode === 'week', to = wk ? null : Cal.add(was.y, was.m, g.fwd ? 1 : -1), w = was.week + (g.fwd ? 7 : -7), wp = Cal.parts(startOfWeek(w) + 3, S().set.cal);
      const next = to ? { y: to.y, m: to.m, week: (([a, b]) => S().today >= a && S().today <= b ? S().today : a)(monthRange(to.y, to.m)) } : { week: w, y: wp.y, m: wp.m };
      g.t = turner.start(g.fwd, () => flushSync(() => setUI({ ...next, bubble: null })), () => flushSync(() => setUI(was))); if (!g.t) { drag.current = null; return; }
    }
    const p = Math.max(0, Math.min(.97, (g.fwd ? ahead : -ahead) / WIDTH)); g.at = p; g.t.pose(p);
  };
  const up = () => { const g = drag.current; drag.current = null; if (g?.t) { const ok = g.at > .3; if (ok) haptic('tick'); g.t.settle(ok); } };
  return <div ref={pad} className="pad select-none" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onClickCapture={e => { if (pad.current?.querySelector('.curl')) e.stopPropagation(); }}>
    <div className="stack" aria-hidden /><div className="rings" aria-hidden>{Array.from({ length: 12 }, (_, k) => <Ring key={k} />)}</div>
    <div ref={paper} className="paper min-h-[322px]">{set.mode === 'week' ? <WeekPaper /> : <MonthPaper y={y} m={m} />}</div></div>;
}
