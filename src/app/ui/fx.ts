/* Two big moments: a new subscription flies to its day on the calendar, and a deleted one falls to dust. */
import { inkOn, logoOf, logoSVG } from '../../lib/marks';
import { byId } from '../../lib/select';
import { bubbles } from './kit';

const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches || document.hidden || !Element.prototype.animate;
const isolate = (e: HTMLElement, r: DOMRect) => { e.style.cssText += `;position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;margin:0;z-index:95;pointer-events:none`; return e; };

/** Lifts a copy of the tile off the form and drops it on its day, once the page has turned to the right month. */
export function flyToDay(day: number) {
  const from = document.querySelector<HTMLElement>('[data-fly]'); if (!from || calm()) return;
  const r = from.getBoundingClientRect(), c = isolate(from.cloneNode(true) as HTMLElement, r); c.removeAttribute('data-fly'); document.body.append(c);
  c.animate([{ transform: 'none' }, { transform: 'translateY(-34px) scale(1.12) rotate(-6deg)' }], { duration: 380, easing: 'cubic-bezier(.3,1.5,.5,1)', fill: 'forwards' }); const t0 = performance.now();
  const land = () => {
    const cell = document.querySelector<HTMLElement>(`.pad > .paper [data-day="${day}"]`), at = cell?.querySelector<HTMLElement>('.fan') ?? cell?.querySelector<HTMLElement>('.tile:last-child');
    if (!at || document.querySelector('.curl') || performance.now() - t0 < 540) { if (performance.now() - t0 < 2200) requestAnimationFrame(land); else c.animate([{ opacity: 1 }, { opacity: 0 }], 200).onfinish = () => c.remove(); return; }
    at.closest('main')?.scrollTo({ top: 0 }); const q = at.getBoundingClientRect(), dx = q.left + q.width / 2 - r.left - r.width / 2, dy = q.top + q.height / 2 - r.top - r.height / 2, k = q.width / r.width; at.style.visibility = 'hidden';
    /* A thrown thing: even sideways, faster and faster downwards. */
    const N = 24, h = Math.min(-90, dy * .25 - 90), path = Array.from({ length: N + 1 }, (_, i) => { const u = i / N, s = u * u * (3 - 2 * u); return { transform: `translate(${dx * s}px,${-34 + (dy + 34) * u + h * 4 * u * (1 - u)}px) scale(${1.12 + (k - 1.12) * s}) rotate(${-6 - 354 * s * Math.sign(dx || 1)}deg)` }; });
    c.animate(path, { duration: 720, easing: 'cubic-bezier(.45,.1,.7,1)', fill: 'forwards' }).onfinish = () => {
      c.remove(); at.style.visibility = ''; bubbles(cell); at.animate([{ scale: '1.7' }, { scale: '.82', offset: .4 }, { scale: '1.1', offset: .7 }, { scale: '1' }], { duration: 520, easing: 'ease-out' });
    };
  };
  requestAnimationFrame(land);
}

/** Draws the row on a canvas and lets it blow away, grain by grain. `then` closes the gap, once most of it is gone. */
export function dust(el: HTMLElement | null, then = () => {}) {
  const r = el?.getBoundingClientRect(); if (!el || calm() || !r?.width || r.bottom < 0 || r.top > innerHeight) return then();
  setTimeout(then, 420);
  const k = 2, pic = document.createElement('canvas'); pic.width = r.width * k; pic.height = r.height * k; const x = pic.getContext('2d', { willReadFrequently: true })!; x.scale(k, k); x.textBaseline = 'middle';
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const s = getComputedStyle(n.parentElement!), g = document.createRange(); g.selectNodeContents(n); const q = g.getBoundingClientRect(); if (!q.width || !n.nodeValue?.trim() || s.visibility === 'hidden') continue;
    x.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`; x.fillStyle = s.color; x.direction = s.direction as CanvasDirection; x.textAlign = 'center'; x.fillText(n.nodeValue, q.left + q.width / 2 - r.left, q.top + q.height / 2 - r.top);
  }
  const tile = el.querySelector<HTMLElement>('.tile'), t = tile?.getBoundingClientRect(), s = byId(el.dataset.sub ?? ''), logo = s && logoOf(s), img = logo ? new Image() : null;
  const go = () => {
    el.style.visibility = 'hidden'; setTimeout(() => { el.style.visibility = ''; }, 1200);
    if (t && s) { x.save(); x.beginPath(); x.roundRect(t.left - r.left, t.top - r.top, t.width, t.height, t.width * .27); x.clip(); x.fillStyle = logo ? '#fff' : s.color; x.fillRect(t.left - r.left, t.top - r.top, t.width, t.height); if (img?.width) x.drawImage(img, t.left - r.left, t.top - r.top, t.width, t.height); else { x.fillStyle = inkOn(s.color); x.font = `700 ${t.width * .45}px sans-serif`; x.textAlign = 'center'; x.fillText([...s.fa][0], t.left - r.left + t.width / 2, t.top - r.top + t.height / 2); } x.restore(); }
    const d = x.getImageData(0, 0, pic.width, pic.height).data, STEP = 3, grains: [number, number, string, number, number, number][] = [], rtl = getComputedStyle(el).direction === 'rtl';
    for (let j = 0; j < pic.height; j += STEP) for (let i = 0; i < pic.width; i += STEP) { const p = (j * pic.width + i) * 4, a = d[p + 3]; if (a > 60) { const X = i / k, u = rtl ? X / r.width : 1 - X / r.width; grains.push([X, j / k, `rgba(${d[p]},${d[p + 1]},${d[p + 2]},`, a / 255, u * .55 + Math.random() * .16, Math.random()]); } }
    const M = 90, c = document.createElement('canvas'), dpr = Math.min(2, devicePixelRatio); c.className = 'pop-dot'; c.setAttribute('aria-hidden', 'true'); c.style.cssText = `left:0;top:${r.top - M}px;width:100vw;height:${r.height + 2 * M}px;border-radius:0;z-index:${el.closest('main') ? 25 : 95}`; c.width = innerWidth * dpr; c.height = (r.height + 2 * M) * dpr; document.body.append(c); const y = c.getContext('2d')!, way = rtl ? 1 : -1; let t0 = 0;
    const draw = (now: number) => {
      t0 ||= now; const T = (now - t0) / 1000; y.setTransform(dpr, 0, 0, dpr, 0, 0); y.clearRect(0, 0, innerWidth, r.height + 2 * M); let left = 0;
      for (const [gx, gy, col, a, wait, z] of grains) { const u = (T - wait) / (.55 + z * .5); if (u >= 1) continue; left++; const e = Math.max(0, u), w = e * e; y.fillStyle = col + (a * (1 - e)).toFixed(2) + ')'; const b = STEP / k * (1.05 - .5 * e); y.fillRect(r.left + gx + way * w * (40 + 90 * z) + Math.sin(gy * .21 + e * 5 + z * 3) * 9 * e, M + gy - w * (24 + 60 * (1 - z)) + Math.cos(gx * .17 + e * 4) * 8 * e, b, b); }
      if (left && T < 3) requestAnimationFrame(draw); else c.remove();
    }; requestAnimationFrame(draw);
  };
  if (img && logo) { img.onload = img.onerror = go; img.src = 'data:image/svg+xml,' + encodeURIComponent(logoSVG(logo)); } else go();
}
