/* Small pieces used on every screen. */
import { AnimatePresence, animate, motion, useMotionValue, useTransform, type MotionValue } from 'motion/react';
import { Building2, Check, Dumbbell, Globe, House, Landmark, Languages, Server, ShieldCheck } from 'lucide-react';
import { ContextMenu, Switch as RSwitch } from 'radix-ui';
import { useEffect, useId, useRef, useState, type ComponentType, type CSSProperties, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { L, TOM, isFa, nameOf, plain } from '../../lib/format';
import { MARK, inkOn, logoOf } from '../../lib/marks';
import { haptic } from '../../lib/platform';
import { cn } from '../../lib/cn';

export const SPRING = { type: 'spring', stiffness: 430, damping: 36, mass: 1 } as const;
export const BOUNCE = { type: 'spring', stiffness: 520, damping: 22 } as const;

export const Fish = ({ className, color = '#F2552C' }: { className?: string; color?: string }) => (
  <svg viewBox="0 0 64 64" className={className} aria-hidden><g fill={color}><path fillRule="evenodd" d={MARK} /><circle cx="46.3" cy="30" r="3.1" /></g></svg>
);

const LINE: Record<string, ComponentType<{ strokeWidth?: number; className?: string }>> = { gym: Dumbbell, language: Languages, rent: House, loan: Landmark, building: Building2, vpn: ShieldCheck, domain: Globe, hosting: Server };
/** The drawn icon of rent, gym and the like as SVG text, for pictures made on a canvas. */
export function lineSVG(svc: string | null, color: string): string | null {
  const Icon = LINE[svc ?? '']; if (!Icon) return null;
  const box = document.createElement('div'), root = createRoot(box); flushSync(() => root.render(<Icon strokeWidth={2.2} />)); const svg = box.innerHTML; root.unmount();
  return svg.replace('<svg', `<svg style="color:${color}"`);
}
export function Tile({ s, size = 42, className, style }: { s: { svc?: string | null; id?: string; fa: string; en: string; color: string; glyph: string }; size?: number; className?: string; style?: CSSProperties }) {
  const logo = logoOf(s), Icon = LINE[s.svc ?? s.id ?? ''], css = { '--s': size + 'px', ...style } as CSSProperties;
  if (logo) return <span className={cn('tile', className)} style={css} aria-hidden><svg viewBox="0 0 48 48"><use href={'#l-' + logo} /></svg></span>;
  const letter = [...(s.glyph.replace(/^(si|ic):.*/, '') || nameOf(s).trim())].slice(0, 2).join('');
  return <span className={cn('tile', className)} style={{ ...css, background: s.color, color: inkOn(s.color) }} aria-hidden>
    {Icon ? <span style={{ width: size * .56, height: size * .56 }} className="[&>svg]:size-full"><Icon strokeWidth={2.2} className="ln" /></span> : <b style={{ fontSize: size * ([...letter].length > 1 ? .36 : .46), lineHeight: 1 }}>{letter || '؟'}</b>}
  </span>;
}

/** The unit beside a number that stands in its own element. */
export const Tom = () => <><span aria-hidden>{TOM()}</span><span className="sr-only">{plain(TOM())}</span></>;

/** A number whose digits roll to their new place. Works with Persian digits, always laid out left to right. */
let booted = false;
export function Rolling({ text: real, className, boot }: { text: string; className?: string; /** Rolls up from zeros the first time the app opens. */ boot?: boolean }) {
  const [zero, set] = useState(!!boot && !booted); useEffect(() => { booted = true; const t = zero && setTimeout(() => set(false), 260); return () => { if (t) clearTimeout(t); }; }, []);
  const text = zero ? real.replace(/\d/g, '0').replace(/[۰-۹]/g, '۰') : real, chars = [...text];
  return <span className={cn('num', className)}><span className="sr-only">{real}</span>
    <span className="roll" aria-hidden><AnimatePresence initial={false} mode="popLayout">
      {chars.map((ch, i) => { const d = '۰۱۲۳۴۵۶۷۸۹'.indexOf(ch), n = d >= 0 ? d : '0123456789'.indexOf(ch), key = chars.length - i;
        return <motion.span layout="position" key={key} initial={{ opacity: 0, y: '.5em' }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: '-.4em' }} transition={SPRING}>
          {n < 0 ? ch : <span className="slot"><i>{ch}</i><motion.span className="col" initial={false} animate={{ y: `${-n * 1.25}em` }} transition={{ type: 'spring', stiffness: 170, damping: 24, delay: Math.min(.12, i * .015) }}>{[...(d >= 0 ? '۰۱۲۳۴۵۶۷۸۹' : '0123456789')].map(x => <i key={x}>{x}</i>)}</motion.span></span>}
        </motion.span>; })}
    </AnimatePresence></span></span>;
}

