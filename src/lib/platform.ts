/* The differences between a browser tab, the Windows app and the phone apps live here and nowhere else. */
import { fromISO, toISO } from './engine';
import { L, N, isFa, money, nameOf, plain } from './format';
import { alerts, items, live } from './select';
import { S, setSettings } from './store';

type Host = { save(f: { filename: string; data: Blob }): Promise<unknown> };
declare global { interface Window { __TAURI_INTERNALS__?: unknown; Capacitor?: { isNativePlatform?(): boolean; getPlatform?(): string }; claude?: { use?(n: string): Promise<Host> } } }

export const isPhoneApp = () => !!window.Capacitor?.isNativePlatform?.();
export const isDesktopApp = () => '__TAURI_INTERNALS__' in window;
export const isFramed = () => !!window.claude;
export const canPrint = () => !isPhoneApp() && !isFramed();

/* ── Touch feedback ── */
export async function haptic(kind: 'tick' | 'tap' | 'success' = 'tap') {
  if (isPhoneApp()) {
    const { Haptics, ImpactStyle, NotificationType } = await import('@capacitor/haptics');
    if (kind === 'success') Haptics.notification({ type: NotificationType.Success }); else Haptics.impact({ style: kind === 'tick' ? ImpactStyle.Light : ImpactStyle.Medium });
  } else if (matchMedia('(pointer:coarse)').matches) try { navigator.vibrate?.(kind === 'success' ? [12, 40, 18] : kind === 'tick' ? 6 : 11); } catch { /* not allowed before the first tap */ }
}

/* ── The back button. In the Android app it comes from the system, in Chrome from CloseWatcher. ── */
export function onBack(back: () => boolean) {
  if (!isPhoneApp()) return () => {};
  let off = () => {}, gone = false;
  import('@capacitor/app').then(({ App }) => App.addListener('backButton', () => { if (!back()) App.minimizeApp(); })).then(h => { if (gone) h.remove(); else off = () => { h.remove(); }; });
  return () => { gone = true; off(); };
}
export function closeByBack(close: () => void) {
  const Watcher = (window as { CloseWatcher?: new () => EventTarget & { destroy(): void } }).CloseWatcher;
  if (!Watcher || isPhoneApp()) return () => {};
  const w = new Watcher(); w.addEventListener('close', close); return () => w.destroy();
}

