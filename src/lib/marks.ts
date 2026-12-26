/* Pictures: Mahi's own mark and the service logos. */
import sprite from './logos.svg?raw';
import { CAT_BY_ID } from './catalog';

/* The mark is the Persian letter م (mim, as in ماهی): its round bowl is a fish's head, its hole the eye, its joining stroke the tail. */
export const MARK = 'M41.500 11.500a20 20 0 0 1 0 40H7c-1.700 0-2.300-1.900-1-3 5-3.900 7.500-8.600 7.500-14 0-5.700-2.400-10.200-7-13.800-1.300-1-.8-3 .9-3.100 6.600-.4 11.600 1.300 15.200 4.800C26.200 15.600 33.300 11.500 41.500 11.500ZM44.500 24a7.300 7.300 0 1 0 0 14.600 7.300 7.300 0 0 0 0-14.600Z';

/* All logos sit in one <symbol> sheet at the top of <body>, so a logo that shows forty times is stored once. */
export function mountSprite() {
  if (document.getElementById('mahi-logos')) return;
  const d = document.createElement('div'); d.id = 'mahi-logos'; d.setAttribute('aria-hidden', 'true'); d.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden'; d.innerHTML = `<svg width="0" height="0">${sprite}</svg>`; document.body.prepend(d);
}
const ids = new Set([...sprite.matchAll(/id="l-([\w-]+)"/g)].map(m => m[1]));
export const logoOf = (s: { svc?: string | null; id?: string }) => { const id = s.svc ?? s.id ?? ''; return CAT_BY_ID[id] && ids.has(id) ? id : null; };
export const logoIds = () => [...ids];
export const logoSVG = (id: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="288" height="288">${[...(document.getElementById('l-' + id)?.childNodes ?? [])].map(n => new XMLSerializer().serializeToString(n)).join('')}</svg>`;

const lum = (h: string) => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
export const inkOn = (c: string) => lum(c) > .36 ? '#141819' : '#ffffff';
