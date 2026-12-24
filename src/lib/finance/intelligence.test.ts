import { describe, it, expect } from "vitest";
import {
  computeSmartBurnForecast,
  detectSilentRecurringMerchants,
  detectDuplicateTransactions,
} from "./intelligence";
import { type Transaction } from "@/types";

describe("Finance Intelligence Engine", () => {
  describe("computeSmartBurnForecast", () => {
    it("weights weekday vs weekend spend to project month-end balance", () => {
      const now = new Date("2026-12-05T12:00:00"); // Saturday
      const txs: Transaction[] = [
        // Weekdays (Tue Dec 1, Wed Dec 2, Thu Dec 3, Fri Dec 4) -> ₹100/day
        { id: "1", amount: 100, type: "expense", categoryId: "cat-food", date: "2026-12-01", note: "Chai" },
        { id: "2", amount: 100, type: "expense", categoryId: "cat-food", date: "2026-12-02", note: "Chai" },
        { id: "3", amount: 100, type: "expense", categoryId: "cat-food", date: "2026-12-03", note: "Chai" },
        { id: "4", amount: 100, type: "expense", categoryId: "cat-food", date: "2026-12-04", note: "Chai" },
        // Weekend (Sat Dec 5) -> ₹500
        { id: "5", amount: 500, type: "expense", categoryId: "cat-food", date: "2026-12-05", note: "Dinner" },
      ];

      const forecast = computeSmartBurnForecast({
        transactions: txs,
        monthlyStats: {
          remainingBudget: 9100,
          totalAvailableBudget: 10000,
          monthlyExpense: 900,
          currentDayOfMonth: 5,
          isCurrentCalendarMonth: true,
        },
        now,
      });

      expect(forecast.weekdayAvgSpend).toBe(100);
      expect(forecast.weekendAvgSpend).toBe(500);
      expect(forecast.weekendPremiumPct).toBe(400);
      expect(forecast.remainingWeekdays + forecast.remainingWeekends).toBe(26);
      expect(forecast.projectedRemainingSpend).toBe(
        forecast.remainingWeekdays * 100 + forecast.remainingWeekends * 500
      );
      expect(forecast.projectedMonthEndBalance).toBe(9100 - forecast.projectedRemainingSpend);
    });
  });

  describe("detectSilentRecurringMerchants", () => {
    it("detects untracked monthly and weekly recurring UPI merchants and skips tracked ones", () => {
      const now = new Date("2026-12-05T12:00:00");
      const txs: Transaction[] = [
        // Monthly mess bill (~30 days apart)
        { id: "m1", amount: 2500, type: "expense", categoryId: "cat-food", date: "2026-10-06", note: "Sri Krishna Mess" },
        { id: "m2", amount: 2500, type: "expense", categoryId: "cat-food", date: "2026-11-06", note: "Sri Krishna Mess" },
        { id: "m3", amount: 2550, type: "expense", categoryId: "cat-food", date: "2026-12-06", note: "Sri Krishna Mess" },
        // Already tracked Spotify
        { id: "s1", amount: 119, type: "expense", categoryId: "cat-bills", date: "2026-11-01", note: "Spotify" },
        { id: "s2", amount: 119, type: "expense", categoryId: "cat-bills", date: "2026-12-01", note: "Spotify" },
        // Weekly gym shake (~7 days apart)
        { id: "w1", amount: 150, type: "expense", categoryId: "cat-health", date: "2026-11-21", note: "Protein Bar" },
        { id: "w2", amount: 150, type: "expense", categoryId: "cat-health", date: "2026-11-28", note: "Protein Bar" },
      ];

      const detected = detectSilentRecurringMerchants({
        transactions: txs,
        subscriptions: [{ name: "Spotify Premium" }],
        now,
      });

      expect(detected.some((d) => d.merchantKey.includes("spotify"))).toBe(false);
      const mess = detected.find((d) => d.merchantKey.includes("krishna"));
      expect(mess).toBeDefined();
      expect(mess?.cadence).toBe("monthly");
      expect(mess?.averageAmount).toBe(2517);

      const shake = detected.find((d) => d.merchantKey.includes("protein"));
      expect(shake).toBeDefined();
      expect(shake?.cadence).toBe("weekly");
    });
  });

  describe("detectDuplicateTransactions", () => {
    it("flags matching amount + merchant within 1 day and ignores distinct entries", () => {
      const txs: Transaction[] = [
        { id: "d1", amount: 280, type: "expense", categoryId: "cat-food", date: "2026-12-20", note: "SWIGGY*ORDER 123" },
        { id: "d2", amount: 280, type: "expense", categoryId: "cat-food", date: "2026-12-20", note: "Swiggy" },
        { id: "d3", amount: 280, type: "expense", categoryId: "cat-food", date: "2026-12-25", note: "Swiggy" },
        { id: "d4", amount: 450, type: "expense", categoryId: "cat-food", date: "2026-12-20", note: "Zomato" },
      ];

      const dupes = detectDuplicateTransactions(txs);
      expect(dupes).toHaveLength(1);
      expect(dupes[0].primaryId).toBe("d1");
      expect(dupes[0].duplicateId).toBe("d2");
      expect(dupes[0].amount).toBe(280);
      expect(dupes[0].merchant).toBe("Swiggy");
    });
  });
});
