/**
 * Invictus Native Android SMS Sync Service
 * Bridges Capacitor Telephony Plugin with Local Zero-Knowledge Regex Parser
 * and Constrained Categorizer.
 * 
 * Includes:
 * 1. Automatic On-Launch Background Scanner for Current Day's SMS (with 2hr midnight buffer & 15-min cooldown)
 * 2. Targeted Date Range Scanning (Today, Yesterday, Past 7 Days, This Month, Custom)
 * 3. Native Android Runtime Permission Checking & Trigger
 */

import { registerPlugin } from "@capacitor/core";
import type { MessageReaderPlugin } from "@solimanware/capacitor-sms-reader";
import { parseBankSms, ParsedSmsTransaction } from "./sms-local-parser";
import { categorizeMerchants } from "./constrained-categorizer";
import { type Category, type Transaction } from "@/types";

export interface PendingSmsTransaction {
  id: string;
  amount: number;
  type: "expense";
  merchant: string;
  date: string;
  bankName: string;
  accountLast4?: string;
  rawSender?: string;
  dedupSignature: string;
  timestamp: number;
}

export interface SmsBridgePluginInterface {
  checkPermissions(): Promise<{ smsGranted: boolean; notificationsGranted: boolean; allGranted: boolean }>;
  requestPermissions(): Promise<{ smsGranted: boolean; notificationsGranted: boolean; allGranted: boolean }>;
  openAppSettings(): Promise<void>;
  fetchInboxSms(options: { startTime: number; endTime?: number; limit?: number }): Promise<{
    messages: Array<{ id: string; address: string; body: string; date: number }>;
    count: number;
  }>;
  setSyncConfig(options: { userId: string; endpoint?: string }): Promise<{ success: boolean }>;
  getPendingTransactions(): Promise<{
    transactions: PendingSmsTransaction[];
    count: number;
  }>;
  removePendingTransaction(options: { dedupSignature?: string; id?: string }): Promise<{ success: boolean; removed: boolean }>;
  clearAllPendingTransactions(): Promise<{ success: boolean }>;
  savePendingTransaction(options: {
    amount: number;
    merchant: string;
    bankName?: string;
    date?: string;
    accountLast4?: string;
    rawSender?: string;
    dedupSignature?: string;
  }): Promise<{ success: boolean }>;
}

export const SmsBridge = registerPlugin<SmsBridgePluginInterface>("SmsBridge");
export const MessageReader = registerPlugin<MessageReaderPlugin>("MessageReader");

export const LAST_SMS_SYNC_KEY = "invictus_last_sms_sync_timestamp";
export const LAST_AUTO_SCAN_KEY = "invictus_last_auto_scan_timestamp";
export const AUTO_SCAN_COOLDOWN_MS = 15 * 60 * 1000; // 15-minute cooldown between background auto-scans

export function getLastSmsSyncTimestamp(): number | null {
  if (typeof window === "undefined") return null;
  const saved = localStorage.getItem(LAST_SMS_SYNC_KEY);
  if (!saved) return null;
  const num = parseInt(saved, 10);
  return isNaN(num) ? null : num;
}

export function resetLastSmsSyncTimestamp(): void {
  if (typeof window !== "undefined") {
    localStorage.removeItem(LAST_SMS_SYNC_KEY);
  }
}

export function getLastAutoScanTimestamp(): number | null {
  if (typeof window === "undefined") return null;
  const saved = localStorage.getItem(LAST_AUTO_SCAN_KEY);
  if (!saved) return null;
  const num = parseInt(saved, 10);
  return isNaN(num) ? null : num;
}

export function setLastAutoScanTimestamp(timestamp: number): void {
  if (typeof window !== "undefined") {
    localStorage.setItem(LAST_AUTO_SCAN_KEY, String(timestamp));
  }
}

export const PENDING_SMS_LOCAL_KEY = "invictus_pending_sms_transactions";

