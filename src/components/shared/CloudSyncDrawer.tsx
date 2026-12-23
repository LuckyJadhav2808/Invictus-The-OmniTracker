"use client";

import { useState } from "react";
import { ResponsiveFormContainer } from "@/components/shared/ResponsiveFormContainer";
import { useOfflineSync } from "@/lib/offline/sync-manager";
import {
  Cloud,
  CloudOff,
  RefreshCw,
  CheckCircle2,
  Zap,
  Clock,
  Database,
  HardDrive,
  Layers,
  ShieldCheck,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { cn } from "@/lib/utils";

interface CloudSyncDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CloudSyncDrawer({ open, onOpenChange }: CloudSyncDrawerProps) {
  const {
    isOnline,
    isSyncing,
    pendingCount,
    lastSyncTime,
    dbLatencyMs,
    serverStatus,
    queueJobs,
    syncNow,
    pingHealth,
  } = useOfflineSync();

  const [pinging, setPinging] = useState(false);

  const handleManualSync = async () => {
    await syncNow();
  };

  const handlePingHealth = async () => {
    setPinging(true);
    try {
      await pingHealth();
    } finally {
      setPinging(false);
    }
  };

  const formattedLastSync = lastSyncTime
    ? (() => {
        try {
          return formatDistanceToNow(new Date(lastSyncTime), { addSuffix: true });
        } catch {
          return "Recently";
        }
      })()
    : "Not yet synced this session";

  const isHealthy = isOnline && serverStatus === "connected";

  return (
    <ResponsiveFormContainer
      open={open}
      onOpenChange={onOpenChange}
      title="Cloud Sync"
      description="Live status of your local vault and cloud backup."
    >
      <div className="space-y-4 pt-1">
        {/* Status Hero Card */}
        <div
          className={cn(
            "rounded-[22px] p-4 flex items-center justify-between gap-3 transition-colors",
            isHealthy
              ? "bg-[var(--pastel-mint)]/25 dark:bg-[var(--pastel-mint)]/12"
              : isOnline
              ? "bg-[var(--pastel-gold)]/25 dark:bg-[var(--pastel-gold)]/12"
              : "bg-[var(--pastel-coral)]/25 dark:bg-[var(--pastel-coral)]/12"
          )}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={cn(
                "size-11 rounded-[16px] flex items-center justify-center shrink-0 text-[#141210]",
                isHealthy
                  ? "bg-[var(--pastel-mint)]"
                  : isOnline
                  ? "bg-[var(--pastel-gold)]"
                  : "bg-[var(--pastel-coral)]"
              )}
            >
              {isOnline ? (
                <Cloud className="size-5 stroke-[2.2]" />
              ) : (
                <CloudOff className="size-5 stroke-[2.2]" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-semibold text-[15px] text-[#1B1917] dark:text-[#F4EFE6]">
                  {isHealthy
                    ? "Cloud Connected"
                    : isOnline
                    ? "Server Degraded"
                    : "Offline Local Mode"}
                </h3>
                <span className="text-[10px] font-mono font-semibold uppercase px-2 py-0.5 rounded-full bg-white/80 dark:bg-white/10 text-[#1B1917] dark:text-[#F4EFE6]">
                  {isHealthy ? "Live" : isOnline ? "Degraded" : "Offline"}
                </span>
              </div>
              <p className="text-[12px] text-[#57524C] dark:text-[#B3ACA2] pt-0.5 flex items-center gap-1">
                <Zap className="size-3 text-[#B7791F] dark:text-[#E8BE65] shrink-0" />
                <span className="truncate">
                  {isOnline && dbLatencyMs !== null
                    ? `${dbLatencyMs} ms latency`
                    : isOnline
                    ? "Measuring ping..."
                    : "Running from local IndexedDB"}
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handlePingHealth}
            disabled={pinging || !isOnline}
            title="Measure ping latency to MongoDB Atlas"
            className="h-9 px-3 rounded-full bg-white dark:bg-[#262422] text-[#1B1917] dark:text-[#F4EFE6] text-[12px] font-semibold flex items-center gap-1.5 cursor-pointer active:scale-95 transition-transform disabled:opacity-50 shrink-0"
          >
            <Zap className={cn("size-3.5", pinging && "animate-spin text-[#B7791F]")} />
            <span>{pinging ? "Pinging…" : "Ping"}</span>
          </button>
        </div>

        {/* Offline-First Note */}
        <div className="bg-[#FAF7F2] dark:bg-[#262422] rounded-[18px] p-3.5 flex items-start gap-2.5">
          <ShieldCheck className="size-4 text-[#2F855A] dark:text-[#8AD4A0] shrink-0 mt-0.5" />
          <p className="text-[12px] text-[#57524C] dark:text-[#B3ACA2] leading-relaxed">
            <strong className="font-semibold text-[#1B1917] dark:text-[#F4EFE6]">
              Offline-first guarantee:
            </strong>{" "}
            Every edit saves locally first and mirrors silently when you&apos;re online.
          </p>
        </div>

        {/* Telemetry Metrics Grid */}
        <div className="grid grid-cols-2 gap-2.5 text-left">
          <div className="bg-[#FAF7F2] dark:bg-[#262422] p-3.5 rounded-[18px]">
            <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase text-[#57524C] dark:text-[#B3ACA2]">
              <Layers className="size-3.5" />
              <span>Pending</span>
            </div>
            <div className="text-[22px] font-heading text-[#1B1917] dark:text-[#F4EFE6] mt-1 tabular-nums leading-none">
              {pendingCount}{" "}
              <span className="text-[12px] font-sans font-medium text-[#57524C] dark:text-[#B3ACA2]">
                {pendingCount === 1 ? "action" : "actions"}
              </span>
            </div>
          </div>

          <div className="bg-[#FAF7F2] dark:bg-[#262422] p-3.5 rounded-[18px]">
            <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase text-[#57524C] dark:text-[#B3ACA2]">
              <Clock className="size-3.5" />
              <span>Last Sync</span>
            </div>
            <div className="text-[13px] font-semibold text-[#1B1917] dark:text-[#F4EFE6] mt-1.5 truncate">
              {formattedLastSync}
            </div>
          </div>

          <div className="bg-[#FAF7F2] dark:bg-[#262422] p-3.5 rounded-[18px]">
            <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase text-[#57524C] dark:text-[#B3ACA2]">
              <Database className="size-3.5" />
              <span>Cloud Engine</span>
            </div>
            <div className="text-[13px] font-semibold text-[#1B1917] dark:text-[#F4EFE6] mt-1">
              MongoDB Atlas
            </div>
          </div>

          <div className="bg-[#FAF7F2] dark:bg-[#262422] p-3.5 rounded-[18px]">
            <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase text-[#57524C] dark:text-[#B3ACA2]">
              <HardDrive className="size-3.5" />
              <span>Local Vault</span>
            </div>
            <div className="text-[13px] font-semibold text-[#1B1917] dark:text-[#F4EFE6] mt-1">
              IndexedDB Secure
            </div>
          </div>
        </div>

        {/* Pending Queue List */}
        <div className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <h4 className="text-[11px] font-mono font-medium uppercase tracking-wider text-[#57524C] dark:text-[#B3ACA2]">
              Sync Queue
            </h4>
            <span className="text-[11px] font-mono text-[#57524C] dark:text-[#B3ACA2]">
              {pendingCount > 0 ? `${pendingCount} waiting` : "All clear"}
            </span>
          </div>

          {queueJobs && queueJobs.length > 0 ? (
            <div className="bg-[#FAF7F2] dark:bg-[#262422] rounded-[18px] p-2.5 space-y-1.5 max-h-40 overflow-y-auto">
              {queueJobs.map((job) => (
                <div
                  key={job.id}
                  className="flex items-center justify-between text-xs p-2.5 rounded-[14px] bg-white dark:bg-[#1B1A18]"
                >
                  <div className="min-w-0 pr-2">
                    <p className="font-semibold text-[#1B1917] dark:text-[#F4EFE6] truncate">
                      {job.label || job.endpoint}
                    </p>
                    <p className="text-[10.5px] text-[#57524C] dark:text-[#B3ACA2] font-mono uppercase">
                      {job.method} · {job.type || "record"}
                    </p>
                  </div>
                  <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-[var(--pastel-gold)]/35 text-[#1B1917] dark:text-[#F4EFE6] shrink-0">
                    Queued
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-[#FAF7F2] dark:bg-[#262422] rounded-[18px] p-4 flex items-center gap-3">
              <div className="size-9 rounded-full bg-[var(--pastel-mint)] flex items-center justify-center text-[#141210] shrink-0">
                <CheckCircle2 className="size-4.5 stroke-[2.4]" />
              </div>
              <div className="text-[13px]">
                <p className="font-semibold text-[#1B1917] dark:text-[#F4EFE6]">
                  Everything is in sync
                </p>
                <p className="text-[12px] text-[#57524C] dark:text-[#B3ACA2]">
                  No pending changes waiting in queue.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Primary Action */}
        <button
          type="button"
          onClick={handleManualSync}
          disabled={isSyncing || !isOnline}
          className="w-full h-12 rounded-full bg-[#1B1917] dark:bg-[#F4EFE6] text-[#FAF7F2] dark:text-[#141210] font-semibold text-[14px] active:scale-[0.98] transition-transform flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={cn("size-4", isSyncing && "animate-spin")} />
          <span>{isSyncing ? "Syncing Queue..." : "Sync Cloud Ledger Now"}</span>
        </button>
      </div>
    </ResponsiveFormContainer>
  );
}
