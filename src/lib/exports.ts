/* Files that leave the app: calendar, spreadsheet, backup, and the month as a picture or text. */
import { CAT_BY_ID } from './catalog';
import { d2j, pad, toISO } from './engine';
import { L, N, catName, cycleName, fmtDate, isFa, mName, money, monthlyOf, nameOf, nf, payOf, plain, tmoney, toman, TOM } from './format';
import { MARK, inkOn, logoOf, logoSVG } from './marks';
import { billed, items, live, monthRange, nextOf, statusOf, total } from './select';
import { S, dataOf } from './store';

/* RFC 5545: CRLF, escaped text, lines folded at 75 bytes. Renewals are written one by one because
   calendar apps can't repeat an event on Jalali months. */
export function buildICS() {
  const e = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'), enc = new TextEncoder(), TODAY = S().today;
  const fold = (l: string) => { let out = '', n = 0; for (const ch of l) { const b = enc.encode(ch).length; if (n + b > 74) { out += '\r\n '; n = 1; } out += ch; n += b; } return out; };
  const day = (d: number) => toISO(d).replace(/-/g, ''), now = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
  const out = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Mahi//Subscription calendar//FA', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:' + e(L('ماهی، اشتراک‌ها', 'Mahi subscriptions'))];
  for (const i of items(TODAY, TODAY + 366, live())) if (i.st === 'soon' || i.st === 'due') {
    out.push('BEGIN:VEVENT', `UID:${i.s.id}-${day(i.d)}@mahi`, 'DTSTAMP:' + now, 'DTSTART;VALUE=DATE:' + day(i.d), 'DTEND;VALUE=DATE:' + day(i.d + 1), 'SUMMARY:' + e(nameOf(i.s) + L('، ', ', ') + money(i.amount, i.cur)), 'DESCRIPTION:' + e([cycleName(i.s), i.cur !== 'IRT' && tmoney(i.t), payOf(i.s)].filter(Boolean).join('\n')), 'TRANSP:TRANSPARENT');
    for (const r of i.s.remind) out.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + e(nameOf(i.s)), `TRIGGER:-P${r}D`, 'END:VALARM');
    out.push('END:VEVENT');
  }
  return [...out, 'END:VCALENDAR'].map(plain).map(fold).join('\r\n') + '\r\n';
}
export function buildCSV() {
  // A leading = + - @ would run as a formula in a spreadsheet, so those cells get a quote mark first.
  const q = (x: unknown) => { let v = String(x ?? ''); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
  const head = isFa() ? ['نام', 'نام انگلیسی', 'دسته', 'مبلغ', 'ارز', 'معادل تومان', 'دوره', 'میانگین ماهانه (تومان)', 'تمدید بعدی (شمسی)', 'تمدید بعدی (میلادی)', 'روش پرداخت', 'تمدید خودکار', 'وضعیت', 'یادداشت'] : ['Name', 'English name', 'Category', 'Amount', 'Currency', 'In toman', 'Cycle', 'Monthly average (toman)', 'Next renewal (Jalali)', 'Next renewal (Gregorian)', 'Payment method', 'Auto-renew', 'Status', 'Notes'];
  const st = { active: L('فعال', 'Active'), trial: L('رایگان', 'Trial'), paused: L('متوقف', 'Paused'), cancelled: L('لغوشده', 'Cancelled') };
  return '\ufeff' + [head, ...S().subs.map(s => { const n = nextOf(s), j = n && d2j(n); return [s.fa, s.en, catName(s.cat), s.amount, s.cur, Math.round(toman(s.amount, s.cur)), cycleName(s), Math.round(monthlyOf(s)), j ? `${j.y}/${pad(j.m)}/${pad(j.d)}` : '', n ? toISO(n) : '', payOf(s), s.auto ? L('بله', 'Yes') : L('خیر', 'No'), st[statusOf(s)], s.notes]; })].map(r => r.map(q).join(',')).join('\r\n') + '\r\n';
}
export const buildJSON = () => JSON.stringify({ app: 'mahi', ...dataOf(S()) }, null, 2);

export const cardText = () => { const l = billed(items(...monthRange())), c = L('، ', ', '); return [`${L('اشتراک‌های', 'Subscriptions in')} ${mName(S().m)} ${N(S().y)}: ${tmoney(total(l))}`, ...l.map(i => '• ' + [nameOf(i.s), fmtDate(i.d), money(i.amount, i.cur)].join(c)), L('با ماهی', 'Made with Mahi')].map(plain).join('\n'); };

const picture = (svg: string | null) => svg ? new Promise<HTMLImageElement | null>(done => { const i = new Image(); i.onload = () => done(i); i.onerror = () => done(null); i.src = 'data:image/svg+xml,' + encodeURIComponent(svg); }) : Promise.resolve(null);

/** The month as a picture: a white page with the calendar's rings on top. */
export async function cardPNG(line: (svc: string | null, color: string) => string | null): Promise<Blob> {
  await document.fonts.ready;
  const l = billed(items(...monthRange())), top = l.slice(0, 7), more = l.length - top.length;
  const W = 1080, P = 72, row = 116, H = 560 + top.length * row + (more ? 84 : 0) + 130, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d')!, rtl = isFa(), fam = getComputedStyle(document.body).fontFamily, marks = await Promise.all(top.map(i => { const id = logoOf(i.s); return picture(id && logoSVG(id)); })), lines = await Promise.all(top.map(i => logoOf(i.s) ? null : picture(line(i.s.svc, inkOn(i.s.color)))));
  const box = (X: number, Y: number, w: number, h: number, r: number, f: string) => { x.fillStyle = f; x.beginPath(); x.roundRect(X, Y, w, h, r); x.fill(); };
  const txt = (t: string, v: number, y: number, size: number, w: number, f: string, a: 'start' | 'end' | 'center' = 'start') => { x.font = `${w} ${size}px ${fam}`; x.fillStyle = f; x.direction = rtl ? 'rtl' : 'ltr'; x.textAlign = a; x.fillText(t, rtl && a !== 'center' ? W - v : v, y); };
  box(0, 0, W, H, 0, '#f2f2f4');
  x.save(); x.shadowColor = 'rgba(0,0,0,.10)'; x.shadowBlur = 50; x.shadowOffsetY = 18; box(P - 24, 86, W - 2 * P + 48, H - 86 - 110, 52, '#fff'); x.restore();
  for (let k = 0; k < 14; k++) { const cx = P + 40 + k * (W - 2 * P - 80) / 13, g = x.createLinearGradient(cx - 9, 0, cx + 9, 0); g.addColorStop(0, '#77787c'); g.addColorStop(.4, '#f4f4f6'); g.addColorStop(1, '#6e6f73'); x.fillStyle = g; x.beginPath(); x.roundRect(cx - 9, 60, 18, 56, 9); x.fill(); }
  txt(`${mName(S().m)} ${N(S().y)}`, W / 2, 216, 42, 600, '#6e6e73', 'center');
  x.font = `700 100px ${fam}`; const n = nf(Math.round(total(l))), u = ' ' + TOM(), wn = x.measureText(n).width; x.font = `600 44px ${fam}`; const wu = x.measureText(u).width, s0 = (W - wn - wu) / 2;
  x.direction = rtl ? 'rtl' : 'ltr'; x.textAlign = 'start'; x.fillStyle = '#0d0d0f'; x.font = `700 100px ${fam}`; x.fillText(n, rtl ? W - s0 : s0, 338); x.fillStyle = '#6e6e73'; x.font = `600 44px ${fam}`; x.fillText(u, rtl ? W - s0 - wn : s0 + wn, 338);
  x.fillStyle = '#ececef'; x.fillRect(P + 32, 408, W - 2 * P - 64, 2);
  top.forEach((i, k) => {
    const y = 448 + k * row + row / 2, tx = rtl ? W - P - 32 - 80 : P + 32, m = marks[k];
    x.save(); x.beginPath(); x.roundRect(tx, y - 40, 80, 80, 23); x.clip(); if (m) { x.fillStyle = '#fff'; x.fillRect(tx, y - 40, 80, 80); x.drawImage(m, tx, y - 40, 80, 80); } else { x.fillStyle = i.s.color; x.fillRect(tx, y - 40, 80, 80); if (lines[k]) x.drawImage(lines[k], tx + 18, y - 22, 44, 44); else { x.fillStyle = inkOn(i.s.color); x.font = `800 40px ${fam}`; x.textAlign = 'center'; x.fillText([...nameOf(i.s)][0] || '؟', tx + 40, y + 14); } } x.restore();
    x.strokeStyle = 'rgba(0,0,0,.09)'; x.lineWidth = 2; x.beginPath(); x.roundRect(tx, y - 40, 80, 80, 23); x.stroke();
    const name = nameOf(i.s); txt(name.length > 22 ? name.slice(0, 21) + '…' : name, P + 140, y + 14, 40, 600, '#0d0d0f'); txt(fmtDate(i.d), W - P - 32, y + 13, 36, 500, '#6e6e73', 'end');
  });
  if (more) txt(L(`و ${N(more)} مورد دیگر`, `and ${more} more`), W / 2, 448 + 7 * row + 44, 36, 500, '#6e6e73', 'center');
  x.save(); const nm = L('ماهی', 'Mahi'); x.font = `700 38px ${fam}`; const w = x.measureText(nm).width + 60, fx = (W - w) / 2; x.translate(rtl ? fx + w - 48 : fx, H - 82); x.scale(.75, .75); x.fillStyle = '#F2552C'; x.fill(new Path2D(MARK), 'evenodd'); x.beginPath(); x.arc(46.3, 30, 3.1, 0, 7); x.fill(); x.restore();
  x.font = `700 38px ${fam}`; x.fillStyle = '#0d0d0f'; x.textAlign = 'start'; x.direction = rtl ? 'rtl' : 'ltr'; x.fillText(nm, rtl ? fx + w - 60 : fx + 60, H - 44);
  return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('canvas')), 'image/png'));
}
export const hardness = (svc: string | null) => svc ? ['', L('آسان', 'Easy'), L('کمی دردسر', 'Some effort'), L('سخت', 'Hard')][CAT_BY_ID[svc]?.hard ?? 0] : '';
