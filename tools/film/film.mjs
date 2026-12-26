// Films the app for the phone on the landing page: a finger taps through a short tour, one frame at a time, so nothing is ever dropped.
// node tools/film/film.mjs <app url> <fa|en> <light|dark> <out.mp4> [seconds]     needs playwright and ffmpeg
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const { chromium } = createRequire(process.env.PLAYWRIGHT || import.meta.url)('playwright');
const [url, lang, theme, out, only] = process.argv.slice(2), FPS = 60, MS = 1000 / FPS, dir = join(tmpdir(), `mahi-film-${lang}-${theme}`), fa = lang === 'fa';
rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });

const browser = await chromium.launch(), page = await (await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, timezoneId: 'Asia/Tehran', hasTouch: true, isMobile: true, colorScheme: theme })).newPage();
await page.addInitScript(() => { delete Element.prototype.animate; });   // so that Motion moves things from script, by the clock below
await page.goto(`${url}?preview&lang=${lang}&theme=${theme}`); await page.waitForSelector('.pad > .paper [data-day]'); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(1500);

/* From here on the page's clock is ours: scripts, timers, CSS and Web Animations all move by one frame at a time. */
await page.evaluate(() => {
  const real = { raf: window.requestAnimationFrame.bind(window) }; let now = performance.now(), id = 1e6; const day = Date.now() - now, frames = new Map(), timers = new Map(), D = Date;
  window.Date = class extends D { constructor(...a) { a.length ? super(...a) : super(day + now); } static now() { return day + now; } };
  performance.now = () => now; window.requestAnimationFrame = f => { frames.set(++id, f); return id; }; window.cancelAnimationFrame = i => frames.delete(i);
  window.setTimeout = (f, ms = 0, ...a) => { timers.set(++id, { f, at: now + ms, a }); return id; }; window.clearTimeout = i => timers.delete(i); window.setInterval = (f, ms, ...a) => { timers.set(++id, { f, at: now + ms, a, every: ms }); return id; }; window.clearInterval = i => timers.delete(i);
  const held = new WeakMap(), dot = document.createElement('div'); dot.style.cssText = 'position:fixed;left:-21px;top:-21px;width:42px;height:42px;border-radius:50%;background:#8d8f9466;box-shadow:0 0 0 1.5px #ffffffb0,0 3px 12px #0004;z-index:99999;pointer-events:none;opacity:0'; document.body.append(dot);
  window.film = (ms, x, y, press, seen) => {
    now += ms; for (const [i, t] of [...timers]) if (t.at <= now && timers.has(i)) { t.every ? t.at += t.every : timers.delete(i); t.f(...t.a); }
    const run = [...frames.values()]; frames.clear(); run.forEach(f => f(now));
    for (const a of document.getAnimations()) { if (!held.has(a)) { a.pause(); a.currentTime = 0; held.set(a, 0); continue; } const t = held.get(a) + ms * (a.playbackRate || 1), end = a.effect.getComputedTiming().endTime; if (t >= end) a.finish(); else { a.currentTime = t; held.set(a, t); } }
    dot.style.transform = `translate(${x}px,${y}px) scale(${1 - .22 * press})`; dot.style.opacity = seen;
    return new Promise(r => real.raf(() => real.raf(r)));
  };
});

const cdp = await page.context().newCDPSession(page); let n = 0, at = [300, 930], seen = 0; const LAST = only ? +only * FPS : Infinity;
const ease = k => k * k * (3 - 2 * k);
async function frame(press = 0) {
  if (n >= LAST) return; await page.evaluate(([ms, x, y, p, s]) => window.film(ms, x, y, p, s), [MS, ...at, press, seen]);
  const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 93 }); writeFileSync(join(dir, `${String(n++).padStart(5, '0')}.jpg`), Buffer.from(data, 'base64'));
}
const hold = async s => { for (let i = 0; i < Math.round(s * FPS); i++) await frame(); };
async function to(p, s) { const from = at, k = Math.round(s * FPS); for (let i = 1; i <= k; i++) { const e = ease(i / k); at = [from[0] + (p[0] - from[0]) * e, from[1] + (p[1] - from[1]) * e - Math.sin(e * Math.PI) * 14]; seen = Math.min(1, seen + .08); await frame(); } }
/** Moves the finger to a spot or an element and taps it. */
async function tap(what, s = .5) {
  const p = typeof what === 'string' ? await page.locator(what).first().boundingBox().then(b => [b.x + b.width / 2, b.y + b.height / 2]) : what; await to(p, s);
  for (const k of [.4, .8, 1, 1]) await frame(k); await page.evaluate(([x, y]) => { const el = document.elementFromPoint(x, y), o = { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerType: 'touch', isPrimary: true, button: 0 }; for (const t of ['pointerdown', 'pointerup']) el.dispatchEvent(new PointerEvent(t, o)); el.dispatchEvent(new MouseEvent('click', o)); }, p); for (const k of [.9, .6, .3, .1]) await frame(k);
}
async function drag(y, s) { const from = at[1], k = Math.round(s * FPS), top = await page.evaluate(() => document.querySelector('main').scrollTop); for (let i = 1; i <= k; i++) { const e = ease(i / k); at = [at[0], from + (y - from) * e]; await page.evaluate(v => document.querySelector('main').scrollTo({ top: v, behavior: 'instant' }), top - (at[1] - from)); await frame(.8); } }
const tab = i => `nav button:nth-of-type(${i + 1})`;
const busy = await page.evaluate(() => { let best, k = 0; for (const d of document.querySelectorAll('.pad > .paper [data-day]')) { const c = d.querySelectorAll('.fan > :not(.badge)').length; if (c > k && d.getBoundingClientRect().left > 60 && d.getBoundingClientRect().right < 340) { k = c; best = d.dataset.day; } } return best; });

await hold(1.2); await tap(`.pad > .paper [data-day="${busy}"]`, .6); await hold(1.4); await tap([fa ? 60 : 333, 760], .35); await hold(.4);
await tap('[data-step="1"]', .45); await hold(1); await tap('[data-step="-1"]', .25); await hold(1);
await tap('.paper [aria-haspopup=menu]', .4); await hold(.45); await tap('.menu [role=menuitem]:nth-of-type(3)', .35); await hold(1.3); await tap('[data-month] .bg-key', .45); await hold(1.1);
await tap(tab(2), .5); await hold(.9); await tap('[data-ring]', .5); await hold(2.3); await tap([fa ? 90 : 300, 600], .45); await hold(1.5); await tap([fa ? 90 : 300, 600], .1); await hold(1.7); await tap([fa ? 31 : 362, 46 + 40], .45); await hold(.5);
await tap(tab(0), .5); for (let i = 0; i < 12; i++) { seen = Math.max(0, seen - .1); await frame(); } await hold(.5);
await browser.close();
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', join(dir, '%05d.jpg'), '-c:v', 'libx264', '-preset', 'slow', '-crf', '25', '-vf', 'scale=720:-2:flags=lanczos:out_color_matrix=bt709:out_range=tv,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-an', '-movflags', '+faststart', out], { stdio: 'inherit' });
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', join(dir, '00000.jpg'), '-vf', 'scale=720:-2:flags=lanczos', '-c:v', 'libwebp', '-quality', '80', out.replace(/mp4$/, 'webp')], { stdio: 'inherit' });
console.log(out, n, 'frames');
