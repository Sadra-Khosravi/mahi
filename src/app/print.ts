/* The month as one landscape page, black on white. */
import { Cal } from '../lib/engine';
import { DAYS, L, N, mName, nameOf, short, startOfWeek, tmoney, weekStart } from '../lib/format';
import { MARK } from '../lib/marks';
import { billed, byDay, items, monthRange, total } from '../lib/select';
import { S } from '../lib/store';

const esc = (s: string) => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export function printMonth() {
  const [a, b] = monthRange(), s = startOfWeek(a), by = byDay(items(a, b)), rows = Math.ceil((b - s + 1) / 7), l = billed([...by.values()].flat()), paid = total(l.filter(i => i.st === 'done')); let h = '';
  for (let r = 0; r < rows; r++) { h += '<tr>'; for (let k = 0; k < 7; k++) { const d = s + r * 7 + k; h += d < a || d > b ? '<td></td>' : `<td><b>${N(Cal.parts(d, S().set.cal).d)}</b>${(by.get(d) || []).map(i => `<p><span>${i.st === 'done' ? '✓ ' : ''}${esc(nameOf(i.s))}</span><span>${short(i.t)}</span></p>`).join('')}</td>`; } h += '</tr>'; }
  let box = document.getElementById('print'); if (!box) { box = document.createElement('div'); box.id = 'print'; document.body.append(box); }
  box.innerHTML = `<h1 style="display:flex;align-items:center;gap:8px;font-size:20px;font-weight:700"><svg viewBox="0 0 64 64" width="26" height="26"><path fill="#f2552c" fill-rule="evenodd" d="${MARK}"/><circle cx="46.3" cy="30" r="3.1" fill="#f2552c"/></svg>${mName(S().m)} ${N(S().y)}</h1><p style="margin:4px 0 10px">${L('کل', 'Total')}: <b>${tmoney(total(l))}</b> &nbsp; ${L('پرداخت‌شده', 'Paid')}: <b>${tmoney(paid)}</b> &nbsp; ${L('مانده', 'Left')}: <b>${tmoney(total(l) - paid)}</b></p><table><thead><tr>${[0, 1, 2, 3, 4, 5, 6].map(k => `<th>${DAYS[S().set.lang][(weekStart() + k) % 7]}</th>`).join('')}</tr></thead><tbody>${h}</tbody></table>`;
  window.print();
}
