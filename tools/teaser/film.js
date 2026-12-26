/* The Mahi teaser, drawn frame by frame. draw(t) paints the film at t seconds, so it can be played live
   (open this page through a web server at the project root) or stepped by render.mjs. ?tall gives the 9:16 cut.

   Deep water. One small orange fish is at work, sorting a great silver school into the days of a month.
   The school has other plans: it turns, gathers, and becomes the ENSANIC mark. The orange fish cuts straight
   through it and is gone. No words until the last shot. */
const TALL = new URLSearchParams(location.search).has('tall');
const W = TALL ? 1080 : 1920, H = TALL ? 1920 : 1080, FPS = 60;
export const LENGTH = 15;

const FISH = 'M41.5 11.5a20 20 0 0 1 0 40H7c-1.7 0-2.3-1.9-1-3 5-3.9 7.5-8.6 7.5-14 0-5.7-2.4-10.200-7-13.800-1.300-1-.8-3 .9-3.100 6.600-.4 11.600 1.300 15.200 4.800C26.200 15.600 33.300 11.500 41.500 11.500Z';
const EYE = [44.5, 31.3, 7.3];
/* The ENSANIC mark, which is also the first letter of the wordmark, and the red cut in it. */
const HEAD = [[88, 0], [144, 0], [144, 64], [52, 64], [32, 84], [144, 84], [168, 116], [144, 116], [144, 128], [104, 128], [88, 144], [144, 144], [96, 192], [0, 192], [0, 88]];
const SLIT = [[96, 64], [128, 64], [108, 84], [76, 84]];
const poly = p => 'M' + p.map(q => q.join(' ')).join('L') + 'Z';
const LETTERS = [poly(HEAD), 'M242 192L280 192L316 156L316 0L268 0L268 60L230 0L192 0L156 36L156 80L180 112L180 128L156 128L156 192L204 192L204 132Z', 'M358 122L424 122L404 142L328 142L328 192L432 192L480 144L480 100L450 70L382 70L402 50L480 50L480 0L372 0L328 44L328 92Z', 'M540 160L560 140L612 140L612 192L660 192L660 0L576 0L492 84L492 192L540 192ZM574 62L612 62L612 96L540 96Z', 'M720 192L720 132L758 192L796 192L832 156L832 0L784 0L784 60L746 0L708 0L672 36L672 192Z', 'M892 0L844 0L844 192L892 192Z', 'M944 192L1016 192L1064 144L1064 116L952 116L952 112L996 68L1064 68L1064 0L984 0L904 80L904 152Z'].map(d => new Path2D(d));
const RED = '#ff3b1d', PEARL = '#f3f7f7';

/* ── Staging ── */
const S = TALL
  ? { mid: [540, 900], pitch: [138, 172], tile: 92, head: 1080, headAt: [540, 900], fish: 3.7, word: 860, wordY: 960, size: 1.12,
      end: [[1010, 1450], [960, 1610], [820, 1680], [640, 1680], [540, 1672]], flee: [[390, 1600], [370, 1350], [500, 900], [650, 400], [780, -400]], start: [[1290, 330]] }
  : { mid: [960, 540], pitch: [176, 164], tile: 88, head: 840, headAt: [930, 540], fish: 3.3, word: 980, wordY: 560, size: 1,
      end: [[1660, 960], [1826, 900], [1862, 740], [1800, 606], [1690, 572], [1588, 572]], flee: [[1420, 578], [1150, 575], [760, 500], [300, 330], [-500, 60]], start: [[2130, 130]] };
const cell = (c, r) => [S.mid[0] + (c - 3) * S.pitch[0], S.mid[1] + (r - 2) * S.pitch[1]];
/* The rounds the fish makes: one service per day, in the order it reaches them. */
const JOBS = [['netflix', 5, 0], ['spotify', 2, 0], ['filimo', 1, 1], ['chatgpt', 4, 1], ['youtube', 6, 2], ['telegram', 3, 2], ['snappplus', 0, 3], ['icloud', 2, 4], ['digiplus', 4, 3], ['notion', 6, 4]];
/* in: light finds the water · swim to hover: the fish at work · turn: the school stops listening · form: it gathers ·
   there: the mark stands · flee: the fish cuts through · write: the school becomes the name · solid: the name holds */
const T = { in: .25, swim: .5, hover: 5.9, turn: 6.25, form: 7.05, there: 8.15, flee: 9.05, gone: 9.8, write: 10.05, solid: 11.8, by: 12.05, end: 14.3 };

