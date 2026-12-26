// Films the teaser: steps the clock, takes the frames as JPEG and encodes them.
// node tools/teaser/render.mjs <page url> <wide|tall> <out.mp4> [workers]     needs playwright and ffmpeg
import { spawn, execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const { chromium } = createRequire(process.env.PLAYWRIGHT || import.meta.url)('playwright');
const [url, cut, out, workers = '4'] = process.argv.slice(2), FPS = 60, dir = join(tmpdir(), `mahi-teaser-${cut}`);
rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
const browser = await chromium.launch();
let frames = 0, marks;
await Promise.all(Array.from({ length: +workers }, async (_, w) => {
  const page = await browser.newPage({ viewport: { width: 400, height: 300 } });
  await page.goto(`${url}?still${cut === 'tall' ? '&tall' : ''}`); await page.waitForFunction(() => window.film, null, { timeout: 60000 });
  const f = await page.evaluate(() => ({ marks: film.marks, length: film.LENGTH })); frames = Math.round(f.length * FPS); marks = f.marks;
  for (let n = w; n < frames; n += +workers) writeFileSync(join(dir, `${String(n).padStart(5, '0')}.jpg`), Buffer.from((await page.evaluate(t => film.jpeg(t), n / FPS)).split(',')[1], 'base64'));
  await page.close();
}));
await browser.close();
writeFileSync(join(dir, 'marks.json'), JSON.stringify(marks));
execFileSync('python3', [new URL('sound.py', import.meta.url).pathname, join(dir, 'marks.json'), join(dir, 'sound.wav')], { stdio: 'inherit' });
const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', join(dir, '%05d.jpg'), '-i', join(dir, 'sound.wav'), '-c:v', 'libx264', '-preset', 'medium', '-crf', '23', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out], { stdio: 'inherit' });
ff.on('exit', code => { if (!code) console.log(out); process.exit(code); });
