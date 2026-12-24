"use client";

import { jsPDF } from "jspdf";
import { format } from "date-fns";
import { type Transaction, type Category } from "@/types";

interface VectorPDFOptions {
  transactions: Transaction[];
  categories: Category[];
  periodLabel: string;
  currencySymbol?: string;
  userName?: string;
  filename?: string;
}

export interface StatementSummary {
  income: number;
  expense: number;
  net: number;
  savingsRate: number;
  topExpenseCategories: Array<{
    id: string;
    name: string;
    total: number;
    pct: number;
    count: number;
  }>;
}

export function computeStatementSummary(
  transactions: Transaction[],
  categories: Category[]
): StatementSummary {
  let income = 0;
  let expense = 0;
  const catMap = new Map<string, { total: number; count: number }>();

  for (const tx of transactions) {
    const amt = Number(tx.amount || 0);
    if (tx.type === "income") {
      income += amt;
    } else {
      expense += amt;
      const key = tx.categoryId || "uncategorized";
      const prev = catMap.get(key) || { total: 0, count: 0 };
      catMap.set(key, { total: prev.total + amt, count: prev.count + 1 });
    }
  }

  const net = income - expense;
  const savingsRate = income > 0 ? Math.max(0, Math.round((net / income) * 100)) : 0;

  const topExpenseCategories = [...catMap.entries()]
    .map(([id, data]) => {
      const cat = categories.find((c) => c.id === id);
      return {
        id,
        name: cat?.name || "Other",
        total: data.total,
        count: data.count,
        pct: expense > 0 ? Math.round((data.total / expense) * 100) : 0,
      };
    })
    .sort((a, b) => b.total - a.total)
    .slice(0, 6);

  return { income, expense, net, savingsRate, topExpenseCategories };
}

// Strip non-ASCII unicode / emoji characters so standard PDF fonts stay crisp
const sanitizeText = (str: string | undefined | null): string => {
  if (!str) return "";
  return str
    .replace(
      /[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F700}-\u{1F77F}\u{1F780}-\u{1F7FF}\u{1F800}-\u{1F8FF}\u{1F900}-\u{1F9FF}\u{1FA00}-\u{1FA6F}\u{1FA70}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{2300}-\u{23FF}]/gu,
      ""
    )
    .replace(/[^\x20-\x7E]/g, "")
    .replace(/\s+/g, " ")
    .trim();
};

const fitText = (pdf: jsPDF, text: string, maxWidth: number): string => {
  if (pdf.getTextWidth(text) <= maxWidth) return text;
  let trimmed = text;
  while (trimmed.length > 3 && pdf.getTextWidth(`${trimmed}...`) > maxWidth) {
    trimmed = trimmed.slice(0, -1);
  }
  return `${trimmed}...`;
};

const BAR_COLORS: Array<[number, number, number]> = [
  [230, 186, 98],  // gold
  [103, 199, 228], // sky
  [242, 167, 154], // coral
  [143, 209, 162], // mint
  [197, 180, 227], // lavender
  [214, 207, 196], // warm sand
];

