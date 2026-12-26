/* Only for the live phone on the landing page: a status bar, and a small tour that plays until someone touches it. */
import { useEffect } from 'react';
import { N, L } from '../lib/format';
import { step } from '../lib/actions';
import { byDay, items, monthRange } from '../lib/select';
import { S, setUI } from '../lib/store';
import { setTheme } from './theme';

export const StatusBar = () => <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-[45] flex h-[54px] items-center justify-between px-8 pt-2.5 text-[16px] font-semibold" dir="ltr"><span className="num w-16 text-center">{N('9:41')}</span><span className="flex w-16 items-center justify-end gap-1.5"><svg width="18" height="12" viewBox="0 0 18 12" fill="currentColor"><rect y="7.5" width="3.2" height="4.5" rx=".9" /><rect x="4.9" y="5" width="3.2" height="7" rx=".9" /><rect x="9.8" y="2.500" width="3.2" height="9.500" rx=".9" /><rect x="14.700" width="3.200" height="12" rx=".9" /></svg><svg width="17" height="12" viewBox="0 0 17 12" fill="currentColor"><path d="M8.500 2.200c2.400 0 4.600.9 6.200 2.500l1.200-1.200A10.600 10.600 0 0 0 8.500.5C5.700.5 3.100 1.600 1.100 3.500l1.200 1.200a8.900 8.900 0 0 1 6.200-2.500Zm0 3.900c1.300 0 2.500.5 3.500 1.400l1.200-1.200a6.700 6.700 0 0 0-9.400 0L5 7.500c1-.9 2.200-1.400 3.500-1.400Zm2 2.900a3 3 0 0 0-4 0l2 2.100Z" /></svg><svg width="27" height="13" viewBox="0 0 27 13" fill="none"><rect x=".5" y=".5" width="22.500" height="12" rx="3.800" stroke="currentColor" opacity=".4" /><rect x="2" y="2" width="19.500" height="9" rx="2.500" fill="currentColor" /><path d="M24.500 4.500v4c.8-.3 1.400-1.100 1.400-2s-.6-1.700-1.400-2Z" fill="currentColor" opacity=".45" /></svg></span></div>;

export function Autopilot() {
  useEffect(() => {
    const calm = matchMedia('(prefers-reduced-motion:reduce)').matches; let on = !calm, dead = false, t = 0; const wait = (ms: number) => new Promise<void>(r => { t = window.setTimeout(r, ms); });
    const busiest = () => { const best = [...byDay(items(...monthRange()))].filter(([, l]) => l.length > 1).sort((a, b) => b[1].length - a[1].length)[0]; return best?.[0]; };
    const run = async () => {
      await wait(1600);
      while (!dead) {
        if (!on) { await wait(300); continue; }
        const d = busiest(), el = d && document.querySelector(`.pad > .paper [data-day="${d}"]`); if (el) { setUI({ bubble: { day: d!, rect: el.getBoundingClientRect() } }); await wait(2700); if (on && !dead) setUI({ bubble: null }); await wait(1100); }
        if (on && !dead) { step(1); await wait(2100); } if (on && !dead) { step(-1); await wait(2300); }
      }
    };
    const stop = () => { on = false; dead = true; clearTimeout(t); parent.postMessage({ mahi: 'touched' }, '*'); };
    const msg = (e: MessageEvent) => { if (e.source !== parent) return; if (e.data?.mahi === 'pause') on = false; if (e.data?.mahi === 'play') on = true; if (e.data?.mahi === 'theme') follow(e.data.v); };
    addEventListener('pointerdown', stop, { once: true, capture: true }); addEventListener('message', msg); run();
    return () => { dead = true; clearTimeout(t); removeEventListener('pointerdown', stop, true); removeEventListener('message', msg); };
  }, []);
  return <span className="sr-only">{L('پیش‌نمایش زنده', 'Live preview')}</span>;
}
const follow = (v: unknown) => { if ((v === 'dark' || v === 'light') && S().set.theme !== v) setTheme(v); };
