import { describe, it, expect, vi, beforeEach } from "vitest";
import type { Category } from "@/types";
import { categorizeTransaction } from "./categorize-transaction";
import { MerchantCategoryCache } from "@/lib/sms/merchant-cache";

const CATEGORIES: Category[] = [
  { id: "cat-food", name: "Food & Dining", type: "expense", icon: "Coffee", color: "coral", archived: false },
  { id: "cat-groceries", name: "Groceries", type: "expense", icon: "ShoppingBag", color: "mint", archived: false },
  { id: "cat-transport", name: "Transport & Commute", type: "expense", icon: "Compass", color: "orange", archived: false },
  { id: "cat-health", name: "Healthcare & Gym", type: "expense", icon: "HeartPulse", color: "rose", archived: false },
  { id: "cat-books", name: "Books & Tuition", type: "expense", icon: "BookOpen", color: "indigo", archived: false },
  { id: "cat-salary", name: "Salary", type: "income", icon: "DollarSign", color: "mint", archived: false },
];

describe("categorizeTransaction (Unified Single-Source Pipeline)", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("prioritizes learned user merchant rules over keyword heuristics", () => {
    vi.spyOn(MerchantCategoryCache, "get").mockReturnValue({
      merchantPattern: "chai point",
      displayName: "Chai Point",
      categoryId: "cat-groceries",
      categoryName: "Groceries",
      matchCount: 5,
      isUserDefined: true,
    });

    const match = categorizeTransaction("Chai Point morning", CATEGORIES, "expense");
    expect(match).not.toBeNull();
    expect(match?.source).toBe("learned");
    expect(match?.categoryId).toBe("cat-groceries");
    expect(match?.type).toBe("expense");
  });

  it("matches expense keywords accurately via word-boundary safe dictionary", () => {
    vi.spyOn(MerchantCategoryCache, "get").mockReturnValue(null);

    const match = categorizeTransaction("Swiggy biryani 280", CATEGORIES, "expense");
    expect(match).not.toBeNull();
    expect(match?.source).toBe("keyword");
    expect(match?.categoryId).toBe("cat-food");
    expect(match?.type).toBe("expense");
  });

  it("detects unambiguous income keyword even when starting in expense mode", () => {
    vi.spyOn(MerchantCategoryCache, "get").mockReturnValue(null);

    const match = categorizeTransaction("Monthly salary", CATEGORIES, "expense");
    expect(match).not.toBeNull();
    expect(match?.categoryId).toBe("cat-salary");
    expect(match?.type).toBe("income");
  });

  it("returns null on empty input or ambiguous false-positive substrings", () => {
    vi.spyOn(MerchantCategoryCache, "get").mockReturnValue(null);

    expect(categorizeTransaction("", CATEGORIES, "expense")).toBeNull();
    expect(categorizeTransaction("   ", CATEGORIES, "expense")).toBeNull();
    expect(categorizeTransaction("team outing", CATEGORIES, "expense")).toBeNull();
    expect(categorizeTransaction("steam wallet", CATEGORIES, "expense")).toBeNull();
  });

  it("ignores archived categories when matching learned rules", () => {
    vi.spyOn(MerchantCategoryCache, "get").mockReturnValue({
      merchantPattern: "acme shop",
      displayName: "Acme Shop",
      categoryId: "cat-deleted",
      categoryName: "Old Deleted Cat",
      matchCount: 2,
      isUserDefined: true,
    });

    const match = categorizeTransaction("Acme Shop", CATEGORIES, "expense");
    expect(match).toBeNull();
  });
});
