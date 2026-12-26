/* Draws every app icon from the one mark. Run: node tools/icons.mjs (needs Playwright's Chromium). */
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const r = createRequire(process.env.PLAYWRIGHT_FROM || import.meta.url), { chromium } = r('playwright');
const MARK = readFileSync('src/lib/marks.ts', 'utf8').match(/MARK = '([^']+)'/)[1];
const fish = (size, k, color) => { const w = size * k; return `<g transform="translate(${(size - w) / 2 + w * .02} ${(size - w) / 2}) scale(${w / 64})" fill="${color}"><path fill-rule="evenodd" d="${MARK}"/><circle cx="46.300" cy="30" r="3.100"/></g>`; };
const icon = (size, { k = .62, radius = 0, bg = '#F2552C', color = '#fff' } = {}) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${bg ? `<rect width="${size}" height="${size}" rx="${radius}" fill="${bg}"/>` : ''}${fish(size, k, color)}</svg>`;
mkdirSync('assets', { recursive: true });
writeFileSync('public/icon.svg', icon(128, { radius: 30, k: .66 })); writeFileSync('public/mark.svg', icon(64, { bg: '', k: 1, color: '#F2552C' }));
const b = await chromium.launch(), png = async (file, size, svg) => { const p = await b.newPage({ viewport: { width: size, height: size } }); await p.setContent(`<style>body{margin:0;background:transparent}svg{display:block}</style>${svg}`); await p.screenshot({ path: file, omitBackground: true }); await p.close(); };
await png('public/icon-192.png', 192, icon(192, { radius: 44, k: .66 })); await png('public/icon-512.png', 512, icon(512, { radius: 116, k: .66 })); await png('public/icon-maskable.png', 512, icon(512, { k: .5 })); await png('public/apple-touch-icon.png', 180, icon(180));
await png('assets/icon.png', 1024, icon(1024)); await png('assets/icon-rounded.png', 1024, icon(1024, { radius: 230, k: .62 }));
/* Android */
const res = 'android/app/src/main/res/';
for (const [d, k] of [['mdpi', 1], ['hdpi', 1.5], ['xhdpi', 2], ['xxhdpi', 3], ['xxxhdpi', 4]]) {
  await png(`${res}mipmap-${d}/ic_launcher.png`, 48 * k, icon(48 * k, { radius: 11 * k })); await png(`${res}mipmap-${d}/ic_launcher_round.png`, 48 * k, icon(48 * k, { radius: 24 * k, k: .56 })); await png(`${res}mipmap-${d}/ic_launcher_foreground.png`, 108 * k, icon(108 * k, { bg: '', k: .42 }));
}
/* iOS */
const ios = 'ios/App/App/Assets.xcassets/'; await png(`${ios}AppIcon.appiconset/AppIcon-512@2x.png`, 1024, icon(1024));
for (const n of ['', '-1', '-2']) await png(`${ios}Splash.imageset/splash-2732x2732${n}.png`, 2732, icon(2732, { bg: '', k: .1, color: '#F2552C' }));
await b.close();
