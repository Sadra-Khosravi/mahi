import { AnimatePresence, MotionConfig, motion, useReducedMotion, useScroll, useSpring, useTransform, useVelocity } from 'motion/react';
import { Download, Play, Plus, Share } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { CATALOG, CAT_BY_ID } from '../lib/catalog';
import { cn } from '../lib/cn';
import { d2g, d2j } from '../lib/engine';
import { L, N, mName, nameOf, nf } from '../lib/format';
import { logoIds } from '../lib/marks';
import { useStore } from '../lib/store';
import type { Base } from '../lib/types';
import { BOUNCE, Fish, Rolling, Segment, SPRING, Tile, Tom } from '../app/ui/kit';
import { Phone, PoweredBy, Teaser, TeaserCard } from './Film';
import { Swimmer, whileSeen } from './fish';

/** Written next to the site by the release job; until then the page offers the web version instead of a dead link. */
interface FileInfo { url: string; mb: number }
interface Files { version: string; windows?: FileInfo; android?: FileInfo }
interface InstallEvent extends Event { prompt(): Promise<void> }
const size = (f: FileInfo) => L(`، ${N(String(f.mb).replace('.', '٫'))} مگابایت`, `, ${f.mb} MB`);
const mq = matchMedia('(prefers-color-scheme:dark)');

