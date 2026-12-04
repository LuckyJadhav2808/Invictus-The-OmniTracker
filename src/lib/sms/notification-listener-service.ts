import { Capacitor, registerPlugin } from "@capacitor/core";
import type {
  NotificationsListenerPlugin,
  AndroidNotification,
} from "@posx/capacitor-notifications-listener";
import { parseBankSms, type ParsedSmsTransaction } from "./sms-local-parser";

export const NotificationsListener = registerPlugin<NotificationsListenerPlugin>(
  "NotificationsListener"
);

const SmsBridgeSettingsFallback = registerPlugin<{
  openNotificationListenerSettings: () => Promise<void>;
  isNotificationListenerGranted: () => Promise<{ granted: boolean }>;
}>("SmsBridge");

const handledNotificationSignatures = new Set<string>();

/**
 * Checks whether Android Notification Listener service is currently active.
 */
export async function isNotificationListenerActive(): Promise<boolean> {
  if (typeof window === "undefined") return false;
  if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== "android") return false;
  try {
    const res = await NotificationsListener.isListening();
    return Boolean(res?.value);
  } catch {
    try {
      const fb = await SmsBridgeSettingsFallback.isNotificationListenerGranted();
      return Boolean(fb?.granted);
    } catch {
      return false;
    }
  }
}

/**
 * Opens Android's Notification Access settings screen so the user can grant listener permission.
 */
export async function requestNotificationListenerPermission(): Promise<void> {
  if (typeof window === "undefined") return;
  if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== "android") return;
  try {
    await NotificationsListener.requestPermission();
  } catch {
    await SmsBridgeSettingsFallback.openNotificationListenerSettings();
  }
}

/**
 * Parses an incoming Android notification into a bank/UPI transaction if applicable.
 */
export function parseNotificationToTransaction(
  info: AndroidNotification
): ParsedSmsTransaction | null {
  if (!info || info.package === "com.invictus.omnitracker") return null;

  const parts = [
    info.title || "",
    info.text || "",
    ...(Array.isArray(info.textlines) ? info.textlines : []),
  ]
    .map((s) => s.trim())
    .filter(Boolean);

  if (parts.length === 0) return null;
  const combinedText = parts.join(" ");
  const sender = info.apptitle || info.package || "Notification";
  const timestamp = info.time || Date.now();

  return parseBankSms(combinedText, sender, timestamp);
}

/**
 * Starts native notification caching (`cacheNotifications: true`), replays any
 * notifications cached while the WebView was killed (`restoreCachedNotifications()`),
 * and forwards parsed bank/UPI transactions to `onTransactionDetected`.
 */
export async function initNotificationTransactionListener(
  onTransactionDetected: (parsed: ParsedSmsTransaction) => void | Promise<void>
): Promise<() => Promise<void>> {
  if (typeof window === "undefined") return async () => {};
  if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== "android") {
    return async () => {};
  }

  let listenerHandle: { remove: () => Promise<void> } | null = null;

  try {
    const { value: isActive } = await NotificationsListener.isListening();
    if (!isActive) {
      return async () => {};
    }

    listenerHandle = await NotificationsListener.addListener(
      "notificationReceivedEvent",
      async (info: AndroidNotification) => {
        const parsed = parseNotificationToTransaction(info);
        if (!parsed) return;
        if (handledNotificationSignatures.has(parsed.dedupSignature)) return;
        handledNotificationSignatures.add(parsed.dedupSignature);
        await onTransactionDetected(parsed);
      }
    );

    await NotificationsListener.startListening({
      cacheNotifications: true,
      packagesWhitelist: null,
    });

    await NotificationsListener.restoreCachedNotifications();
  } catch (err) {
    console.warn("[NotificationListener]: Initialization skipped:", err);
  }

  return async () => {
    try {
      await listenerHandle?.remove();
    } catch {}
  };
}

/**
 * Replays any notifications cached natively while the app was backgrounded or killed.
 */
export async function replayCachedNotifications(): Promise<void> {
  if (typeof window === "undefined") return;
  if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== "android") return;
  try {
    const { value: isActive } = await NotificationsListener.isListening();
    if (isActive) {
      await NotificationsListener.restoreCachedNotifications();
    }
  } catch {}
}
