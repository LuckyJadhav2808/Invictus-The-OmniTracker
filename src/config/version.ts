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
  version: "1.8.10",
  buildNumber: 41,
  releaseDate: "December 4, 2026",
  channel: "stable",
  minSupportedVersion: "1.0.0",
  githubRepoUrl: "https://github.com/LuckyJadhav2808/Invictus-The-OmniTracker",
  latestReleaseApiUrl: "https://api.github.com/repos/LuckyJadhav2808/Invictus-The-OmniTracker/releases/latest",
  changelog: [
    "🔔 24/7 Live Notification Listener & Tap-to-Import: Wired @posx/capacitor-notifications-listener UI toggle, fixed Auto-Fetch resume sync, added BROADCAST_SMS receiver permission, and instant LocalNotifications payment alerts",
    "🧠 Smart SMS Category Fix: Fixed person-name category pollution (e.g. P2P UPI transfers) and 2-letter substring collisions so unknown recipients cleanly resolve to General Expense",
    "✨ Production UI Overhaul & Minimalist Icon: Floating frosted bottom dock, active-only row highlighting, 2-line checklist density, grouped stat grids, and redesigned minimalist Invictus monolith icon",
    "⌘K Command Palette & 1-Tap Undo: Added global Radix + Fuse.js Cmd+K / Ctrl+K launcher across all routes, tasks, habits, and transactions plus Restore undo on habit/expense deletion",
    "⚡ Habits & Money Performance Polish: Memoized derived habit/streak calculations and zero-allocation ledger sorting",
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
