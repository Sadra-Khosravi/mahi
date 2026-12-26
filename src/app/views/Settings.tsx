import { motion, useAnimate, useTransform, type MotionValue } from 'motion/react';
import { Bell, CalendarDays, CalendarPlus, DatabaseBackup, DollarSign, Euro, FileSpreadsheet, FlaskConical, FolderInput, Languages, MoonStar, Printer, Send, Share2, Sparkles, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { fromISO, toISO } from '../../lib/engine';
import { L, fmtDate, isFa, rel } from '../../lib/format';
import { addDemo, clearDemo, download, openSheet, restore, say, setCal } from '../../lib/actions';
import { askNotify, canPrint, clearPhone, haptic, isPhoneApp, notifyState, pop, pushDue, type Permission } from '../../lib/platform';
import { EnsanicName } from '../ui/Ensanic';
import { setSettings, useStore } from '../../lib/store';
import { cn } from '../../lib/cn';
import { Cell, Fish, Group, Segment, Switch, TitleBar, useScrolled } from '../ui/kit';
import { NumField } from './Insights';
import { setTheme } from '../theme';
import { printMonth } from '../print';

function Hero({ y }: { y: MotionValue<number> }) {
  const [ref, go] = useAnimate<HTMLButtonElement>(), k = isFa() ? -1 : 1, scale = useTransform(y, [0, 130], [1, .3]), sink = useTransform(y, [0, 130], [0, 64]), fade = useTransform(y, [70, 128], [1, 0]);
  const jump = () => { haptic(); go(ref.current.firstElementChild!, { y: [0, -46, 0], rotate: [0, k * -28, k * 24, 0], scaleX: [k, k * 1.08, k] }, { duration: .85, ease: [.3, .8, .4, 1] }); };
  return <div className="flex flex-col items-center pt-6 pb-7 text-center"><motion.div style={{ scale, y: sink, opacity: fade }}><button ref={ref} type="button" onClick={jump} aria-label={L('ماهی می‌پرد', 'Make the fish jump')} className="press grid size-24 place-items-center rounded-[28px] bg-fish shadow-[0_14px_30px_-10px_#f2552c8a]"><motion.span style={{ scaleX: k }} className="block size-[60px]"><Fish color="#fff" className="size-full" /></motion.span></button></motion.div><h1 className="mt-4 text-[26px] font-bold tight">{L('ماهی', 'Mahi')}</h1><p className="text-[15px] text-mute">{L('ماهی چند؟ همین‌جا ببین.', 'Every subscription, on one calendar.')}</p></div>;
}
export function SettingsView() {
  const { set, today, storageOK } = useStore(), y = useScrolled(), [perm, setPerm] = useState<Permission>('default'), age = today - fromISO(set.rateAt), json = useRef<HTMLInputElement>(null);
  useEffect(() => { notifyState().then(setPerm, () => setPerm('none')); }, [set.notify]);
  const rate = (k: 'usd' | 'eur') => (v: number) => { if (v) { setSettings({ [k]: v, rateAt: toISO(today) }); say(L('نرخ تازه شد', 'Rate updated')); } };
  const notify = async (on: boolean) => { let p = perm; if (on && p !== 'granted') { p = await askNotify(); setPerm(p); } const ok = on && p === 'granted'; setSettings({ notify: ok }); ok ? pushDue() : clearPhone(); say(ok ? L('یادآوری روشن شد', 'Reminders are on') : on ? L('اجازه داده نشد؛ از تنظیمات دستگاه بازش کن', 'Not allowed. You can allow it in your device settings') : L('یادآوری خاموش شد', 'Reminders are off')); };
  const on = set.notify && perm === 'granted', ic = { strokeWidth: 2.2 };
  return <div className="px-5"><TitleBar y={y} at={138}><Fish className="flip-x size-[19px]" />{L('ماهی', 'Mahi')}</TitleBar><Hero y={y} />
    <Group><Cell icon={<Languages {...ic} />} color="#2f7de0" title={L('زبان', 'Language')} end={<Segment value={set.lang} onChange={lang => setSettings({ lang })} label={L('زبان', 'Language')} options={[['fa', 'فارسی'], ['en', 'English']]} />} />
      <Cell icon={<CalendarDays {...ic} />} color="#e0402f" title={L('تقویم', 'Calendar')} end={<Segment value={set.cal} onChange={setCal} label={L('تقویم', 'Calendar')} options={[['j', L('شمسی', 'Jalali')], ['g', L('میلادی', 'Greg.')]]} />} />
      <Cell icon={<MoonStar {...ic} />} color="#6b4fd8" title={L('پوسته', 'Theme')} end={<div onClickCapture={e => { theme.x = e.clientX; theme.y = e.clientY; }}><Segment value={set.theme} onChange={t => setTheme(t, theme.x, theme.y)} label={L('پوسته', 'Theme')} options={[['auto', L('خودکار', 'Auto')], ['light', L('روشن', 'Light')], ['dark', L('تیره', 'Dark')]]} /></div>} /></Group>
    <Group title={L('نرخ ارز', 'Exchange rate')} note={<span className={cn(age > 7 && 'text-warn')}>{L('آخرین به‌روزرسانی: ', 'Last updated: ')}{fmtDate(fromISO(set.rateAt), { year: true })}{L('، ', ', ')}{rel(fromISO(set.rateAt))}. {age > 7 ? L('شاید وقتش باشد نرخ تازه را وارد کنی.', 'It may be time to enter a fresh rate.') : L('نرخ بازار آزاد؛ خودت عوضش کن.', 'Open-market rate. Edit it any time.')}</span>}>
      <Cell icon={<DollarSign {...ic} />} color="#1f9d57" title={L('یک دلار', '1 USD')} end={<label className="w-36"><span className="sr-only">{L('یک دلار به تومان', '1 USD in toman')}</span><NumField key={set.usd} value={set.usd} label="usd" onCommit={rate('usd')} /></label>} /><Cell icon={<Euro {...ic} />} color="#1677a8" title={L('یک یورو', '1 EUR')} end={<label className="w-36"><span className="sr-only">{L('یک یورو به تومان', '1 EUR in toman')}</span><NumField key={set.eur} value={set.eur} label="eur" onCommit={rate('eur')} /></label>} /></Group>
    <Group title={L('یادآوری', 'Reminders')} note={isPhoneApp() ? L('یادآوری‌ها حتی وقتی ماهی بسته است می‌رسند. روزهایش را در هر اشتراک جدا تنظیم کن.', 'Reminders arrive even with Mahi closed. Set the days on each subscription.') : L('تا وقتی ماهی باز باشد خبرت می‌کنم. فایل تقویم هم یادآور دارد و با ماهیِ بسته کار می‌کند.', 'I can tell you while Mahi is open. The calendar file carries its own alarms and works with Mahi closed.')}>
      <Cell icon={<Bell {...ic} />} color="#e0402f" title={L('اعلان', 'Notifications')} sub={perm === 'denied' ? L('از تنظیمات دستگاه یا مرورگر بسته است', 'Blocked in your device or browser settings') : perm === 'none' ? L('این مرورگر اعلان ندارد؛ زنگولهٔ بالا کار می‌کند', 'Not available here. The bell still works') : undefined} end={perm !== 'none' && <Switch on={on} onChange={notify} label={L('اعلان', 'Notifications')} />} />
      {on && <Cell icon={<Send {...ic} />} color="#2f7de0" title={L('یک اعلان آزمایشی', 'Send a test')} onClick={() => pop(L('سلام از ماهی', 'Hello from Mahi'), L('اعلان‌ها درست کار می‌کنند.', 'Notifications work.'), 'test')} />}</Group>
    <Group title={L('خروجی و پشتیبان', 'Export and backup')} note={storageOK ? L('همه چیز فقط روی همین دستگاه می‌ماند؛ گاهی پشتیبان بگیر.', 'Everything stays on this device only, so back it up now and then.') : <span className="text-bad">{L('این مرورگر اجازهٔ ذخیره نمی‌دهد؛ قبل از بستن پشتیبان بگیر.', 'This browser blocks storage. Download a backup before closing.')}</span>}>
      <Cell icon={<CalendarPlus {...ic} />} color="#d9731a" title={L('فایل تقویم با یادآور', 'Calendar file with alarms')} sub="ICS" onClick={() => download('ics')} chevron /><Cell icon={<FileSpreadsheet {...ic} />} color="#1f9d57" title={L('جدول اکسل', 'Spreadsheet')} sub="CSV" onClick={() => download('csv')} chevron />
      <Cell icon={<DatabaseBackup {...ic} />} color="#2f7de0" title={L('گرفتن پشتیبان', 'Back up')} sub="JSON" onClick={() => download('json')} chevron /><Cell icon={<FolderInput {...ic} />} color="#5b6b73" title={L('بازگردانی پشتیبان', 'Restore a backup')} onClick={() => json.current?.click()} chevron />
      <Cell icon={<Share2 {...ic} />} color="#6b4fd8" title={L('کارت این ماه', 'This month’s card')} onClick={() => openSheet({ name: 'share' })} chevron />{canPrint() && <Cell icon={<Printer {...ic} />} color="#5b6b73" title={L('چاپ ماه', 'Print the month')} onClick={printMonth} chevron />}</Group>
    <Group title={L('داده‌ها', 'Your data')}>{set.demo ? <Cell icon={<FlaskConical {...ic} />} color="#1677a8" title={L('پاک کردن نمونه‌ها', 'Clear sample data')} onClick={clearDemo} /> : <Cell icon={<FlaskConical {...ic} />} color="#1677a8" title={L('نمایش دادهٔ نمونه', 'Load sample data')} onClick={addDemo} />}<Cell icon={<Sparkles {...ic} />} color="#d9731a" title={L('راه‌اندازی دوباره', 'Run setup again')} onClick={() => openSheet({ name: 'onboard' })} chevron /><Cell icon={<Trash2 {...ic} />} color="#d92f1c" title={L('پاک کردن همه', 'Delete everything')} danger onClick={() => openSheet({ name: 'wipe' })} /></Group>
    <p className="px-4 pb-2 text-[13px] leading-relaxed text-mute">{L('قیمت‌های فهرست حدودی‌اند و همه قابل ویرایش‌اند. نام و نشان سرویس‌ها متعلق به صاحبانشان است.', 'Catalog prices are approximate and all can be edited. Service names and marks belong to their owners.')}</p>
    <p className="flex items-center justify-center gap-2.5 pt-3 pb-4 text-[14px] text-mute">{L('قدرت‌گرفته از', 'Powered by')}<EnsanicName className="h-3.5 w-auto text-ink" /></p>
    <input ref={json} type="file" accept="application/json,.json" hidden data-pick="json" onChange={e => { const f = e.target.files?.[0]; if (f) restore(f); e.target.value = ''; }} /></div>;
}
const theme = { x: 0, y: 0 };