/* ── Saving a file. Returns false when the person backs out. ── */
let host: Host | null = null;
if (typeof window !== 'undefined') window.claude?.use?.('downloads').then(h => { host = h; }, () => {});
const b64 = (b: Blob) => new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = no; r.readAsDataURL(b); });
export async function saveFile(name: string, data: string | Blob, type: string): Promise<boolean> {
  const blob = data instanceof Blob ? data : new Blob([data], { type });
  if (host) { await host.save({ filename: name, data: blob }); return true; }
  if (isDesktopApp()) {
    const [{ save }, { writeFile }] = await Promise.all([import('@tauri-apps/plugin-dialog'), import('@tauri-apps/plugin-fs')]);
    const path = await save({ defaultPath: name }); if (!path) return false;
    await writeFile(path, new Uint8Array(await blob.arrayBuffer())); return true;
  }
  if (isPhoneApp()) {
    const [{ Filesystem, Directory }, { Share }] = await Promise.all([import('@capacitor/filesystem'), import('@capacitor/share')]);
    const { uri } = await Filesystem.writeFile({ path: name, data: await b64(blob), directory: Directory.Cache });
    try { await Share.share({ files: [uri] }); } catch { return false; }
    return true;
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  return true;
}

/** Hands a short text to the phone's share sheet, or puts it on the clipboard. Returns what happened, or nothing if it didn't. */
export async function sendText(text: string): Promise<'shared' | 'copied' | null> {
  try {
    if (isPhoneApp()) { const { Share } = await import('@capacitor/share'); await Share.share({ text }); return 'shared'; }
    if (navigator.share && matchMedia('(pointer:coarse)').matches) { await navigator.share({ text }); return 'shared'; }
  } catch { return null; }
  try { await navigator.clipboard.writeText(text); return 'copied'; } catch { /* an older browser, or no permission */ }
  const t = document.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;opacity:0'; (document.querySelector('[role=dialog]') ?? document.body).append(t); t.select(); const ok = document.execCommand('copy'); t.remove(); return ok ? 'copied' : null;
}

/* ── Notifications ──
   Browser and Windows: shown while Mahi is open. Phones: handed to the system ahead of time, so they arrive with Mahi closed. */
export type Permission = 'granted' | 'denied' | 'default' | 'none';
export async function notifyState(): Promise<Permission> {
  if (isPhoneApp()) { const { LocalNotifications } = await import('@capacitor/local-notifications'); const p = (await LocalNotifications.checkPermissions()).display; return p === 'granted' ? 'granted' : p === 'denied' ? 'denied' : 'default'; }
  if (isDesktopApp()) { const { isPermissionGranted } = await import('@tauri-apps/plugin-notification'); return await isPermissionGranted() ? 'granted' : 'default'; }
  return 'Notification' in window ? Notification.permission : 'none';
}
export async function askNotify(): Promise<Permission> {
  if (isPhoneApp()) { const { LocalNotifications } = await import('@capacitor/local-notifications'); return (await LocalNotifications.requestPermissions()).display === 'granted' ? 'granted' : 'denied'; }
  if (isDesktopApp()) { const { requestPermission } = await import('@tauri-apps/plugin-notification'); return await requestPermission() as Permission; }
  if (!('Notification' in window)) return 'none';
  try { return await Notification.requestPermission(); } catch { return 'denied'; }
}
export async function pop(title: string, body: string, tag: string) {
  title = plain(title); body = plain(body);
  if (isPhoneApp()) { const { LocalNotifications } = await import('@capacitor/local-notifications'); await LocalNotifications.schedule({ notifications: [{ id: 1, title, body }] }); return; }
  if (isDesktopApp()) { const { sendNotification } = await import('@tauri-apps/plugin-notification'); sendNotification({ title, body }); return; }
  const o: NotificationOptions = { body, tag, icon: new URL('../icon-192.png', location.href).href, lang: S().set.lang, dir: isFa() ? 'rtl' : 'ltr' };
  try { new Notification(title, o); } catch { (await navigator.serviceWorker?.getRegistration())?.showNotification(title, o); }   // Android browsers only allow the second way
}
let phoneTimer = 0;
export async function pushDue() {
  if (!S().set.notify || await notifyState() !== 'granted') return;
  if (isPhoneApp()) { clearTimeout(phoneTimer); phoneTimer = window.setTimeout(schedulePhone, 800); return; }
  const l = alerts().filter(a => a.push && !S().set.notified.includes(a.id)); if (!l.length) return;
  if (l.length > 3) pop(L(`${N(l.length)} یادآوری داری`, `You have ${l.length} reminders`), l.map(a => nameOf(a.s!)).join(L('، ', ', ')), 'mahi'); else l.forEach(a => pop(a.title, a.text, a.id));
  setSettings({ notified: [...S().set.notified, ...l.map(a => a.id)].slice(-300) });
}
/* iOS keeps at most 64 waiting notifications, so the nearest 60 are set and refreshed each time Mahi opens. */
async function schedulePhone() {
  const { LocalNotifications } = await import('@capacitor/local-notifications'), today = S().today, plan: { at: Date; title: string; body: string }[] = [];
  const at = (d: number, h: number) => { const [y, m, dd] = toISO(d).split('-').map(Number); return new Date(y, m - 1, dd, h); };
  for (const i of items(today, today + 120, live())) {
    if (i.st !== 'soon' && i.st !== 'due') continue;
    const text = plain(money(i.amount, i.cur));
    for (const r of i.s.remind) plan.push({ at: at(i.d - r, 10), title: L(`${i.s.fa}، ${N(r)} روز دیگر`, `${i.s.en} renews in ${r} day${r > 1 ? 's' : ''}`), body: text });
    plan.push({ at: at(i.d, 9), title: i.s.trialEnd && fromISO(i.s.trialEnd) === i.d ? L(`دورهٔ رایگان ${i.s.fa} امروز تمام می‌شود`, `${i.s.en} trial ends today`) : L(`امروز نوبت ${i.s.fa} است`, `${i.s.en} renews today`), body: text });
  }
  const next = plan.filter(p => p.at.getTime() > Date.now()).sort((a, b) => +a.at - +b.at).slice(0, 60);
  const old = (await LocalNotifications.getPending()).notifications; if (old.length) await LocalNotifications.cancel({ notifications: old.map(n => ({ id: n.id })) });
  if (next.length) await LocalNotifications.schedule({ notifications: next.map((p, k) => ({ id: 100 + k, title: p.title, body: p.body, schedule: { at: p.at, allowWhileIdle: true } })) });
}
export async function clearPhone() {
  if (!isPhoneApp()) return; const { LocalNotifications } = await import('@capacitor/local-notifications');
  const old = (await LocalNotifications.getPending()).notifications; if (old.length) await LocalNotifications.cancel({ notifications: old.map(n => ({ id: n.id })) });
}
