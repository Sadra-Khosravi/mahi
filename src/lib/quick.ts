/* One typed line, such as «نتفلیکس ۱۵ دلار ۲۵ هر ماه» or "Netflix $15 on the 25th", read as a subscription.
   Each reader takes its own words out of the line; what is left over is the name. */
import { CATALOG, type Service } from './catalog';
import { Cal, dow } from './engine';
import { latin } from './format';
import type { Base, Cur, Cycle } from './types';

export interface Quick { svc: Service | null; name: string; amount: number; cur: Cur; cycle: Cycle | null; every: number; day: number | null; trial: number | null; share: number }

const tidy = (s: string) => latin(s).toLowerCase().replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/[ًٌٍَُِّْٔ]/g, '').replace(/[\u200c\u200f\u200e]/g, ' ').replace(/(\d)[,٬،](?=\d{3})/g, '$1').replace(/٫/g, '.');
const bare = (s: string) => tidy(s).replace(/[^\p{L}\p{N}]/gu, '');
const MONTHS: [Base, string[][]][] = [
  ['j', [['فروردین', 'farvardin'], ['اردیبهشت', 'ordibehesht'], ['خرداد', 'khordad'], ['تیر', 'tir'], ['مرداد', 'mordad'], ['شهریور', 'shahrivar'], ['مهر', 'mehr'], ['ابان', 'آبان', 'aban'], ['اذر', 'آذر', 'azar'], ['دی', 'dey'], ['بهمن', 'bahman'], ['اسفند', 'esfand']]],
  ['g', [['ژانویه', 'january', 'jan'], ['فوریه', 'february', 'feb'], ['مارس', 'march', 'mar'], ['اوریل', 'آوریل', 'april', 'apr'], ['مه', 'may'], ['ژوئن', 'june', 'jun'], ['ژوئیه', 'جولای', 'july', 'jul'], ['اوت', 'آگوست', 'august', 'aug'], ['سپتامبر', 'september', 'sep'], ['اکتبر', 'october', 'oct'], ['نوامبر', 'november', 'nov'], ['دسامبر', 'december', 'dec']]]
];
const WEEK = [['دوشنبه', 'monday'], ['سه شنبه', 'tuesday'], ['چهارشنبه', 'wednesday'], ['پنجشنبه', 'پنج شنبه', 'thursday'], ['جمعه', 'friday'], ['شنبه', 'saturday'], ['یکشنبه', 'یک شنبه', 'sunday']];
const CYCLES: [Cycle, string][] = [
  ['h', '(?:هر )?(?:شش|6) ماهه?(?: یک ?بار)?|half[- ]?yearly|every (?:6|six) months'], ['q', '(?:هر )?(?:سه|3) ماهه?(?: یک ?بار)?|فصلی|quarterly|every (?:3|three) months'],
  ['w', 'هفتگی|هفته ای|هر هفته|weekly|(?:every|a|per) week'], ['y', 'سالانه|سالیانه|سالی|هر سال|یک ?ساله|yearly|annual(?:ly)?|(?:every|a|per) year'], ['m', 'ماهانه|ماهیانه|ماهی|هر ماه|monthly|(?:every|a|per|each) month']
];
const FILLER = /(?<=^|\s)(?:از|برای|اشتراک|با|در|روز|رو|را|شروع|قیمت|مبلغ|ام|م|و|the|on|for|of|from|at|starting|subscription|st|nd|rd|th)(?=\s|$)/g;

/** The next day, today included, that is the `n`th of a month. */
function nextDayOf(n: number, today: number, c: Base) { const p = Cal.parts(today, c); for (let k = 0; ; k++) { const t = Cal.add(p.y, p.m, k), d = Cal.jdn(c, t.y, t.m, Math.min(n, Cal.len(c, t.y, t.m))); if (d >= today) return d; } }

