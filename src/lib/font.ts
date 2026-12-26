/* The person's own copy of IRANSansX.
   It is a paid typeface, so Mahi never ships it: an installed copy is used by itself, or the person picks the file.
   Files stay on this device under their own key and are never part of a backup. */
import { create } from 'zustand';
import { L } from './format';

const KEY = 'mahi.font', FAMILY = 'Mahi Own';
const WEIGHTS: [RegExp, number][] = [[/thin|hairline/, 100], [/(ultra|extra)[-_ ]?light/, 200], [/light/, 300], [/(demi|semi)[-_ ]?bold/, 600], [/(extra|ultra)[-_ ]?bold/, 800], [/extra[-_ ]?black|heavy/, 950], [/black/, 900], [/bold/, 700], [/medium/, 500]];
interface Own { name: string; weight: string; data: string }
export const useFont = create<{ own: Own[] }>()(() => ({ own: [] }));

const width = (font: string, w = 400) => { const x = document.createElement('canvas').getContext('2d')!; x.font = `${w} 60px ${font}`; return x.measureText('ماهی چند؟ Mahi').width; };
export const fontInstalled = () => ['IRANSansX', 'IRANSansXV', 'IRANSansX FaNum', 'IRANSansXFaNum'].some(n => width(`"${n}", monospace`) !== width('monospace') && width(`"${n}", serif`) !== width('serif'));

async function use(list: Own[]) {
  const faces = await Promise.all(list.map(f => new FontFace(FAMILY, Uint8Array.from(atob(f.data), c => c.charCodeAt(0)), { weight: f.weight }).load()));
  for (const f of [...document.fonts]) if (f.family.replace(/"/g, '') === FAMILY) document.fonts.delete(f);
  faces.forEach(f => document.fonts.add(f)); useFont.setState({ own: list });
}
async function read(files: File[]): Promise<Own[]> {
  const list: Own[] = [];
  for (const f of files) {
    const bytes = new Uint8Array(await f.arrayBuffer()); let bin = ''; for (let i = 0; i < bytes.length; i += 32768) bin += String.fromCharCode(...bytes.subarray(i, i + 32768));
    // A variable file draws light and black text at different widths; a single weight does not.
    const probe = await new FontFace('Mahi Probe', bytes, { weight: '100 900' }).load(); document.fonts.add(probe); const varies = width('"Mahi Probe"', 100) !== width('"Mahi Probe"', 900); document.fonts.delete(probe);
    list.push({ name: f.name.slice(0, 80), weight: varies ? '100 900' : String(WEIGHTS.find(([r]) => r.test(f.name.toLowerCase()))?.[1] ?? 400), data: btoa(bin) });
  }
  return list;
}
/** Returns the message to show. */
export async function fontAdd(files: File[]): Promise<string> {
  try { const list = await read(files.slice(0, 12)); if (!list.length) return ''; await use(list); } catch { return L('این فایل، فونت سالمی نیست', 'That isn’t a working font file'); }
  try { localStorage.setItem(KEY, JSON.stringify(useFont.getState().own)); return L('فونت عوض شد', 'Font changed'); } catch { return L('فونت عوض شد، ولی برای ماندن زیادی بزرگ است؛ نسخهٔ woff2 را امتحان کن', 'Font changed, but it is too large to keep. Try the woff2 version'); }
}
export async function fontDrop() { localStorage.removeItem(KEY); await use([]); }
export async function fontLoad() {
  try { const l = JSON.parse(localStorage.getItem(KEY) || 'null'); if (Array.isArray(l)) await use(l.filter(f => typeof f?.data === 'string' && /^\d{3}( \d{3})?$/.test(f.weight))); } catch { /* storage closed or the entry is damaged: keep the default */ }
}
