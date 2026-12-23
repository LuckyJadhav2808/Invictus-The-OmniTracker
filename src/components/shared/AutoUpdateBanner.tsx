"use client";

import { useState, useEffect } from "react";
import { Download, RefreshCw, X, Sparkles } from "lucide-react";
import { Capacitor } from "@capacitor/core";
import { App } from "@capacitor/app";
import { APP_VERSION_CONFIG } from "@/config/version";
import { UpdateCheckModal } from "@/components/shared/UpdateCheckModal";
import { soundFX } from "@/components/shared/SoundFX";

interface VersionResponse {
  currentVersion: string;
  latestVersion: string;
  hasUpdate: boolean;
  apkDownloadUrl?: string;
  title?: string;
}

export function AutoUpdateBanner() {
  const [updateInfo, setUpdateInfo] = useState<VersionResponse | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    const isDismissed =
      sessionStorage.getItem("invictus_update_dismissed") === "true";
    if (isDismissed) return;

    let isMounted = true;

    async function checkForUpdates() {
      try {
        let clientVer = APP_VERSION_CONFIG.version;
        if (Capacitor.isNativePlatform()) {
          try {
            const info = await App.getInfo();
            if (info?.version) {
              clientVer = info.version;
            }
          } catch {
            // Fallback cleanly
          }
        }

        const res = await fetch(
          `/api/version?installedVersion=${encodeURIComponent(clientVer)}`
        );
        if (!res.ok) return;

        const data: VersionResponse = await res.json();
        if (isMounted && data.hasUpdate) {
          setUpdateInfo(data);
        }
      } catch {
        // Silent failure in background
      }
    }

    const timer = setTimeout(checkForUpdates, 1500);
    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, []);

  const handleDismiss = () => {
    soundFX.playPop();
    setDismissed(true);
    sessionStorage.setItem("invictus_update_dismissed", "true");
  };

  const handleTriggerUpdate = () => {
    soundFX.playPop();
    if (Capacitor.isNativePlatform()) {
      setModalOpen(true);
    } else {
      window.location.reload();
    }
  };

  if (!updateInfo || !updateInfo.hasUpdate || dismissed) {
    return (
      <UpdateCheckModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        autoCheck={false}
      />
    );
  }

  const isNative = Capacitor.isNativePlatform();

  return (
    <>
      <aside
        role="alert"
        aria-live="polite"
        className="fixed z-50 pointer-events-none transition-all duration-300
          bottom-[calc(env(safe-area-inset-bottom,0px)+82px)] inset-x-3 max-w-sm mx-auto
          lg:bottom-24 lg:right-6 lg:left-auto lg:inset-x-auto lg:max-w-md
          animate-in fade-in slide-in-from-bottom-4"
      >
        <div className="pointer-events-auto bg-white dark:bg-[#1B1A18] rounded-[22px] p-3 shadow-[0_12px_32px_rgba(27,25,23,0.16)] border border-[#ECE7DF] dark:border-white/10 select-none flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleTriggerUpdate}
            className="flex items-center gap-2.5 min-w-0 cursor-pointer flex-1 text-left"
            title="Click to install update"
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-[12px] bg-[var(--pastel-mint)] text-[#141210]">
              <Sparkles className="size-4.5" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="font-semibold text-[13.5px] leading-none text-[#1B1917] dark:text-[#F4EFE6]">
                  v{updateInfo.latestVersion} available
                </span>
              </div>
              <p className="text-[11.5px] font-mono text-[#57524C] dark:text-[#B3ACA2] truncate mt-0.5 leading-tight">
                {isNative ? "Tap to download APK" : "Tap to reload latest build"}
              </p>
            </div>
          </button>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleTriggerUpdate}
              className="h-9 px-3.5 rounded-full bg-[#1B1917] dark:bg-[#F4EFE6] text-[#FAF7F2] dark:text-[#141210] font-semibold text-[12px] flex items-center gap-1.5 active:scale-95 cursor-pointer transition-transform"
            >
              {isNative ? (
                <Download className="size-3.5" />
              ) : (
                <RefreshCw className="size-3.5" />
              )}
              <span>{isNative ? "Update" : "Reload"}</span>
            </button>

            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Dismiss update alert"
              className="size-8 rounded-full text-[#57524C] dark:text-[#B3ACA2] hover:text-[#1B1917] dark:hover:text-[#F4EFE6] hover:bg-[#FAF7F2] dark:hover:bg-white/10 transition-colors flex items-center justify-center cursor-pointer"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>
      </aside>

      <UpdateCheckModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        autoCheck={false}
      />
    </>
  );
}
