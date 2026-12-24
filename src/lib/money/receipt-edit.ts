export interface ReceiptEditableFields {
  amount: number;
  type: "income" | "expense";
  date: string;
  note?: string;
}

export interface ReceiptDraft {
  amountText: string;
  type: "income" | "expense";
  date: string;
  note: string;
}

export type ReceiptPatch = Partial<Pick<ReceiptEditableFields, "amount" | "type" | "date" | "note">>;

export function parseReceiptAmount(raw: string): number | null {
  const cleaned = raw.replace(/[^\d.-]/g, "").trim();
  if (!cleaned) return null;
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num <= 0) return null;
  return Math.round(num * 100) / 100;
}

export function getReceiptPatch(
  original: ReceiptEditableFields,
  draft: ReceiptDraft
): ReceiptPatch | null {
  const parsedAmount = parseReceiptAmount(draft.amountText);
  if (parsedAmount === null) return null;

  const patch: ReceiptPatch = {};

  if (parsedAmount !== Number(original.amount)) {
    patch.amount = parsedAmount;
  }

  if (draft.type !== original.type) {
    patch.type = draft.type;
  }

  const origDate = (original.date || "").slice(0, 10);
  const nextDate = (draft.date || "").slice(0, 10);
  if (nextDate && nextDate !== origDate) {
    patch.date = nextDate;
  }

  const origNote = (original.note || "").trim();
  const nextNote = draft.note.trim();
  if (nextNote !== origNote) {
    patch.note = nextNote;
  }

  return Object.keys(patch).length > 0 ? patch : null;
}