export async function getPendingSmsTransactions(): Promise<PendingSmsTransaction[]> {
  if (typeof window === "undefined") return [];
  const isNative = await isSmsSyncAvailable();
  if (isNative) {
    try {
      const res = await SmsBridge.getPendingTransactions();
      if (res && Array.isArray(res.transactions) && res.transactions.length > 0) {
        return res.transactions;
      }
    } catch (err) {
      console.warn("[getPendingSmsTransactions] Bridge failed, checking local:", err);
    }
  }
  // Web / LocalStorage fallback
  try {
    const raw = localStorage.getItem(PENDING_SMS_LOCAL_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export async function removePendingSmsTransaction(dedupSignature?: string, id?: string): Promise<boolean> {
  if (typeof window === "undefined") return false;
  const isNative = await isSmsSyncAvailable();
  if (isNative) {
    try {
      await SmsBridge.removePendingTransaction({ dedupSignature, id });
    } catch (err) {
      console.warn("[removePendingSmsTransaction] Bridge error:", err);
    }
  }
  try {
    const raw = localStorage.getItem(PENDING_SMS_LOCAL_KEY);
    if (!raw) return true;
    const list: PendingSmsTransaction[] = JSON.parse(raw);
    const filtered = list.filter((item) => {
      if (dedupSignature && item.dedupSignature === dedupSignature) return false;
      if (id && item.id === id) return false;
      return true;
    });
    localStorage.setItem(PENDING_SMS_LOCAL_KEY, JSON.stringify(filtered));
    return true;
  } catch {
    return false;
  }
}

export async function clearAllPendingSmsTransactions(): Promise<boolean> {
  if (typeof window === "undefined") return false;
  const isNative = await isSmsSyncAvailable();
  if (isNative) {
    try {
      await SmsBridge.clearAllPendingTransactions();
    } catch (err) {
      console.warn("[clearAllPendingSmsTransactions] Bridge error:", err);
    }
  }
  try {
    localStorage.removeItem(PENDING_SMS_LOCAL_KEY);
    return true;
  } catch {
    return false;
  }
}

export async function simulateIncomingPaymentSms(data: {
  amount: number;
  merchant: string;
  bankName?: string;
  accountLast4?: string;
}): Promise<PendingSmsTransaction> {
  const isNative = await isSmsSyncAvailable();
  const today = new Date().toISOString().split("T")[0];
  const dedupSig = `sms_dedup_sim_${Date.now()}_${today.replace(/-/g, "")}`;
  const item: PendingSmsTransaction = {
    id: `pending_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    amount: data.amount,
    type: "expense",
    merchant: data.merchant,
    date: today,
    bankName: data.bankName || "HDFC",
    accountLast4: data.accountLast4 || "4321",
    rawSender: "SIMULATED",
    dedupSignature: dedupSig,
    timestamp: Date.now(),
  };

  if (isNative) {
    try {
      await SmsBridge.savePendingTransaction(item);
    } catch (err) {
      console.warn("[simulateIncomingPaymentSms] Bridge error:", err);
    }
  }

  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem(PENDING_SMS_LOCAL_KEY);
      const list: PendingSmsTransaction[] = raw ? JSON.parse(raw) : [];
      list.unshift(item);
      localStorage.setItem(PENDING_SMS_LOCAL_KEY, JSON.stringify(list.slice(0, 20)));
    } catch (err) {
      console.warn("[simulateIncomingPaymentSms] LocalStorage error:", err);
    }
  }

  return item;
}

export async function syncUserConfig(userId: string): Promise<void> {
  if (!userId || typeof window === "undefined") return;
  const isNative = await isSmsSyncAvailable();
  if (isNative) {
    try {
      await SmsBridge.setSyncConfig({
        userId,
        endpoint: "https://invictus-the-omni-tracker.vercel.app/api/money/sms-webhook",
      });
    } catch (err) {
      console.warn("[syncUserConfig] Failed to sync userId to Android SharedPreferences:", err);
    }
  }
}

export async function isSmsSyncAvailable(): Promise<boolean> {
  if (typeof window === "undefined") return false;
  try {
    const { Capacitor } = await import("@capacitor/core");
    return Capacitor.isNativePlatform() && Capacitor.getPlatform() === "android";
  } catch {
    return false;
  }
}

export interface SyncSmsResult {
  scannedCount: number;
  parsedCount: number;
  savedCount: number;
  transactions: Array<{
    amount: number;
    merchant: string;
    categoryId: string;
    paymentMethod: string;
    date: string;
    dedupSignature: string;
    type: "expense";
    note: string;
    source: "bank_sms";
    sourceMetadata: {
      bankName: string;
      accountMasked?: string;
      rawSender: string;
    };
  }>;
}

export interface SyncBankSmsOptions {
  forceFullScan?: boolean;
  startTime?: number;
  endTime?: number;
  provider?: "gemini" | "openai" | "none";
  requestPermissionIfNeeded?: boolean;
  addCategoryFn?: (
    cat: Omit<Category, "id" | "archived" | "createdAt"> & { id?: string }
  ) => Promise<Category>;
}

export type SmsDatePreset = "today" | "today_and_yesterday" | "yesterday" | "past_7_days" | "this_month" | "custom";

export function getPresetDateRange(preset: SmsDatePreset): { startTime: number; endTime: number; label: string } {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const safeFutureBuffer = 12 * 60 * 60 * 1000; // 12-hr forward buffer protects against carrier clock drift
  const endOfToday = now.getTime() + safeFutureBuffer;

  switch (preset) {
    case "today_and_yesterday": {
      const startOfYesterday = startOfToday - 24 * 60 * 60 * 1000;
      return {
        startTime: startOfYesterday,
        endTime: endOfToday,
        label: "Today & Yesterday (Full 48 hrs)",
      };
    }
    case "today": {
      // 2hr buffer back to 10:00 PM yesterday for midnight transactions
      return {
        startTime: Math.max(0, startOfToday - 2 * 60 * 60 * 1000),
        endTime: endOfToday,
        label: "Today (with late-night buffer)",
      };
    }
    case "yesterday": {
      const startOfYesterday = startOfToday - 24 * 60 * 60 * 1000;
      const endOfYesterday = startOfToday - 1; // 23:59:59.999
      return {
        startTime: startOfYesterday,
        endTime: endOfYesterday,
        label: "Yesterday (Full 24 hrs)",
      };
    }
    case "past_7_days": {
      return {
        startTime: Date.now() - 7 * 24 * 60 * 60 * 1000,
        endTime: endOfToday,
        label: "Past 7 Days",
      };
    }
    case "this_month": {
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
      return {
        startTime: startOfMonth,
        endTime: endOfToday,
        label: "This Month (1st to Now)",
      };
    }
    case "custom":
    default: {
      return {
        startTime: startOfToday,
        endTime: endOfToday,
        label: "Custom Range",
      };
    }
  }
}

/**
 * Resolves exact [startTime, endTime] bounds for an SMS sync.
 * Defaults to the 1st of the current calendar month (00:00:00) through now unless
 * explicit bounds or a 30-day forceFullScan are requested.
 */
export function resolveSmsSyncBounds(
  options?: Pick<SyncBankSmsOptions, "startTime" | "endTime" | "forceFullScan">,
  nowMs: number = Date.now()
): { startTime: number; endTime: number } {
  const endTime = options?.endTime ?? nowMs;
  if (options?.startTime !== undefined) {
    return { startTime: options.startTime, endTime };
  }
  if (options?.forceFullScan) {
    return { startTime: nowMs - 30 * 24 * 60 * 60 * 1000, endTime };
  }
  return { startTime: getPresetDateRange("this_month").startTime, endTime };
}

/**
 * Enforces exact [startTime, endTime] bounds after ContentProvider queries so a 24h
 * query buffer never leaks prior-month (e.g. Nov 30) SMS into this month's ledger.
 */
export function filterSmsMessagesByBounds<T extends { date: number }>(
  messages: T[],
  startTime: number,
  endTime: number
): T[] {
  return messages.filter((m) => (startTime <= 0 || m.date >= startTime) && m.date <= endTime);
}

/**
 * Scans bank SMS from the Android device inbox, parses them locally with regex,
 * classifies categories, and returns new deduplicated transaction records.
 */
export async function syncRecentBankSms(
  categories: Category[],
  existingTransactions: Transaction[] = [],
  options?: SyncBankSmsOptions
): Promise<SyncSmsResult> {
  const isNative = await isSmsSyncAvailable();
  if (!isNative) {
    return { scannedCount: 0, parsedCount: 0, savedCount: 0, transactions: [] };
  }

  // 1. Check & Request Permissions
  const perm = await SmsBridge.checkPermissions();
  if (!perm.smsGranted) {
    if (options?.requestPermissionIfNeeded === false) {
      return { scannedCount: 0, parsedCount: 0, savedCount: 0, transactions: [] };
    }
    const req = await SmsBridge.requestPermissions();
    if (!req.smsGranted) {
      throw new Error("SMS permission is required to automatically parse bank transaction SMS.");
    }
  }

  // 2. Determine Query Time Bounds
  // Default (manual "Scan Inbox" or app open) is strictly current calendar month (1st to Now)
  // unless an explicit startTime or 30-day forceFullScan is requested.
  const { startTime, endTime } = resolveSmsSyncBounds(options);

  // 3. Fetch from Content Provider (Dual-Reader: @solimanware/capacitor-sms-reader + SmsBridge fallback)
  const bufferedMinDate = startTime > 0 ? Math.max(0, startTime - 24 * 60 * 60 * 1000) : 0;
  const bufferedMaxDate = endTime + 24 * 60 * 60 * 1000;

  const [readerRes, bridgeRes] = await Promise.allSettled([
    MessageReader.getMessages({
      minDate: bufferedMinDate,
      maxDate: bufferedMaxDate,
      limit: 500,
    }),
    SmsBridge.fetchInboxSms({
      startTime,
      endTime,
      limit: 500,
    }),
  ]);

  const mergedMap = new Map<string, { id: string; address: string; body: string; date: number }>();

  if (readerRes.status === "fulfilled" && Array.isArray(readerRes.value?.messages)) {
    for (const m of readerRes.value.messages) {
      if (!m?.body || !m?.sender) continue;
      const key = m.id ? `id:${m.id}` : `${m.sender}|${m.date}|${m.body.slice(0, 40)}`;
      mergedMap.set(key, {
        id: String(m.id || key),
        address: m.sender,
        body: m.body,
        date: Number(m.date || 0),
      });
    }
  }

  if (bridgeRes.status === "fulfilled" && Array.isArray(bridgeRes.value?.messages)) {
    for (const m of bridgeRes.value.messages) {
      if (!m?.body || !m?.address) continue;
      const key = m.id ? `id:${m.id}` : `${m.address}|${m.date}|${m.body.slice(0, 40)}`;
      if (!mergedMap.has(key)) {
        mergedMap.set(key, m);
      }
    }
  }

  const rawMessages = filterSmsMessagesByBounds(Array.from(mergedMap.values()), startTime, endTime);
  if (rawMessages.length === 0) {
    if (!options?.startTime) {
      localStorage.setItem(LAST_SMS_SYNC_KEY, String(Date.now()));
    }
    return { scannedCount: 0, parsedCount: 0, savedCount: 0, transactions: [] };
  }

  // Existing signatures index
  const existingSignatures = new Set<string>();
  existingTransactions.forEach((tx) => {
    if (tx.dedupSignature) existingSignatures.add(tx.dedupSignature);
  });

  // 4. Parse Messages Locally with Zero-Knowledge Regex
  const parsedList: ParsedSmsTransaction[] = [];
  const seenSignatures = new Set<string>();

  for (const msg of rawMessages) {
    const parsed = parseBankSms(msg.body, msg.address, msg.date);
    if (!parsed) continue; // Dropped OTP, credit, or non-bank SMS

    // Avoid duplicate parsing in the same batch or with existing DB records
    if (seenSignatures.has(parsed.dedupSignature) || existingSignatures.has(parsed.dedupSignature)) {
      continue;
    }

    seenSignatures.add(parsed.dedupSignature);
    parsedList.push(parsed);
  }

  if (parsedList.length === 0) {
    if (!options?.startTime) {
      localStorage.setItem(LAST_SMS_SYNC_KEY, String(Date.now()));
    }
    return { scannedCount: rawMessages.length, parsedCount: 0, savedCount: 0, transactions: [] };
  }

  // 5. Categorize Merchants
  const uniqueMerchants = Array.from(new Set(parsedList.map((p) => p.merchant)));
  const categorizations = await categorizeMerchants(uniqueMerchants, categories, {
    provider: options?.provider || "none",
    addCategoryFn: options?.addCategoryFn,
  });

  // 6. Build Final Transaction List
  const transactionsToSave = parsedList.map((p) => {
    const cat = categorizations[p.merchant];
    const categoryId = cat?.categoryId || "cat-food";
    return {
      amount: p.amount,
      type: "expense" as const,
      merchant: p.merchant,
      note: p.merchant,
      categoryId,
      paymentMethod: p.paymentMethod,
      date: p.date,
      source: "bank_sms" as const,
      dedupSignature: p.dedupSignature,
      sourceMetadata: {
        bankName: p.bankName,
        accountMasked: p.accountMasked || "",
        rawSender: p.bankName,
      },
    };
  });

  // Update high-water mark only if doing normal forward sync
  if (!options?.startTime) {
    localStorage.setItem(LAST_SMS_SYNC_KEY, String(Date.now()));
  }

  return {
    scannedCount: rawMessages.length,
    parsedCount: parsedList.length,
    savedCount: transactionsToSave.length,
    transactions: transactionsToSave,
  };
}

/**
 * Autonomous On-Launch Background Scanner:
 * Checks for current day's SMS (with 2-hour late night buffer)
 * Protected by 15-minute cooldown guardrail to prevent battery and CPU thrashing.
 * Never throws errors or pops intrusive permission prompts.
 */
export async function autoScanTodayBankSms(
  categories: Category[],
  existingTransactions: Transaction[] = [],
  options?: {
    forceCooldownBypass?: boolean;
    rangePreset?: "today_and_yesterday" | "this_month";
    addCategoryFn?: (
      cat: Omit<Category, "id" | "archived" | "createdAt"> & { id?: string }
    ) => Promise<Category>;
  }
): Promise<SyncSmsResult | null> {
  const isNative = await isSmsSyncAvailable();
  if (!isNative) return null;

  try {
    const perm = await SmsBridge.checkPermissions();
    if (!perm.smsGranted) {
      // Permission not granted yet: do not harass on background launch
      return null;
    }

    // Cooldown check
    const lastScan = getLastAutoScanTimestamp();
    const now = Date.now();
    if (!options?.forceCooldownBypass && lastScan && now - lastScan < AUTO_SCAN_COOLDOWN_MS) {
      return null;
    }

    const range = getPresetDateRange(options?.rangePreset || "this_month");

    const result = await syncRecentBankSms(categories, existingTransactions, {
      startTime: range.startTime,
      endTime: range.endTime,
      requestPermissionIfNeeded: false,
      addCategoryFn: options?.addCategoryFn,
    });

    setLastAutoScanTimestamp(now);
    return result;
  } catch (err) {
    console.warn("[AutoScanTodayBankSms]: Silent background scan failed gracefully:", err);
    return null;
  }
}
