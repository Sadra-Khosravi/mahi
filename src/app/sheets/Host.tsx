/* One drawer, with pages that slide inside it the way iPhone screens do. */
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, X } from 'lucide-react';
import { createContext, use, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Drawer } from 'vaul';
import { L, isFa } from '../../lib/format';
import { backSheet, closeSheets } from '../../lib/actions';
import { useStore, type Sheet } from '../../lib/store';
import { cn } from '../../lib/cn';
import { IconBtn, SPRING } from '../ui/kit';
import { SubSheet } from './Sub';
import { FormSheet } from './Form';
import { AlertsSheet, OnboardSheet, PickSheet, ShareSheet, WipeSheet } from './Others';

const Foot = createContext<HTMLElement | null>(null);
/** Buttons that stay at the bottom of the sheet. */
export const Footer = ({ children }: { children: ReactNode }) => { const el = use(Foot); return el && createPortal(<div className="flex gap-2.5 border-t border-line bg-card px-5 pt-3 pb-[calc(14px+var(--bottom))] [&>*]:flex-1">{children}</div>, el); };
export const Title = ({ children }: { children: ReactNode }) => <Drawer.Title className="flex-1 truncate text-center text-[17px] font-semibold">{children}</Drawer.Title>;

const page = (s: Sheet) => { switch (s.name) { case 'sub': return <SubSheet id={s.id} />; case 'form': return <FormSheet draft={s.draft} />; case 'pick': return <PickSheet day={s.day} />; case 'alerts': return <AlertsSheet />; case 'share': return <ShareSheet />; case 'wipe': return <WipeSheet />; case 'onboard': return <OnboardSheet />; } };
const titleOf = (s: Sheet): string => ({ sub: '', form: s.name === 'form' ? s.draft.id ? L('ویرایش', 'Edit') : L('اشتراک تازه', 'New subscription') : '', pick: L('چه چیزی اضافه کنیم؟', 'What are we adding?'), alerts: L('اعلان‌ها', 'Notifications'), share: L('کارت این ماه', 'This month’s card'), wipe: L('همه چیز پاک شود؟', 'Delete everything?'), onboard: L('شروع', 'Set up') })[s.name];

export function SheetHost() {
  const { sheets } = useStore(), open = sheets.length > 0, [last, keep] = useState(sheets); if (open && sheets !== last) keep(sheets);
  const stack = open ? sheets : last, top = stack.at(-1), depth = useRef(stack.length), [foot, setFoot] = useState<HTMLDivElement | null>(null), forward = stack.length >= depth.current, k = (isFa() ? -1 : 1) * (forward ? 1 : -1); depth.current = stack.length;
  return <Drawer.Root open={open} onOpenChange={o => { if (!o) closeSheets(); }} shouldScaleBackground={innerWidth < 640} setBackgroundColorOnScale={false} repositionInputs={false}>
    <Drawer.Portal><Drawer.Overlay className="fixed inset-0 z-50 bg-[var(--dim)]" />
      <Drawer.Content aria-describedby={undefined} onOpenAutoFocus={e => { e.preventDefault(); (e.target as HTMLElement).focus?.({ preventScroll: true }); }} onPointerDownOutside={e => { if ((e.target as Element).closest?.('[data-sonner-toaster]')) e.preventDefault(); }} onInteractOutside={e => { if ((e.target as Element).closest?.('[data-sonner-toaster],.menu')) e.preventDefault(); }}
        className={cn('fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[min(92dvh,860px)] max-w-[480px] flex-col rounded-t-[30px] bg-card shadow-[0_-12px_50px_#0000002e] outline-none sm:bottom-5 sm:rounded-b-[30px]')}>
        {top && <><div className="mx-auto mt-2 h-[5px] w-9 shrink-0 rounded-full bg-fill2 dark:bg-[#4b4b50]" aria-hidden />
          <div className="flex h-12 shrink-0 items-center px-2">{stack.length > 1 ? <IconBtn label={L('برگشت', 'Back')} onClick={backSheet}><ChevronLeft className="flip-x" strokeWidth={2} /></IconBtn> : <span className="w-11" />}<Title>{titleOf(top)}</Title><IconBtn label={L('بستن', 'Close')} onClick={closeSheets}><span className="grid size-[30px] place-items-center rounded-full bg-fill dark:bg-fill2"><X className="size-[17px] text-mute" strokeWidth={2.6} /></span></IconBtn></div>
          <Foot value={foot}><div className="relative min-h-0 flex-1 overflow-hidden"><AnimatePresence mode="popLayout" initial={false} custom={k}><motion.div key={stack.length + top.name + ('id' in top ? top.id : '')} custom={k} variants={{ in: (d: number) => ({ x: `${d * 100}%`, opacity: .4 }), on: { x: 0, opacity: 1 }, out: (d: number) => ({ x: `${d * -32}%`, opacity: 0 }) }} initial="in" animate="on" exit="out" transition={SPRING} className="scroller max-h-[calc(min(92dvh,860px)-150px)] overflow-x-hidden px-5 pb-6">{page(top)}</motion.div></AnimatePresence></div></Foot>
          <div ref={setFoot} className="shrink-0 overflow-hidden empty:h-[var(--bottom)] sm:rounded-b-[30px]" /></>}
      </Drawer.Content></Drawer.Portal></Drawer.Root>;
}
