"use client";

import { useOfflineSync } from "@/lib/offline/sync-manager";
import { WifiOff, RefreshCw, CheckCircle2, CloudUpload } from "lucide-react";
import { useEffect, useState } from "react";

export function OfflineStatusBanner() {
  const { isOnline, isSyncing, pendingCount, syncNow } = useOfflineSync();
  const [showSyncedBanner, setShowSyncedBanner] = useState(false);
  const [prevSyncing, setPrevSyncing] = useState(false);

  useEffect(() => {
    if (prevSyncing && !isSyncing && isOnline && pendingCount === 0) {
      setShowSyncedBanner(true);
      const timer = setTimeout(() => setShowSyncedBanner(false), 3500);
      return () => clearTimeout(timer);
    }
    setPrevSyncing(isSyncing);
  }, [isSyncing, isOnline, pendingCount, prevSyncing]);

  if (isOnline && !isSyncing && pendingCount === 0 && !showSyncedBanner) {
    return null;
  }

  return (
    <aside
      aria-label="Network Status"
      className="fixed top-[calc(env(safe-area-inset-top,0px)+14px)] left-1/2 -translate-x-1/2 z-50 pointer-events-auto flex items-center gap-2 animate-in fade-in slide-in-from-top-2 duration-200"
    >
      {/* 1. Offline Mode Pill */}
      {!isOnline && (
        <div className="flex items-center gap-2 bg-[var(--pastel-gold)] text-[#141210] font-semibold text-[12.5px] px-4 py-2 rounded-full shadow-[0_8px_24px_rgba(27,25,23,0.16)] whitespace-nowrap">
          <span className="size-2 rounded-full bg-[#141210] animate-pulse shrink-0" />
          <WifiOff className="size-3.5 shrink-0" />
          <span>
            Offline mode
            {pendingCount > 0 ? ` · ${pendingCount} saved locally` : ""}
          </span>
        </div>
      )}

      {/* 2. Syncing In-Progress Pill */}
      {isOnline && isSyncing && (
        <div className="flex items-center gap-2 bg-[var(--pastel-sky)] text-[#141210] font-semibold text-[12.5px] px-4 py-2 rounded-full shadow-[0_8px_24px_rgba(27,25,23,0.16)] whitespace-nowrap">
          <RefreshCw className="size-3.5 animate-spin shrink-0" />
          <span>
            Syncing{pendingCount > 0 ? ` ${pendingCount} changes` : ""}…
          </span>
        </div>
      )}

      {/* 3. Online with Pending Changes */}
      {isOnline && !isSyncing && pendingCount > 0 && (
        <button
          type="button"
          onClick={() => syncNow()}
          className="flex items-center gap-2 bg-[#1B1917] dark:bg-[#F4EFE6] text-[#FAF7F2] dark:text-[#141210] font-semibold text-[12.5px] px-4 py-2 rounded-full shadow-[0_8px_24px_rgba(27,25,23,0.2)] active:scale-95 transition-transform cursor-pointer whitespace-nowrap"
        >
          <CloudUpload className="size-3.5 shrink-0" />
          <span>{pendingCount} pending · Tap to sync</span>
        </button>
      )}

      {/* 4. Synced Confirmation Pill */}
      {showSyncedBanner && isOnline && !isSyncing && pendingCount === 0 && (
        <div className="flex items-center gap-2 bg-[var(--pastel-mint)] text-[#141210] font-semibold text-[12.5px] px-4 py-2 rounded-full shadow-[0_8px_24px_rgba(27,25,23,0.16)] animate-in fade-in zoom-in-95 duration-200 whitespace-nowrap">
          <CheckCircle2 className="size-3.5 shrink-0" />
          <span>All changes synced</span>
        </div>
      )}
    </aside>
  );
}
