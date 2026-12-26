/* Writes public/download/files.json, which tells the landing page which installers are really there. */
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';

const dir = new URL('../public/download/', import.meta.url), file = n => existsSync(new URL(n, dir)) ? { url: './download/' + n, mb: Math.round(statSync(new URL(n, dir)).size / 1e5) / 10 } : undefined;
const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
writeFileSync(new URL('files.json', dir), JSON.stringify({ version, windows: file('mahi-windows.exe'), android: file('mahi-android.apk') }, null, 2) + '\n');
