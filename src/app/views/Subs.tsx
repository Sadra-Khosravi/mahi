import { AnimatePresence, motion } from 'motion/react';
import { ArrowDownUp, Check, Pause, Pencil, Play, Plus, Search, Trash2, X, Hand } from 'lucide-react';
import { DropdownMenu } from 'radix-ui';
import { useEffect, useRef, useState } from 'react';
import { CATALOG, CATS } from '../../lib/catalog';
import { L, N, cycleName, fmtDate, isFa, money, monthlyOf, myPrice, nameOf, payOf, tmoney } from '../../lib/format';
import { cancel, editDraft, newDraft, openSheet, pause, remove, resume, used } from '../../lib/actions';
import { isZombie, nextOf, statusOf } from '../../lib/select';
import { setSettings, useStore } from '../../lib/store';
import type { Status, Sub } from '../../lib/types';
import { cn } from '../../lib/cn';
import { dust } from '../ui/fx';
import { Btn, Chip, Empty, Hold, SPRING, SwipeRow, Tag, Tile, TitleBar, comma, useScrolled, type MenuItem } from '../ui/kit';

export const StatusTag = ({ s }: { s: Sub }) => { const st = statusOf(s); return st === 'paused' ? <Tag>{L('متوقف', 'Paused')}</Tag> : st === 'cancelled' ? <Tag>{L('لغوشده', 'Cancelled')}</Tag> : st === 'trial' ? <Tag tone="good">{L('رایگان', 'Trial')}</Tag> : isZombie(s) ? <Tag tone="warn">{L('بی‌استفاده', 'Unused')}</Tag> : null; };
const norm = (x: string) => x.toLowerCase().replace(/[\u200c\s]+/g, ' ').replace(/ي/g, 'ی').replace(/ك/g, 'ک');

export function SubRow({ s }: { s: Sub }) {
  const st = statusOf(s), off = st === 'paused' || st === 'cancelled', n = nextOf(s), box = useRef<HTMLDivElement>(null), gone = () => dust(box.current, () => remove(s.id));
  const menu: MenuItem[] = [{ label: L('ویرایش', 'Edit'), icon: <Pencil />, run: () => openSheet({ name: 'form', draft: editDraft(s.id) }) }, { label: L('امروز استفاده کردم', 'Used it today'), icon: <Hand />, run: () => used(s.id) }, off ? { label: L('از سر بگیر', 'Resume'), icon: <Play />, run: () => resume(s.id) } : { label: L('توقف', 'Pause'), icon: <Pause />, run: () => pause(s.id) }];
  if (st !== 'cancelled') menu.push({ label: L('لغو اشتراک', 'Cancel it'), icon: <X />, run: () => cancel(s.id) }); menu.push({ label: L('حذف', 'Delete'), icon: <Trash2 />, run: gone, danger: true, line: true });
  return <Hold items={menu}><div ref={box} data-sub={s.id}><SwipeRow onOpen={() => openSheet({ name: 'sub', id: s.id })} start={off ? { label: L('از سر بگیر', 'Resume'), icon: <Play />, color: '#1f9d57', run: () => resume(s.id) } : { label: L('توقف', 'Pause'), icon: <Pause />, color: '#8b8b92', run: () => pause(s.id) }} end={{ label: L('حذف', 'Delete'), icon: <Trash2 />, color: '#d92f1c', run: gone }}>
    <Tile s={s} size={50} className={cn(off && 'opacity-40 grayscale')} /><span className="min-w-0 flex-1"><b className="flex items-center gap-1.5 text-[16.500px] font-semibold"><span className="truncate">{nameOf(s)}</span><StatusTag s={s} /></b><span className="block truncate text-[14px] text-mute">{cycleName(s)}{s.share > 1 && comma() + L(`${N(s.share)} نفره`, `split by ${s.share}`)}{n != null && comma() + fmtDate(n)}</span></span>
    <span className="shrink-0 text-end"><b className={cn('num block text-[15.500px] font-semibold', off && 'text-mute')}>{money(myPrice(s), s.cur)}</b>{(s.cycle !== 'm' || s.cur !== 'IRT') && <span className="num block text-[12.500px] text-mute">{L('ماهی ', '')}{tmoney(monthlyOf(s))}{L('', '/mo')}</span>}</span></SwipeRow></div></Hold>;
}

