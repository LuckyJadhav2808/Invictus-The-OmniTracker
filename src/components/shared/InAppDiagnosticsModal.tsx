"use client";

import { useState, useEffect } from "react";
import { ResponsiveFormContainer } from "@/components/shared/ResponsiveFormContainer";
import {
  diagnosticLogger,
  DiagnosticLogEntry,
} from "@/lib/runtime/diagnostic-logger";
import { safeModeWatchdog } from "@/lib/runtime/safe-mode-watchdog";
import {
  migrationEngine,
  CURRENT_TARGET_SCHEMA_VERSION,
} from "@/lib/offline/migration-engine";
import {
  getPendingOfflineMutations,
  clearAllOfflineMutations,
} from "@/lib/offline/indexeddb-store";
import { useFeatureFlags } from "@/lib/hooks/useFeatureFlags";
import {
  Activity,
  Database,
  Trash2,
  Download,
  ShieldCheck,
  Zap,
  Terminal,
} from "lucide-react";
import { strobiToast } from "@/lib/utils/toasts";
import { cn } from "@/lib/utils";

interface InAppDiagnosticsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function InAppDiagnosticsModal({
  open,
  onOpenChange,
}: InAppDiagnosticsModalProps) {
  const [entries, setEntries] = useState<DiagnosticLogEntry[]>([]);
  const [pendingCount, setPendingCount] = useState<number>(0);
  const [pingLatency, setPingLatency] = useState<number | null>(null);
  const { flags } = useFeatureFlags();
  const currentSchema = migrationEngine.getCurrentVersion();
  const safeStatus = safeModeWatchdog.getStatus();

  useEffect(() => {
    if (!open) return;

    const unsubscribe = diagnosticLogger.subscribe(setEntries);
    updatePending();
    measurePing();

    return () => {
      unsubscribe();
    };
  }, [open]);

  const updatePending = async () => {
    try {
      const items = await getPendingOfflineMutations();
      setPendingCount(items.length);
    } catch {
      setPendingCount(0);
    }
  };

  const measurePing = async () => {
    const start = performance.now();
    try {
      const res = await fetch("/api/version?checkPing=1", { cache: "no-store" });
      const elapsed = Math.round(performance.now() - start);
      if (res.ok) {
        setPingLatency(elapsed);
        diagnosticLogger.log("info", "NETWORK", `API ping latency: ${elapsed}ms`);
      } else {
        setPingLatency(-1);
      }
    } catch {
      setPingLatency(-1);
    }
  };

  const handleRunMigrations = async () => {
    try {
      const res = await migrationEngine.runMigrations();
      if (res.migrated) {
        strobiToast.today(`Schema upgraded to v${res.toVersion}`, {
          expression: "celebrate",
        });
      } else {
        strobiToast.today(res.logs[0] || "Schema already at latest version");
      }
    } catch {
      strobiToast.error("Migration execution failed");
    }
  };

  const handleClearMutations = async () => {
    try {
      await clearAllOfflineMutations();
      const prev = pendingCount;
      setPendingCount(0);
      diagnosticLogger.log(
        "warn",
        "OFFLINE_STORE",
        "Offline mutation queue cleared manually"
      );
      strobiToast.today(`Cleared ${prev} offline mutation${prev === 1 ? "" : "s"}`);
    } catch {
      strobiToast.error("Failed to clear offline mutations");
    }
  };

  const handleExportPackage = () => {
    try {
      const json = diagnosticLogger.exportDiagnosticPackage();
      const sizeKB = (json.length / 1024).toFixed(1);
      const blob = new Blob([json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `invictus_diagnostics_${Date.now()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      strobiToast.today(`Exported diagnostics (${sizeKB} KB)`);
    } catch {
      strobiToast.error("Failed to export diagnostic data");
    }
  };

  return (
    <ResponsiveFormContainer
      open={open}
      onOpenChange={onOpenChange}
      title="Diagnostics"
      description="Live telemetry, schema health, and local event log."
    >
      <div className="space-y-4 pt-1">
        {/* Metric Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="bg-[#FAF7F2] dark:bg-[#262422] p-3 rounded-[18px] text-center">
            <span className="text-[10px] font-mono uppercase text-[#57524C] dark:text-[#B3ACA2]">
              Ping
            </span>
            <div className="flex items-center justify-center gap-1 mt-1">
              <Zap className="size-3.5 text-[#D99B26]" />
              <span className="text-[16px] font-heading text-[#1B1917] dark:text-[#F4EFE6] tabular-nums">
                {pingLatency === null
                  ? "..."
                  : pingLatency === -1
                  ? "Offline"
                  : `${pingLatency}ms`}
              </span>
            </div>
          </div>

          <div className="bg-[#FAF7F2] dark:bg-[#262422] p-3 rounded-[18px] text-center">
            <span className="text-[10px] font-mono uppercase text-[#57524C] dark:text-[#B3ACA2]">
              Queue
            </span>
            <div className="flex items-center justify-center gap-1 mt-1">
              <Database className="size-3.5 text-[#2E86AB] dark:text-[#67C7E4]" />
              <span className="text-[16px] font-heading text-[#1B1917] dark:text-[#F4EFE6] tabular-nums">
                {pendingCount}
              </span>
            </div>
          </div>

          <div className="bg-[#FAF7F2] dark:bg-[#262422] p-3 rounded-[18px] text-center">
            <span className="text-[10px] font-mono uppercase text-[#57524C] dark:text-[#B3ACA2]">
              Schema
            </span>
            <div className="flex items-center justify-center gap-1 mt-1">
              <ShieldCheck className="size-3.5 text-[#2F855A] dark:text-[#8AD4A0]" />
              <span className="text-[16px] font-heading text-[#1B1917] dark:text-[#F4EFE6] tabular-nums">
                v{currentSchema}/{CURRENT_TARGET_SCHEMA_VERSION}
              </span>
            </div>
          </div>

          <div className="bg-[#FAF7F2] dark:bg-[#262422] p-3 rounded-[18px] text-center">
            <span className="text-[10px] font-mono uppercase text-[#57524C] dark:text-[#B3ACA2]">
              Watchdog
            </span>
            <div className="flex items-center justify-center gap-1 mt-1">
              <Activity className="size-3.5 text-[#1B1917] dark:text-[#F4EFE6]" />
              <span className="text-[13px] font-semibold text-[#1B1917] dark:text-[#F4EFE6]">
                {safeStatus.isSafeMode ? "Safe" : "Healthy"}
              </span>
            </div>
          </div>
        </div>

        {/* Feature Flags */}
        <div className="bg-[#FAF7F2] dark:bg-[#262422] rounded-[18px] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#57524C] dark:text-[#B3ACA2]">
              Runtime Feature Flags
            </span>
            <span className="text-[10px] font-mono font-semibold bg-white dark:bg-white/10 text-[#1B1917] dark:text-[#F4EFE6] px-2 py-0.5 rounded-full">
              {Object.keys(flags).length} active
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1.5 text-[11px]">
            {Object.entries(flags).map(([key, val]) => (
              <div
                key={key}
                className="flex items-center justify-between p-2 rounded-[12px] bg-white dark:bg-[#1B1A18]"
              >
                <span className="truncate pr-1.5 font-mono text-[#1B1917] dark:text-[#F4EFE6]">
                  {key}
                </span>
                <span
                  className={cn(
                    "text-[9.5px] font-mono font-semibold uppercase px-1.5 py-0.5 rounded-full shrink-0",
                    val === true
                      ? "bg-[var(--pastel-mint)]/35 text-[#2F855A] dark:text-[#8AD4A0]"
                      : val === false
                      ? "bg-[#EFECE6] dark:bg-white/10 text-[#57524C] dark:text-[#B3ACA2]"
                      : "bg-[var(--pastel-gold)]/35 text-[#B7791F] dark:text-[#E8BE65]"
                  )}
                >
                  {String(val)}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Self-Healing Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <button
            type="button"
            onClick={handleRunMigrations}
            className="h-10 rounded-full bg-[#FAF7F2] dark:bg-[#262422] text-[#1B1917] dark:text-[#F4EFE6] font-semibold text-[12px] flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition-transform"
          >
            <ShieldCheck className="size-3.5" />
            <span>Check Schema</span>
          </button>

          <button
            type="button"
            onClick={handleClearMutations}
            disabled={pendingCount === 0}
            className="h-10 rounded-full bg-[var(--pastel-coral)]/25 dark:bg-[var(--pastel-coral)]/15 text-[#9B2C2C] dark:text-[#F2A79A] font-semibold text-[12px] flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 active:scale-95 transition-transform"
          >
            <Trash2 className="size-3.5" />
            <span>Flush ({pendingCount})</span>
          </button>

          <button
            type="button"
            onClick={handleExportPackage}
            className="h-10 rounded-full bg-[#1B1917] dark:bg-[#F4EFE6] text-[#FAF7F2] dark:text-[#141210] font-semibold text-[12px] flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition-transform"
          >
            <Download className="size-3.5" />
            <span>Export JSON</span>
          </button>
        </div>

        {/* Event Stream */}
        <div className="bg-[#FAF7F2] dark:bg-[#262422] rounded-[18px] p-3.5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#57524C] dark:text-[#B3ACA2] flex items-center gap-1.5">
              <Terminal className="size-3.5" />
              <span>Event Stream (Last 40)</span>
            </span>
            <button
              type="button"
              onClick={() => diagnosticLogger.clear()}
              className="text-[11px] font-mono text-[#57524C] dark:text-[#B3ACA2] hover:text-[#1B1917] dark:hover:text-[#F4EFE6] underline cursor-pointer"
            >
              Clear
            </button>
          </div>

          <div className="max-h-52 overflow-y-auto space-y-1.5 pr-1 font-mono text-[11px]">
            {entries.length === 0 ? (
              <p className="text-[#57524C] dark:text-[#B3ACA2] py-4 text-center">
                No diagnostic events logged yet.
              </p>
            ) : (
              entries.map((entry) => (
                <div
                  key={entry.id}
                  className="p-2.5 rounded-[12px] bg-white dark:bg-[#1B1A18] space-y-0.5 leading-snug"
                >
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={cn(
                        "px-1.5 py-0.5 rounded-full text-[9px] font-semibold uppercase",
                        entry.level === "error"
                          ? "bg-[var(--pastel-coral)]/35 text-[#9B2C2C] dark:text-[#F2A79A]"
                          : entry.level === "warn"
                          ? "bg-[var(--pastel-gold)]/35 text-[#B7791F] dark:text-[#E8BE65]"
                          : entry.level === "system"
                          ? "bg-[var(--pastel-lavender)]/35 text-[#553C9A] dark:text-[#C5B4E3]"
                          : "bg-[var(--pastel-mint)]/35 text-[#2F855A] dark:text-[#8AD4A0]"
                      )}
                    >
                      {entry.tag}
                    </span>
                    <span className="text-[10px] text-[#57524C] dark:text-[#B3ACA2]">
                      {new Date(entry.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                  <p className="text-[#1B1917] dark:text-[#F4EFE6] break-all">
                    {entry.message}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </ResponsiveFormContainer>
  );
}
