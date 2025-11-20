import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.socialsecurity.calculator',
  appName: 'Social Security Calculator',
  webDir: 'out',
  server: {
    androidScheme: 'https'
  }
};

export default config;
