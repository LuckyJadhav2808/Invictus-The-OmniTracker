"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { soundFX } from "@/components/shared/SoundFX";
import { cn } from "@/lib/utils";
import {
  Smartphone,
  ShieldCheck,
  RefreshCw,
  Sliders,
  Calendar,
  ExternalLink,
} from "lucide-react";
import { strobiToast } from "@/lib/utils/toasts";
import {
  isSmsSyncAvailable,
  syncRecentBankSms,
  autoScanTodayBankSms,
  getLastSmsSyncTimestamp,
  SmsBridge,
} from "@/lib/sms/sms-sync-service";
import { type Category, type Transaction } from "@/types";
import { useBulkAddTransactions, useAddCategory } from "@/lib/queries/money";
import { SmsDateFilterModal } from "./modals/SmsDateFilterModal";

interface SmsSyncControlBannerProps {
  categories: Category[];
  transactions: Transaction[];
  onOpenCashModal: () => void;
}

export function SmsSyncControlBanner({
  categories,
  transactions,
  onOpenCashModal,
}: SmsSyncControlBannerProps) {
  const [isNative, setIsNative] = useState(false);
  const [hasSmsPermission, setHasSmsPermission] = useState<boolean | null>(null);
  const [permissionDeniedPermanently, setPermissionDeniedPermanently] =
    useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isDateFilterOpen, setIsDateFilterOpen] = useState(false);
  const [lastSyncText, setLastSyncText] = useState<string | null>(null);
  const [autoSyncEnabled, setAutoSyncEnabled] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("invictus_sms_auto_fetch_enabled");
      if (saved === "true") setAutoSyncEnabled(true);
    }
  }, []);

  const handleToggleAutoSync = () => {
    soundFX.play("pop");
    const next = !autoSyncEnabled;
    setAutoSyncEnabled(next);
    if (typeof window !== "undefined") {
      localStorage.setItem("invictus_sms_auto_fetch_enabled", String(next));
    }
    strobiToast.money(
      next
        ? "Automatic bank SMS fetching enabled"
        : "Automatic bank SMS fetching disabled"
    );
  };

  const bulkAddMutation = useBulkAddTransactions();
  const addCategoryMutation = useAddCategory();

  const refreshSyncTimestamp = useCallback(() => {
    const savedTimestamp = getLastSmsSyncTimestamp();
    if (savedTimestamp) {
      const d = new Date(savedTimestamp);
      setLastSyncText(
        d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      );
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    isSmsSyncAvailable().then(async (avail) => {
      if (!mounted) return;
      setIsNative(avail);

      if (avail) {
        try {
          const perm = await SmsBridge.checkPermissions();
          if (mounted) {
            setHasSmsPermission(perm.smsGranted);
          }
        } catch {
          if (mounted) setHasSmsPermission(false);
        }
      }
    });

    refreshSyncTimestamp();

    return () => {
      mounted = false;
    };
  }, [refreshSyncTimestamp]);

  useEffect(() => {
    if (!isNative || hasSmsPermission !== true || !autoSyncEnabled) return;

    let cancelled = false;

    autoScanTodayBankSms(categories, transactions, {
      addCategoryFn: addCategoryMutation.mutateAsync,
    })
      .then(async (result) => {
        if (cancelled || !result) return;

        if (result.transactions.length > 0) {
          soundFX.play("celebrate");
          await bulkAddMutation.mutateAsync(result.transactions);
          strobiToast.money(
            `Imported ${result.transactions.length} fresh transactions`,
            {
              description: `Auto-scanned ${result.scannedCount} bank SMS on launch.`,
              expression: "celebrate",
            }
          );
        }
        refreshSyncTimestamp();
      })
      .catch((err) => {
        console.warn("[AutoScanOnLaunch]: Handled gracefully:", err);
      });

    return () => {
      cancelled = true;
    };
  }, [isNative, hasSmsPermission, autoSyncEnabled, refreshSyncTimestamp]);

  const handleRequestPermission = async () => {
    soundFX.play("click");
    try {
      const req = await SmsBridge.requestPermissions();
      if (req.smsGranted) {
        soundFX.play("celebrate");
        setHasSmsPermission(true);
        setPermissionDeniedPermanently(false);
        strobiToast.money("SMS permission granted!", {
          description: "Invictus can now parse bank transaction alerts locally.",
          expression: "celebrate",
        });

        setIsSyncing(true);
        const result = await autoScanTodayBankSms(categories, transactions, {
          forceCooldownBypass: true,
          addCategoryFn: addCategoryMutation.mutateAsync,
        });
        if (result && result.transactions.length > 0) {
          await bulkAddMutation.mutateAsync(result.transactions);
          strobiToast.money(
            `Imported ${result.transactions.length} transactions for today`
          );
        }
        refreshSyncTimestamp();
      } else {
        soundFX.play("error");
        setHasSmsPermission(false);
        setPermissionDeniedPermanently(true);
        strobiToast.error("SMS permission was not granted.", {
          description: "You can enable it anytime in Android App Settings.",
        });
      }
    } catch (err: unknown) {
      soundFX.play("error");
      setPermissionDeniedPermanently(true);
      const msg =
        err instanceof Error ? err.message : "Could not request Android permission";
      strobiToast.error(msg);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleOpenAppSettings = async () => {
    soundFX.play("click");
    try {
      await SmsBridge.openAppSettings();
    } catch {
      strobiToast.error("Could not open Android settings directly.");
    }
  };

  const handleSyncNow = async () => {
    setIsSyncing(true);
    soundFX.play("click");
    try {
      const result = await syncRecentBankSms(categories, transactions, {
        addCategoryFn: addCategoryMutation.mutateAsync,
      });
      if (result.transactions.length > 0) {
        soundFX.play("celebrate");
        await bulkAddMutation.mutateAsync(result.transactions);
        strobiToast.money(
          `Imported ${result.transactions.length} new bank transactions`,
          {
            description: `Scanned ${result.scannedCount} SMS with 0 duplicates.`,
            expression: "celebrate",
          }
        );
      } else {
        strobiToast.money("Ledger up to date", {
          description: `Scanned ${result.scannedCount} SMS. No new transactions.`,
        });
      }
      refreshSyncTimestamp();
    } catch (err: unknown) {
      soundFX.play("error");
      const msg = err instanceof Error ? err.message : "SMS sync failed";
      strobiToast.error(msg);
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <>
      {isNative && hasSmsPermission === false && (
        <div className="bg-white dark:bg-[#1B1A18] rounded-[20px] p-4 mb-3 space-y-3 animate-in fade-in slide-in-from-top-2 duration-150">
          <div className="flex items-start gap-3">
            <div className="size-9 rounded-[12px] bg-[var(--pastel-mint)]/30 flex items-center justify-center text-[#1B1917] dark:text-[#F4EFE6] shrink-0">
              <Smartphone className="size-4" />
            </div>
            <div className="min-w-0">
              <h4 className="text-[13.5px] font-semibold text-[#1B1917] dark:text-[#F4EFE6]">
                Enable Bank SMS Tracking
              </h4>
              <p className="text-[12px] text-[#57524C] dark:text-[#B3ACA2] mt-0.5 leading-relaxed">
                Captures bank alerts locally on your phone. Personal chats and OTPs are ignored.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleRequestPermission}
              className="h-9 px-4 rounded-full bg-[#1B1917] dark:bg-[#F4EFE6] text-[#FAF7F2] dark:text-[#141210] font-semibold text-[12px] transition-transform active:scale-95 cursor-pointer flex items-center gap-1.5"
            >
              <Smartphone className="size-3.5" />
              <span>Allow SMS Access</span>
            </button>

            {permissionDeniedPermanently && (
              <button
                type="button"
                onClick={handleOpenAppSettings}
                className="h-9 px-3.5 rounded-full bg-[#FAF7F2] dark:bg-[#262422] text-[#1B1917] dark:text-[#F4EFE6] font-medium text-[12px] transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <ExternalLink className="size-3.5" />
                <span>Open App Settings</span>
              </button>
            )}
          </div>
        </div>
      )}

      <div className="bg-white dark:bg-[#1B1A18] rounded-[20px] p-3 mb-3">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 w-full">
          <div className="flex items-start sm:items-center gap-2.5 min-w-0 flex-1">
            <div className="size-9 rounded-[12px] bg-[var(--pastel-mint)]/25 flex items-center justify-center text-[#1B1917] dark:text-[#F4EFE6] shrink-0 mt-0.5 sm:mt-0">
              <Smartphone className="size-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[13.5px] font-semibold text-[#1B1917] dark:text-[#F4EFE6]">
                  {isNative ? "Bank SMS Auto-Sync" : "Local SMS Engine"}
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-mono font-medium bg-[var(--pastel-mint)]/25 text-[#2F855A] dark:text-[#8AD4A0] shrink-0">
                  <ShieldCheck className="size-3" />
                  <span>On-Device</span>
                </span>
              </div>
              <p className="text-[12px] text-[#57524C] dark:text-[#B3ACA2] leading-relaxed break-words whitespace-normal mt-0.5">
                {isNative
                  ? autoSyncEnabled
                    ? `Auto-fetch active · Last scan: ${lastSyncText || "Never"}`
                    : "Auto-fetch off · Tap Scan Inbox to sync on demand."
                  : "On-device regex parser. Tune learned rules in Settings."}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-start sm:justify-end shrink-0 flex-wrap sm:flex-nowrap">
            {isNative && (
              <button
                type="button"
                onClick={handleToggleAutoSync}
                className={cn(
                  "h-8 px-3 rounded-full text-[11.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5",
                  autoSyncEnabled
                    ? "bg-[var(--pastel-mint)] text-[#141210]"
                    : "bg-[#FAF7F2] dark:bg-[#262422] text-[#57524C] dark:text-[#B3ACA2]"
                )}
              >
                <span>Auto: {autoSyncEnabled ? "ON" : "OFF"}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenCashModal}
              className="h-8 px-3 rounded-full bg-[#FAF7F2] dark:bg-[#262422] text-[#1B1917] dark:text-[#F4EFE6] font-semibold text-[11.5px] active:scale-95 transition-transform cursor-pointer whitespace-nowrap shrink-0"
            >
              + Cash
            </button>

            {isNative && (
              <button
                type="button"
                onClick={() => {
                  soundFX.play("pop");
                  setIsDateFilterOpen(true);
                }}
                className="h-8 px-3 rounded-full bg-[#FAF7F2] dark:bg-[#262422] text-[#1B1917] dark:text-[#F4EFE6] font-semibold text-[11.5px] active:scale-95 transition-transform cursor-pointer whitespace-nowrap flex items-center gap-1.5 shrink-0"
              >
                <Calendar className="size-3.5" />
                <span>Dates</span>
              </button>
            )}

            {isNative && (
              <button
                type="button"
                disabled={isSyncing}
                onClick={handleSyncNow}
                className="h-8 px-3.5 rounded-full bg-[#1B1917] dark:bg-[#F4EFE6] text-[#FAF7F2] dark:text-[#141210] font-semibold text-[11.5px] flex items-center justify-center gap-1.5 active:scale-95 transition-transform cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                <RefreshCw className={cn("size-3.5 shrink-0", isSyncing && "animate-spin")} />
                <span>{isSyncing ? "Scanning…" : "Scan Inbox"}</span>
              </button>
            )}

            <Link
              href="/settings#bank-sms"
              className="size-8 rounded-full bg-[#FAF7F2] dark:bg-[#262422] text-[#1B1917] dark:text-[#F4EFE6] flex items-center justify-center transition-colors shrink-0 cursor-pointer"
              title="Configure Bank SMS Rules in Settings"
            >
              <Sliders className="size-3.5" />
            </Link>
          </div>
        </div>
      </div>

      <SmsDateFilterModal
        isOpen={isDateFilterOpen}
        onClose={() => setIsDateFilterOpen(false)}
        categories={categories}
        transactions={transactions}
        onScanComplete={() => refreshSyncTimestamp()}
      />
    </>
  );
}