/* ── Maths ── */
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, prog = (t, a, b) => clamp((t - a) / (b - a));
const smooth = x => x * x * (3 - 2 * x), outBack = (x, k = 1.9) => x <= 0 ? 0 : x >= 1 ? 1 : 1 + (k + 1) * (x - 1) ** 3 + k * (x - 1) ** 2;
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
function curve(pts) {   // Catmull-Rom through the points, as a table of equal steps
  const P = [pts[0], ...pts, pts.at(-1)], raw = [];
  for (let i = 0; i < P.length - 3; i++) for (let k = 0; k < 60; k++) {
    const u = k / 60, [a, b, c, d] = [P[i], P[i + 1], P[i + 2], P[i + 3]], f = j => .5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u ** 3); raw.push([f(0), f(1)]);
  }
  raw.push(pts.at(-1)); const len = [0]; for (let i = 1; i < raw.length; i++) len.push(len[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
  const total = len.at(-1), at = s => {
    if (s <= 0) { const [a, b] = raw, n = len[1] || 1; return [a[0] + (b[0] - a[0]) / n * s, a[1] + (b[1] - a[1]) / n * s]; }
    if (s >= total) { const a = raw.at(-2), b = raw.at(-1), n = len.at(-1) - len.at(-2) || 1; return [b[0] + (b[0] - a[0]) / n * (s - total), b[1] + (b[1] - a[1]) / n * (s - total)]; }
    let lo = 0, hi = len.length - 1; while (hi - lo > 1) { const m = lo + hi >> 1; len[m] <= s ? lo = m : hi = m; } const k = (s - len[lo]) / (len[hi] - len[lo] || 1); return [lerp(raw[lo][0], raw[hi][0], k), lerp(raw[lo][1], raw[hi][1], k)];
  };
  const near = (p, from = 0) => { let best = 0, d = 1e9; for (let i = 0; i < raw.length; i++) { if (len[i] < from) continue; const q = Math.hypot(raw[i][0] - p[0], raw[i][1] - p[1]); if (q < d - 1e-6) { d = q; best = len[i]; } else if (d < 14 && q > d + 60) break; } return best; };
  return { at, total, near };
}
const work = [...S.start, ...JOBS.map(([, c, r]) => { const p = cell(c, r); return [p[0], p[1] - S.tile * .2]; }), ...S.end], path = curve([...work, ...S.flee]), hoverAt = path.near(S.end.at(-1), path.total * .55);
/* How far along the path the head is: busy, then faster, then braking to a hover; later one burst out of the frame. */
const table = [0]; { const v = x => (.8 + .5 * x) * (1 - .985 * smooth(prog(x, .82, 1))); for (let i = 1; i <= 600; i++) table.push(table[i - 1] + v((i - .5) / 600)); }
const along = t => {
  const x = prog(t, T.swim, T.hover) * 600, i = Math.floor(x), base = (lerp(table[i], table[Math.min(600, i + 1)], x - i) / table[600]) * hoverAt;
  return t < T.flee ? base : hoverAt + (path.total + 700 - hoverAt) * prog(t, T.flee, T.gone) ** 2.1;
};
const jobs = JOBS.map(([id, c, r], i) => ({ id, p: cell(c, r), i })); { let s = 0, t = T.swim; for (const j of jobs) { s = path.near([j.p[0], j.p[1] - S.tile * .2], s + 30); while (along(t) < s && t < T.hover) t += 1 / 240; j.t = t; } }
export const marks = { jobs: jobs.map(j => +j.t.toFixed(3)), T };

/* ── The orange fish ── */
const NS = 'http://www.w3.org/2000/svg', tmp = document.createElementNS(NS, 'path'); tmp.setAttribute('d', FISH);
const fishPts = Array.from({ length: 220 }, (_, i) => { const p = tmp.getPointAtLength(tmp.getTotalLength() * i / 220); return [p.x, p.y]; });
const NOSE = 61.5, LONG = 57, speed = t => (along(t + .02) - along(t - .02)) / 40;   // thousands of pixels a second
const phases = [0]; for (let i = 1; i <= LENGTH * 240 + 4; i++) phases.push(phases[i - 1] + (1.4 + clamp(speed(i / 240), 0, 2.4) * 2.1) * Math.PI * 2 / 240);
const phase = t => { const x = clamp(t * 240, 0, phases.length - 2), i = Math.floor(x); return lerp(phases[i], phases[i + 1], x - i); };
/** Bends the mark along its own wake: every point sits beside the spot of the path the body is passing through. */
function pose(t) {
  const k = S.fish, s0 = along(t), v = speed(t), stare = prog(t, T.form + .5, T.there) * (t < T.flee ? 1 : 0), fear = prog(t, T.there + .1, T.there + .25) * (t < T.flee ? 1 : 0), ph = phase(t);
  const amp = clamp(.9 + v * 2.2, .9, 3.8), idle = prog(t, T.hover - .4, T.hover + .5) * (t < T.flee ? 1 : 0), dy = 9 * Math.sin(t * 2.1) * idle * (1 - fear), dx = fear * 2.4 * Math.sin(t * 118);
  const back = 46 * smooth(prog(t, T.there + .05, T.there + .3)) * (1 - prog(t, T.flee, T.flee + .12));
  const bone = u => { const q = s0 - u * LONG * k - back, a = path.at(q), b = path.at(q - 6), c = path.at(q + 6), X = c[0] - b[0], Y = c[1] - b[1], n = Math.hypot(X, Y) || 1, w = amp * k * (.12 + .88 * u ** 1.6) * 1.5 * Math.sin(ph - u * 3.4); return [a[0] - Y / n * w + dx, a[1] + X / n * w + dy, X / n, Y / n]; };
  const put = ([x, y]) => { const [a, b, c, d] = bone((NOSE - x) / LONG), l = (y - 31.5) * k; return [a - d * l, b + c * l]; }, f = bone(.3);
  return { pts: fishPts.map(put), eye: put(EYE), dir: [f[2], f[3]], mid: put([34, 31.5]), nose: put([58, 31.5]), v, fear, stare };
}

/* ── The school ── */
const NF = 1680, DAYS = 35, rnd = i => hash(i * 3.13 + 17), probe = document.createElement('canvas').getContext('2d');
/** n points spread evenly inside a shape, on a slightly shaken honeycomb. */
function spread(inside, box, n, seed) {
  const [x0, y0, x1, y1] = box; let lo = 1, hi = 200, best = [];
  for (let k = 0; k < 18; k++) { const d = (lo + hi) / 2, out = []; let row = 0; for (let y = y0 + d / 2; y < y1; y += d * .8, row++) for (let x = x0 + (row % 2 ? d * .25 : d * .75); x < x1; x += d) { const j = out.length + seed, p = [x + (rnd(j) - .5) * d * .45, y + (rnd(j + 999) - .5) * d * .35]; if (inside(p[0], p[1])) out.push(p); } if (out.length >= n) { best = out; lo = d; } else hi = d; }
  while (best.length > n) best.splice(Math.floor(rnd(best.length + seed) * best.length), 1); return best;
}
const isIn = (p, x, y) => probe.isPointInPath(p, x, y, 'evenodd'), slitPath = new Path2D(poly(SLIT)), k0 = S.head / 192, kw = S.word / 1064;
const eyeN = Math.round(NF * .085);
const markPts = [...spread((x, y) => isIn(slitPath, x, y), [74, 62, 130, 86], eyeN, 5), ...spread((x, y) => isIn(LETTERS[0], x, y), [0, 0, 168, 192], NF - eyeN, 50)].map(([x, y]) => [S.headAt[0] + (x - 84) * k0, S.headAt[1] + (y - 96) * k0]);
const wordEye = Math.round(eyeN * .4), wx = W / 2 - S.word / 2, wy = S.wordY - 96 * kw;
const wordPts = [...spread((x, y) => isIn(slitPath, x, y), [74, 62, 130, 86], wordEye, 7), ...spread((x, y) => LETTERS.some(l => isIn(l, x, y)), [0, 0, 1064, 192], NF - wordEye, 90)].map(([x, y]) => [wx + x * kw, wy + y * kw]);
/* Who goes where: neighbours in the mark stay neighbours in the word. */
const wordOf = (() => { const by = (l, f) => l.sort((a, b) => f(a) - f(b)), out = []; const go = (from, to) => { by(from, i => markPts[i][0] + (rnd(i) - .5) * 160); by(to, j => wordPts[j][0]); from.forEach((i, k) => { out[i] = to[k]; }); }; const all = [...Array(NF).keys()]; go(all.slice(0, wordEye), all.slice(0, wordEye)); go(all.slice(wordEye), all.slice(wordEye)); return out; })();
const busy = new Map(jobs.map(j => [j.i, j])), dayJob = Array(DAYS).fill(null); for (const j of busy.values()) dayJob[JOBS[j.i][2] * 7 + JOBS[j.i][1]] = j;
/* A day with a renewal gets a wide ring around its logo, the others a small one. */
const share = []; { let i = 0; const w = dayJob.map(j => j ? 2.6 : 1), sum = w.reduce((a, b) => a + b); let acc = 0; for (let d = 0; d < DAYS; d++) { acc += w[d]; const to = d === DAYS - 1 ? NF : Math.round(NF * acc / sum); for (const from = i; i < to; i++) share[i] = [d, (i - from) / (to - from)]; } for (let k = NF - 1; k > 0; k--) { const j = Math.floor(rnd(k + 5000) * (k + 1)); [share[k], share[j]] = [share[j], share[k]]; } }
const reach = Array.from({ length: DAYS }, (_, d) => { const p = cell(d % 7, Math.floor(d / 7)); let best = 9, at = T.swim + 1; for (let t = T.swim + .5; t < T.hover - .3; t += 1 / 60) { const q = path.at(along(t)), r = Math.hypot(q[0] - p[0], q[1] - p[1]); if (r < 150 && best > 1) { best = 0; at = t; } } return best ? T.swim + 1.2 + 2.7 * (d / DAYS) : at; });
const flow = (x, y, t) => { const a = Math.sin(x * .0031 + t * .7) + Math.cos(y * .0043 - t * .5), b = Math.cos(x * .0037 - t * .6) - Math.sin(y * .0029 + t * .8); return [b, a]; };

const FR = Math.ceil(LENGTH * FPS) + 1, film = new Float32Array(FR * NF * 3);   // x, y, heading
(function swim() {
  const X = new Float32Array(NF), Y = new Float32Array(NF), U = new Float32Array(NF), V = new Float32Array(NF), A = new Float32Array(NF), R0 = Math.min(W, H) * .5;
  for (let i = 0; i < NF; i++) { const a = rnd(i) * 7, r = R0 * (.75 + .9 * rnd(i + 200)); X[i] = S.mid[0] + Math.cos(a) * r * (TALL ? .8 : 1.5); Y[i] = S.mid[1] + Math.sin(a) * r * (TALL ? 1.35 : .8); A[i] = a + 1.6; U[i] = -Math.sin(a) * 260; V[i] = Math.cos(a) * 200; }
  const dt = 1 / FPS / 2;
  for (let f = 0; f < FR; f++) {
    for (let sub = 0; sub < 2; sub++) {
      const t = f / FPS + sub * dt, m = pose(Math.min(t, T.gone + .2)), alive = t < T.gone + .1, mv = path.at(along(t) + 4), mu = path.at(along(t) - 4), md = [(mv[0] - mu[0]) / 8, (mv[1] - mu[1]) / 8];
      for (let i = 0; i < NF; i++) {
        const [d, q] = share[i], j = dayJob[d], c = cell(d % 7, Math.floor(d / 7)), r1 = rnd(i), r2 = rnd(i + 700); let tx, ty, k = 5.5, top = 1500, du = 0, dv = 0, g = 7;
        const go = reach[d] + r1 * .35, turn = T.turn + r2 * .4, form = T.form + r1 * .55, write = T.write + clamp((X[i] - wx) / S.word) * .25 + r2 * .35, e = flow(X[i], Y[i], t);
        if (t < go || (t >= turn && t < form)) {   // milling: a slow wheel, or after the turn a fast one that tightens
          const late = t >= turn, w = late ? prog(t, T.turn, T.there) : 0, dx = X[i] - S.mid[0], dy = (Y[i] - S.mid[1]) * (TALL ? .72 : 1.5), r = Math.hypot(dx, dy) || 1, want = R0 * (late ? lerp(1.15, .5, w) * (.55 + .8 * r2) : (TALL ? .95 : 1.35) * (.85 + .75 * r2)), sp = late ? lerp(500, 1150, w) : 230;
          du = (-dy / r) * sp + dx / r * (want - r) * 2.2 + e[0] * 70; dv = ((dx / r) * sp + dy / r * (want - r) * 2.2) / (TALL ? .72 : 1.5) + e[1] * 70; g = late ? 9 : 3;
        } else {
          if (t < turn) { const a = q * Math.PI * 2 + t * (j ? 1.15 : 1.7) * (d % 2 ? 1 : -1), rr = (j ? S.tile * .82 : S.tile * .2) + (r1 - .5) * (j ? 17 : 13), pulse = 1 + .16 * Math.exp(-((((t - T.hover + .1) * 1400 - Math.hypot(c[0] - S.mid[0], c[1] - S.mid[1])) / 160) ** 2)) * (t > T.hover - .5 ? 1 : 0); tx = c[0] + Math.cos(a) * rr * pulse; ty = c[1] + Math.sin(a) * rr * pulse; k = 7; g = 11; }
          else if (t < write) { const p = markPts[i], b = 1 + .012 * Math.sin(t * 2.6); tx = S.headAt[0] + (p[0] - S.headAt[0]) * b + 3.2 * Math.sin(t * 3 + r1 * 40); ty = S.headAt[1] + (p[1] - S.headAt[1]) * b + 2.4 * Math.cos(t * 2.6 + r2 * 40); k = 6.5; g = 9; top = 2100 + 3200 * prog(t, T.form + .4, T.there); }
          else { const p = wordPts[wordOf[i]], n = prog(t, write, write + 1.2); tx = p[0] + 1.1 * Math.sin(t * 3 + r1 * 40) * (1 - n); ty = p[1] - Math.sin(n * Math.PI) * 60 * (r2 - .3); k = lerp(3, 9, n); g = 10; top = 1900; }
          du = (tx - X[i]) * k; dv = (ty - Y[i]) * k; const n = Math.hypot(du, dv); if (n > top) { du *= top / n; dv *= top / n; } if (n > 160) { du += e[0] * n * .22; dv += e[1] * n * .22; }
        }
        U[i] += (du - U[i]) * g * dt; V[i] += (dv - V[i]) * g * dt;
        if (alive) { const dx = X[i] - m.mid[0], dy = Y[i] - m.mid[1], n = Math.hypot(dx, dy) || 1, R = S.fish * (t > T.flee ? 62 : 30); if (n < R) { const p = (1 - n / R) ** 1.4, z = (t > T.flee ? 30000 : 6500) * p; U[i] += (dx / n * z + md[0] * z * .55) * dt; V[i] += (dy / n * z + md[1] * z * .55) * dt; } }
        X[i] += U[i] * dt; Y[i] += V[i] * dt;
        const hold = t > T.form ? 90 : 0, a = Math.atan2(V[i] - hold * .12, U[i] + hold), da = Math.atan2(Math.sin(a - A[i]), Math.cos(a - A[i])); A[i] += da * Math.min(1, 13 * dt);
      }
    }
    for (let i = 0, o = f * NF * 3; i < NF; i++, o += 3) { film[o] = X[i]; film[o + 1] = Y[i]; film[o + 2] = A[i]; }
  }
})();

/* ── Canvas ── */
const cv = document.querySelector('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d', { alpha: false });
const layer = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const Q = 4, [soft, sg] = layer(W / Q, H / Q), [soft2, sg2] = layer(W / Q, H / Q);
const trace = (c, pts) => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); };
/** Paints something at quarter size, blurs it, and lays it over the frame. */
function blurred(px, paint, o = {}) { sg.setTransform(1, 0, 0, 1, 0, 0); sg.clearRect(0, 0, W, H); sg.save(); sg.scale(1 / Q, 1 / Q); paint(sg); sg.restore(); sg2.clearRect(0, 0, W, H); sg2.filter = `blur(${Math.max(.1, px / Q)}px)`; sg2.drawImage(soft, 0, 0); sg2.filter = 'none'; g.save(); g.globalAlpha = o.alpha ?? 1; g.globalCompositeOperation = o.mode ?? 'source-over'; g.drawImage(soft2, 0, 0, W, H); g.restore(); }
const noise = (w, h, amp, mid = 128) => { const [c, x] = layer(w, h), d = x.createImageData(w, h); for (let i = 0; i < w * h; i++) { const v = mid + (hash(i * 1.7 + w) - .5) * amp; d.data.set([v, v, v, 255], i * 4); } x.putImageData(d, 0, 0); return c; };
const grain = Array.from({ length: 5 }, (_, i) => noise(256 + i, 256 + i, 200));