export const Btn = ({ children, kind = 'fill', className, ...p }: { kind?: 'key' | 'fill' | 'plain' | 'bad' } & React.ButtonHTMLAttributes<HTMLButtonElement>) => (
  <button type="button" {...p} className={cn('press inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-5 text-[15.5px] font-semibold [&>svg]:size-[19px]', kind === 'key' && 'bg-key text-onkey', kind === 'fill' && 'bg-fill text-ink', kind === 'bad' && 'bg-fill text-bad', kind === 'plain' && 'text-mute', className)}>{children}</button>
);
export const IconBtn = ({ label, children, className, ...p }: { label: string } & React.ButtonHTMLAttributes<HTMLButtonElement>) => (
  <button type="button" aria-label={label} title={label} {...p} className={cn('press relative grid size-11 shrink-0 place-items-center rounded-full [&>svg]:size-6', className)}>{children}</button>
);
export const Chip = ({ on, children, className, ...p }: { on?: boolean } & React.ButtonHTMLAttributes<HTMLButtonElement>) => (
  <button type="button" aria-pressed={on} {...p} className={cn('press inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[14px] font-medium transition-colors', on ? 'bg-key text-onkey' : 'bg-fill text-ink', className)}>{children}</button>
);

export function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return <RSwitch.Root checked={on} onCheckedChange={v => { haptic('tick'); onChange(v); }} aria-label={label} className={cn('relative flex h-[31px] w-[51px] shrink-0 items-center rounded-full p-0.5 transition-colors duration-300', on ? 'justify-end bg-[light-dark(#1f9d57,#2bb66a)]' : 'justify-start bg-fill2')}>
    <RSwitch.Thumb asChild><motion.span layout transition={BOUNCE} className="block size-[27px] rounded-full bg-white shadow-[0_2px_6px_#00000038]" /></RSwitch.Thumb></RSwitch.Root>;
}
export function Segment<T extends string>({ value, options, onChange, label, className }: { value: T; options: [T, ReactNode][]; onChange: (v: T) => void; label: string; className?: string }) {
  const id = useId();
  return <div role="group" aria-label={label} className={cn('relative inline-flex rounded-full bg-fill2 p-[3px]', className)}>{options.map(([v, t]) =>
    <button type="button" key={v} aria-pressed={v === value} onClick={() => { if (v !== value) { haptic('tick'); onChange(v); } }} className={cn('relative min-h-[34px] flex-1 rounded-full px-3.5 text-[14px] whitespace-nowrap', v === value ? 'font-semibold' : 'font-medium text-mute')}>
      {v === value && <motion.span layoutId={id} transition={SPRING} className="absolute inset-0 rounded-full bg-[light-dark(#fff,#5c5c61)] shadow-[0_1px_4px_#00000024]" />}<span className="relative">{t}</span></button>)}</div>;
}

export const Group = ({ title, note, children, className }: { title?: ReactNode; note?: ReactNode; children: ReactNode; className?: string }) => (
  <section className={cn('mb-6', className)}>{title && <h2 className="mb-1.5 px-4 text-[13.5px] font-medium text-mute">{title}</h2>}
    <div className="overflow-hidden rounded-[20px] bg-fill [&>*+*]:border-t [&>*+*]:border-line">{children}</div>{note && <p className="mt-2 px-4 text-[13px] leading-relaxed text-mute">{note}</p>}</section>
);
/** Settings rows with the small coloured squares people know from iPhone and Telegram. */
export function Cell({ icon, color, title, sub, end, onClick, danger, chevron }: { icon?: ReactNode; color?: string; title: ReactNode; sub?: ReactNode; end?: ReactNode; onClick?: () => void; danger?: boolean; chevron?: boolean }) {
  const inner = <>{icon && <span className="grid size-[30px] shrink-0 place-items-center rounded-[8.5px] text-white [&>svg]:size-[18px]" style={{ background: color }}>{icon}</span>}
    <span className="min-w-0 flex-1 text-start"><span className={cn('block text-[16px]', danger && 'text-bad')}>{title}</span>{sub && <span className="block text-[13px] leading-snug text-mute">{sub}</span>}</span>
    {end}{chevron && <svg viewBox="0 0 8 14" className="flip-x h-3 w-2 shrink-0 text-faint" aria-hidden><path d="m1 1 6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>}</>;
  const cls = 'flex min-h-[52px] w-full items-center gap-3 px-4 py-2';
  return onClick ? <button type="button" onClick={onClick} className={cn(cls, 'transition-colors active:bg-fill2')}>{inner}</button> : <div className={cls}>{inner}</div>;
}

export const Empty = ({ title, text, children }: { title: string; text: string; children?: ReactNode }) => (
  <div className="mx-auto flex max-w-xs flex-col items-center px-4 py-10 text-center"><motion.div animate={{ y: [0, -7, 0], rotate: [0, -4, 0] }} transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}><Fish className="flip-x size-16" /></motion.div>
    <h3 className="mt-4 text-[18px] font-semibold">{title}</h3><p className="mt-1 text-[15px] text-mute">{text}</p>{children && <div className="mt-5">{children}</div>}</div>
);
export const Tag = ({ children, tone }: { children: ReactNode; tone?: 'bad' | 'warn' | 'good' }) => <span className={cn('inline-block rounded-md bg-fill2 px-1.5 py-px align-middle text-[11.5px] font-semibold', tone ? ({ bad: 'text-bad', warn: 'text-warn', good: 'text-good' })[tone] : 'text-mute')}>{children}</span>;

