/* The bubble that grows out of a day.
   Its outline is one path: a ring around the day number, a concave neck, and a rounded card.
   One spring drives all of it, so the shape stays joined at every moment. */
import { animate, motion, useMotionValue, useTransform } from 'motion/react';
import { Plus } from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Cal } from '../../lib/engine';
import { L, N, fmtDate, money, nameOf, nf, plain, tmoney } from '../../lib/format';
import { openSheet } from '../../lib/actions';
import { billed, items, total } from '../../lib/select';
import { setUI, useStore } from '../../lib/store';
import { cn } from '../../lib/cn';
import { CheckDot, Tile, Tom, comma, useEsc } from './kit';

const R = 23, GAP = 2, ROUND = 18, NECK = 30, clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), mix = (a: number, b: number, p: number) => a + (b - a) * p;

/** Outline of the bubble, drawn as if the card sits above the day; `s` = -1 mirrors it below. */
export function outline(cx: number, cy: number, x0: number, x1: number, h: number, p: number, s: 1 | -1) {
  const a = mix(cx - R, x0, p), b = mix(cx + R, x1, p), H = Math.max(1, h * p), y1 = cy - s * (R + GAP), y0 = y1 - s * H, up = s > 0;
  const top = Math.min(ROUND, H / 2, (b - a) / 2), cw = up ? 1 : 0, cc = up ? 0 : 1, f = (n: number) => n.toFixed(2);
  const side = (w: number) => { // w: distance from the day to this edge of the card
    if (w < R + 1.5) return null; const r = Math.min(ROUND, H / 2, w - 6), dx = clamp(w - r, 0, NECK), rf = 1 + dx * dx / (4 * (R + 1)), fy = y1 + s * rf, k = R / (R + rf);
    return { r, dx, rf, tx: dx * k, ty: cy + (fy - cy) * k };
  };
  const right = side(b - cx), left = side(cx - a);
  let d = `M${f(a + top)} ${f(y0)}H${f(b - top)}A${top} ${top} 0 0 ${cw} ${f(b)} ${f(y0 + s * top)}`;
  d += right ? `V${f(y1 - s * right.r)}A${f(right.r)} ${f(right.r)} 0 0 ${cw} ${f(b - right.r)} ${f(y1)}H${f(cx + right.dx)}A${f(right.rf)} ${f(right.rf)} 0 0 ${cc} ${f(cx + right.tx)} ${f(right.ty)}` : `L${f(cx + R)} ${f(cy)}`;
  d += left ? `A${R} ${R} 0 ${right || left ? 1 : 0} ${cw} ${f(cx - left.tx)} ${f(left.ty)}A${f(left.rf)} ${f(left.rf)} 0 0 ${cc} ${f(cx - left.dx)} ${f(y1)}H${f(a + left.r)}A${f(left.r)} ${f(left.r)} 0 0 ${cw} ${f(a)} ${f(y1 - s * left.r)}` : `A${R} ${R} 0 ${right ? 1 : 0} ${cw} ${f(cx - R)} ${f(cy)}`;
  return d + `V${f(y0 + s * top)}A${top} ${top} 0 0 ${cw} ${f(a + top)} ${f(y0)}Z`;
}

