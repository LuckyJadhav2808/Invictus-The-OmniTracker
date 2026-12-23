import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.invictus.omnitracker",
  appName: "Invictus",
  webDir: "public",
  server: {
    // Points directly to live production Next.js backend with dynamic SSR & API endpoints
    url: "https://invictus-the-omni-tracker.vercel.app",
    cleartext: true,
  },
  plugins: {
    LocalNotifications: {
      smallIcon: "ic_stat_icon",
      iconColor: "#67C7E4",
    },
    SplashScreen: {
      launchShowDuration: 450,
      launchAutoHide: true,
      backgroundColor: "#FAF7F2",
      showSpinner: false,
    },
    StatusBar: {
      backgroundColor: "#FAF7F2",
      style: "LIGHT",
      overlaysWebView: false,
    },
  },
};

export default config;
