export interface AppVersionInfo {
  version: string;
  buildNumber: number;
  releaseDate: string;
  channel: "stable" | "beta";
  changelog: string[];
  minSupportedVersion: string;
  githubRepoUrl: string;
  latestReleaseApiUrl: string;
}

export const APP_VERSION_CONFIG: AppVersionInfo = {
  version: "1.8.13",
  buildNumber: 44,
  releaseDate: "December 23, 2026",
  channel: "stable",
  minSupportedVersion: "1.0.0",
  githubRepoUrl: "https://github.com/LuckyJadhav2808/Invictus-The-OmniTracker",
  latestReleaseApiUrl: "https://api.github.com/repos/LuckyJadhav2808/Invictus-The-OmniTracker/releases/latest",
  changelog: [
    "New native Android Strobi launcher icons (square, round, adaptive foreground) synced across all 5 mipmap densities with Warm Espresso #1B1917 background",
    "New day & night Android splash screens: Warm Cream #FAF7F2 (day) and Velvet Obsidian #111110 (night) with die-cut Strobi sticker and INVICTUS wordmark",
    "Explicit Android 12+ Theme.SplashScreen attributes (windowSplashScreenBackground, windowSplashScreenAnimatedIcon, postSplashScreenTheme) to eliminate cold-start flash",
    "Updated Capacitor SplashScreen & StatusBar colors to match #FAF7F2 warm cream launch",
    "Updated scripts/generate-android-icons.mjs as single source of truth for Strobi web, PWA, and Android icons",
  ],
};

/**
 * Compare two semver strings: returns 1 if v1 > v2, -1 if v1 < v2, 0 if equal
 */
export function compareSemver(v1: string, v2: string): number {
  const cleanV1 = v1.replace(/^v/i, "").trim().split(".").map((n) => parseInt(n, 10) || 0);
  const cleanV2 = v2.replace(/^v/i, "").trim().split(".").map((n) => parseInt(n, 10) || 0);

  for (let i = 0; i < Math.max(cleanV1.length, cleanV2.length); i++) {
    const num1 = cleanV1[i] || 0;
    const num2 = cleanV2[i] || 0;
    if (num1 > num2) return 1;
    if (num1 < num2) return -1;
  }
  return 0;
}
