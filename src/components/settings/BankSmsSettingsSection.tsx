"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/components/shared/AuthProvider";
import { useQueryClient } from "@tanstack/react-query";
import { soundFX } from "@/components/shared/SoundFX";
import { cn } from "@/lib/utils";
import {
  Smartphone,
  ShieldCheck,
  RefreshCw,
  Sparkles,
  Zap,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Trash2,
  Calendar,
  Bell,
} from "lucide-react";
import { toast } from "sonner";
import { App } from "@capacitor/app";
import {
  isNotificationListenerActive,
  requestNotificationListenerPermission,
} from "@/lib/sms/notification-listener-service";
import {
  isSmsSyncAvailable,
  syncRecentBankSms,
  getLastSmsSyncTimestamp,
  resetLastSmsSyncTimestamp,
  simulateIncomingPaymentSms,
  SmsBridge,
} from "@/lib/sms/sms-sync-service";
import { parseBankSms } from "@/lib/sms/sms-local-parser";
import { MerchantCategoryCache } from "@/lib/sms/merchant-cache";
import { ensureCategoryExists } from "@/lib/sms/category-provisioner";
import { useCategories, useTransactions, useBulkAddTransactions, useAddTransaction, useAddCategory } from "@/lib/queries/money";
import { detectCategoryFromNote } from "@/lib/utils/merchant-categorizer";
import { LearnedMerchantDictionaryModal } from "@/components/money/modals/LearnedMerchantDictionaryModal";
import { SmsDateFilterModal } from "@/components/money/modals/SmsDateFilterModal";