export interface MenuItem { label: string; icon: ReactNode; run: () => void; danger?: boolean; line?: boolean }
/** Long press on a phone, right click on a computer. */
export const Hold = ({ items, children }: { items: MenuItem[]; children: ReactNode }) => (
  <ContextMenu.Root><ContextMenu.Trigger asChild>{children}</ContextMenu.Trigger><ContextMenu.Portal><ContextMenu.Content className="menu" onCloseAutoFocus={e => e.preventDefault()}>
    {items.map((m, i) => [m.line && <ContextMenu.Separator key={'s' + i} />, <ContextMenu.Item key={i} onSelect={m.run} className={m.danger ? 'text-bad' : ''}><span className="flex-1">{m.label}</span><span className="[&>svg]:size-5">{m.icon}</span></ContextMenu.Item>])}
  </ContextMenu.Content></ContextMenu.Portal></ContextMenu.Root>
);

export interface Swipe { label: string; icon: ReactNode; color: string; run: () => void }
/** A row that can be pulled to either side, as in a chat list. `start` appears where reading starts. */
export function SwipeRow({ start, end, children, onOpen, className, label }: { start?: Swipe; end?: Swipe; children: ReactNode; onOpen: () => void; className?: string; label?: string }) {
  const x = useMotionValue(0), dragged = useRef(false), armed = useRef(0), dir = isFa() ? -1 : 1, AT = 84;
  const op = useTransform(x, v => Math.min(1, Math.abs(v) / 30)), scale = useTransform(x, v => Math.abs(v) > AT ? 1.16 : .6 + Math.min(1, Math.abs(v) / AT) * .4);
  const s1 = useTransform(x, v => v * dir > 0 ? 'flex' : 'none'), s2 = useTransform(x, v => v * dir < 0 ? 'flex' : 'none');
  const side = (s: Swipe, show: typeof s1, cls: string) => <motion.span style={{ display: show, opacity: op, background: s.color }} className={cn('absolute inset-0 items-center px-6 text-white', cls)} aria-hidden><motion.span style={{ scale }} className="flex flex-col items-center gap-0.5 text-[11.5px] font-semibold [&>svg]:size-6">{s.icon}{s.label}</motion.span></motion.span>;
  return <div className={cn('relative overflow-hidden', className)}>
    {start && side(start, s1, 'justify-start')}{end && side(end, s2, 'justify-end')}
    <motion.div drag="x" dragDirectionLock dragConstraints={{ left: 0, right: 0 }} dragElastic={{ left: (dir > 0 ? end : start) ? .62 : 0, right: (dir > 0 ? start : end) ? .62 : 0 }} dragMomentum={false} style={{ x, touchAction: 'pan-y' }} className="relative bg-bg"
      onDragStart={() => { dragged.current = true; armed.current = 0; }} onDrag={() => { const a = Math.abs(x.get()) > AT ? 1 : 0; if (a !== armed.current) { armed.current = a; haptic('tick'); } }}
      onDragEnd={() => { const v = x.get() * dir; if (v > AT) start?.run(); else if (v < -AT) end?.run(); animate(x, 0, SPRING); setTimeout(() => { dragged.current = false; }, 60); }}>
      <button type="button" aria-label={label} onClick={() => { if (!dragged.current) onOpen(); }} className="flex w-full items-center gap-3.5 py-2.5 text-start transition-opacity active:opacity-60">{children}</button>
    </motion.div></div>;
}