const logos = {}; async function load() {
  const text = await (await fetch('/src/lib/logos.svg')).text(), doc = new DOMParser().parseFromString(`<svg xmlns="${NS}" xmlns:xlink="http://www.w3.org/1999/xlink">${text}</svg>`, 'image/svg+xml');
  await Promise.all(JOBS.map(([id]) => new Promise((ok, no) => { const s = doc.getElementById('l-' + id); if (!s) return no(Error('no logo ' + id)); const i = new Image(); i.onload = () => { logos[id] = i; ok(); }; i.onerror = no; i.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="${NS}" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 48 48" width="240" height="240">${s.innerHTML}</svg>`); })));
  const f = new FontFace('Inter', 'url(/node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2)', { weight: '100 900' }); document.fonts.add(await f.load());
}

/* ── The film ── */
const show = t => smooth(prog(t, T.in, T.in + 1.3));
function water(t) {
  const on = show(t), cold = smooth(prog(t, T.turn, T.there)), end = smooth(prog(t, T.write + .5, T.solid)), f = g.createLinearGradient(0, 0, 0, H), l = on * lerp(1, .42, cold) * lerp(1, .12, end), mix = (a, b) => a.map((v, i) => Math.round(lerp(v, b[i], cold) * l));
  for (const [o, a, b] of [[0, [16, 74, 86], [16, 50, 66]], [.35, [8, 44, 56], [7, 28, 40]], [.75, [3, 18, 26], [2, 10, 17]], [1, [1, 7, 12], [1, 4, 8]]]) f.addColorStop(o, `rgb(${mix(a, b)})`); g.fillStyle = f; g.fillRect(0, 0, W, H);
  if (l > .04) blurred(TALL ? 34 : 40, c => { for (let i = 0; i < 7; i++) { const x = W * (.04 + i * .155) + 46 * Math.sin(t * .34 + i * 1.9), w = W * (.03 + .035 * hash(i)), lean = W * .13, q = c.createLinearGradient(0, 0, 0, H * .95); q.addColorStop(0, `rgba(150,232,240,${.34 * (.55 + .45 * Math.sin(t * .8 + i * 2.3))})`); q.addColorStop(1, 'rgba(120,220,235,0)'); c.fillStyle = q; c.beginPath(); c.moveTo(x, -20); c.lineTo(x + w, -20); c.lineTo(x + w * 2.4 - lean, H); c.lineTo(x - lean - w, H); c.fill(); } }, { alpha: l * .8, mode: 'screen' });
  for (let i = 0; i < 70; i++) { const z = .3 + hash(i) * 1.3, x = ((hash(i + 11) * W + t * 16 * z + 30 * Math.sin(t * .5 + i)) % (W + 40)) - 20, y = ((hash(i + 60) * H - t * 13 * z + H * 3) % (H + 40)) - 20; g.fillStyle = `rgba(190,238,240,${(.05 + .16 * hash(i + 30)) * l})`; g.beginPath(); g.arc(x, y, z * (i % 9 ? 1.7 : 6), 0, 7); g.fill(); }
  const glow = smooth(prog(t, T.form + .5, T.there + .1)) * (1 - smooth(prog(t, T.flee + .2, T.write + .4))); if (glow) { const q = g.createRadialGradient(S.headAt[0], S.headAt[1], 0, S.headAt[0], S.headAt[1], S.head * .85); q.addColorStop(0, `rgba(70,150,165,${.3 * glow})`); q.addColorStop(1, 'rgba(40,110,130,0)'); g.fillStyle = q; g.fillRect(0, 0, W, H); }
}
function logosIn(t) {
  for (const j of jobs) {
    const u = t - j.t; if (u < 0) continue; const [c, r] = [JOBS[j.i][1], JOBS[j.i][2]], p = cell(c, r), pop = outBack(prog(u, 0, .4), 2.4), out = smooth(prog(t, T.turn + .1 + .4 * hash(j.i), T.turn + .65 + .4 * hash(j.i))), ring = prog(u, 0, .6), size = S.tile; if (out >= 1) continue;
    if (ring < 1) { g.strokeStyle = `rgba(255,140,104,${.8 * (1 - ring)})`; g.lineWidth = 4 * (1 - ring) + 1; g.beginPath(); g.arc(p[0], p[1], size * (.5 + ring * .7), 0, 7); g.stroke(); }
    g.save(); g.globalAlpha = (1 - out) * show(t); g.translate(p[0], p[1] + 4 * Math.sin(t * 1.8 + j.i) + 90 * out * out); g.rotate((hash(j.i) - .5) * (.12 * pop + 1.6 * out)); g.scale(pop * (1 - .35 * out), pop * (1 - .35 * out));
    g.shadowColor = 'rgba(0,8,14,.6)'; g.shadowBlur = 22; g.shadowOffsetY = 10; g.fillStyle = '#fff'; g.beginPath(); g.roundRect(-size / 2, -size / 2, size, size, size * .27); g.fill(); g.shadowColor = 'transparent'; g.clip(); g.drawImage(logos[j.id], -size / 2, -size / 2, size, size); g.fillStyle = 'rgba(4,30,40,.12)'; g.fillRect(-size, -size, size * 2, size * 2); g.restore();
  }
}
const SHADES = 14, shade = (r, k) => { const a = r ? [92, 14, 6] : [18, 58, 70], b = r ? [255, 92, 58] : [240, 252, 252]; return `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], k)))})`; };
function school(t) {
  const x = clamp(t * FPS, 0, FR - 2), f = Math.floor(x), k = x - f, o = f * NF * 3, n = o + NF * 3, on = show(t), bins = Array.from({ length: SHADES * 2 }, () => new Path2D()), end = smooth(prog(t, T.write + .3, T.write + 1.3)), lit = smooth(prog(t, T.form + .3, T.there)), fade = 1 - smooth(prog(t, T.solid, T.solid + .5)); if (fade <= 0) return;
  for (let i = 0; i < NF; i++) {
    const a = o + i * 3, b = n + i * 3, X = lerp(film[a], film[b], k), Y = lerp(film[a + 1], film[b + 1], k), v = Math.hypot(film[b] - film[a], film[b + 1] - film[a + 1]) * FPS, z = .7 + .6 * rnd(i + 31), L = S.size * z * lerp(lerp(10, 14.5, lit), 7.4, end) * (1 + Math.min(.5, v / 2600)), w = L * lerp(.23, .3, lit), h = film[b + 2], c = Math.cos(h), s = Math.sin(h);
    const flash = Math.abs(Math.cos(h - 1.1 - .9 * Math.sin(t * .6 + X * .002))) ** 7, red = i < eyeN ? smooth(prog(t, T.form + .35, T.there)) * (i < wordEye ? 1 : 1 - smooth(prog(t, T.write, T.write + .7))) : 0, br = clamp((.2 + .28 * z * z * .8 + .62 * flash) * lerp(1, 1.12, lit) + lit * .24 + red * .12) * on, q = Math.min(SHADES - 1, Math.floor(br * SHADES)) + (red > .5 ? SHADES : 0);
    const bend = Math.sin(t * (13 + v * .012) + i) * w * .7, P = (u, r) => [X + c * u - s * r, Y + s * u + c * r], p = bins[q], N0 = P(L, 0), A = P(L * .2, w), B = P(L * .2, -w), C = P(-L * .72, bend * .6), D = P(-L * 1.25, bend + w * .72), E = P(-L * 1.25, bend - w * .72), F = P(-L * 1.02, bend);
    p.moveTo(...N0); p.quadraticCurveTo(...A, ...C); p.lineTo(...D); p.lineTo(...F); p.lineTo(...E); p.lineTo(...C); p.quadraticCurveTo(...B, ...N0);
  }
  g.save(); g.globalAlpha = fade; bins.forEach((p, q) => { g.fillStyle = shade(q >= SHADES, (q % SHADES + .5) / SHADES); g.fill(p); }); g.restore();
  if (lit) blurred(16, c => { c.fillStyle = RED; for (let i = 0; i < (t > T.write + .5 ? wordEye : eyeN); i += 2) { const a = o + i * 3; c.fillRect(film[a] - 8, film[a + 1] - 5, 16, 10); } }, { alpha: .7 * lit * fade * lerp(1, .4, end), mode: 'screen' });
}
const norm = (x, y) => { const n = Math.hypot(x, y) || 1; return [x / n, y / n]; };
function mahi(t) {
  if (t < T.swim || t > T.gone + .15) return; const f = pose(t), on = Math.max(.25, show(t));
  blurred(46, c => { c.fillStyle = '#ff5a2a'; trace(c, f.pts); c.fill(); }, { alpha: .5 * on, mode: 'screen' });
  for (let i = f.v > 1.7 ? 6 : 0; i >= 1; i--) { const p = pose(t - i * .0065); g.save(); g.globalAlpha = .15 * (1 - i / 8); g.fillStyle = '#ff6a3a'; trace(g, p.pts); g.fill(); g.restore(); }
  const ys = f.pts.map(p => p[1]), c = g.createLinearGradient(0, Math.min(...ys), 0, Math.max(...ys)); c.addColorStop(0, '#ff9464'); c.addColorStop(.42, '#f55c30'); c.addColorStop(1, '#bd3210'); g.fillStyle = c; trace(g, f.pts); g.fill();
  g.save(); trace(g, f.pts); g.clip(); g.lineJoin = 'round'; g.globalAlpha = .55; g.strokeStyle = '#ffe0cd'; g.lineWidth = 2.2 * S.fish; g.filter = `blur(${1.2 * S.fish}px)`; g.translate(0, 2.7 * S.fish); trace(g, f.pts); g.stroke(); g.restore();   // light from the surface
  const r = EYE[2] * S.fish * (1 + f.fear * .28), to = norm(S.headAt[0] - f.eye[0], S.headAt[1] - f.eye[1]), wander = t > T.turn && t < T.form + .5 ? norm(Math.cos(t * 5.5), Math.sin(t * 4.1) * .7) : null, d = f.stare ? norm(lerp(f.dir[0], to[0], f.stare), lerp(f.dir[1], to[1], f.stare)) : wander || f.dir;
  g.fillStyle = '#fffaf6'; g.beginPath(); g.arc(f.eye[0], f.eye[1], r, 0, 7); g.fill(); g.fillStyle = '#170a06'; g.beginPath(); g.arc(f.eye[0] + d[0] * r * .34, f.eye[1] + d[1] * r * .34, 3.5 * S.fish * lerp(1, .6, f.fear), 0, 7); g.fill();
}
function bubbles(t) {
  for (let i = 0; i < 60; i++) {
    const fast = i >= 18, born = fast ? T.flee + .08 + (i - 18) * .015 : T.swim + .4 + i * .26, a = t - born, life = fast ? 1.7 : 1.1; if (a < 0 || a > life) continue; const s = path.at(along(born) - (fast ? 70 : 160)), k = a / life, r = (fast ? 4 + 15 * hash(i) : 3 + 5 * hash(i)) * Math.min(1, a * 9);
    const x = s[0] + (hash(i + 40) - .5) * (fast ? 90 : 30) + Math.sin(a * 6 + i) * 9, y = s[1] - a * (fast ? 230 : 130) * (.6 + hash(i + 7)) + (hash(i + 80) - .5) * 50; g.save(); g.globalAlpha = .85 * (1 - k) * show(t); g.lineWidth = 2.4; g.strokeStyle = i % 4 ? '#c9f2f2' : '#ff8a62'; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.arc(x - r * .35, y - r * .35, r * .17, 0, 7); g.fill(); g.restore();
  }
}
function name(t) {
  const e = smooth(prog(t, T.solid - .25, T.solid + .4)), p = smooth(prog(t, T.by, T.by + .6)); if (!e) return; g.save(); g.translate(wx, wy); g.scale(kw, kw); g.globalAlpha = e; g.fillStyle = PEARL; for (const l of LETTERS) g.fill(l, 'evenodd'); g.fillStyle = RED; g.fill(slitPath); g.restore();
  if (p) { g.save(); g.globalAlpha = p; g.fillStyle = '#9db0b4'; g.font = `500 ${TALL ? 40 : 36}px Inter`; g.textAlign = 'center'; g.fillText('Powered by', W / 2, wy - (TALL ? 64 : 58) + (1 - p) * 10); g.restore(); }
}
export function draw(t) {
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = '#000'; g.fillRect(0, 0, W, H); water(t);
  const out = smooth(prog(t, T.write, T.solid)), z = lerp(1 + .05 * smooth(prog(t, 0, T.there)), 1, out), hit = t > T.there - .1 && t < T.there + .5 ? 8 * Math.exp(-(t - T.there + .1) * 8) * Math.sin(t * 80) : 0; g.save(); g.translate(W / 2 + hit, H / 2); g.scale(z, z); g.translate(-W / 2, -H / 2);
  logosIn(t); school(t); bubbles(t); mahi(t); name(t); g.restore();
  const v = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .42, W / 2, H / 2, Math.hypot(W, H) * .56); v.addColorStop(0, 'rgba(0,4,8,0)'); v.addColorStop(1, 'rgba(0,3,6,.72)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
  const dim = smooth(prog(t, T.end, LENGTH - .1)); if (dim) { g.fillStyle = `rgba(0,0,0,${dim})`; g.fillRect(0, 0, W, H); }
  const n = Math.floor(t * 24); g.save(); g.globalCompositeOperation = 'overlay'; g.globalAlpha = .1; g.fillStyle = g.createPattern(grain[n % 5], 'repeat'); g.translate(hash(n) * -250, hash(n + 1) * -250); g.fillRect(0, 0, W + 260, H + 260); g.restore();
}
await load(); window.film = { draw, marks, LENGTH, W, H, jpeg: t => { draw(t); return cv.toDataURL('image/jpeg', .93); } };
if (!new URLSearchParams(location.search).has('still')) { const t0 = performance.now(); (function loop() { draw((performance.now() - t0) / 1000 % LENGTH); requestAnimationFrame(loop); })(); }