export function BankSmsSettingsSection() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { data: categories = [] } = useCategories();
  const { data: transactions = [] } = useTransactions();

  const [isNative, setIsNative] = useState(false);
  const [hasSmsPermission, setHasSmsPermission] = useState<boolean | null>(null);
  const [hasNotifListener, setHasNotifListener] = useState<boolean>(false);
  const [autoSyncEnabled, setAutoSyncEnabled] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isPurging, setIsPurging] = useState(false);
  const [showPurgeConfirm, setShowPurgeConfirm] = useState(false);
  const [isDictionaryOpen, setIsDictionaryOpen] = useState(false);
  const [isDateFilterOpen, setIsDateFilterOpen] = useState(false);
  const [lastSyncText, setLastSyncText] = useState<string | null>(null);

  // Live Test Sandbox State
  const [isSandboxOpen, setIsSandboxOpen] = useState(false);
  const [testSmsText, setTestSmsText] = useState(
    "A/c X3866 debited INR 60.00 Dt 01-10-26 12:03:31 to Ambika Chemist thru UPI:693771418779.Bal INR 157737.60 Not u?Fwd this SMS to 9264092640 to block UPI.-PNB"
  );
  const [testResult, setTestResult] = useState<any>(null);

  const bulkAddMutation = useBulkAddTransactions();
  const addTxMutation = useAddTransaction();
  const addCategoryMutation = useAddCategory();

  useEffect(() => {
    let mounted = true;
    if (typeof window !== "undefined") {
      const savedAuto = localStorage.getItem("invictus_sms_auto_fetch_enabled");
      if (savedAuto === "true") setAutoSyncEnabled(true);
    }

    isSmsSyncAvailable().then(async (avail) => {
      if (!mounted) return;
      setIsNative(avail);
      if (avail) {
        try {
          const perm = await SmsBridge.checkPermissions();
          if (mounted) setHasSmsPermission(perm.smsGranted);
        } catch {
          if (mounted) setHasSmsPermission(false);
        }
        try {
          const listening = await isNotificationListenerActive();
          if (mounted) setHasNotifListener(listening);
        } catch {
          if (mounted) setHasNotifListener(false);
        }
      }
    });

    let appHandle: { remove: () => Promise<void> } | null = null;
    App.addListener("appStateChange", async ({ isActive }) => {
      if (!isActive || !mounted) return;
      const listening = await isNotificationListenerActive().catch(() => false);
      if (mounted) setHasNotifListener(listening);
    }).then((h) => {
      appHandle = h;
    }).catch(() => {});

    refreshSyncTime();
    return () => {
      mounted = false;
      appHandle?.remove();
    };
  }, []);

  const handleToggleAutoSync = () => {
    soundFX.play("pop");
    const next = !autoSyncEnabled;
    setAutoSyncEnabled(next);
    if (typeof window !== "undefined") {
      localStorage.setItem("invictus_sms_auto_fetch_enabled", String(next));
      localStorage.setItem("invictus_sms_auto_sync", String(next));
    }
    toast.info(next ? "Automatic bank SMS fetching enabled" : "Automatic bank SMS fetching disabled");
  };

  const handleEnableNotifListener = async () => {
    soundFX.play("click");
    try {
      await requestNotificationListenerPermission();
      toast.info("Enable Notification Access for Invictus", {
        description: "Allows 24/7 background detection of GPay, PhonePe, Paytm, and Bank alerts.",
      });
    } catch (err: any) {
      toast.error(err?.message || "Could not open Notification Access settings");
    }
  };

  const handleRequestPermission = async () => {
    soundFX.play("click");
    try {
      const req = await SmsBridge.requestPermissions();
      if (req.smsGranted) {
        soundFX.play("celebrate");
        setHasSmsPermission(true);
        toast.success("SMS permission granted!", {
          description: "Invictus can now scan and parse bank transaction alerts.",
        });
      } else {
        soundFX.play("error");
        setHasSmsPermission(false);
        toast.error("SMS permission denied by Android.");
      }
    } catch (err: any) {
      soundFX.play("error");
      toast.error(err.message || "Failed to request SMS permission");
    }
  };

  const handleSyncRecent = async () => {
    if (!isNative) {
      toast.info("SMS scanning is only available in the native Android app.");
      return;
    }
    setIsSyncing(true);
    soundFX.play("click");
    try {
      const result = await syncRecentBankSms(categories, transactions, {
        addCategoryFn: addCategoryMutation.mutateAsync,
      });
      if (result.transactions.length > 0) {
        soundFX.play("celebrate");
        await bulkAddMutation.mutateAsync(result.transactions);
        toast.success(`⚡ Imported ${result.transactions.length} new bank transactions!`, {
          description: `Scanned ${result.scannedCount} SMS messages with 0 duplicates.`,
        });
      } else {
        toast.info("Ledger up to date", {
          description: `Scanned ${result.scannedCount} SMS. No new transactions found.`,
        });
      }
      refreshSyncTime();
    } catch (err: any) {
      soundFX.play("error");
      toast.error(err.message || "SMS sync failed");
    } finally {
      setIsSyncing(false);
    }
  };

  const refreshSyncTime = () => {
    const saved = getLastSmsSyncTimestamp();
    if (saved) {
      const d = new Date(saved);
      setLastSyncText(
        `${d.toLocaleDateString([], { month: "short", day: "numeric" })} at ${d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
      );
    } else {
      setLastSyncText(null);
    }
  };

  // Live test parser using Learned Cache first, then keyword fallback
  useEffect(() => {
    if (testSmsText.trim()) {
      const parsed = parseBankSms(testSmsText, "-PNB");
      if (parsed) {
        const hit = MerchantCategoryCache.get(parsed.merchant);
        if (hit) {
          setTestResult({
            ...parsed,
            categoryName: hit.categoryName,
            categoryId: hit.categoryId,
            source: "cache",
          });
        } else {
          const cat = detectCategoryFromNote(parsed.merchant, categories) || {
            categoryId: "cat-food",
            categoryName: "Food & Dining",
          };
          setTestResult({
            ...parsed,
            categoryName: cat.categoryName,
            categoryId: cat.categoryId,
            source: "keyword",
          });
        }
      } else {
        setTestResult(null);
      }
    } else {
      setTestResult(null);
    }
  }, [testSmsText, categories]);

  const handleForceFullScan = async () => {
    if (!isNative) {
      toast.info("SMS scanning is only available in the native Android app.");
      return;
    }
    setIsSyncing(true);
    soundFX.play("click");
    try {
      const result = await syncRecentBankSms(categories, transactions, {
        forceFullScan: true,
        addCategoryFn: addCategoryMutation.mutateAsync,
      });
      if (result.transactions.length > 0) {
        soundFX.play("celebrate");
        await bulkAddMutation.mutateAsync(result.transactions);
        toast.success(`⚡ 30-Day Re-Scan Complete! Imported ${result.transactions.length} transactions.`, {
          description: `Scanned ${result.scannedCount} SMS messages with 0 duplicates.`,
        });
      } else {
        toast.info("Ledger up to date", {
          description: `Scanned past 30 days (${result.scannedCount} SMS). All transactions already imported.`,
        });
      }
      refreshSyncTime();
    } catch (err: any) {
      soundFX.play("error");
      toast.error(err.message || "Full SMS re-scan failed");
    } finally {
      setIsSyncing(false);
    }
  };

  const handleResetTimestamp = () => {
    soundFX.play("pop");
    resetLastSmsSyncTimestamp();
    refreshSyncTime();
    toast.success("High-water mark reset. Next scan will inspect past 30 days.");
  };

  const handleSimulatePaymentAlert = async () => {
    soundFX.play("celebrate");
    const amt = testResult?.amount || 80;
    const merch = testResult?.merchant || "Chai Point";
    const bank = testResult?.bankName || "HDFC";
    await simulateIncomingPaymentSms({
      amount: amt,
      merchant: merch,
      bankName: bank,
      accountLast4: "4321",
    });
    toast.success(`⚡ Simulated ₹${amt} Payment Alert created!`, {
      description: "Switch to the Money tab to see your 1-Tap Registration card.",
    });
  };

  const handlePurgeSmsBatch = async () => {
    if (!user?.uid) {
      toast.error("User session not found");
      return;
    }
    const currentUserId = user.uid;
    setIsPurging(true);
    soundFX.play("trash");
    try {
      const res = await fetch("/api/money/sms-cleanup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: currentUserId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to purge SMS data");

      resetLastSmsSyncTimestamp();
      refreshSyncTime();

      await queryClient.invalidateQueries({ queryKey: ["transactions"] });
      await queryClient.invalidateQueries({ queryKey: ["categories"] });

      soundFX.play("celebrate");
      toast.success(
        `🧹 Cleaned up! Purged ${data.deletedTransactionsCount} SMS transactions and ${data.deletedCategoriesCount} categories.`,
        { description: "Manual expenses and core categories were preserved 100%." }
      );
      setShowPurgeConfirm(false);
    } catch (err: any) {
      soundFX.play("error");
      toast.error(err.message || "Failed to clean SMS transactions");
    } finally {
      setIsPurging(false);
    }
  };

  const handleImportTestParsed = async () => {
    if (!testResult) return;
    try {
      soundFX.play("coin");
      const resolved = await ensureCategoryExists(
        testResult.categoryName || testResult.categoryId,
        categories,
        addCategoryMutation.mutateAsync
      );

      if (resolved.wasCreated) {
        toast.info(`✨ Auto-created category "${resolved.category.name}"!`);
      }

      await addTxMutation.mutateAsync({
        amount: testResult.amount,
        type: "expense",
        categoryId: resolved.category.id,
        date: testResult.date,
        note: testResult.merchant,
        paymentMethod: testResult.paymentMethod,
        isRecurring: false,
        source: "bank_sms",
        dedupSignature: testResult.dedupSignature,
        sourceMetadata: {
          bankName: testResult.bankName,
          accountMasked: testResult.accountMasked,
          rawSender: testResult.bankName,
        },
      });

      MerchantCategoryCache.incrementMatch(testResult.merchant);
      toast.success(`Imported ₹${testResult.amount} spent at ${testResult.merchant}!`);
    } catch {
      soundFX.play("error");
      toast.error("Failed to import test transaction");
    }
  };

  return (
    <div id="bank-sms" className="space-y-3 pt-2">
      <span className="text-[10px] font-black text-[#161514]/70 dark:text-[#FAF8F5]/60 uppercase tracking-widest px-1 font-heading">
        BANK SMS & PARSER TELEMETRY
      </span>

      {/* Main Container Card */}
      <div className="bg-white dark:bg-[#161514] rounded-3xl p-5 border border-[#E8E5DF] dark:border-[#2A2724] shadow-xs space-y-4">
        {/* Header telemetry badge */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E8E5DF] dark:border-[#2A2724] pb-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-[var(--pastel-mint)] border border-[#161514] flex items-center justify-center text-[#161514] shadow-xs shrink-0">
              <Smartphone className="h-5 w-5 stroke-[2.5]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="font-black text-sm text-[#161514] dark:text-[#FAF8F5] uppercase font-heading">
                  Bank SMS Telemetry & Engine
                </h4>
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-black uppercase bg-emerald-100 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-400 border border-emerald-400/40">
                  <ShieldCheck className="size-3" />
                  <span>Air-Gapped</span>
                </span>
              </div>
              <p className="text-[11px] text-[#161514]/70 dark:text-[#FAF8F5]/60 font-bold">
                {isNative
                  ? `Native Android engine active • Last sync: ${lastSyncText || "Never"}`
                  : "On-device zero-knowledge parser • Android bridge inactive on web"}
              </p>
            </div>
          </div>

          {/* Quick Scan Primary Action */}
          <button
            type="button"
            disabled={isSyncing}
            onClick={handleSyncRecent}
            className={cn(
              "px-3.5 py-1.5 rounded-xl font-heading font-black text-xs uppercase shadow-xs transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 border border-[#161514] shrink-0",
              isSyncing
                ? "bg-neutral-200 dark:bg-neutral-800 text-neutral-400 cursor-not-allowed border-transparent"
                : "bg-[#161514] text-white hover:bg-stone-800 dark:bg-white dark:text-[#161514] dark:hover:bg-neutral-200 active:scale-95"
            )}
          >
            <RefreshCw className={cn("size-3.5", isSyncing && "animate-spin")} />
            <span>{isSyncing ? "Scanning…" : "Scan Inbox"}</span>
          </button>
        </div>

        {/* Android Native Permission Callout (if missing) */}
        {isNative && hasSmsPermission === false && (
          <div className="flex items-center justify-between bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-700/50 rounded-2xl p-3 shadow-xs">
            <div className="flex items-center gap-2.5 min-w-0 pr-2">
              <AlertTriangle className="size-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <p className="text-[11px] font-bold text-amber-900 dark:text-amber-200 truncate">
                SMS permission is required on Android to parse incoming bank alerts.
              </p>
            </div>
            <button
              type="button"
              onClick={handleRequestPermission}
              className="px-3 py-1 rounded-xl bg-amber-400 text-[#161514] font-black text-xs uppercase border border-[#161514] shadow-xs active:scale-95 transition-all shrink-0 cursor-pointer"
            >
              Grant Permission
            </button>
          </div>
        )}

        {/* Automatic Background Auto-Fetch Switch */}
        <div className="flex items-center justify-between bg-[#FAF8F5] dark:bg-[#1C1A18] border border-[#E8E5DF] dark:border-[#2A2724] rounded-2xl p-3.5 shadow-xs">
          <div className="flex items-center gap-3 min-w-0 pr-2">
            <div className="size-9 rounded-xl bg-emerald-100 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/40 flex items-center justify-center text-emerald-800 dark:text-emerald-400 shadow-xs shrink-0">
              <Zap className="size-4" />
            </div>
            <div className="min-w-0">
              <h5 className="font-black text-xs text-[#161514] dark:text-[#FAF8F5] uppercase font-heading truncate">
                Automatic Background Sync
              </h5>
            </div>
          </div>
          <button
            type="button"
            onClick={handleToggleAutoSync}
            className={cn(
              "px-3 py-1.5 rounded-xl border font-black text-xs uppercase shadow-xs transition-all cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5",
              autoSyncEnabled
                ? "bg-[var(--pastel-mint)] text-[#161514] border-[#161514]"
                : "bg-white dark:bg-[#252220] text-[#161514]/70 dark:text-[#FAF8F5]/60 border-[#E8E5DF] dark:border-[#2A2724]"
            )}
          >
            <span>Auto-Fetch:</span>
            <span className={cn("font-mono", autoSyncEnabled ? "font-black" : "opacity-60")}>
              {autoSyncEnabled ? "ON" : "OFF"}
            </span>
          </button>
        </div>

        {/* 24/7 Native NotificationListenerService (System-Bound for GPay / PhonePe / Bank Push) */}
        {isNative && (
          <div className="flex items-center justify-between bg-[#FAF8F5] dark:bg-[#1C1A18] border border-[#E8E5DF] dark:border-[#2A2724] rounded-2xl p-3.5 shadow-xs gap-2.5">
            <div className="flex items-center gap-3 min-w-0 pr-2">
              <div className="size-9 rounded-xl bg-amber-100 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/40 flex items-center justify-center text-amber-800 dark:text-amber-400 shrink-0">
                <Bell className="size-4" />
              </div>
              <div className="min-w-0">
                <h5 className="font-black text-xs text-[#161514] dark:text-[#FAF8F5] uppercase font-heading truncate">
                  24/7 Live Notification Listener
                </h5>
                <p className="text-xs text-muted-foreground truncate">
                  {hasNotifListener
                    ? "Active — catches Bank, GPay & PhonePe alerts even when closed"
                    : "Grant Notification Access for reliable background capture"}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleEnableNotifListener}
              className={cn(
                "px-3 py-1.5 rounded-full border font-black text-xs transition-all cursor-pointer whitespace-nowrap shrink-0",
                hasNotifListener
                  ? "bg-[#03D26F]/20 text-[#047857] dark:text-[#03D26F] border-[#03D26F]/40"
                  : "bg-[var(--pastel-mint)] text-[#161514] border-[#161514]"
              )}
            >
              {hasNotifListener ? "Active (24/7)" : "Enable Access"}
            </button>
          </div>
        )}

        {/* Feature 1: Learned Merchant Rules Modal Trigger */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between items-start bg-[#FAF8F5] dark:bg-[#1C1A18] border border-[#E8E5DF] dark:border-[#2A2724] rounded-2xl p-3.5 shadow-xs gap-2.5">
          <div className="flex items-center gap-3 min-w-0 pr-2">
            <div className="size-9 rounded-xl bg-purple-100 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800/40 flex items-center justify-center text-purple-700 dark:text-purple-400 shadow-xs shrink-0">
              <Sparkles className="size-4" />
            </div>
            <div className="min-w-0">
              <h5 className="font-black text-xs text-[#161514] dark:text-[#FAF8F5] uppercase font-heading truncate">
                Learned Merchant Dictionary
              </h5>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              soundFX.play("pop");
              setIsDictionaryOpen(true);
            }}
            className="w-full sm:w-auto px-3 py-1.5 rounded-xl border border-[#161514] dark:border-[#2A2724] bg-white dark:bg-[#252220] hover:bg-[var(--pastel-mint)] dark:hover:bg-[var(--pastel-mint)] text-[#161514] dark:text-[#FAF8F5] dark:hover:text-[#161514] font-black text-xs uppercase shadow-xs hover:-translate-y-0.5 active:translate-y-0 transition-all cursor-pointer whitespace-nowrap shrink-0 text-center"
          >
            Manage Rules
          </button>
        </div>

        {/* Feature 2: Targeted Date Range Scanner */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between items-start bg-[#FAF8F5] dark:bg-[#1C1A18] border border-[#E8E5DF] dark:border-[#2A2724] rounded-2xl p-3.5 shadow-xs gap-2.5">
          <div className="flex items-center gap-3 min-w-0 pr-2">
            <div className="size-9 rounded-xl bg-blue-100 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/40 flex items-center justify-center text-blue-800 dark:text-blue-400 shadow-xs shrink-0">
              <Calendar className="size-4" />
            </div>
            <div className="min-w-0">
              <h5 className="font-black text-xs text-[#161514] dark:text-[#FAF8F5] uppercase font-heading truncate">
                Targeted Date Range Scanner
              </h5>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              soundFX.play("pop");
              setIsDateFilterOpen(true);
            }}
            className="w-full sm:w-auto px-3 py-1.5 rounded-xl border border-[#E8E5DF] dark:border-[#2A2724] bg-white dark:bg-[#252220] hover:bg-neutral-50 dark:hover:bg-[#2e2a28] text-[#161514] dark:text-[#FAF8F5] font-black text-xs uppercase shadow-xs hover:-translate-y-0.5 active:translate-y-0 transition-all cursor-pointer whitespace-nowrap shrink-0 flex items-center justify-center gap-1.5"
          >
            <Calendar className="size-3.5" />
            <span>Filter Dates</span>
          </button>
        </div>

        {/* Feature 3: 30-Day Recovery & Rescan */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between items-start bg-[#FAF8F5] dark:bg-[#1C1A18] border border-[#E8E5DF] dark:border-[#2A2724] rounded-2xl p-3.5 shadow-xs gap-2.5">
          <div className="flex items-center gap-3 min-w-0 pr-2">
            <div className="size-9 rounded-xl bg-amber-100 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/40 flex items-center justify-center text-amber-800 dark:text-amber-400 shadow-xs shrink-0">
              <RotateCcw className="size-4" />
            </div>
            <div className="min-w-0">
              <h5 className="font-black text-xs text-[#161514] dark:text-[#FAF8F5] uppercase font-heading truncate">
                Full 30-Day SMS Re-Scan
              </h5>
            </div>
          </div>
          <div className="w-full sm:w-auto flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={isSyncing}
              onClick={handleForceFullScan}
              className={cn(
                "w-full sm:w-auto px-3 py-1.5 rounded-xl border border-[#161514] font-black text-xs uppercase shadow-xs hover:-translate-y-0.5 active:translate-y-0 transition-all cursor-pointer whitespace-nowrap flex items-center justify-center gap-1.5",
                isSyncing ? "bg-neutral-200 dark:bg-neutral-800 text-neutral-400 cursor-not-allowed border-transparent" : "bg-[var(--pastel-mint)] text-[#161514] hover:opacity-90"
              )}
            >
              <RefreshCw className={cn("size-3.5", isSyncing && "animate-spin")} />
              <span>{isSyncing ? "Scanning..." : "Re-Scan 30 Days"}</span>
            </button>
          </div>
        </div>

        {/* Feature 3: Purge SMS Scan Batch & Reset Ledger */}
        <div className="bg-rose-50/70 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/40 rounded-2xl p-3.5 shadow-xs space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 min-w-0 pr-2">
              <div className="size-9 rounded-xl bg-rose-100 dark:bg-rose-900/40 border border-rose-200 dark:border-rose-800/40 flex items-center justify-center text-rose-700 dark:text-rose-400 shadow-xs shrink-0">
                <Trash2 className="size-4" />
              </div>
              <div className="min-w-0">
                <h5 className="font-black text-xs text-rose-700 dark:text-rose-400 uppercase font-heading truncate">
                  Purge SMS Scan Batch
                </h5>
              </div>
            </div>
            {!showPurgeConfirm ? (
              <button
                type="button"
                onClick={() => {
                  soundFX.play("pop");
                  setShowPurgeConfirm(true);
                }}
                className="px-3 py-1.5 rounded-xl border border-rose-300 dark:border-rose-800/60 bg-white dark:bg-[#1C1A18] hover:bg-rose-100 dark:hover:bg-rose-900/30 text-rose-700 dark:text-rose-400 font-black text-xs uppercase shadow-xs hover:-translate-y-0.5 active:translate-y-0 transition-all cursor-pointer whitespace-nowrap shrink-0"
              >
                Reset Ledger
              </button>
            ) : (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={isPurging}
                  onClick={handlePurgeSmsBatch}
                  className="px-3 py-1.5 rounded-xl border border-[#161514] bg-rose-600 hover:bg-rose-700 text-white font-black text-xs uppercase shadow-xs hover:-translate-y-0.5 active:translate-y-0 transition-all cursor-pointer whitespace-nowrap"
                >
                  {isPurging ? "Purging..." : "Confirm Purge"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowPurgeConfirm(false)}
                  className="px-2.5 py-1.5 rounded-xl border border-[#E8E5DF] dark:border-[#2A2724] bg-white dark:bg-[#252220] text-[#161514] dark:text-[#FAF8F5] font-black text-xs uppercase hover:bg-neutral-100 dark:hover:bg-[#2e2a28] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Feature 4: Collapsible Interactive Parser Sandbox */}
        <div className="border border-[#E8E5DF] dark:border-[#2A2724] rounded-2xl overflow-hidden shadow-xs">
          <button
            type="button"
            onClick={() => {
              soundFX.play("pop");
              setIsSandboxOpen(!isSandboxOpen);
            }}
            className="w-full bg-[#FAF8F5] dark:bg-[#1C1A18] hover:bg-white dark:hover:bg-[#252220] p-3.5 flex items-center justify-between text-left transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <div className="size-7 rounded-lg bg-emerald-100 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800/40 flex items-center justify-center text-emerald-800 dark:text-emerald-400">
                <Zap className="size-3.5" />
              </div>
              <div>
                <h5 className="font-black text-xs text-[#161514] dark:text-[#FAF8F5] uppercase font-heading">
                  Bank SMS Parser Sandbox & Diagnostics
                </h5>
              </div>
            </div>
            {isSandboxOpen ? <ChevronUp className="size-4 text-[#161514] dark:text-[#FAF8F5]" /> : <ChevronDown className="size-4 text-[#161514] dark:text-[#FAF8F5]" />}
          </button>

          {isSandboxOpen && (
            <div className="bg-white dark:bg-[#161514] p-4 border-t border-[#E8E5DF] dark:border-[#2A2724] space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black text-[#161514]/70 dark:text-[#FAF8F5]/60 uppercase">Test SMS Input</span>
                <span className="text-[10px] text-[#161514]/50 dark:text-[#FAF8F5]/40 font-mono">100% On-Device execution</span>
              </div>
              <textarea
                rows={3}
                aria-label="Test bank SMS input"
                value={testSmsText}
                onChange={(e) => setTestSmsText(e.target.value)}
                className="w-full bg-[#FAF8F5] dark:bg-[#1C1A18] border border-[#E8E5DF] dark:border-[#2A2724] rounded-xl p-2.5 text-xs font-mono text-[#161514] dark:text-[#FAF8F5] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#161514] dark:focus-visible:ring-[var(--pastel-mint)] shadow-xs"
                placeholder="Paste bank SMS text here..."
              />

              {testResult ? (
                <div className="bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-500/40 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2.5 text-xs font-bold text-emerald-950 dark:text-emerald-200 shadow-xs">
                  <div>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <span>
                        Spent <strong>₹{testResult.amount}</strong> at <strong>{testResult.merchant}</strong> ({testResult.paymentMethod})
                      </span>
                    </div>
                    <div className="text-[10px] text-emerald-800 dark:text-emerald-300 font-medium flex items-center gap-1.5 mt-1 ml-6">
                      <span>Bank: {testResult.bankName}</span>
                      <span>•</span>
                      <span>Date: {testResult.date}</span>
                      <span>•</span>
                      <span>Category: {testResult.categoryName}</span>
                      {testResult.source === "cache" && (
                        <span className="px-1.5 py-0.2 rounded bg-[var(--pastel-mint)] text-[#161514] text-[9px] font-black uppercase border border-[#161514]">
                          Learned Dict
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleSimulatePaymentAlert}
                      className="px-3 py-1.5 rounded-xl bg-[var(--pastel-mint)] text-[#161514] hover:opacity-90 text-xs font-black uppercase transition-all shadow-xs hover:-translate-y-0.5 active:translate-y-0 cursor-pointer flex items-center gap-1.5 border border-[#161514]"
                    >
                      <Zap className="size-3.5 fill-[#161514]" />
                      <span>Simulate Alert</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleImportTestParsed}
                      className="px-3 py-1.5 rounded-xl bg-[#161514] dark:bg-white text-white dark:text-[#161514] hover:bg-[#2b2927] dark:hover:bg-neutral-100 text-xs font-black uppercase transition-all shadow-xs hover:-translate-y-0.5 active:translate-y-0 cursor-pointer"
                    >
                      + Add to Ledger
                    </button>
                  </div>
                </div>
              ) : (
                <div className="bg-amber-50 dark:bg-amber-950/20 border border-amber-400/40 rounded-xl p-3 text-xs font-medium text-amber-900 dark:text-amber-300 flex items-center gap-2 shadow-xs">
                  <AlertTriangle className="size-4 text-amber-600 dark:text-amber-400 shrink-0" />
                  <span>No debit amount detected or message dropped by safety air-gap.</span>
                </div>
              )}

              <div className="pt-1 flex items-center justify-end">
                <button
                  type="button"
                  onClick={handleResetTimestamp}
                  className="text-[10px] font-bold text-neutral-500 dark:text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200 underline cursor-pointer"
                >
                  Reset SMS Scan High-Water Mark Timestamp
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Rules Manager Modal */}
      <LearnedMerchantDictionaryModal
        open={isDictionaryOpen}
        onOpenChange={setIsDictionaryOpen}
        categories={categories}
      />

      {/* Date Filter Scanner Modal */}
      <SmsDateFilterModal
        isOpen={isDateFilterOpen}
        onClose={() => setIsDateFilterOpen(false)}
        categories={categories}
        transactions={transactions}
        onScanComplete={() => refreshSyncTime()}
      />
    </div>
  );
}
