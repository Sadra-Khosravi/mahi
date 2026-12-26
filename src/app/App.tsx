import { AnimatePresence, MotionConfig, motion, type TargetAndTransition } from 'motion/react';
import { CalendarDays, ChartNoAxesColumn, Layers, Plus, Settings2 } from 'lucide-react';
import { Direction } from 'radix-ui';
import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { Toaster } from 'sonner';
import { cn } from '../lib/cn';
import { L, N } from '../lib/format';
import { goBack, goTo, openSheet, step, tick } from '../lib/actions';
import { closeByBack, haptic, onBack } from '../lib/platform';
import { unseen } from '../lib/select';
import { PREVIEW, S, setUI, useStore, type Tab } from '../lib/store';
import { applyLook } from './theme';
import { BOUNCE } from './ui/kit';
import { CalendarView } from './views/Calendar';
import { SubsView, focusSearch } from './views/Subs';
import { InsightsView } from './views/Insights';
import { SettingsView } from './views/Settings';
import { SheetHost } from './sheets/Host';
import { DayBubble } from './ui/DayBubble';
import { StoryHost } from './ui/Story';
import { StatusBar } from './preview';

const ORDER: Tab[] = ['cal', 'subs', 'ins', 'set'];
/* The leading edge arrives first and the other follows, so the pill stretches like a drop. */
function Pill({ at }: { at: number }) {
  const was = useRef(at), right = at > was.current; useEffect(() => { was.current = at; }, [at]);
  const quick = { type: 'spring', stiffness: 520, damping: 38 } as const, slow = { type: 'spring', stiffness: 210, damping: 24 } as const;
  return <span className="absolute inset-1" aria-hidden><motion.span initial={false} animate={{ left: `${at * 25}%`, right: `${75 - at * 25}%` }} transition={{ left: right ? slow : quick, right: right ? quick : slow }} className="absolute inset-y-0 rounded-full bg-[light-dark(#0000000f,#ffffff1f)]" /></span>;
}
function TabBar() {
  const { tab, set } = useStore(), n = unseen(), names: Record<Tab, [string, ReactNode, TargetAndTransition]> = {
    cal: [L('تقویم', 'Calendar'), <CalendarDays />, { rotate: [0, -10, 8, 0], y: [0, -3, 0] }], subs: [L('اشتراک‌ها', 'Subscriptions'), <Layers />, { y: [0, -5, 1, 0], scale: [1, 1.12, 1] }],
    ins: [L('تحلیل', 'Insights'), <ChartNoAxesColumn />, { scaleY: [1, .5, 1.2, 1] }], set: [L('تنظیمات', 'Settings'), <Settings2 />, { rotate: [0, 180] }] };
  void set; return <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center px-3 pb-[calc(12px+var(--bottom))]">
    <div className="pointer-events-auto flex items-center gap-2"><nav aria-label={L('بخش‌ها', 'Sections')} className="relative flex rounded-full bg-[color-mix(in_srgb,var(--card)_94%,transparent)] p-1 shadow-[0_0_0_.5px_var(--line),0_10px_34px_-6px_#0000003d] backdrop-blur-2xl backdrop-saturate-150">
      <Pill at={set.lang === 'fa' ? 3 - ORDER.indexOf(tab) : ORDER.indexOf(tab)} />
      {ORDER.map(t => { const [name, icon, wiggle] = names[t], on = t === tab; return <button key={t} type="button" aria-current={on ? 'page' : undefined} onClick={() => { if (on) document.querySelector('main')?.scrollTo({ top: 0, behavior: 'smooth' }); else { haptic('tick'); setUI({ tab: t, bubble: null }); } }} className="relative flex h-[54px] w-[clamp(62px,18.500vw,74px)] flex-col items-center justify-center gap-px rounded-full">
        <motion.span key={on ? 'on' : 'off'} animate={on ? wiggle : {}} transition={{ duration: .5, ease: 'easeOut' }} className={cn('relative [&>svg]:size-[23px]', !on && 'text-mute')}>{icon}{t === 'cal' && n > 0 && !on && <i className="absolute -end-0.5 -top-0.5 size-2 rounded-full bg-[#d92f1c]" aria-label={L(`${N(n)} اعلان تازه`, `${n} new notifications`)} />}</motion.span><span className={cn('relative text-[10.500px] leading-tight font-medium', on ? 'font-semibold' : 'text-mute')}>{name}</span></button>; })}</nav>
      <motion.button type="button" whileTap={{ scale: .86, rotate: 90 }} transition={BOUNCE} onClick={() => openSheet({ name: 'pick' })} aria-label={L('افزودن اشتراک', 'Add subscription')} className="grid size-[60px] place-items-center rounded-full bg-key text-onkey shadow-[0_10px_28px_-6px_#00000066]"><Plus className="size-7" strokeWidth={2.2} /></motion.button></div></div>;
}

