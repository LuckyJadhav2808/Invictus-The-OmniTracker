import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/ai/semantic-classifier", () => ({
  classifyMerchantSemantically: vi.fn(),
}));

import { categorizeMerchants } from "./constrained-categorizer";
import { classifyMerchantSemantically } from "@/lib/ai/semantic-classifier";
import { MerchantCategoryCache } from "./merchant-cache";
import { type Category } from "@/types";

const mockCategories: Category[] = [
  { id: "cat-food", name: "Food & Dining", type: "expense", icon: "🍔", color: "amber", archived: false },
  { id: "cat-other", name: "Other", type: "expense", icon: "📦", color: "slate", archived: false },
];

describe("Constrained Categorizer with On-Device Semantic Fallback", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (globalThis as any).window = globalThis;
  });

  it("uses semantic-classifier before falling back to cat-other for unseen UPI names", async () => {
    vi.mocked(classifyMerchantSemantically).mockResolvedValue({
      categoryId: "cat-food",
      categoryName: "Food & Dining",
      confidence: 0.62,
    });

    const results = await categorizeMerchants(["SRI KRISHNA BHAVAN"], mockCategories, {
      provider: "none",
    });

    expect(classifyMerchantSemantically).toHaveBeenCalledTimes(1);
    expect(results["SRI KRISHNA BHAVAN"].categoryId).toBe("cat-food");
    expect(results["SRI KRISHNA BHAVAN"].source).toBe("ai");
  });

  it("does not pollute MerchantCategoryCache when falling back to cat-other", async () => {
    vi.mocked(classifyMerchantSemantically).mockResolvedValue(null);

    const results = await categorizeMerchants(["UNSEEN RANDOM VENDOR XYZ"], mockCategories, {
      provider: "none",
    });

    expect(results["UNSEEN RANDOM VENDOR XYZ"].source).toBe("fallback");
    expect(MerchantCategoryCache.get("UNSEEN RANDOM VENDOR XYZ")).toBeNull();
  });
});
