"use client";

import { useState, useEffect } from "react";
import { ResponsiveFormContainer } from "@/components/shared/ResponsiveFormContainer";
import {
  Sparkles,
  Download,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  HardDriveDownload,
  Terminal,
} from "lucide-react";
import { APP_VERSION_CONFIG } from "@/config/version";
import { strobiToast } from "@/lib/utils/toasts";
import { Capacitor } from "@capacitor/core";
import { App } from "@capacitor/app";
import { NativeAppUpdater, resolveAbsoluteApkUrl } from "@/lib/native/app-update-bridge";
import { cn } from "@/lib/utils";

interface UpdateData {
  currentVersion: string;
  latestVersion: string;
  buildNumber?: number;
  hasUpdate: boolean;
  isMandatory: boolean;
  channel?: string;
  title: string;
  releaseNotes: string[];
  downloadUrl: string;
  apkDownloadUrl: string;
  fallbackApkUrl?: string;
  apkSha256?: string;
  apkSizeBytes?: number;
  otaBundleUrl?: string;
  publishedAt: string;
  versionDumpUrl?: string;
  provider?: string;
}

interface UpdateCheckModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  autoCheck?: boolean;
}

export function UpdateCheckModal({
  open,
  onOpenChange,
  autoCheck = false,
}: UpdateCheckModalProps) {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<UpdateData | null>(null);
  const [lastChecked, setLastChecked] = useState<string | null>(null);
  const [installedVersion, setInstalledVersion] = useState<string>(
    APP_VERSION_CONFIG.version
  );

  const [downloading, setDownloading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [downloadedBytes, setDownloadedBytes] = useState(0);
  const [totalBytes, setTotalBytes] = useState(0);
  const [permissionNeeded, setPermissionNeeded] = useState(false);
  const [copyingDump, setCopyingDump] = useState(false);

  const fetchVersion = async (showToastOnLatest = false) => {
    setLoading(true);
    try {
      let currentClientVer = APP_VERSION_CONFIG.version;
      try {
        if (Capacitor.isNativePlatform()) {
          const info = await App.getInfo();
          if (info?.version) {
            currentClientVer = info.version;
            setInstalledVersion(info.version);
          }
        }
      } catch (err) {
        console.warn("Could not read native app version:", err);
      }

      const res = await fetch(
        `/api/version?installedVersion=${encodeURIComponent(currentClientVer)}`
      );
      if (!res.ok) throw new Error("Failed to fetch version");
      const result: UpdateData = await res.json();
      setData(result);
      setLastChecked(
        new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      );

      if (showToastOnLatest) {
        if (result.hasUpdate) {
          strobiToast.today(`Update ready: v${result.latestVersion}`, {
            expression: "celebrate",
          });
        } else {
          strobiToast.today(`You're up to date (v${result.currentVersion})`);
        }
      }
    } catch {
      strobiToast.error("Failed to check for updates. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open || autoCheck) {
      fetchVersion(false);
    }
  }, [open, autoCheck]);

  const currentVer = data?.currentVersion || APP_VERSION_CONFIG.version;
  const latestVer = data?.latestVersion || APP_VERSION_CONFIG.version;
  const hasUpdate = data?.hasUpdate || false;
  const releaseNotes = data?.releaseNotes || APP_VERSION_CONFIG.changelog;
  const apkUrl = resolveAbsoluteApkUrl(data?.apkDownloadUrl);
  const releaseUrl =
    data?.downloadUrl || `${APP_VERSION_CONFIG.githubRepoUrl}/releases/latest`;

  const handleInAppDownload = async () => {
    if (NativeAppUpdater.isSupported()) {
      const canInstall = await NativeAppUpdater.canInstallPackages();
      if (!canInstall) {
        setPermissionNeeded(true);
        strobiToast.today("Install permission needed", {
          description: "Allow Invictus to install updates, then tap Download again.",
        });
        await NativeAppUpdater.openInstallPermissionSettings();
        return;
      }
    }

    setDownloading(true);
    setProgress(0);
    setDownloadedBytes(0);
    setTotalBytes(0);
    setPermissionNeeded(false);

    try {
      strobiToast.today("Downloading APK update...");
      const res = await NativeAppUpdater.downloadAndInstall(
        apkUrl,
        (evt) => {
          setProgress(evt.progress);
          setDownloadedBytes(evt.bytesDownloaded);
          setTotalBytes(evt.totalBytes);
        },
        data?.fallbackApkUrl
      );

      if (res.success) {
        strobiToast.today("Download complete!", {
          description: "Launching package installer.",
          expression: "celebrate",
        });
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to download update in-app.";
      strobiToast.error(msg);
    } finally {
      setDownloading(false);
    }
  };

  const handleCopyVersionDump = async () => {
    setCopyingDump(true);
    try {
      const res = await fetch("/api/version/dump");
      let dumpObj: Record<string, unknown>;
      if (res.ok) {
        dumpObj = (await res.json()) as Record<string, unknown>;
      } else {
        dumpObj = {
          application: "Invictus Life OS",
          version: data?.latestVersion || APP_VERSION_CONFIG.version,
          buildNumber: data?.buildNumber || APP_VERSION_CONFIG.buildNumber,
          installedVersion,
          channel: data?.channel || APP_VERSION_CONFIG.channel,
          sha256: data?.apkSha256 || "",
          timestamp: new Date().toISOString(),
        };
      }
      const text = JSON.stringify(dumpObj, null, 2);
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(text);
        strobiToast.today(`Copied v${String(dumpObj.version)} telemetry`, {
          description: `Build ${String(dumpObj.buildNumber)} · ${String(dumpObj.channel)}`,
        });
      } else {
        strobiToast.today(`Version: v${String(dumpObj.version)}`);
      }
    } catch {
      strobiToast.error("Failed to copy version telemetry");
    } finally {
      setCopyingDump(false);
    }
  };

  return (
    <ResponsiveFormContainer
      open={open}
      onOpenChange={onOpenChange}
      title="Version & Updates"
      description="Check releases, verify checksums, and install updates."
    >
      <div className="space-y-4 pt-1">
        {/* Version Status Hero Card */}
        <div
          className={cn(
            "rounded-[22px] p-4 space-y-3",
            hasUpdate
              ? "bg-[var(--pastel-gold)]/25 dark:bg-[var(--pastel-gold)]/12"
              : "bg-[var(--pastel-mint)]/25 dark:bg-[var(--pastel-mint)]/12"
          )}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={cn(
                  "size-11 rounded-[16px] flex items-center justify-center shrink-0 text-[#141210]",
                  hasUpdate ? "bg-[var(--pastel-gold)]" : "bg-[var(--pastel-mint)]"
                )}
              >
                {hasUpdate ? (
                  <AlertCircle className="size-5 stroke-[2.2]" />
                ) : (
                  <Sparkles className="size-5 stroke-[2.2]" />
                )}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-semibold text-[15px] text-[#1B1917] dark:text-[#F4EFE6]">
                    Invictus v{currentVer}
                  </h3>
                  <span className="text-[10px] font-mono font-semibold uppercase px-2 py-0.5 rounded-full bg-white/80 dark:bg-white/10 text-[#1B1917] dark:text-[#F4EFE6]">
                    {hasUpdate ? `Update v${latestVer}` : "Up to date"}
                  </span>
                </div>
                <p className="text-[11px] font-mono text-[#57524C] dark:text-[#B3ACA2] pt-0.5">
                  Build {data?.buildNumber || APP_VERSION_CONFIG.buildNumber} · Shell v
                  {installedVersion}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => fetchVersion(true)}
              disabled={loading || downloading}
              className="h-9 px-3 rounded-full bg-white dark:bg-[#262422] text-[#1B1917] dark:text-[#F4EFE6] text-[12px] font-semibold flex items-center gap-1.5 cursor-pointer active:scale-95 transition-transform disabled:opacity-50 shrink-0"
            >
              <RefreshCw className={cn("size-3.5", loading && "animate-spin")} />
              <span>{loading ? "Checking…" : "Check"}</span>
            </button>
          </div>

          <div className="rounded-[14px] bg-white/75 dark:bg-[#1B1A18]/60 p-2.5 flex items-center gap-2 text-[12px] font-medium text-[#1B1917] dark:text-[#F4EFE6]">
            {hasUpdate ? (
              <>
                <AlertCircle className="size-4 text-[#B7791F] dark:text-[#E8BE65] shrink-0" />
                <span>
                  Native APK <strong>v{latestVer}</strong> is ready to install.
                </span>
              </>
            ) : (
              <>
                <CheckCircle2 className="size-4 text-[#2F855A] dark:text-[#8AD4A0] shrink-0" />
                <span>You&apos;re running the latest release (v{currentVer}).</span>
              </>
            )}
          </div>
        </div>

        {/* Live Download Progress */}
        {downloading && (
          <div className="bg-[#1B1917] dark:bg-[#262422] text-[#FAF7F2] rounded-[20px] p-4 space-y-2.5">
            <div className="flex items-center justify-between text-[12.5px] font-semibold">
              <span className="flex items-center gap-2">
                <RefreshCw className="size-3.5 animate-spin text-[var(--pastel-mint)]" />
                <span>
                  {progress >= 100
                    ? "Launching Android Installer..."
                    : "Downloading update..."}
                </span>
              </span>
              <span className="font-mono text-[var(--pastel-mint)]">{progress}%</span>
            </div>
            <div className="w-full h-2 bg-white/15 rounded-full overflow-hidden">
              <div
                className="h-full bg-[var(--pastel-mint)] rounded-full transition-all duration-200"
                style={{ width: `${Math.max(5, progress)}%` }}
              />
            </div>
            <div className="flex justify-between text-[11px] text-white/70 font-mono tabular-nums">
              <span>
                {downloadedBytes > 0
                  ? `${(downloadedBytes / (1024 * 1024)).toFixed(1)} MB`
                  : "Connecting..."}
              </span>
              <span>
                {totalBytes > 0
                  ? `${(totalBytes / (1024 * 1024)).toFixed(1)} MB`
                  : data?.apkSizeBytes
                  ? `${(data.apkSizeBytes / (1024 * 1024)).toFixed(1)} MB`
                  : "Calculating..."}
              </span>
            </div>
          </div>
        )}

        {/* Permission Helper */}
        {permissionNeeded && (
          <div className="bg-[var(--pastel-gold)]/25 dark:bg-[var(--pastel-gold)]/12 rounded-[18px] p-3.5 space-y-2 text-[12.5px] text-[#1B1917] dark:text-[#F4EFE6]">
            <div className="font-semibold flex items-center gap-1.5">
              <AlertCircle className="size-4 text-[#B7791F] dark:text-[#E8BE65]" />
              <span>Install permission needed</span>
            </div>
            <p className="text-[12px] text-[#57524C] dark:text-[#B3ACA2] leading-relaxed">
              Enable &ldquo;Allow from this source&rdquo; in Android settings, then retry.
            </p>
            <button
              type="button"
              onClick={() => NativeAppUpdater.openInstallPermissionSettings()}
              className="w-full h-10 rounded-full bg-white dark:bg-[#262422] font-semibold text-[12.5px] cursor-pointer active:scale-95 transition-transform"
            >
              Open Android Settings
            </button>
          </div>
        )}

        {/* Release Highlights */}
        <div className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <h4 className="text-[11px] font-mono font-medium uppercase tracking-wider text-[#57524C] dark:text-[#B3ACA2] flex items-center gap-1.5">
              <Sparkles className="size-3.5 text-[#D99B26]" />
              <span>What&apos;s New (v{hasUpdate ? latestVer : currentVer})</span>
            </h4>
            {lastChecked && (
              <span className="text-[10.5px] font-mono text-[#57524C] dark:text-[#B3ACA2]">
                Checked {lastChecked}
              </span>
            )}
          </div>

          <div className="bg-[#FAF7F2] dark:bg-[#262422] rounded-[18px] p-3.5 space-y-2 max-h-48 overflow-y-auto">
            {releaseNotes.map((note, idx) => (
              <div
                key={idx}
                className="flex items-start gap-2 text-[12.5px] text-[#1B1917] dark:text-[#F4EFE6] leading-relaxed"
              >
                <span className="size-1.5 rounded-full bg-[var(--pastel-gold)] shrink-0 mt-2" />
                <span>{note}</span>
              </div>
            ))}
          </div>
        </div>

        {/* SHA-256 Checksum */}
        {data?.apkSha256 && (
          <div className="bg-[#FAF7F2] dark:bg-[#262422] rounded-[14px] px-3 py-2 flex items-center justify-between text-[10.5px] font-mono text-[#57524C] dark:text-[#B3ACA2] gap-2">
            <span className="font-semibold text-[#1B1917] dark:text-[#F4EFE6]">SHA-256</span>
            <span className="truncate max-w-[190px]">{data.apkSha256}</span>
            <span className="px-2 py-0.5 rounded-full bg-[var(--pastel-mint)]/30 text-[#2F855A] dark:text-[#8AD4A0] font-semibold shrink-0">
              Verified
            </span>
          </div>
        )}

        {/* Primary & Secondary Actions */}
        <div className="space-y-2.5 pt-1">
          <button
            type="button"
            onClick={handleInAppDownload}
            disabled={downloading}
            className="w-full h-12 rounded-full bg-[#1B1917] dark:bg-[#F4EFE6] text-[#FAF7F2] dark:text-[#141210] font-semibold text-[14px] active:scale-[0.98] transition-transform flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {hasUpdate ? (
              <HardDriveDownload className="size-4" />
            ) : (
              <Download className="size-4" />
            )}
            <span>
              {downloading
                ? "Downloading..."
                : hasUpdate
                ? `Download & Install (v${latestVer})`
                : "Re-download APK"}
            </span>
          </button>

          <div className="flex items-center justify-between gap-2 px-1 text-[11.5px] font-mono text-[#57524C] dark:text-[#B3ACA2] flex-wrap">
            <a
              href={apkUrl}
              download="Invictus.apk"
              className="hover:text-[#1B1917] dark:hover:text-[#F4EFE6] underline underline-offset-2"
            >
              Direct APK
            </a>

            <button
              type="button"
              onClick={handleCopyVersionDump}
              disabled={copyingDump}
              className="hover:text-[#1B1917] dark:hover:text-[#F4EFE6] underline underline-offset-2 inline-flex items-center gap-1 cursor-pointer"
            >
              <Terminal className="size-3" />
              <span>{copyingDump ? "Copying..." : "Copy Version JSON"}</span>
            </button>

            <a
              href={releaseUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#1B1917] dark:hover:text-[#F4EFE6] underline underline-offset-2"
            >
              GitHub Release
            </a>
          </div>
        </div>
      </div>
    </ResponsiveFormContainer>
  );
}
