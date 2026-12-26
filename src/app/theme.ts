import { flushSync } from 'react-dom';
import { S, setSettings } from '../lib/store';
import type { Settings } from '../lib/types';
import { isPhoneApp } from '../lib/platform';

const mq = matchMedia('(prefers-color-scheme:dark)');
export const isDark = (t = S().set.theme) => t === 'dark' || (t === 'auto' && mq.matches);
export function applyLook() {
  const h = document.documentElement, { lang } = S().set, dark = isDark(); h.dataset.theme = dark ? 'dark' : 'light'; h.lang = lang; h.dir = lang === 'fa' ? 'rtl' : 'ltr';
  document.title = lang === 'fa' ? 'ماهی، تقویم اشتراک‌ها' : 'Mahi, subscription calendar';
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#000000' : '#ffffff');
  if (isPhoneApp()) import('@capacitor/status-bar').then(({ StatusBar, Style }) => StatusBar.setStyle({ style: dark ? Style.Dark : Style.Light })).catch(() => {});
}
mq.addEventListener('change', () => { if (S().set.theme === 'auto') applyLook(); });
/** The new look opens like a lens from where it was pressed. */
export function setTheme(t: Settings['theme'], x = innerWidth / 2, y = 0) {
  const same = isDark(t) === isDark(), go = () => flushSync(() => setSettings({ theme: t }));
  if (same || !document.startViewTransition || matchMedia('(prefers-reduced-motion:reduce)').matches) { go(); applyLook(); return; }
  const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  document.startViewTransition(() => { go(); applyLook(); }).ready.then(() => document.documentElement.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] }, { duration: 560, easing: 'cubic-bezier(.4,0,.2,1)', pseudoElement: '::view-transition-new(root)' })).catch(() => {});
}