export function readLine(text: string, today: number, cal: Base): Quick | null {
  let rest = ' ' + tidy(text).replace(/\s+/g, ' ').trim() + ' ';
  const take = (re: string) => { const m = new RegExp(`(?<=\\s)(?:${re})(?=[\\s.،,]|$)`).exec(rest); if (m) rest = rest.slice(0, m.index) + ' ' + rest.slice(m.index + m[0].length); return m; }, num = '(\\d+(?:\\.\\d+)?)';
  const q: Quick = { svc: null, name: '', amount: 0, cur: 'IRT', cycle: null, every: 30, day: null, trial: null, share: 1 }; let m: RegExpExecArray | null;

  if ((m = take('(\\d+) روزه? رایگان|(\\d+)[- ]days? (?:free )?trial'))) q.trial = today + Math.min(365, +(m[1] ?? m[2]));
  if ((m = take('(?:بین |با )?(\\d+) نفره?|(?:split|shared) (?:by |with )?(\\d+)(?: people)?'))) q.share = Math.max(1, Math.min(20, +(m[1] ?? m[2])));
  if ((m = take('هر (\\d+) روز(?: یک ?بار)?|every (\\d+) days'))) { q.cycle = 'c'; q.every = Math.max(1, Math.min(3650, +(m[1] ?? m[2]))); }
  else for (const [c, re] of CYCLES) if (take(re)) { q.cycle = c; break; }

  const foreign = (sign: string): Cur => /€|یورو|eur/.test(sign) ? 'EUR' : 'USD', big = (w = '') => /میلیارد/.test(w) ? 1e9 : /میلیون|million|^m$/.test(w) ? 1e6 : /هزار|thousand|^k$/.test(w) ? 1e3 : 1;
  if ((m = take(`([$€]) ?${num}`))) { q.amount = +m[2]; q.cur = foreign(m[1]); }
  else if ((m = take(`${num} ?([$€]|دلاری?|یورویی|یورو|usd|eur|dollars?|euros?)`))) { q.amount = +m[1]; q.cur = foreign(m[2]); }
  else if ((m = take(`${num} میلیون و ${num} هزار(?: ?(?:تومان|تومن|ت))?`))) q.amount = +m[1] * 1e6 + +m[2] * 1e3;
  else if ((m = take(`${num} ?(میلیارد|میلیون|هزار)? ?ریال`))) q.amount = Math.round(+m[1] * big(m[2]) / 10);
  else if ((m = take(`${num} ?(میلیارد|میلیون|هزار|million|thousand|k|m)?(?: ?(?:تومان|تومن|ت|tomans?|irt))`)) || (m = take(`${num} ?(میلیارد|میلیون|هزار|million|thousand|k|m)`)) || (m = take('(\\d{4,})'))) q.amount = +m[1] * big(m[2]);

  if (take('پس ?فردا')) q.day = today + 2; else if (take('فردا|tomorrow')) q.day = today + 1; else if (take('امروز|today')) q.day = today;
  else if ((m = take('(\\d+) روز (?:دیگر|دیگه|بعد)|in (\\d+) days?'))) q.day = today + Math.min(3650, +(m[1] ?? m[2]));
  else {
    dates: for (const [c, list] of MONTHS) for (let i = 0; i < 12; i++) {
      const w = list[i].join('|'), a = take(`(\\d{1,2})(?:st|nd|rd|th| ?ام)? (?:${w})`) ?? take(`(?:${w}) (\\d{1,2})(?:st|nd|rd|th)?`); if (!a) continue;
      const p = Cal.parts(today, c), at = (y: number) => Cal.jdn(c, y, i + 1, Math.max(1, Math.min(+a[1], Cal.len(c, y, i + 1)))), d = at(p.y); q.day = d >= today ? d : at(p.y + 1); break dates;
    }
    if (q.day === null) { const i = [2, 1, 0, 3, 6, 4, 5].find(k => take(WEEK[k].join('|'))); if (i !== undefined) q.day = today + (i - dow(today) + 7) % 7; }
    if (q.day === null && (m = take('(\\d{1,2}) ?(?:ام|م|st|nd|rd|th)?')) && +m[1] >= 1 && +m[1] <= 31) q.day = nextDayOf(+m[1], today, cal);
  }

  /* The name: the longest catalog name found in what is left, or the words themselves. */
  const left = rest.replace(FILLER, ' ').replace(/(?<=^|\s)[^\p{L}\p{N}]+(?=\s|$)/gu, ' ').replace(/\s+/g, ' ').trim(), k = bare(left); if (!k) return null;
  let best = 0; for (const c of CATALOG) for (const n of [bare(c.fa), bare(c.en)]) { const hit = k.includes(n) ? 100 + n.length : k.length > 2 && n.startsWith(k) ? k.length : 0; if (hit > best) { best = hit; q.svc = c; } }
  q.name = left; return q.amount || q.cycle || q.day !== null || q.trial !== null ? q : null;
}
