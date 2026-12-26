import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { L } from '../lib/format';
import { EnsanicName } from '../app/ui/Ensanic';

const file = (g: Record<string, unknown>, name: string) => g[`./media/${name}`] as string, all = import.meta.glob('./media/*', { query: '?url', import: 'default', eager: true });

/** A film as a local address. Safari only plays files served in pieces, which this host doesn't do, so the whole file is fetched first. */
function useFilm(name: string, on: boolean) {
  const [src, set] = useState(''); useEffect(() => { if (!on) return; let url = '', gone = false; const stop = new AbortController();
    requestAnimationFrame(() => document.fonts.ready.then(() => { if (!gone) load(); })); const load = () => fetch(file(all, name), { signal: stop.signal }).then(r => r.ok ? r.blob() : Promise.reject()).then(b => { if (gone) return; url = URL.createObjectURL(b); set(url); }).catch(() => {}); return () => { gone = true; stop.abort(); if (url) URL.revokeObjectURL(url); set(''); }; }, [name, on]); return src;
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

export const PoweredBy = () => <a href="https://github.com/Ensanic" target="_blank" rel="noreferrer" className="press inline-flex min-h-12 items-center gap-3 rounded-full px-5 text-[15px] text-mute">{L('قدرت‌گرفته از', 'Powered by')}<EnsanicName className="h-[17px] w-auto text-ink" /></a>;
