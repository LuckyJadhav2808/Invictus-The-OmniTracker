import { format, parseISO } from "date-fns";

export interface PastelBadgeStyle {
  bg: string;
  ink: string;
}

const PASTEL_COLOR_MAP: Record<string, string> = {
  amber: "#E6BA62",
  gold: "#E6BA62",
  orange: "#F2B880",
  lime: "#C8E087",
  mint: "#8FD1A2",
  emerald: "#8FD1A2",
  sky: "#67C7E4",
  blue: "#67C7E4",
  indigo: "#B8B5E8",
  lavender: "#C5B4E3",
  purple: "#C5B4E3",
  coral: "#F2A79A",
  rose: "#F2A79A",
  butter: "#F3D87B",
};

export function getPastelBadgeStyle(color?: string | null): PastelBadgeStyle {
  const key = (color || "").trim().toLowerCase();
  return {
    bg: PASTEL_COLOR_MAP[key] || "#EFECE6",
    ink: "#141210",
  };
}

export function formatLedgerDateShort(rawDate?: string | null): string {
  if (!rawDate) return "";
  const datePart = rawDate.slice(0, 10);
  try {
    const parsed = parseISO(datePart);
    if (Number.isNaN(parsed.getTime())) return datePart;
    return format(parsed, "MMM d");
  } catch {
    return datePart;
  }
}