export function Landing() {
  const { set } = useStore(), [dark, setDark] = useState(mq.matches), fa = set.lang === 'fa', [files, setFiles] = useState<Files | null>(null), [install, setInstall] = useState<InstallEvent | null>(null), [film, setFilm] = useState(false), hero = useRef<HTMLElement>(null), go = useRef<HTMLAnchorElement>(null);
  useLayoutEffect(() => { const h = document.documentElement; h.lang = set.lang; h.dir = fa ? 'rtl' : 'ltr'; h.dataset.theme = dark ? 'dark' : 'light'; document.title = L('ماهی، همهٔ اشتراک‌هایت روی یک تقویم', 'Mahi. All your subscriptions on one calendar'); }, [set.lang, dark]);
  useEffect(() => {
    const m = () => setDark(mq.matches), i = (e: Event) => { e.preventDefault(); setInstall(e as InstallEvent); }; mq.addEventListener('change', m); addEventListener('beforeinstallprompt', i);
    fetch('./download/files.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).then(setFiles, () => {}); return () => { mq.removeEventListener('change', m); removeEventListener('beforeinstallprompt', i); };
  }, []);
  const app = fa ? './app/' : './app/?lang=en', flip = () => useStore.setState(s => ({ set: { ...s.set, lang: fa ? 'en' : 'fa', cal: fa ? 'g' : 'j' } }));
  return <MotionConfig reducedMotion="user"><div className="min-h-dvh overflow-x-clip">
    <header className="mx-auto flex max-w-[1080px] items-center justify-between px-5 pt-[calc(18px+var(--top))]"><span className="flex items-center gap-2 text-[18px] font-bold"><Fish className="flip-x size-7" />{L('ماهی', 'Mahi')}</span><button type="button" onClick={flip} className="press min-h-10 rounded-full px-4 text-[15px] font-medium text-mute" lang={fa ? 'en' : 'fa'}>{fa ? 'English' : 'فارسی'}</button></header>
    <main><section ref={hero} className="relative isolate px-5 pt-[clamp(36px,8vh,88px)] text-center"><Swim area={hero} home={go} />
        <h1 key={set.lang} className="text-[clamp(38px,8.500vw,64px)] leading-[1.18] font-bold tight">{(fa ? ['همهٔ اشتراک‌هایت', 'روی یک تقویم'] : ['All your subscriptions', 'on one calendar']).map((t, i) => <motion.span key={t} className="-mb-[.16em] block pb-[.16em]" initial={{ opacity: 0, y: 34, filter: 'blur(10px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} transition={{ ...SPRING, stiffness: 170, damping: 24, delay: i * .1 }}>{t}</motion.span>)}</h1>
        <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ ...SPRING, stiffness: 170, delay: .24 }}><p className="mx-auto mt-4 max-w-[30em] text-[clamp(17px,2.200vw,20px)] text-mute">{L('ببین بعدی کِی می‌رسد و این ماه چقدر مانده.', 'See what’s due next and what’s left to pay this month.')}</p>
          <div className="mt-7 flex items-center justify-center gap-2.5"><a ref={go} href={app} className="press inline-flex min-h-14 items-center rounded-full bg-key px-8 text-[17px] font-semibold text-onkey">{L('باز کردن ماهی', 'Open Mahi')}</a>
            <button type="button" onClick={() => setFilm(true)} className="press inline-flex min-h-14 items-center gap-2 rounded-full bg-fill px-6 text-[17px] font-semibold"><Play className="size-4" fill="currentColor" strokeWidth={0} />{L('تیزر', 'Teaser')}</button></div>
          <p className="mt-3 text-[14.500px] text-mute">{L('رایگان، بدون ثبت‌نام', 'Free, no sign-up')}<span aria-hidden> · </span><a href="#get" className="underline decoration-line underline-offset-4 hover:text-ink">{L('ویندوز، اندروید، آیفون', 'Windows, Android, iPhone')}</a></p></motion.div>
        <motion.div initial={{ opacity: 0, y: 90 }} animate={{ opacity: 1, y: 0 }} transition={{ ...SPRING, stiffness: 90, damping: 20, delay: .3 }} className="mt-14 flex justify-center"><Phone lang={set.lang} theme={dark ? 'dark' : 'light'} /></motion.div></section>
      <Logos />
      <section className="mx-auto grid max-w-[1080px] grid-cols-[minmax(0,1fr)] gap-4 px-5 sm:grid-cols-[repeat(2,minmax(0,1fr))]">
        <Panel title={L('دلاری هم به تومان', 'Dollars, shown in toman')} text={L('نرخ را بکش.', 'Drag the rate.')}><Rate /></Panel>
        <Panel title={L('قبل از اینکه پول برود', 'Before the money goes')} text={L('یک، سه یا هفت روز زودتر خبرت می‌کند.', 'A nudge one, three or seven days ahead.')}><Notes /></Panel>
        <Panel title={L('شمسی و میلادی، هر دو', 'Jalali and Gregorian')} text={L('اجاره با شمسی، نتفلیکس با میلادی؛ هر کدام با تقویم خودش.', 'Rent by the Persian month, Netflix by the Western one.')}><Dates /></Panel>
        <Panel title={L('فقط پیش خودت', 'Only on your device')} text={L('بدون حساب، بدون سرور، بدون اینترنت.', 'No account, no server, no connection needed.')}><Bowl /></Panel></section>
      <section id="get" className="mx-auto mt-24 max-w-[640px] scroll-mt-8 px-5"><h2 className="text-center text-[clamp(28px,5vw,40px)] font-bold tight">{L('روی هر دستگاهی', 'On every device')}</h2>
        <div className="mt-7 overflow-hidden rounded-[28px] bg-fill [&>*+*]:border-t [&>*+*]:border-line">
          <Get mark={<Win />} name={L('ویندوز', 'Windows')} note={files?.windows ? L('ویندوز ۱۰ و ۱۱', 'Windows 10 and 11') + size(files.windows) : L('از مرورگر نصب می‌شود، با آیکون خودش', 'Installs from the browser, with its own icon')} href={files?.windows?.url} app={app} install={install} />
          <Get mark={<Droid />} name={L('اندروید', 'Android')} note={files?.android ? L('فایل APK، اندروید ۸ به بالا', 'APK, Android 8 and later') + size(files.android) : L('از کروم نصب می‌شود، با آیکون خودش', 'Installs from Chrome, with its own icon')} href={files?.android?.url} app={app} install={install} />
          <div className="flex items-center gap-4 px-5 py-4"><span className="grid size-11 shrink-0 place-items-center [&>svg]:size-8"><Apple /></span><div className="min-w-0 flex-1"><b className="text-[17px] font-semibold">{L('آیفون و آیپد', 'iPhone and iPad')}</b><p className="text-[14px] leading-relaxed text-mute">{L('در سافاری بازش کن، دکمهٔ ', 'Open it in Safari, tap ')}<Share className="inline size-[17px] -translate-y-px" aria-label={L('اشتراک‌گذاری', 'Share')} />{L(' را بزن و ', ' and choose ')}<bdi className="whitespace-nowrap">Add to Home Screen</bdi>{L(' را انتخاب کن.', '.')}</p></div><a href={app} className="press inline-flex min-h-11 shrink-0 items-center rounded-full bg-fill2 px-5 text-[15px] font-semibold">{L('باز کن', 'Open')}</a></div></div>
        {files && <p className="mt-3 text-center text-[13.500px] text-mute">{L('نسخهٔ ', 'Version ')}{N(files.version)}</p>}</section>
      <TeaserCard open={() => setFilm(true)} /></main>
    <footer className="mx-auto mt-10 max-w-[560px] px-5 pb-[calc(36px+var(--bottom))] text-center"><PoweredBy /><p className="mt-3 text-[13px] leading-relaxed text-mute">{L('قیمت‌های فهرست حدودی‌اند و خودت می‌توانی عوضشان کنی. نام و نشان سرویس‌ها مال صاحبانشان است.', 'Catalog prices are approximate and you can change them. Service names and marks belong to their owners.')}</p></footer>
    {film && <Teaser close={() => setFilm(false)} />}
  </div></MotionConfig>;
}

/** The fish of the logo swims about behind the words, passes under the button, and comes along with the pointer. */
function Swim({ area, home }: { area: React.RefObject<HTMLElement | null>; home: React.RefObject<HTMLElement | null> }) {
  const g = useRef<SVGGElement>(null), calm = useReducedMotion();
  useEffect(() => {
    const el = area.current!, at = () => { const a = el.getBoundingClientRect(), b = home.current!.getBoundingClientRect(); return { x: b.left - a.left + b.width / 2, y: b.top - a.top + b.height / 2, w: a.width, b: b.width }; };
    const size = innerWidth < 640 ? 62 : 84, o = at(); if (calm) { new Swimmer(g.current!, size, o.w / 2 + size / 2, 26); return; }
    const fish = new Swimmer(g.current!, size, o.w + 120, o.y - 190, Math.PI); let call: { x: number; y: number; until: number } | null = null, t0 = performance.now() / 1000;
    const move = (e: PointerEvent) => { const a = el.getBoundingClientRect(), y = e.clientY - a.top; if (y < 0 || y > a.height || (e.type === 'pointermove' && e.pointerType !== 'mouse')) return; call = { x: e.clientX - a.left, y, until: performance.now() / 1000 + (e.type === 'pointerdown' ? 1.8 : 3) }; };
    addEventListener('pointermove', move, { passive: true }); addEventListener('pointerdown', move, { passive: true });
    const stop = whileSeen(el, (dt, t) => {
      if (call && t < call.until) return fish.step(dt, call.x, call.y, 760, 70);
      const p = at(), k = (t - t0) * .62, side = Math.min(p.w / 2 - size * .7, 500), x = p.x + (p.w / 2 - p.x) * .5; fish.step(dt, x + side * Math.sin(k), p.w < 640 ? p.y + 36 * Math.sin(k * 2) : p.y - 34 + 120 * Math.sin(k * 2), 330, 60);   // a lying eight, crossed behind the button
    });
    return () => { stop(); removeEventListener('pointermove', move); removeEventListener('pointerdown', move); };
  }, [calm]);
  return <svg aria-hidden className="pointer-events-none absolute inset-0 -z-10 size-full overflow-visible"><g ref={g} /></svg>;
}

function Logos() {
  const ids = logoIds(), half = Math.ceil(ids.length / 2), row = (l: string[], back = false) => <div className={cn('drift', back && 'back')} dir="ltr">{[...l, ...l].map((id, i) => <Tile key={i} s={{ ...CAT_BY_ID[id], svc: id }} size={64} className="shadow-[0_6px_18px_-8px_#00000040]" />)}</div>;
  const calm = useReducedMotion(), rush = useSpring(useVelocity(useScroll().scrollY), { stiffness: 260, damping: 40 }), skewX = useTransform(rush, [-2600, 2600], [14, -14]);   // the rows lean into a fast scroll
  return <section className="py-24 text-center"><h2 className="px-5 text-[clamp(26px,4.500vw,36px)] font-bold tight">{L('از فیلیمو تا اسپاتیفای', 'From Filimo to Spotify')}</h2><p className="mx-auto mt-2 max-w-[34em] px-5 text-[17px] text-mute">{L(`${N(CATALOG.length)} سرویس آماده است؛ بقیه را خودت بساز.`, `${CATALOG.length} services built in. Add any other yourself.`)}</p>
    <motion.div dir="ltr" style={calm ? undefined : { skewX }} className="drifts mt-9 space-y-4 overflow-hidden py-3 [mask-image:linear-gradient(90deg,transparent,#000_12%,#000_88%,transparent)]">{row(ids.slice(0, half))}{row(ids.slice(half), true)}</motion.div></section>;
}
const Panel = ({ title, text, children }: { title: string; text: string; children: ReactNode }) => <motion.article initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }} transition={{ ...SPRING, stiffness: 140, damping: 22 }} className="flex flex-col rounded-[32px] bg-fill p-7"><h2 className="text-[23px] font-bold tight">{title}</h2><p className="mt-1.5 text-[16px] text-mute">{text}</p><div className="mt-6 grid min-h-[210px] flex-1 place-items-center">{children}</div></motion.article>;

function Rate() {
  const [r, set] = useState(287750), s = CAT_BY_ID.spotify;
  return <div className="w-full max-w-[360px]"><div className="flex items-center gap-3.5 rounded-[22px] bg-card p-4 dark:bg-fill2"><Tile s={{ ...s, svc: s.id }} size={50} /><span className="flex-1"><b className="block text-[17px] font-semibold">{nameOf(s)}</b><span className="num text-[14px] text-mute">{L(N('12.99').replace('.', '٫') + ' دلار', '$12.99')}</span></span><span className="flex min-w-0 flex-wrap items-baseline justify-end gap-x-1.5"><Rolling className="text-[20px] font-bold" text={nf(Math.round(12.99 * r / 1000) * 1000)} /><span className="text-[16px]"><Tom /></span></span></div>
    <label className="mt-4 block"><span className="flex justify-between text-[14.500px]"><span className="text-mute">{L('یک دلار', 'One dollar')}</span><span className="num font-semibold">{nf(r)} <Tom /></span></span><input type="range" min={150000} max={450000} step={2500} value={r} onChange={e => set(+e.target.value)} className="range mt-1" /></label></div>;
}
function Notes() {
  const all = ([['filimo', L('فیلیمو، ۳ روز دیگر', 'Filimo renews in 3 days'), L('۲۴۸٬۰۰۰\u00a0تومان، از بانک ملت', '248,000 toman, from Bank Mellat')], ['netflix', L('نتفلیکس گران شد', 'Netflix went up'), L('از ۱۷٫۹۹ به ۱۹٫۹۹ دلار', 'From $17.99 to $19.99')], ['youtube', L('دورهٔ رایگان یوتیوب فردا تمام می‌شود', 'YouTube trial ends tomorrow'), L('نمی‌خواهی؟ الان لغوش کن.', 'Don’t want it? Cancel now.')], ['taaghche', L('هنوز طاقچه را لازم داری؟', 'Still need Taaghche?'), L('۸۳ روز است سراغش نرفته‌ای', 'Unused for 83 days')]] as const), [k, go] = useState(0), calm = useReducedMotion();
  useEffect(() => { if (calm) return; const t = setInterval(() => { if (!document.hidden) go(x => x + 1); }, 2600); return () => clearInterval(t); }, [calm]);
  return <div className="relative h-[196px] w-full max-w-[380px]"><AnimatePresence initial={false}>{[2, 1, 0].map(j => { const n = k + 2 - j, [id, a, b] = all[n % all.length]; return <motion.div key={n} initial={{ y: -54, opacity: 0, scale: .9 }} animate={{ y: j * 58, opacity: 1 - j * .12, scale: 1 - j * .035 }} exit={{ y: 190, opacity: 0, scale: .86 }} transition={{ ...SPRING, stiffness: 240, damping: 27 }} style={{ zIndex: 3 - j }} className="absolute inset-x-0 top-0 flex items-center gap-3 rounded-[22px] bg-card p-3 shadow-[0_10px_28px_-12px_#00000040] dark:bg-fill2"><Tile s={{ ...CAT_BY_ID[id], svc: id }} size={42} /><span className="min-w-0 flex-1"><b className="block truncate text-[15px] font-semibold">{a}</b><span className="block truncate text-[14px] text-mute">{b}</span></span></motion.div>; })}</AnimatePresence></div>;
}
function Dates() {
  const { today } = useStore(), [c, set] = useState<Base>('j'), [mine, setMine] = useState(false), p = c === 'g' ? d2g(today) : d2j(today), calm = useReducedMotion();
  useEffect(() => { if (calm || mine) return; const t = setInterval(() => { if (!document.hidden) set(x => x === 'j' ? 'g' : 'j'); }, 2800); return () => clearInterval(t); }, [calm, mine]);
  return <div className="flex flex-col items-center gap-5"><div className="relative mt-3 w-[190px] perspective-distant"><span className="absolute inset-x-6 -top-2.5 z-10 flex justify-between" aria-hidden>{[0, 1, 2, 3, 4, 5].map(i => <i key={i} className="h-5 w-[7px] rounded-full bg-[linear-gradient(90deg,#77787c,#f4f4f6_40%,#6e6f73)]" />)}</span><AnimatePresence mode="popLayout" initial={false}><motion.span key={c} initial={{ rotateX: -80, opacity: 0 }} animate={{ rotateX: 0, opacity: 1 }} exit={{ rotateX: 95, opacity: 0 }} transition={{ duration: .5, ease: [.3, .7, .3, 1] }} style={{ transformOrigin: '50% 0' }} className="block rounded-[26px] bg-card px-4 pt-7 pb-4 text-center shadow-[0_18px_40px_-18px_#00000059] dark:bg-fill2"><span className="block text-[18px] font-semibold text-fish">{mName(p.m, c)}</span><span className="num block text-[70px] leading-[1.1] font-bold">{N(p.d)}</span><span className="num block text-[15px] text-mute">{N(p.y)}</span></motion.span></AnimatePresence></div>
    <Segment value={c} onChange={v => { setMine(true); set(v); }} label={L('تقویم', 'Calendar')} options={[['j', L('شمسی', 'Jalali')], ['g', L('میلادی', 'Gregorian')]]} /></div>;
}
function Bowl() {
  const box = useRef<SVGSVGElement>(null), g = useRef<SVGGElement>(null), calm = useReducedMotion();
  useEffect(() => { const f = new Swimmer(g.current!, 58, 128, 118); if (calm) return; return whileSeen(box.current!, (dt, t) => f.step(dt, 100 + 62 * Math.sin(t * .8), 122 + 24 * Math.sin(t * 1.6), 90, 34)); }, [calm]);
  return <div className="relative size-[200px]" aria-hidden><svg ref={box} viewBox="0 0 200 200" className="absolute inset-0"><circle cx="100" cy="104" r="80" fill="var(--card)" stroke="var(--line)" strokeWidth="1.5" /><clipPath id="bw"><circle cx="100" cy="104" r="76" /></clipPath><g clipPath="url(#bw)"><motion.path initial={false} animate={{ x: [-60, 0] }} transition={{ duration: 5, repeat: Infinity, ease: 'linear' }} d="M-60 84q15-9 30 0t30 0 30 0 30 0 30 0 30 0 30 0 30 0 30 0V200H-60Z" fill="light-dark(#d9edf5,#1d3a45)" /><g ref={g} /></g><ellipse cx="100" cy="31" rx="38" ry="6" fill="none" stroke="var(--faint)" strokeWidth="2" /></svg></div>;
}
function Get({ mark, name, note, href, app, install }: { mark: ReactNode; name: string; note: string; href?: string; app: string; install: InstallEvent | null }) {
  const cls = 'press inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-key px-5 text-[15px] font-semibold text-onkey [&>svg]:size-4.5';
  return <div className="flex items-center gap-4 px-5 py-4"><span className="grid size-11 shrink-0 place-items-center [&>svg]:size-8">{mark}</span><div className="min-w-0 flex-1"><b className="text-[17px] font-semibold">{name}</b><p className="text-[14px] text-mute">{note}</p></div>
    {href ? <motion.a whileTap={{ scale: .94 }} transition={BOUNCE} href={href} className={cls} download><Download />{L('دانلود', 'Download')}</motion.a> : install ? <button type="button" className={cls} onClick={() => install.prompt()}><Plus />{L('نصب', 'Install')}</button> : <a href={app} className={cls}>{L('باز کن', 'Open')}</a>}</div>;
}
const Win = () => <svg viewBox="0 0 24 24" aria-hidden><path fill="#0a78d4" d="M3 3h8.500v8.500H3zM12.500 3H21v8.500h-8.500zM3 12.500h8.500V21H3zM12.500 12.500H21V21h-8.500z" /></svg>;
const Droid = () => <svg viewBox="0 0 24 24" aria-hidden><path fill="#32a852" d="M17.600 9.500 19.400 6.300a.4.4 0 0 0-.6-.4L16.900 9.200a11.600 11.600 0 0 0-9.800 0L5.200 5.900a.4.4 0 0 0-.6.4l1.800 3.200A10.700 10.700 0 0 0 1 18h22a10.700 10.700 0 0 0-5.400-8.500ZM7 15.200a.9.9 0 1 1 0-1.800.9.9 0 0 1 0 1.800Zm10 0a.9.9 0 1 1 0-1.800.9.9 0 0 1 0 1.800Z" /></svg>;
const Apple = () => <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M12.150 6.900c-.95 0-2.420-1.080-3.960-1.040-2.040.03-3.910 1.180-4.960 3.010-2.120 3.680-.55 9.100 1.520 12.090 1.010 1.450 2.210 3.090 3.790 3.040 1.520-.07 2.090-.99 3.940-.99 1.830 0 2.350.99 3.960.95 1.640-.03 2.680-1.480 3.680-2.950 1.160-1.690 1.640-3.320 1.660-3.410-.04-.01-3.180-1.220-3.220-4.860-.03-3.040 2.480-4.490 2.600-4.560-1.430-2.090-3.620-2.320-4.390-2.380-2-.16-3.670 1.100-4.620 1.100ZM15.530 3.830c.84-1.010 1.400-2.430 1.250-3.830-1.210.05-2.660.8-3.530 1.820-.78.9-1.460 2.340-1.270 3.710 1.340.11 2.710-.69 3.550-1.700Z" /></svg>;
