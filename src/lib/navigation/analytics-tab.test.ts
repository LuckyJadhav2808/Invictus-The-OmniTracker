import { describe, it, expect } from "vitest";
import { resolveAnalyticsTab } from "./analytics-tab";

describe("resolveAnalyticsTab", () => {
  it("defaults to goals when tab param is missing or unknown", () => {
    expect(resolveAnalyticsTab(null)).toBe("goals");
    expect(resolveAnalyticsTab(undefined)).toBe("goals");
    expect(resolveAnalyticsTab("")).toBe("goals");
    expect(resolveAnalyticsTab("unknown")).toBe("goals");
  });

  it("maps valid tab params case-insensitively", () => {
    expect(resolveAnalyticsTab("goals")).toBe("goals");
    expect(resolveAnalyticsTab("habits")).toBe("goals");
    expect(resolveAnalyticsTab("money")).toBe("money");
    expect(resolveAnalyticsTab("MONEY")).toBe("money");
    expect(resolveAnalyticsTab("matrix")).toBe("matrix");
    expect(resolveAnalyticsTab("heatmap")).toBe("matrix");
  });
});
