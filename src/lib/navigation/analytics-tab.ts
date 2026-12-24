export type AnalyticsTab = "goals" | "money" | "matrix";

/**
 * Resolves the active tab for the unified /analytics hub from a URL query param.
 */
export function resolveAnalyticsTab(raw?: string | null): AnalyticsTab {
  const clean = (raw || "").trim().toLowerCase();
  if (clean === "money" || clean === "finance" || clean === "ledger") return "money";
  if (clean === "matrix" || clean === "heatmap" || clean === "activity") return "matrix";
  return "goals";
}
