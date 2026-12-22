import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'kz.korkyt.attendance',
  appName: 'Digital Attendance',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    // разрешаем http-бэкенд в локальной сети при разработке (для продакшна используйте https)
    cleartext: true,
  },
  android: { allowMixedContent: true },
};

export default config;
