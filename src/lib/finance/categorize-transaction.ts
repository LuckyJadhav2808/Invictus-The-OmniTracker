import type { Category } from "@/types";
import { detectCategoryFromNote } from "@/lib/utils/merchant-categorizer";
import { MerchantCategoryCache } from "@/lib/sms/merchant-cache";

export type CategorizationSource = "learned" | "direct" | "keyword";

export interface UnifiedCategorizationMatch {
  categoryId: string;
  categoryName: string;
  type: "expense" | "income";
  source: CategorizationSource;
}

/**
 * Single source-of-truth transaction categorization pipeline:
 *   1. User-learned merchant rules (MerchantCategoryCache)
 *   2. Exact category name & word-boundary keyword dictionary (same type first)
 *   3. Exact/keyword match across all active categories (handles unambiguous "Salary" etc.)
 *
 * Returns null when nothing matches confidently (never fabricates a wrong category).
 */
export function categorizeTransaction(
  noteText: string,
  categories: Category[],
  preferredType: "expense" | "income" = "expense"
): UnifiedCategorizationMatch | null {
  const clean = (noteText || "").trim();
  if (!clean || !categories || categories.length === 0) return null;

  const activeCategories = categories.filter((c) => !c.archived);
  if (activeCategories.length === 0) return null;

  // 1. User-learned merchant rules (highest confidence & honors manual overrides)
  try {
    const learned = MerchantCategoryCache.get(clean);
    if (learned) {
      const targetCat = activeCategories.find(
        (c) =>
          c.id === learned.categoryId ||
          c.name.toLowerCase() === learned.categoryName.toLowerCase()
      );
      if (targetCat && (targetCat.type === "expense" || targetCat.type === "income")) {
        return {
          categoryId: targetCat.id,
          categoryName: targetCat.name,
          type: targetCat.type,
          source: "learned",
        };
      }
    }
  } catch {
    // Gracefully skip if localStorage/cache unavailable
  }

  // 2. Direct category name + word-boundary keyword match (preferring current type)
  const sameTypePool = activeCategories.filter((c) => c.type === preferredType);
  const sameTypeMatch = detectCategoryFromNote(clean, sameTypePool);
  if (sameTypeMatch) {
    return {
      categoryId: sameTypeMatch.categoryId,
      categoryName: sameTypeMatch.categoryName,
      type: preferredType,
      source: sameTypeMatch.matchType === "direct" ? "direct" : "keyword",
    };
  }

  // 3. Fallback across all active categories (e.g. typing "Salary" while on Expense tab)
  const anyMatch = detectCategoryFromNote(clean, activeCategories);
  if (anyMatch) {
    const matchedCat = activeCategories.find((c) => c.id === anyMatch.categoryId);
    const resolvedType =
      matchedCat?.type === "income" || matchedCat?.type === "expense"
        ? matchedCat.type
        : preferredType;
    return {
      categoryId: anyMatch.categoryId,
      categoryName: anyMatch.categoryName,
      type: resolvedType,
      source: anyMatch.matchType === "direct" ? "direct" : "keyword",
    };
  }

  return null;
}
