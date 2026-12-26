import { describe, expect, it } from 'vitest';
import { d2g, d2j, g2d } from '../src/lib/engine';
import { readLine } from '../src/lib/quick';

const today = g2d(2026, 12, 26), fa = (s: string) => readLine(s, today, 'j')!, en = (s: string) => readLine(s, today, 'g')!;   // 5 Dey 1405, a Saturday

describe('a subscription from one line', () => {
  it('reads name, price, day and rhythm', () => {
    const q = fa('نتفلیکس ۱۵ دلار ۲۵ هر ماه'); expect(q).toMatchObject({ svc: { id: 'netflix' }, amount: 15, cur: 'USD', cycle: 'm' }); expect(d2j(q.day!)).toEqual({ y: 1405, m: 10, d: 25 });
    const e = en('Netflix $15.99 on the 25th monthly'); expect(e).toMatchObject({ svc: { id: 'netflix' }, amount: 15.99, cur: 'USD', cycle: 'm' }); expect(d2g(e.day!)).toEqual({ y: 2027, m: 1, d: 25 });
  });
  it('reads toman however it is written', () => {
    for (const [s, n] of [['فیلیمو ۲۴۸ هزار تومن', 248000], ['فیلیمو ۲۴۸٬۰۰۰ تومان ماهانه', 248000], ['فیلیمو 248000', 248000], ['اجاره ۱۲ میلیون و ۵۰۰ هزار تومان', 12500000], ['اجاره ۱.۵ میلیون', 1500000], ['شاتل ۳۵۰۰۰۰۰ ریال', 350000]] as const) expect(fa(s).amount, s).toBe(n);
  });
  it('reads other rhythms', () => {
    expect(fa('دامنه سالی ۵۰۰ هزار تومان').cycle).toBe('y'); expect(fa('مجله هر سه ماه ۳۰۰ هزار تومان')).toMatchObject({ cycle: 'q', name: 'مجله', svc: null }); expect(fa('آب معدنی هر ۱۰ روز ۹۰ هزار تومان')).toMatchObject({ cycle: 'c', every: 10 });
    expect(en('Magazine €9 every 6 months')).toMatchObject({ cycle: 'h', cur: 'EUR', amount: 9, name: 'magazine' }); expect(en('Milk $4 weekly').cycle).toBe('w');
  });
  it('reads near days, dates and weekdays', () => {
    expect(fa('اسپاتیفای فردا').day).toBe(today + 1); expect(fa('اسپاتیفای پس‌فردا').day).toBe(today + 2); expect(fa('اسپاتیفای ۱۰ روز دیگه').day).toBe(today + 10);
    expect(d2j(fa('اسپاتیفای ۳ بهمن').day!)).toEqual({ y: 1405, m: 11, d: 3 }); expect(d2j(fa('اسپاتیفای ۱ دی').day!)).toEqual({ y: 1406, m: 10, d: 1 }); expect(d2g(en('spotify jan 5').day!)).toEqual({ y: 2027, m: 1, d: 5 });
    expect(fa('باشگاه جمعه').day).toBe(today + 6); expect(fa('باشگاه سه‌شنبه').day).toBe(today + 3); expect(fa('باشگاه شنبه').day).toBe(today);
  });
  it('reads trials and shared prices', () => {
    expect(fa('یوتیوب ۷ روز رایگان')).toMatchObject({ svc: { id: 'youtube' }, trial: today + 7, amount: 0 }); expect(fa('نتفلیکس ۲۰ دلار ۴ نفره')).toMatchObject({ share: 4, amount: 20 }); expect(en('netflix 20 usd split by 4')).toMatchObject({ share: 4, amount: 20 });
  });
  it('leaves a plain search alone', () => { for (const s of ['نتفلیکس', 'net', 'چیزی که نیست', '', '۲۵']) expect(readLine(s, today, 'j'), s).toBeNull(); });
});