type Pick = 'all' | Status;
let wantFocus = false; export const focusSearch = () => { wantFocus = true; };
export function SubsView() {
  const { subs, set } = useStore(), [q, setQ] = useState(''), [tab, setTab] = useState<Pick>('all'), input = useRef<HTMLInputElement>(null), k = norm(q.trim());
  useEffect(() => { if (wantFocus) { wantFocus = false; input.current?.focus(); } }, []);
  const of = (p: Pick) => subs.filter(s => p === 'all' ? statusOf(s) !== 'cancelled' : statusOf(s) === p), tabs = ([['all', L('همه', 'All')], ['active', L('فعال', 'Active')], ['trial', L('رایگان', 'Trial')], ['paused', L('متوقف', 'Paused')], ['cancelled', L('لغوشده', 'Cancelled')]] as [Pick, string][]).filter(([p]) => p === 'all' || p === tab || of(p).length);
  const l = k ? subs.filter(s => norm([s.fa, s.en, CATS[s.cat].fa, CATS[s.cat].en, payOf(s), s.notes].join(' ')).includes(k)) : of(tab);
  const by = set.listSort; l.sort((a, b) => by === 'name' ? nameOf(a).localeCompare(nameOf(b), set.lang) : by === 'price' ? monthlyOf(b) - monthlyOf(a) : (nextOf(a) ?? 9e9) - (nextOf(b) ?? 9e9));
  const more = k ? CATALOG.filter(c => !subs.some(s => s.svc === c.id) && norm(c.fa + ' ' + c.en).includes(k)).slice(0, 6) : [], D = DropdownMenu, sorts = [['date', L('نزدیک‌ترین', 'Next renewal')], ['price', L('گران‌ترین', 'Most expensive')], ['name', L('نام', 'Name')]] as const;
  const y = useScrolled();
  return <div className="px-5"><TitleBar y={y}>{L('اشتراک‌ها', 'Subscriptions')}</TitleBar><div className="flex items-center justify-between pt-2"><h1 className="text-[32px] font-bold tight">{L('اشتراک‌ها', 'Subscriptions')}</h1>
      <D.Root dir={isFa() ? 'rtl' : 'ltr'}><D.Trigger asChild><button type="button" className="press flex min-h-9 items-center gap-1.5 rounded-full bg-fill px-3.5 text-[13.500px] font-medium text-mute"><ArrowDownUp className="size-3.5" />{sorts.find(x => x[0] === by)![1]}</button></D.Trigger><D.Portal><D.Content className="menu" align="end" sideOffset={6}>{sorts.map(([v, t]) => <D.Item key={v} onSelect={() => setSettings({ listSort: v })}><span className="flex-1">{t}</span>{by === v && <Check className="size-5" />}</D.Item>)}</D.Content></D.Portal></D.Root></div>
    <label className="mt-2 flex min-h-11 items-center gap-2 rounded-[14px] bg-fill px-3.5 text-mute focus-within:ring-2 focus-within:ring-[light-dark(#0a7aff,#4aa3ff)]"><Search className="size-[19px]" /><input ref={input} type="search" value={q} onChange={e => setQ(e.target.value)} placeholder={L('جستجوی نام، دسته یا کارت', 'Search name, category or card')} aria-label={L('جستجو', 'Search')} className="min-w-0 flex-1 bg-transparent text-[16px] text-ink outline-none placeholder:text-mute" />{q && <button type="button" onClick={() => { setQ(''); input.current?.focus(); }} aria-label={L('پاک کردن', 'Clear')} className="press grid size-6 place-items-center rounded-full bg-fill2"><X className="size-3.5" strokeWidth={3} /></button>}</label>
    {!k && tabs.length > 1 && <div className="scroller -mx-5 mt-3 flex gap-2 overflow-x-auto px-5 py-0.5">{tabs.map(([p, t]) => <Chip key={p} on={tab === p} onClick={() => setTab(p)}>{t}<span className="num opacity-60">{N(of(p).length)}</span></Chip>)}</div>}
    <div className="mt-2"><AnimatePresence initial={false} mode="popLayout">{l.map(s => <motion.div layout="position" key={s.id} initial={{ opacity: 0, scale: .96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: .96 }} transition={SPRING}><SubRow s={s} /></motion.div>)}</AnimatePresence>
      {more.length > 0 && <><h2 className="pt-5 pb-1 text-[13.500px] font-medium text-mute">{L('اضافه کن', 'Add new')}</h2>{more.map(c => <button key={c.id} type="button" onClick={() => openSheet({ name: 'form', draft: newDraft(c.id) })} className="flex w-full items-center gap-3.5 py-2.5 text-start active:opacity-60"><Tile s={c} size={50} /><span className="min-w-0 flex-1"><b className="block text-[16.500px] font-semibold">{nameOf(c)}</b><span className="block truncate text-[14px] text-mute">{L(c.dfa, c.den)}</span></span><span className="grid size-9 place-items-center rounded-full bg-fill"><Plus className="size-5" /></span></button>)}</>}
      {!l.length && !more.length && (k ? <Empty title={L('چیزی پیدا نشد', 'Nothing found')} text={L('می‌توانی خودت بسازی‌اش.', 'You can make it yourself.')}><Btn kind="key" onClick={() => { const d = newDraft(null); d.fa = d.en = q.trim(); openSheet({ name: 'form', draft: d }); }}><Plus />{L(`ساختن «${q.trim()}»`, `Create “${q.trim()}”`)}</Btn></Empty> : <Empty title={subs.length ? L('اینجا چیزی نیست', 'Nothing here') : L('هنوز اشتراکی نداری', 'No subscriptions yet')} text={L('از فیلیمو تا اسپاتیفای، هرچه می‌پردازی را اضافه کن.', 'From Filimo to Spotify, add whatever you pay for.')}><Btn kind="key" onClick={() => openSheet({ name: 'pick' })}><Plus />{L('افزودن اشتراک', 'Add subscription')}</Btn></Empty>)}</div>
    <p className="sr-only" aria-live="polite">{k && L(`${N(l.length)} نتیجه`, `${l.length} results`)}</p></div>;
}