export const CheckDot = ({ className }: { className?: string }) => <span className={cn('grid size-[18px] place-items-center rounded-full bg-[light-dark(#1f9d57,#2bb66a)] text-white', className)}><Check strokeWidth={3.5} className="size-3" /></span>;

/** A few bubbles rise from where the person tapped, and one small fish with them. */
export function bubbles(from?: Element | null) {
  if (!from || matchMedia('(prefers-reduced-motion:reduce)').matches) return; const r = from.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  for (let i = 0; i < 15; i++) {
    const d = document.createElement('span'), s = 5 + Math.random() * 13, dx = (Math.random() - .5) * 170, dy = -70 - Math.random() * 150; d.className = 'pop-dot';
    d.style.cssText = `left:${cx - s / 2}px;top:${cy - s / 2}px;width:${s}px;height:${s}px;${i % 3 ? 'border:1.5px solid #f2552c' : 'background:#f2552c'}`; document.body.append(d);
    d.animate([{ transform: 'translate(0,0) scale(.2)', opacity: 1 }, { transform: `translate(${dx * .7}px,${dy * .75}px) scale(1)`, opacity: 1, offset: .55 }, { transform: `translate(${dx}px,${dy}px) scale(1.25)`, opacity: 0 }], { duration: 800 + Math.random() * 600, easing: 'cubic-bezier(.15,.75,.4,1)' }).onfinish = () => d.remove();
  }
  const f = document.createElement('span'); f.className = 'pop-dot'; f.style.cssText = `left:${cx - 20}px;top:${cy - 20}px;width:40px;height:40px;border-radius:0`; f.innerHTML = `<svg viewBox="0 0 64 64"><path fill="#f2552c" fill-rule="evenodd" d="${MARK}"/><circle cx="46.3" cy="30" r="3.1" fill="#f2552c"/></svg>`; document.body.append(f);
  const k = isFa() ? -1 : 1; f.animate([{ transform: `translate(0,0) scale(${k * .3},.3) rotate(-50deg)`, opacity: 0 }, { transform: `translate(${k * 30}px,-120px) scale(${k * 1.1},1.1) rotate(-20deg)`, opacity: 1, offset: .4 }, { transform: `translate(${k * 74}px,-20px) scale(${k * .7},.7) rotate(62deg)`, opacity: 0 }], { duration: 1050, easing: 'cubic-bezier(.3,.6,.5,1)' }).onfinish = () => f.remove();
}

/** How far the page has been scrolled. */
export function useScrolled(): MotionValue<number> {
  const y = useMotionValue(0); useEffect(() => { const m = document.querySelector('main'); if (!m) return; const f = () => y.set(m.scrollTop); m.addEventListener('scroll', f, { passive: true }); return () => m.removeEventListener('scroll', f); }, [y]); return y;
}
/** The thin bar that takes over the title once the large one has scrolled away. */
export function TitleBar({ children, y, at = 44 }: { children: ReactNode; y: MotionValue<number>; at?: number }) {
  const opacity = useTransform(y, [at - 14, at + 8], [0, 1]), up = useTransform(y, [at - 14, at + 14], [12, 0]), op = useTransform(y, [at, at + 18], [0, 1]);
  return <div className="pointer-events-none sticky top-0 z-20 h-0" aria-hidden><motion.div style={{ opacity }} className="absolute top-0 left-1/2 w-screen -translate-x-1/2 border-b border-line bg-[color-mix(in_srgb,var(--bg)_84%,transparent)] pt-[var(--top)] backdrop-blur-xl backdrop-saturate-150"><motion.span style={{ y: up, opacity: op }} className="flex h-11 items-center justify-center gap-1.5 text-[17px] font-semibold">{children}</motion.span></motion.div></div>;
}
export const LargeTitle = ({ children }: { children: ReactNode }) => { const y = useScrolled(); return <><TitleBar y={y}>{children}</TitleBar><h1 className="pt-2 text-[32px] font-bold tight">{children}</h1></>; };

/** Text that is announced but not shown */
export const Say = ({ children }: { children: ReactNode }) => <span className="sr-only">{children}</span>;
export const useEsc = (on: boolean, fn: () => void) => useEffect(() => { if (!on) return; const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); fn(); } }; addEventListener('keydown', k, true); return () => removeEventListener('keydown', k, true); }, [on, fn]);
export const comma = () => L('، ', ', ');