export function generateEnterpriseVectorPDF({
  transactions,
  categories,
  periodLabel,
  currencySymbol = "₹",
  userName = "Invictus Explorer",
  filename = "Invictus_Financial_Statement.pdf",
}: VectorPDFOptions) {
  const pdf = new jsPDF("p", "mm", "a4");

  const pageWidth = pdf.internal.pageSize.getWidth();   // 210mm
  const pageHeight = pdf.internal.pageSize.getHeight();  // 297mm
  const margin = 15;
  const contentWidth = pageWidth - margin * 2;           // 180mm

  // Standard PDF fonts require ASCII currency prefix
  const safeCurrency = currencySymbol === "₹" ? "Rs. " : currencySymbol;

  const fmtMoney = (val: number): string => {
    const abs = Math.abs(val).toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    return val < 0 ? `-${safeCurrency}${abs}` : `${safeCurrency}${abs}`;
  };

  const fmtMoneySigned = (val: number, type: string): string => {
    const abs = Math.abs(val).toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    return type === "income" ? `+${safeCurrency}${abs}` : `-${safeCurrency}${abs}`;
  };

  // Warm Minimal Paper Palette (matching Invictus v1.8)
  const ink: [number, number, number] = [27, 25, 23];
  const muted: [number, number, number] = [111, 106, 98];
  const paper: [number, number, number] = [250, 247, 242];
  const recessed: [number, number, number] = [239, 236, 230];
  const hairlineColor: [number, number, number] = [232, 227, 219];
  const mintBg: [number, number, number] = [235, 247, 238];
  const mintInk: [number, number, number] = [29, 107, 66];
  const coralBg: [number, number, number] = [253, 238, 236];
  const coralInk: [number, number, number] = [180, 35, 24];

  const summary = computeStatementSummary(transactions, categories);
  let y = margin;

  // ── 1. WARM PAPER MASTHEAD ──
  pdf.setFillColor(...paper);
  pdf.roundedRect(margin, y, contentWidth, 30, 5, 5, "F");

  // Brand badge
  pdf.setFillColor(...ink);
  pdf.roundedRect(margin + 6, y + 6, 24, 6.5, 3.25, 3.25, "F");
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(7.5);
  pdf.setTextColor(...paper);
  pdf.text("INVICTUS", margin + 18, y + 10.4, { align: "center" });

  // Period pill (right)
  const cleanPeriod = sanitizeText(periodLabel) || "CURRENT STATEMENT";
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(7);
  const periodW = Math.max(30, pdf.getTextWidth(cleanPeriod) + 8);
  pdf.setFillColor(255, 255, 255);
  pdf.roundedRect(margin + contentWidth - 6 - periodW, y + 6, periodW, 6.5, 3.25, 3.25, "F");
  pdf.setTextColor(...ink);
  pdf.text(cleanPeriod, margin + contentWidth - 6 - periodW / 2, y + 10.4, { align: "center" });

  // Title + metadata
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(17);
  pdf.setTextColor(...ink);
  pdf.text("Financial Statement", margin + 6, y + 20.5);

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(8);
  pdf.setTextColor(...muted);
  const cleanUserName = sanitizeText(userName) || "Invictus Explorer";
  const genTime = format(new Date(), "MMMM d, yyyy 'at' h:mm a");
  pdf.text(`${cleanUserName}  ·  ${transactions.length} records  ·  Generated ${genTime}`, margin + 6, y + 25.5);

  y += 36;

  // ── 2. 3 PASTEL SUMMARY CARDS ──
  const gap = 4;
  const cardW = (contentWidth - gap * 2) / 3;
  const cardH = 22;

  const cards = [
    {
      label: "TOTAL INCOME",
      value: fmtMoney(summary.income),
      sub: summary.income > 0 && summary.savingsRate > 0 ? `${summary.savingsRate}% retained` : "Inflows",
      bg: mintBg,
      valueColor: mintInk,
    },
    {
      label: "TOTAL EXPENSES",
      value: fmtMoney(summary.expense),
      sub: `${transactions.filter((t) => t.type !== "income").length} outflows`,
      bg: coralBg,
      valueColor: coralInk,
    },
    {
      label: "NET CASH FLOW",
      value: `${summary.net >= 0 ? "+" : ""}${fmtMoney(summary.net)}`,
      sub: summary.net >= 0 ? "Positive balance" : "Over income",
      bg: recessed,
      valueColor: summary.net >= 0 ? ink : coralInk,
    },
  ];

  cards.forEach((c, idx) => {
    const cx = margin + idx * (cardW + gap);
    pdf.setFillColor(...c.bg);
    pdf.roundedRect(cx, y, cardW, cardH, 4, 4, "F");

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(6.8);
    pdf.setTextColor(...muted);
    pdf.text(c.label, cx + 5, y + 6.5);

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(12);
    pdf.setTextColor(...c.valueColor);
    pdf.text(c.value, cx + 5, y + 13.8);

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(6.8);
    pdf.setTextColor(...muted);
    pdf.text(c.sub, cx + 5, y + 18.8);
  });

  y += cardH + 7;

  // ── 3. TOP SPENDING CATEGORIES WITH PROPORTIONAL BARS ──
  if (summary.topExpenseCategories.length > 0) {
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(7.2);
    pdf.setTextColor(...muted);
    pdf.text("TOP SPENDING CATEGORIES", margin, y);
    y += 4.5;

    const barMaxW = contentWidth - 82;
    summary.topExpenseCategories.forEach((cat, idx) => {
      const cleanName = fitText(pdf, sanitizeText(cat.name) || "Other", 44);
      const fillW = Math.max(2, (cat.pct / 100) * barMaxW);

      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(7.8);
      pdf.setTextColor(...ink);
      pdf.text(cleanName, margin, y + 3.2);

      // Track
      pdf.setFillColor(...recessed);
      pdf.roundedRect(margin + 48, y + 0.8, barMaxW, 3.2, 1.6, 1.6, "F");
      // Fill
      pdf.setFillColor(...BAR_COLORS[idx % BAR_COLORS.length]);
      pdf.roundedRect(margin + 48, y + 0.8, fillW, 3.2, 1.6, 1.6, "F");

      // Amount + %
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(7.5);
      pdf.setTextColor(...muted);
      pdf.text(`${cat.pct}%`, margin + contentWidth - 25, y + 3.2, { align: "right" });

      pdf.setFont("helvetica", "bold");
      pdf.setTextColor(...ink);
      pdf.text(fmtMoney(cat.total), margin + contentWidth, y + 3.2, { align: "right" });

      y += 6.2;
    });

    y += 4;
  }

  // ── 4. TRANSACTION LEDGER TABLE ──
  const col = {
    date: margin + 3,
    desc: margin + 30,
    method: margin + contentWidth - 46,
    amount: margin + contentWidth - 3,
  };

  const renderTableHeader = (headerY: number): number => {
    pdf.setFillColor(...paper);
    pdf.roundedRect(margin, headerY, contentWidth, 7.5, 2.5, 2.5, "F");

    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(6.8);
    pdf.setTextColor(...muted);
    pdf.text("DATE", col.date, headerY + 4.9);
    pdf.text("DESCRIPTION", col.desc, headerY + 4.9);
    pdf.text("METHOD", col.method, headerY + 4.9);
    pdf.text("AMOUNT", col.amount, headerY + 4.9, { align: "right" });

    return headerY + 10;
  };

  y = renderTableHeader(y);

  const sortedTxs = [...transactions].sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  const rowHeight = 7.2;
  const pageBottom = pageHeight - 19;

  sortedTxs.forEach((tx, idx) => {
    if (y + rowHeight > pageBottom) {
      pdf.addPage();
      y = margin;
      y = renderTableHeader(y);
    }

    const cat = categories.find((c) => c.id === tx.categoryId);
    const cleanCatName = sanitizeText(cat?.name) || "Uncategorized";
    const cleanNote = sanitizeText(tx.note);
    const isIncome = tx.type === "income";

    if (idx % 2 === 1) {
      pdf.setFillColor(250, 248, 245);
      pdf.rect(margin, y - 3.6, contentWidth, rowHeight, "F");
    }

    // Date
    const dateStr = tx.date ? tx.date.split("T")[0] : format(new Date(), "yyyy-MM-dd");
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(7.6);
    pdf.setTextColor(...muted);
    pdf.text(dateStr, col.date, y + 1);

    // Description (category + optional note)
    const maxDescW = col.method - col.desc - 4;
    const rawDesc = cleanNote ? `${cleanCatName}  ·  ${cleanNote}` : cleanCatName;
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(7.8);
    pdf.setTextColor(...ink);
    pdf.text(fitText(pdf, rawDesc, maxDescW), col.desc, y + 1);

    // Method
    const cleanMethod = (sanitizeText(tx.paymentMethod) || "UPI").toUpperCase();
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(6.6);
    pdf.setTextColor(...muted);
    pdf.text(cleanMethod, col.method, y + 1);

    // Amount
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(7.8);
    pdf.setTextColor(...(isIncome ? mintInk : coralInk));
    pdf.text(fmtMoneySigned(Number(tx.amount || 0), tx.type), col.amount, y + 1, { align: "right" });

    // Subtle bottom hairline
    pdf.setDrawColor(...hairlineColor);
    pdf.setLineWidth(0.15);
    pdf.line(margin + 2, y + 3.4, margin + contentWidth - 2, y + 3.4);

    y += rowHeight;
  });

  // ── 5. CLOSING SUMMARY BAR ──
  if (y + 14 > pageBottom) {
    pdf.addPage();
    y = margin;
  }

  y += 4;
  pdf.setFillColor(...paper);
  pdf.roundedRect(margin, y, contentWidth, 11, 3.5, 3.5, "F");

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(7.8);
  pdf.setTextColor(...muted);
  pdf.text("NET STATEMENT BALANCE", margin + 5, y + 6.9);

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(10.5);
  pdf.setTextColor(...(summary.net >= 0 ? mintInk : coralInk));
  pdf.text(`${summary.net >= 0 ? "+" : ""}${fmtMoney(summary.net)}`, margin + contentWidth - 5, y + 7, {
    align: "right",
  });

  // ── 6. FOOTER ON ALL PAGES ──
  const totalPages = pdf.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    pdf.setPage(i);
    pdf.setDrawColor(...hairlineColor);
    pdf.setLineWidth(0.2);
    pdf.line(margin, pageHeight - 12, margin + contentWidth, pageHeight - 12);

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(6.8);
    pdf.setTextColor(...muted);
    pdf.text("Invictus  ·  Personal Financial Statement", margin, pageHeight - 7.5);
    pdf.text(`Page ${i} of ${totalPages}`, margin + contentWidth, pageHeight - 7.5, { align: "right" });
  }

  if (typeof window !== "undefined") {
    try {
      pdf.save(filename);
      const blob = pdf.output("blob");
      const blobUrl = window.URL.createObjectURL(blob);
      return { success: true, blob, blobUrl };
    } catch (browserErr) {
      console.warn("pdf.save fallback error:", browserErr);
      return { success: true };
    }
  } else {
    pdf.save(filename);
    return { success: true };
  }
}
