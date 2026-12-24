import { describe, it, expect } from "vitest";
import { getPastelBadgeStyle, formatLedgerDateShort } from "./category-colors";

describe("category-colors helpers", () => {
  it("maps known domain color names to calm pastel hex tokens", () => {
    expect(getPastelBadgeStyle("mint").bg).toBe("#8FD1A2");
    expect(getPastelBadgeStyle("emerald").bg).toBe("#8FD1A2");
    expect(getPastelBadgeStyle("coral").bg).toBe("#F2A79A");
    expect(getPastelBadgeStyle("rose").bg).toBe("#F2A79A");
    expect(getPastelBadgeStyle("sky").bg).toBe("#67C7E4");
    expect(getPastelBadgeStyle("amber").bg).toBe("#E6BA62");
    expect(getPastelBadgeStyle("lavender").bg).toBe("#C5B4E3");
    expect(getPastelBadgeStyle("purple").bg).toBe("#C5B4E3");
  });

  it("falls back safely for unknown or missing colors", () => {
    expect(getPastelBadgeStyle(undefined).bg).toBe("#EFECE6");
    expect(getPastelBadgeStyle("unknown-color").bg).toBe("#EFECE6");
    expect(getPastelBadgeStyle("mint").ink).toBe("#141210");
  });

  it("formats ledger ISO dates into compact display labels", () => {
    expect(formatLedgerDateShort("2026-12-24")).toBe("Dec 24");
    expect(formatLedgerDateShort("2026-12-24T10:30:00Z")).toBe("Dec 24");
    expect(formatLedgerDateShort("")).toBe("");
  });
});
