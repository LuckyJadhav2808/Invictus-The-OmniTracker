/**
 * Lightweight localStorage-backed recent picks store (max 6 items, deduplicated,
 * most-recent first). Powers Hevy/MacroFactor-style 1-tap repeat logging offline.
 */
export const RECENT_EXERCISES_KEY = "invictus_recent_exercises";
export const RECENT_DISHES_KEY = "invictus_recent_dishes";

export function getRecentPicks(storageKey: string): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === "string" && x.trim().length > 0)
      : [];
  } catch {
    return [];
  }
}

export function recordRecentPick(
  storageKey: string,
  label: string,
  maxItems: number = 6
): string[] {
  const clean = (label || "").trim();
  if (!clean || typeof window === "undefined") return getRecentPicks(storageKey);

  const lower = clean.toLowerCase();
  const prev = getRecentPicks(storageKey);
  const next = [clean, ...prev.filter((item) => item.toLowerCase() !== lower)].slice(
    0,
    maxItems
  );

  try {
    localStorage.setItem(storageKey, JSON.stringify(next));
  } catch {}
  return next;
}
