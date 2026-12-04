"use client";

import { Capacitor, registerPlugin } from "@capacitor/core";

export interface DownloadProgressEvent {
  progress: number; // 0 - 100
  bytesDownloaded: number;
  totalBytes: number;
}

interface AppUpdateBridgePluginType {
  canInstallPackages(): Promise<{ canInstall: boolean }>;
  openInstallPermissionSettings(): Promise<{ opened: boolean }>;
  downloadAndInstallApk(options: { url: string; fallbackUrl?: string }): Promise<{ success: boolean; message?: string }>;
  addListener(
    eventName: "downloadProgress",
    listenerFunc: (event: DownloadProgressEvent) => void
  ): Promise<{ remove: () => Promise<void> }>;
  addListener(
    eventName: "downloadError",
    listenerFunc: (error: { error: string }) => void
  ): Promise<{ remove: () => Promise<void> }>;
}

const AppUpdateBridge = registerPlugin<AppUpdateBridgePluginType>("AppUpdateBridge");

export const NativeAppUpdater = {
  isSupported(): boolean {
    return Capacitor.isNativePlatform() && Capacitor.getPlatform() === "android";
  },

  resolveUrl(rawUrl?: string): string {
    return resolveAbsoluteApkUrl(rawUrl);
  },

  async canInstallPackages(): Promise<boolean> {
    if (!this.isSupported()) return true;
    try {
      const res = await AppUpdateBridge.canInstallPackages();
      return res.canInstall;
    } catch {
      return true;
    }
  },

  async openInstallPermissionSettings(): Promise<boolean> {
    if (!this.isSupported()) return false;
    try {
      const res = await AppUpdateBridge.openInstallPermissionSettings();
      return res.opened;
    } catch {
      return false;
    }
  },

  async downloadAndInstall(
    apkUrl: string,
    onProgress?: (progress: DownloadProgressEvent) => void,
    fallbackUrl?: string
  ): Promise<{ success: boolean; message?: string }> {
    const safeUrl = resolveAbsoluteApkUrl(apkUrl);
    const safeFallback = fallbackUrl ? resolveAbsoluteApkUrl(fallbackUrl) : undefined;

    if (!this.isSupported()) {
      // Web browser direct download fallback
      const link = document.createElement("a");
      link.href = safeUrl;
      link.setAttribute("download", "Invictus.apk");
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      return { success: true, message: "Browser download initiated" };
    }

    let progressListener: any = null;

    try {
      if (onProgress) {
        progressListener = await AppUpdateBridge.addListener("downloadProgress", (event) => {
          onProgress(event);
        });
      }

      // GitHub release URLs are immutable per version tag; avoid cache-busting query params on CDN/S3 redirects.
      const isGithubUrl = safeUrl.includes("github.com");
      const downloadTargetUrl = isGithubUrl
        ? safeUrl
        : `${safeUrl}${safeUrl.includes("?") ? "&" : "?"}cb=${Date.now()}`;

      const res = await AppUpdateBridge.downloadAndInstallApk({
        url: downloadTargetUrl,
        ...(safeFallback && safeFallback !== downloadTargetUrl ? { fallbackUrl: safeFallback } : {}),
      });
      return res;
    } finally {
      if (progressListener && typeof progressListener.remove === "function") {
        progressListener.remove().catch(() => {});
      }
    }
  },
};

export function resolveAbsoluteApkUrl(rawUrl?: string): string {
  const fallback = "https://github.com/LuckyJadhav2808/Invictus-The-OmniTracker/releases/latest/download/Invictus.apk";
  if (!rawUrl || typeof rawUrl !== "string" || !rawUrl.trim()) {
    return fallback;
  }

  let trimmed = rawUrl.trim();

  // Guard against localhost / 127.0.0.1 loopbacks on mobile devices
  if (trimmed.includes("localhost") || trimmed.includes("127.0.0.1")) {
    trimmed = trimmed.replace(/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/, "https://invictus-the-omni-tracker.vercel.app");
  }

  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }

  // Handle relative URLs
  const productionOrigin = "https://invictus-the-omni-tracker.vercel.app";
  let origin = productionOrigin;

  if (typeof window !== "undefined") {
    const locOrigin = window.location.origin;
    if (locOrigin && locOrigin.startsWith("http") && !locOrigin.includes("localhost") && !locOrigin.includes("127.0.0.1")) {
      origin = locOrigin;
    }
  }

  return `${origin}${trimmed.startsWith("/") ? "" : "/"}${trimmed}`;
}
