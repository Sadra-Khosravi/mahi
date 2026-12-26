/* Language, numbers, money and dates. All of these read the current settings from the store. */
import { CATS } from './catalog';
import { Cal, dow, fromISO, perMonth } from './engine';
import { S } from './store';
import type { Base, CatKey, Cur, Sub } from './types';

export const L = (fa: string, en: string) => S().set.lang === 'fa' ? fa : en;
export const isFa = () => S().set.lang === 'fa';
const FA = '۰۱۲۳۴۵۶۷۸۹', AR = '٠١٢٣٤٥٦٧٨٩';
export const faDigits = (s: string | number) => String(s).replace(/\d/g, d => FA[+d]);
export const latin = (s: string) => s.replace(/[۰-۹]/g, d => String(FA.indexOf(d))).replace(/[٠-٩]/g, d => String(AR.indexOf(d)));
/** digits only, no separators */
export const N = (s: string | number) => isFa() ? faDigits(s) : String(s);
export const nf = (n: number, d = 0) => n.toLocaleString(isFa() ? 'fa-IR' : 'en-US', { maximumFractionDigits: d });
export const parseNum = (s: string) => { const v = parseFloat(latin(s).replace(/٫/g, '.').replace(/[^\d.]/g, '')); return Number.isFinite(v) ? v : 0; };
export const pct = (n: number) => nf(n) + (isFa() ? '٪' : '%');
/** The unit as the app writes it: IRANSansX draws «تومانءء» as one sign. */
export const TOM = () => L('تومانءء', 'toman');
/** The same text where that font isn't: notifications, files, and labels read aloud. */
export const plain = (s: string) => s.replace(/تومانءء/g, 'تومان');
export const curName = (c: Cur) => c === 'IRT' ? TOM() : c === 'USD' ? L('دلار', 'USD') : L('یورو', 'EUR');
export const money = (a: number, c: Cur) => {
  if (c === 'IRT') return tmoney(a);
  const v = a.toLocaleString(isFa() ? 'fa-IR' : 'en-US', { minimumFractionDigits: a % 1 ? 2 : 0, maximumFractionDigits: 2 });
  return isFa() ? v + ' ' + curName(c) : (c === 'USD' ? '$' : '€') + v;
};
export const toman = (a: number, c: Cur) => a * (c === 'USD' ? S().set.usd : c === 'EUR' ? S().set.eur : 1);
/** The no-break space keeps the unit with its number. */
export const tmoney = (n: number) => nf(Math.round(n)) + '\u00a0' + TOM();
/** Short form for axes and tight spots */
export const short = (n: number) => n >= 1e9 ? nf(n / 1e9, 1) + L(' میلیارد', 'B') : n >= 1e6 ? nf(n / 1e6, n < 1e8 ? 1 : 0) + L(' میلیون', 'M') : n >= 1e3 ? nf(n / 1e3) + L(' هزار', 'K') : nf(n);

const MONTHS: Record<Base, { fa: string[]; en: string[] }> = {
  j: { fa: ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'], en: ['Farvardin', 'Ordibehesht', 'Khordad', 'Tir', 'Mordad', 'Shahrivar', 'Mehr', 'Aban', 'Azar', 'Dey', 'Bahman', 'Esfand'] },
  g: { fa: ['ژانویه', 'فوریه', 'مارس', 'آوریل', 'مه', 'ژوئن', 'ژوئیه', 'اوت', 'سپتامبر', 'اکتبر', 'نوامبر', 'دسامبر'], en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] }
};
export const DAYS = { fa: ['دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه', 'شنبه', 'یکشنبه'], en: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] };
export const DAYS1 = { fa: ['د', 'س', 'چ', 'پ', 'ج', 'ش', 'ی'], en: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] };
export const mName = (m: number, c: Base = S().set.cal) => MONTHS[c][S().set.lang][m - 1];
export const mShort = (m: number, c: Base = S().set.cal) => { const n = mName(m, c); return isFa() || c === 'j' ? n : n.slice(0, 3); };
/** 0 Monday … 5 Saturday, 6 Sunday */
export const weekStart = () => isFa() || S().set.cal === 'j' ? 5 : 0;
export const startOfWeek = (d: number) => d - ((dow(d) - weekStart() + 7) % 7);
export const fmtDate = (d: number, o: { c?: Base; year?: boolean; wd?: boolean; short?: boolean } = {}) => {
  const c = o.c || S().set.cal, p = Cal.parts(d, c), t = Cal.parts(S().today, c), showY = o.year || (p.y !== t.y && Math.abs(d - S().today) > 150), n = o.short ? mShort(p.m, c) : mName(p.m, c);
  const s = isFa() ? N(p.d) + ' ' + n + (showY ? ' ' + N(p.y) : '') : n + ' ' + p.d + (showY ? ', ' + p.y : '');
  return o.wd ? DAYS[S().set.lang][dow(d)] + L(' ', ', ') + s : s;
};
export const rel = (d: number) => {
  const n = d - S().today;
  if (n === 0) return L('امروز', 'today'); if (n === 1) return L('فردا', 'tomorrow'); if (n === 2) return L('پس‌فردا', 'in 2 days'); if (n === -1) return L('دیروز', 'yesterday');
  return n > 0 ? L(N(n) + ' روز دیگر', 'in ' + n + ' days') : L(N(-n) + ' روز پیش', -n + ' days ago');
};
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** «فردا، ۶ دی» in lists: a word for the near days, the weekday for the rest */
export const dayLine = (d: number) => { const n = d - S().today; return (Math.abs(n) <= 1 ? cap(rel(d)) : DAYS[S().set.lang][dow(d)]) + L('، ', ', ') + fmtDate(d, { short: true }); };
export const cycleName = (s: Pick<Sub, 'cycle' | 'every'>) => s.cycle === 'c' ? L('هر ' + N(s.every) + ' روز', 'Every ' + s.every + ' days') : ({ w: L('هفتگی', 'Weekly'), m: L('ماهانه', 'Monthly'), q: L('سه‌ماهه', 'Every 3 months'), h: L('شش‌ماهه', 'Every 6 months'), y: L('سالانه', 'Yearly') })[s.cycle];
export const nameOf = (s: { fa: string; en: string }) => L(s.fa, s.en);
export const catName = (c: CatKey) => L(CATS[c].fa, CATS[c].en);
export const catVar = (c: CatKey) => `light-dark(${CATS[c].l},${CATS[c].d})`;
export const payOf = (s: Pick<Sub, 'pay' | 'last4'>) => s.pay || s.last4 ? (s.pay && s.last4 ? s.pay + ' (' + N(s.last4) + ')' : s.pay || L('کارت ', 'Card ') + N(s.last4)) : '';
/** What this person pays of a price that is split. */
export const mine = (a: number, c: Cur, share: number) => share < 2 ? a : c === 'IRT' ? Math.round(a / share) : Math.round(a / share * 100) / 100;
export const myPrice = (s: Pick<Sub, 'amount' | 'cur' | 'share'>) => mine(s.amount, s.cur, s.share);
export const monthlyOf = (s: Pick<Sub, 'amount' | 'cur' | 'cycle' | 'every' | 'share'>) => toman(myPrice(s), s.cur) * perMonth(s);
export const daysSince = (iso: string) => S().today - fromISO(iso);
