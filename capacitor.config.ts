import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'ir.mahi.app',
  appName: 'ماهی',
  webDir: 'dist-native',
  backgroundColor: '#ffffff',
  ios: { contentInset: 'never', scheme: 'Mahi' },
  plugins: { SystemBars: { insetsHandling: 'css' }, LocalNotifications: { smallIcon: 'ic_stat_mahi', iconColor: '#F2552C' } }
};
export default config;
