import { describe, it, expect, vi, beforeEach } from "vitest";

const { openNotificationListenerSettingsMock } = vi.hoisted(() => ({
  openNotificationListenerSettingsMock: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("@capacitor/core", () => ({
  Capacitor: {
    isNativePlatform: () => true,
    getPlatform: () => "android",
  },
  registerPlugin: (name: string) => {
    if (name === "NotificationsListener") {
      return {
        isListening: vi.fn().mockRejectedValue(new Error('"NotificationsListener" plugin is not implemented on android')),
        requestPermission: vi.fn().mockRejectedValue(new Error('"NotificationsListener" plugin is not implemented on android')),
        startListening: vi.fn(),
        stopListening: vi.fn(),
        restoreCachedNotifications: vi.fn(),
        addListener: vi.fn(),
      };
    }
    if (name === "SmsBridge") {
      return {
        openNotificationListenerSettings: openNotificationListenerSettingsMock,
      };
    }
    return {};
  },
}));

vi.mock("@posx/capacitor-notifications-listener", () => ({
  NotificationsListener: {
    isListening: vi.fn().mockRejectedValue(new Error('"NotificationsListener" plugin is not implemented on android')),
    requestPermission: vi.fn().mockRejectedValue(new Error('"NotificationsListener" plugin is not implemented on android')),
    startListening: vi.fn(),
    stopListening: vi.fn(),
    restoreCachedNotifications: vi.fn(),
    addListener: vi.fn(),
  },
}));

import {
  parseNotificationToTransaction,
  requestNotificationListenerPermission,
} from "./notification-listener-service";

describe("NotificationListener Service & Fallback Bridge", () => {
  beforeEach(() => {
    (globalThis as any).window = globalThis;
    vi.clearAllMocks();
  });

  it("ignores Invictus own notifications to avoid feedback loops", () => {
    const parsed = parseNotificationToTransaction({
      package: "com.invictus.omnitracker",
      apptitle: "Invictus",
      title: "⚡ Spent ₹150: Chai",
      text: "Imported from HDFC",
      time: Date.now(),
      id: "1",
      key: "k1",
      textlines: [],
      groupedMessages: [],
      app: "Invictus",
    } as any);

    expect(parsed).toBeNull();
  });

  it("parses UPI/bank notification alerts into structured transactions", () => {
    const parsed = parseNotificationToTransaction({
      package: "com.google.android.apps.messaging",
      apptitle: "HDFC Bank",
      title: "HDFC-UPI",
      text: "Rs 320.00 debited from A/c XX1234 to Zomato via UPI Ref 123456",
      time: Date.now(),
      id: "2",
      key: "k2",
      textlines: [],
      groupedMessages: [],
      app: "Messages",
    } as any);

    expect(parsed).not.toBeNull();
    expect(parsed?.amount).toBe(320);
    expect(parsed?.type).toBe("expense");
  });

  it("falls back to SmsBridge.openNotificationListenerSettings when NotificationsListener plugin throws unimplemented", async () => {
    await requestNotificationListenerPermission();
    expect(openNotificationListenerSettingsMock).toHaveBeenCalledOnce();
  });
});
