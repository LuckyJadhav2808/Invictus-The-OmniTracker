import { describe, it, expect } from "vitest";
import { buildReceiptImageSpec } from "./receipt-image";

describe("buildReceiptImageSpec", () => {
  it("formats expense receipt spec in light mode with split summary", () => {
    const spec = buildReceiptImageSpec({
      id: "tx-abc-12345678",
      amount: 450,
      type: "expense",
      dateLabel: "Thu, 24 Dec 2026",
      timeLabel: "4:15 PM",
      categoryName: "Food & Dining",
      paymentLabel: "UPI",
      currencySymbol: "₹",
      note: "Team lunch",
      splitCount: 3,
      isDark: false,
    });

    expect(spec.amountText).toBe("-₹450");
    expect(spec.metaLine).toBe("PAID · Thu, 24 Dec 2026 · 4:15 PM");
    expect(spec.referenceText).toBe("REF · INV-12345678");
    expect(spec.splitSummary).toBe("Split 3 ways · ₹150 each");
    expect(spec.palette.paperBg).toBe("#FFFDF8");
    expect(spec.palette.paymentBg).toBe("#67C7E4");
  });

  it("uses adaptive dark paper palette and green income color in dark mode", () => {
    const spec = buildReceiptImageSpec({
      id: "tx-inc-99887766",
      amount: 1200,
      type: "income",
      dateLabel: "Thu, 24 Dec 2026",
      categoryName: "Allowance",
      paymentLabel: "Cash",
      currencySymbol: "₹",
      splitCount: 1,
      isDark: true,
    });

    expect(spec.amountText).toBe("+₹1,200");
    expect(spec.metaLine).toBe("RECEIVED · Thu, 24 Dec 2026");
    expect(spec.splitSummary).toBeNull();
    expect(spec.palette.paperBg).toBe("#22201D");
    expect(spec.palette.ink).toBe("#F7F4EE");
    expect(spec.palette.paymentBg).toBe("#8FD1A2");
  });
});