export function DayBubble() {
  const { bubble, set } = useStore();
  const [shownFor, keep] = useState(bubble); if (bubble && bubble !== shownFor) keep(bubble);
  if (!shownFor) return null;
  return createPortal(<Body key={shownFor.day} {...shownFor} open={!!bubble} lang={set.lang} gone={() => keep(null)} />, document.body);
}
function Body({ day, rect, open, gone }: { day: number; rect: DOMRect; open: boolean; lang: string; gone: () => void }) {
  const p = useMotionValue(0), box = useRef<HTMLDivElement>(null), [h, setH] = useState(0);
  const list = items(day, day), t = total(billed(list)), page = document.querySelector('.paper')?.getBoundingClientRect();
  const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2, room = Math.min(innerWidth - 12, page?.right ?? innerWidth), from = Math.max(12, page?.left ?? 12);
  let x0 = from + 11, x1 = room - 11; if (cx - x0 < R + NECK + 4) x0 = Math.min(x0, cx - R); if (x1 - cx < R + NECK + 4) x1 = Math.max(x1, cx + R);
  // Close to an edge the card's side runs straight down into the ring, so its edge must meet it exactly.
  if (cx - x0 < R + 14) x0 = cx - R; if (x1 - cx < R + 14) x1 = cx + R;
  const above = cy - R - 16 > Math.min(h || 180, 260) || cy > innerHeight * .55, s = above ? 1 : -1, max = above ? cy - R - 20 : innerHeight - cy - R - 100;
  useLayoutEffect(() => { setH(Math.min(max, box.current!.offsetHeight)); }, [max, list.length, day]);
  const close = useCallback(() => setUI({ bubble: null }), []);
  useEsc(open, close);
  useEffect(() => { if (!h) return; const c = animate(p, open ? 1 : 0, open ? { type: 'spring', stiffness: 330, damping: 29 } : { type: 'spring', stiffness: 420, damping: 40, restDelta: .004 }); if (!open) c.then(gone); return () => c.stop(); }, [open, h > 0]);
  useEffect(() => { if (!open) return; const off = () => close(); addEventListener('resize', off); document.querySelectorAll('.scroller').forEach(e => e.addEventListener('scroll', off, { once: true })); return () => { removeEventListener('resize', off); document.querySelectorAll('.scroller').forEach(e => e.removeEventListener('scroll', off)); }; }, [open]);
  useEffect(() => { if (h && open) { const back = document.activeElement as HTMLElement | null; box.current?.focus({ preventScroll: true }); return () => back?.focus?.({ preventScroll: true }); } }, [h > 0]);
  const d = useTransform(p, v => outline(cx, cy, x0, x1, h, Math.max(0, v), s)), dim = useTransform(p, [0, 1], [0, 1]), dot = useTransform(p, [0, .35], [.4, 1]), ring = useTransform(p, [0, .12], [0, 1]);
  const seen = useTransform(p, [.8, 1], [0, 1]), lift = useTransform(p, [.55, 1], [s * 14, 0]);
  const late = list.some(i => i.st === 'late');
  return <div className="fixed inset-0 z-40" style={{ pointerEvents: open ? 'auto' : 'none' }}>
    <motion.div className="absolute inset-0 bg-[var(--dim)]" style={{ opacity: dim }} onClick={close} />
    <motion.svg className="pointer-events-none absolute inset-0 size-full overflow-visible" style={{ opacity: ring, filter: 'drop-shadow(0 10px 26px #0000002e)' }} aria-hidden><motion.path d={d} fill="light-dark(#fff,#2c2c2e)" /></motion.svg>
    <motion.div aria-hidden className={cn('num pointer-events-none absolute grid size-[34px] place-items-center rounded-full pt-px text-[15px] font-semibold', late ? 'bg-bad text-white dark:text-black' : 'bg-key text-onkey')} style={{ left: cx - 17, top: cy - 17, scale: dot, opacity: ring }}>{N(Cal.parts(day, useStore.getState().set.cal).d)}</motion.div>
    <motion.div ref={box} role="dialog" aria-modal aria-label={fmtDate(day, { wd: true })} tabIndex={-1} className="scroller absolute max-w-full px-[17px] outline-none"
      style={{ left: x0, width: x1 - x0, maxHeight: max, ...(above ? { bottom: innerHeight - (cy - R - GAP) } : { top: cy + R + GAP }), opacity: seen, y: lift }}
      onKeyDown={e => { if (e.key !== 'Tab') return; const f = [...box.current!.querySelectorAll<HTMLElement>('button')], i = f.indexOf(document.activeElement as HTMLElement); e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length]?.focus(); }}>
      <div className="flex min-h-[50px] items-center justify-between gap-3 border-b border-line text-[16.500px] font-semibold"><span>{fmtDate(day)}</span>{list.length ? <b className="num text-[17.500px] font-semibold">{nf(Math.round(t))} <small className="text-[12px] font-medium text-mute"><Tom /></small></b> : <span className="text-[14px] font-medium text-mute">{fmtDate(day, { c: useStore.getState().set.cal === 'j' ? 'g' : 'j' })}</span>}</div>
      <div className="py-1.5">{list.map(i => <button key={i.s.id} type="button" onClick={() => openSheet({ name: 'sub', id: i.s.id })} className="flex min-h-[46px] w-full items-center gap-3 text-start active:opacity-50">
        <span className="relative">{<Tile s={i.s} size={30} />}{i.st === 'done' && <CheckDot className="absolute -end-1.5 -bottom-1 size-[15px] ring-2 ring-[light-dark(#fff,#2c2c2e)] [&>svg]:size-2.5" />}</span>
        <span className={cn('min-w-0 flex-1 truncate text-[16px]', i.st === 'skip' && 'text-mute line-through')}>{nameOf(i.s)}{i.st === 'late' && <span className="text-[13px] text-bad">{comma()}{L('عقب‌افتاده', 'overdue')}</span>}</span>
        <span className="num text-[15px] text-mute">{i.cur === 'IRT' ? nf(i.amount) : money(i.amount, i.cur)}</span></button>)}
        <button type="button" onClick={() => openSheet({ name: 'pick', day })} className="flex min-h-[44px] w-full items-center gap-3 text-start text-[15px] text-mute active:opacity-50"><span className="grid size-[30px] place-items-center rounded-[8px] bg-fill dark:bg-[#434347]"><Plus className="size-[17px]" /></span>{list.length ? L('افزودن در این روز', 'Add on this day') : L('این روز خالی است؛ چیزی اضافه کن', 'Nothing due. Add something')}</button></div>
    </motion.div>
    <span className="sr-only" aria-live="polite">{open ? `${fmtDate(day, { wd: true })}، ${plain(tmoney(t))}` : ''}</span>
  </div>;
}
