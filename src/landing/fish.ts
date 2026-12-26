/* The fish of the logo, alive: its body follows the way its nose went, with a wave running down to the tail. */
const BODY = 'M41.5 11.5a20 20 0 0 1 0 40H7c-1.7 0-2.3-1.9-1-3 5-3.9 7.5-8.6 7.5-14 0-5.7-2.4-10.200-7-13.800-1.300-1-.8-3 .9-3.100 6.600-.4 11.600 1.300 15.200 4.800C26.200 15.600 33.300 11.500 41.500 11.500Z';
const NOSE = 61.5, LONG = 57, EYE = [44.5, 31.3] as const; type P = readonly [number, number];
let outline: P[] = [];
const points = () => {
  if (outline.length) return outline; const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', BODY); const n = 120, l = p.getTotalLength();
  return outline = Array.from({ length: n }, (_, i) => { const q = p.getPointAtLength(l * i / n); return [q.x, q.y] as const; });
};

export class Swimmer {
  x: number; y: number; a: number; v = 60; private way: P[] = []; private beat = 0; private k: number;
  constructor(private el: SVGGElement, size: number, x: number, y: number, a = 0) {
    this.k = size / LONG; this.x = x; this.y = y; this.a = a; for (let s = size * 1.3; s >= 0; s -= 2) this.way.push([x - Math.cos(a) * s, y - Math.sin(a) * s]);
    if (!el.firstChild) el.innerHTML = '<path fill="#f2552c"/><circle fill="#fff"/><circle fill="#140a07"/>'; this.draw();
  }
  /** Turns towards a point no faster than a fish can, slowing down as it gets there but never standing still. */
  step(dt: number, tx: number, ty: number, top = 520, slow = 46) {
    const far = Math.hypot(tx - this.x, ty - this.y), want = Math.atan2(ty - this.y, tx - this.x), off = Math.atan2(Math.sin(want - this.a), Math.cos(want - this.a)), turn = Math.max(1.1, Math.min(7.5, this.v / (this.k * LONG * .52)));
    this.v += (Math.max(slow, Math.min(top, far * 2.4)) * (1 - .45 * Math.min(1, Math.abs(off) / 2)) - this.v) * Math.min(1, dt * 4); this.a += Math.max(-turn * dt, Math.min(turn * dt, off * dt * 7));
    this.x += Math.cos(this.a) * this.v * dt; this.y += Math.sin(this.a) * this.v * dt; this.beat += dt * (6 + this.v / 26);
    const l = this.way.at(-1)!; if (Math.hypot(this.x - l[0], this.y - l[1]) > 1.5) { this.way.push([this.x, this.y]); if (this.way.length > 400) this.way.splice(0, 200); } this.draw();
  }
  private draw() {
    const { way, k } = this, len = LONG * k, spine: number[][] = [], N = 16; let i = way.length - 1, p: P = [this.x, this.y], left = 0;   // walk back along the way, dropping a joint every few pixels
    for (let j = 0; j <= N; j++) { let need = len * j / N - left; while (i >= 0) { const q = way[i], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d >= need) { const r = d ? need / d : 0; p = [p[0] + (q[0] - p[0]) * r, p[1] + (q[1] - p[1]) * r]; break; } need -= d; p = q; i--; } left = len * j / N; spine.push([p[0], p[1]]); }
    const wave = k * (.9 + Math.min(2.6, this.v / 170)), bone = spine.map((s, j) => { const a = spine[Math.max(0, j - 1)], b = spine[Math.min(N, j + 1)], dx = a[0] - b[0], dy = a[1] - b[1], n = Math.hypot(dx, dy) || 1, u = j / N, w = wave * (.1 + 1.5 * u ** 1.7) * Math.sin(this.beat - u * 3.2) * 1.5; return [s[0] - dy / n * w, s[1] + dx / n * w, dx / n, dy / n]; });
    const put = (x: number, y: number) => { const f = Math.max(0, Math.min(N - .001, (NOSE - x) / LONG * N)), j = Math.floor(f), r = f - j, A = bone[j], B = bone[j + 1], m = (q: number) => A[q] + (B[q] - A[q]) * r, h = (y - 31.5) * k; return [m(0) - m(3) * h, m(1) + m(2) * h]; };
    const [body, white, pupil] = this.el.children, set = (e: Element, x: number, y: number, r: number) => { e.setAttribute('cx', x.toFixed(1)); e.setAttribute('cy', y.toFixed(1)); e.setAttribute('r', r.toFixed(1)); };
    body.setAttribute('d', 'M' + points().map(q => put(q[0], q[1]).map(v => v.toFixed(1)).join(' ')).join('L') + 'Z'); const e = put(EYE[0], EYE[1]); set(white, e[0], e[1], 7.3 * k); set(pupil, e[0] + Math.cos(this.a) * 2.3 * k, e[1] + Math.sin(this.a) * 2.3 * k, 3.4 * k);
  }
}

/** Runs a frame loop only while the element is on screen and the page is open. */
export function whileSeen(el: Element, frame: (dt: number, t: number) => void) {
  let raf = 0, last = 0, seen = false; const run = (t: number) => { frame(Math.min(.04, (t - last) / 1000 || .016), t / 1000); last = t; raf = requestAnimationFrame(run); };
  const sync = () => { cancelAnimationFrame(raf); raf = 0; if (seen && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(run); } }, io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; sync(); }); io.observe(el); document.addEventListener('visibilitychange', sync);
  return () => { io.disconnect(); cancelAnimationFrame(raf); document.removeEventListener('visibilitychange', sync); };
}
