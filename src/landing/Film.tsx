import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { Play, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { L } from '../lib/format';
import { EnsanicName } from '../app/ui/Ensanic';

const file = (g: Record<string, unknown>, name: string) => g[`./media/${name}`] as string, all = import.meta.glob('./media/*', { query: '?url', import: 'default', eager: true });

/** A film as a local address. Safari only plays files served in pieces, which this host doesn't do, so the whole file is fetched first. */
function useFilm(name: string, on: boolean) {
  const [src, set] = useState(''); useEffect(() => { if (!on) return; let url = '', gone = false; const stop = new AbortController();
    fetch(file(all, name), { signal: stop.signal }).then(r => r.ok ? r.blob() : Promise.reject()).then(b => { if (gone) return; url = URL.createObjectURL(b); set(url); }).catch(() => {}); return () => { gone = true; stop.abort(); if (url) URL.revokeObjectURL(url); set(''); }; }, [name, on]); return src;
}
/** True once the element has come near the screen; the second value says if it is on it now. */
function useNear(ref: React.RefObject<Element | null>) {
  const [near, setNear] = useState(false), [here, setHere] = useState(false);
  useEffect(() => { const a = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); a.disconnect(); } }, { rootMargin: '300px' }), b = new IntersectionObserver(([e]) => setHere(e.isIntersecting), { threshold: .25 }); a.observe(ref.current!); b.observe(ref.current!); return () => { a.disconnect(); b.disconnect(); }; }, []); return [near, here] as const;
}
function Loop({ name, poster, label, className }: { name: string; poster: string; label: string; className?: string }) {
  const box = useRef<HTMLSpanElement>(null), v = useRef<HTMLVideoElement>(null), calm = useReducedMotion(), [near, here] = useNear(box), src = useFilm(name, near), [on, set] = useState(!calm);
  useEffect(() => { const e = v.current!; if (src && on && here) e.play().catch(() => {}); else e.pause(); }, [src, on, here]);
  return <span ref={box} className={className}><video ref={v} src={src || undefined} poster={file(all, poster)} muted loop playsInline disablePictureInPicture aria-hidden className="block size-full object-cover" />
    <button type="button" aria-pressed={on} aria-label={label} onClick={() => set(!on)} className="absolute inset-0 grid place-items-center rounded-[inherit]">{!on && <motion.span initial={{ scale: .6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="grid size-16 place-items-center rounded-full bg-[#0d0d0fcc] text-white"><Play className="size-7 translate-x-0.5" fill="currentColor" strokeWidth={0} /></motion.span>}</button></span>;
}

/** The app, filmed, in a phone that stands up as the page scrolls. */
export function Phone({ lang, theme }: { lang: string; theme: string }) {
  const ref = useRef<HTMLDivElement>(null), calm = useReducedMotion(), { scrollYProgress: p } = useScroll({ target: ref, offset: ['start 1', 'start .18'] }), rotateX = useTransform(p, [0, 1], [34, 0]), scale = useTransform(p, [0, 1], [.9, 1]), n = `app-${lang}-${theme}`;
  return <div ref={ref} className="perspective-[1400px]"><motion.div style={calm ? undefined : { rotateX, scale, transformOrigin: '50% 0%' }} className="phone" dir="ltr"><span className="key" style={{ left: -3, top: '19%', height: '4%' }} /><span className="key" style={{ left: -3, top: '26%', height: '7%' }} /><span className="key" style={{ left: -3, top: '35%', height: '7%' }} /><span className="key" style={{ right: -3, top: '29%', height: '11%', transform: 'scaleX(-1)' }} />
    <div className="body"><div className="screen"><span className="island" aria-hidden /><Loop key={n} name={n + '.mp4'} poster={n + '.webp'} label={L('پخش فیلم برنامه', 'Play the film of the app')} className="block size-full" /></div></div></motion.div></div>;
}

/** The teaser, large and with sound. */
export function Teaser({ close }: { close: () => void }) {
  const box = useRef<HTMLDialogElement>(null), v = useRef<HTMLVideoElement>(null), [cut] = useState(() => innerHeight > innerWidth ? 'tall' : 'wide'), src = useFilm(`teaser-${cut}.mp4`, true);
  useEffect(() => { box.current!.showModal(); }, []); useEffect(() => { const e = v.current!; if (src) e.play().catch(() => { e.muted = true; e.play().catch(() => {}); }); }, [src]);
  return <dialog ref={box} onClose={close} onClick={e => { if (e.target === e.currentTarget) box.current!.close(); }} aria-label={L('تیزر ماهی', 'The Mahi teaser')} className="teaser"><video ref={v} src={src || undefined} controls={!!src} playsInline className={cut} />{!src && <span className="wait" role="status" aria-label={L('در حال آماده شدن', 'Loading')} />}
    <button type="button" onClick={() => box.current!.close()} aria-label={L('بستن', 'Close')} className="press absolute end-4 top-[calc(16px+var(--top))] grid size-12 place-items-center rounded-full bg-[#ffffff26] text-white"><X className="size-6" /></button></dialog>;
}
export function TeaserCard({ open }: { open: () => void }) {
  return <section className="mx-auto mt-24 max-w-[1080px] px-5"><div className="group relative isolate aspect-video overflow-hidden rounded-[32px] bg-black"><Peek />
    <button type="button" onClick={open} className="absolute inset-0 grid place-items-center text-white"><span className="press inline-flex min-h-14 items-center gap-2.5 rounded-full bg-[#ffffff29] px-7 text-[17px] font-semibold backdrop-blur-md transition-transform group-hover:scale-105"><Play className="size-5" fill="currentColor" strokeWidth={0} />{L('دیدن تیزر', 'Watch the teaser')}</span></button></div></section>;
}
function Peek() {
  const box = useRef<HTMLSpanElement>(null), v = useRef<HTMLVideoElement>(null), calm = useReducedMotion(), [near, here] = useNear(box), src = useFilm('teaser-peek.mp4', near && !calm);
  useEffect(() => { const e = v.current!; if (src && here) e.play().catch(() => {}); else e.pause(); }, [src, here]);
  return <span ref={box} className="absolute inset-0 -z-10 block"><video ref={v} src={src || undefined} poster={file(all, 'teaser.webp')} muted loop playsInline disablePictureInPicture aria-hidden tabIndex={-1} className="size-full object-cover" /></span>;
}
export const PoweredBy = () => <a href="https://github.com/Ensanic" target="_blank" rel="noreferrer" className="press inline-flex min-h-12 items-center gap-3 rounded-full px-5 text-[15px] text-mute">{L('قدرت‌گرفته از', 'Powered by')}<EnsanicName className="h-[17px] w-auto text-ink" /></a>;