export function App() {
  const { tab, set, sheets, bubble } = useStore(), main = useRef<HTMLElement>(null), before = useRef(tab), was = useRef(0), way = Math.sign(ORDER.indexOf(tab) - ORDER.indexOf(before.current)) * (set.lang === 'fa' ? -1 : 1);
  useLayoutEffect(applyLook, [set.lang, set.theme]);
  if (before.current !== tab && main.current) was.current = main.current.scrollTop;
  /* The new page starts at its top; the one leaving keeps its place while it fades. */
  useLayoutEffect(() => { before.current = tab; const m = main.current!; for (const e of m.querySelectorAll<HTMLElement>(':scope > * > [data-tab]')) e.style.translate = e.dataset.tab === tab ? '' : `0 ${-was.current}px`; m.scrollTo(0, 0); }, [tab]);
  useEffect(() => { if (PREVIEW) return; tick(); const t = setInterval(tick, 60000), v = () => { if (!document.hidden) tick(); }; document.addEventListener('visibilitychange', v); return () => { clearInterval(t); document.removeEventListener('visibilitychange', v); }; }, []);
  useEffect(() => onBack(goBack), []);
  const open = sheets.length + (bubble ? 1 : 0); useEffect(() => { if (open && !PREVIEW) return closeByBack(goBack); }, [open]);
  useEffect(() => { if (!S().set.onboarded) { const t = setTimeout(() => setUI({ sheets: [{ name: 'onboard' }] }), 700); return () => clearTimeout(t); } }, []);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (S().sheets.length || S().bubble || S().story || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('.menu') || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement).tagName)) return;
      const fwd = L('ArrowLeft', 'ArrowRight'), back = L('ArrowRight', 'ArrowLeft');                              // in Persian the next page is on the left
      if (S().tab === 'cal' && (e.key === fwd || e.key === back)) { e.preventDefault(); step(e.key === fwd ? 1 : -1); }
      else if (e.code === 'KeyT') { if (S().tab !== 'cal') setUI({ tab: 'cal' }); goTo(S().today); } else if (e.code === 'KeyN') { e.preventDefault(); openSheet({ name: 'pick' }); } else if (e.code === 'Slash') { e.preventDefault(); focusSearch(); setUI({ tab: 'subs' }); }
    };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  }, []);
  const View = { cal: CalendarView, subs: SubsView, ins: InsightsView, set: SettingsView }[tab];
  return <MotionConfig reducedMotion="user"><Direction.Provider dir={set.lang === 'fa' ? 'rtl' : 'ltr'}>
    <div data-vaul-drawer-wrapper className="h-dvh overflow-hidden">{PREVIEW && <StatusBar />}
      <main ref={main} className="scroller relative h-full overflow-x-hidden"><AnimatePresence mode="popLayout" initial={false} custom={way}><motion.div key={tab} custom={way} variants={{ in: (d: number) => ({ opacity: 0, x: d * 36 }), on: { opacity: 1, x: 0 }, out: (d: number) => ({ opacity: 0, x: d * -36 }) }} initial="in" animate="on" exit="out" transition={{ type: 'spring', stiffness: 460, damping: 40 }} className={cn('mx-auto w-full max-w-[440px]', { cal: 'lg:max-w-[960px]', ins: 'lg:max-w-[900px]', subs: 'lg:max-w-[600px]', set: 'lg:max-w-[560px]' }[tab], 'pb-[calc(110px+var(--bottom))]', 'pt-[calc(8px+var(--top))]')}><div data-tab={tab}><View /></div></motion.div></AnimatePresence></main>
      <TabBar /></div>
    <DayBubble /><SheetHost /><StoryHost />
    <Toaster dir={set.lang === 'fa' ? 'rtl' : 'ltr'} theme={document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'} position={sheets.length ? 'top-center' : 'bottom-center'} offset={sheets.length ? 16 : 92} mobileOffset={sheets.length ? { top: 'calc(12px + var(--top))' } : { bottom: 'calc(88px + var(--bottom))' }} visibleToasts={1} toastOptions={{ classNames: { toast: '!rounded-[18px] !border-0 !bg-[light-dark(#1c1c1e,#f5f5f7)] !text-[light-dark(#fff,#0d0d0f)] !text-[15px] !font-medium !min-h-[52px] !shadow-[0_14px_40px_-10px_#0007]', actionButton: '!bg-transparent !text-[15px] !font-semibold !text-[light-dark(#7cc4ff,#0a63c9)] !h-9 !px-2' } }} />
  </Direction.Provider></MotionConfig>;
}
