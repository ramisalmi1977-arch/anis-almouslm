import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.anisalmuslim.app',
  appName: 'أنيس المسلم',
  webDir: 'dist',
  server: {
    // Serve local web assets over https://localhost inside Android WebView
    // so Geolocation, localStorage, and Notification APIs behave securely.
    androidScheme: 'https',
    cleartext: false,
    allowNavigation: [
      'api.alquran.cloud',
      'cdn.jsdelivr.net',
      'everyayah.com',
    ],
  },
  android: {
    backgroundColor: '#0B1412',
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1500,
      launchAutoHide: true,
      backgroundColor: '#0D5C4B',
      androidSplashResourceName: 'splash',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
    },
    StatusBar: {
      overlaysWebView: false,
      style: 'DARK',
      backgroundColor: '#0D5C4B',
    },
  },
};

export default config;
