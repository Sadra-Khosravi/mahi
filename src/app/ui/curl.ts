/* Turning a page.
   The sheet is cut into strips and each strip hangs from the one above it. Bending a few neighbouring joints
   at a time makes a curl that travels from the bottom edge up to the rings. `pose(p)` draws any moment of it,
   so the same code can run by itself or follow a finger. */
import type { RefObject } from 'react';

const cl = (x: number) => Math.max(0, Math.min(1, x));
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches || document.hidden;

function sheet(host: HTMLElement, html: string, H: number) {
  const NS = innerWidth < 700 ? 12 : 16, sh = Math.ceil(H / NS), w = document.createElement('div'); w.className = 'curl'; w.setAttribute('aria-hidden', 'true'); w.inert = true; w.style.setProperty('--sh', sh + 'px');
  let into: HTMLElement = w; const segs: [HTMLElement, HTMLElement, HTMLElement][] = [];
  for (let i = 0; i < NS; i++) {
    const s = document.createElement('div'); s.className = 'seg3';
    s.innerHTML = `<div class="front" style="border-radius:${i === NS - 1 ? '0 0 23px 23px' : i === 0 ? '23px 23px 0 0' : '0'}">${html}<div class="shade"></div></div><div class="back" style="border-radius:${i === NS - 1 ? '23px 23px 0 0' : i === 0 ? '0 0 23px 23px' : '0'}"></div>`;
    const c = s.querySelector<HTMLElement>('.paper')!; c.style.top = -i * sh + 'px'; c.style.height = H + 'px';
    into.append(s); into = s; segs.push([s, s.querySelector<HTMLElement>('.shade')!, s.children[1] as HTMLElement]);
  }
  host.append(w);
  const dark = document.documentElement.dataset.theme === 'dark', back = dark ? '#1c1c1e' : '#fff', shade = dark ? '#000' : '#8f959a';
  const tone = (a: number) => `color-mix(in srgb,${back},${shade} ${(4 + 40 * Math.sin(Math.min(180, Math.max(0, a)) * Math.PI / 180) ** 2).toFixed(1)}%)`;
  const pose = (p: number) => {
    const ang = segs.map((_, i) => { const lift = cl((p - .3) / .7), local = cl(p * 1.6 - (NS - 1 - i) / NS * .6); return i ? Math.sin(Math.PI * local) * 230 / NS : lift * lift * (3 - 2 * lift) * 172; });
    let c = 0; const cum = ang.map(a => c += a);
    segs.forEach(([seg, sd, bk], i) => {
      seg.style.transform = `rotateX(${ang[i]}deg)`; sd.style.opacity = String(Math.min(.14, Math.sin(Math.min(90, cum[i]) * Math.PI / 180) * .14));
      bk.style.background = `linear-gradient(${tone((cum[i] + (cum[i + 1] ?? cum[i])) / 2)},${tone((cum[i] + (cum[i - 1] ?? 0)) / 2)})`;
    });
    w.style.opacity = String(cl((1 - p) / .16));
  };
  return { pose, remove: () => w.remove() };
}

export interface Turning { pose(p: number): void; settle(done: boolean): void; stop(): void }
export function pageTurner(pad: RefObject<HTMLElement | null>, paper: RefObject<HTMLElement | null>) {
  let now: Turning | null = null;
  /** `turn` changes the month; `undo` changes it back when a drag is let go too early. */
  const start = (forward: boolean, turn: () => void, undo?: () => void): Turning | null => {
    now?.stop(); const host = pad.current, el = paper.current; if (!host || !el || calm()) { turn(); return null; }
    const H = el.offsetHeight, before = el.outerHTML; turn();
    const after = paper.current?.outerHTML; if (!after || paper.current!.offsetHeight === 0) return null;
    let under: HTMLElement | null = null, raf = 0, p = 0;
    if (!forward) { under = document.createElement('div'); under.className = 'absolute inset-0'; under.style.zIndex = '4'; under.inert = true; under.innerHTML = before; host.append(under); }
    const s = sheet(host, forward ? before : after, H), draw = (v: number) => { p = v; s.pose(forward ? v : 1 - v); }; draw(0);
    const stop = () => { cancelAnimationFrame(raf); s.remove(); under?.remove(); if (now === me) now = null; };
    const run = (to: number, ms: number, end: () => void) => { const from = p; let t0 = 0; const f = (t: number) => { t0 ||= t; const k = Math.min(1, (t - t0) / ms), e = .5 - Math.cos(Math.PI * k) / 2; draw(from + (to - from) * e); if (k < 1) raf = requestAnimationFrame(f); else end(); }; raf = requestAnimationFrame(f); };
    const me: Turning = { pose: draw, stop, settle: done => done ? run(1, 220 + 640 * (1 - p), stop) : run(0, 120 + 420 * p, () => { undo?.(); stop(); }) };
    now = me; return me;
  };
  return { start, flip: (forward: boolean, turn: () => void) => start(forward, turn)?.settle(true), stop: () => now?.stop() };
}
