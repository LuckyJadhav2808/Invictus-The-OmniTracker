import { describe, it, expect } from "vitest";
import {
  generateEnterpriseVectorPDF,
  computeStatementSummary,
} from "./vector-pdf-engine";

describe("vector-pdf-engine", () => {
  const mockTxs: any = [
    { id: "1", amount: 150, type: "expense", categoryId: "cat1", date: "2026-11-20T10:00:00Z", paymentMethod: "UPI", note: "Coffee" },
    { id: "2", amount: 450, type: "expense", categoryId: "cat1", date: "2026-11-21T12:00:00Z", paymentMethod: "Cash", note: "Lunch" },
    { id: "3", amount: 5000, type: "income", categoryId: "cat2", date: "2026-11-19T10:00:00Z", paymentMethod: "Bank", note: "Salary" },
  ];
  const mockCats: any = [
    { id: "cat1", name: "Food & Drinks", monthlyBudget: 1000 },
    { id: "cat2", name: "Income" },
  ];

  it("computes accurate income, expense, net, savings rate, and category shares", () => {
    const summary = computeStatementSummary(mockTxs, mockCats);
    expect(summary.income).toBe(5000);
    expect(summary.expense).toBe(600);
    expect(summary.net).toBe(4400);
    expect(summary.savingsRate).toBe(88);
    expect(summary.topExpenseCategories[0]).toEqual({
      id: "cat1",
      name: "Food & Drinks",
      total: 600,
      count: 2,
      pct: 100,
    });
  });

  it("generates vector PDF without throwing", () => {
    expect(() => {
      generateEnterpriseVectorPDF({
        transactions: mockTxs,
        categories: mockCats,
        periodLabel: "NOVEMBER 2026",
        currencySymbol: "₹",
        userName: "Alex Vance",
        filename: "test.pdf",
      });
    }).not.toThrow();
  });
});
