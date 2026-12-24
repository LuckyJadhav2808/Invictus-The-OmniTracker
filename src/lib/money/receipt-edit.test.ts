import { describe, it, expect } from "vitest";
import { parseReceiptAmount, getReceiptPatch } from "./receipt-edit";

describe("receipt-edit helpers", () => {
  describe("parseReceiptAmount", () => {
    it("parses valid numeric strings including commas and currency symbols", () => {
      expect(parseReceiptAmount("450")).toBe(450);
      expect(parseReceiptAmount("₹1,250.5")).toBe(1250.5);
      expect(parseReceiptAmount("  99.996 ")).toBe(100);
    });

    it("rejects empty, zero, negative, or non-numeric inputs", () => {
      expect(parseReceiptAmount("")).toBeNull();
      expect(parseReceiptAmount("0")).toBeNull();
      expect(parseReceiptAmount("-50")).toBeNull();
      expect(parseReceiptAmount("abc")).toBeNull();
    });
  });

  describe("getReceiptPatch", () => {
    const base = {
      amount: 450,
      type: "expense" as const,
      date: "2026-12-24",
      note: "Team lunch",
    };

    it("returns null when draft matches original", () => {
      expect(
        getReceiptPatch(base, {
          amountText: "450",
          type: "expense",
          date: "2026-12-24",
          note: "Team lunch",
        })
      ).toBeNull();
    });

    it("returns only the changed fields", () => {
      expect(
        getReceiptPatch(base, {
          amountText: "520",
          type: "expense",
          date: "2026-12-24",
          note: "Team lunch at cafe",
        })
      ).toEqual({
        amount: 520,
        note: "Team lunch at cafe",
      });
    });

    it("returns null when amount input is invalid", () => {
      expect(
        getReceiptPatch(base, {
          amountText: "",
          type: "expense",
          date: "2026-12-24",
          note: "Team lunch",
        })
      ).toBeNull();
    });

    it("detects type and date changes accurately", () => {
      expect(
        getReceiptPatch(base, {
          amountText: "450",
          type: "income",
          date: "2026-12-23",
          note: "  Team lunch  ",
        })
      ).toEqual({
        type: "income",
        date: "2026-12-23",
      });
    });
  });
});
