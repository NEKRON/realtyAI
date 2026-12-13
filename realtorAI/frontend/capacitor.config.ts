import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.microapps.realtycopy',
  appName: 'RealtyCopy AI',
  webDir: 'dist/frontend/browser',
  server: {
    androidScheme: 'http',
    cleartext: true
  },
  plugins: {
    Camera: {
      presentationStyle: 'fullscreen'
    }
  }
};

export default config;
