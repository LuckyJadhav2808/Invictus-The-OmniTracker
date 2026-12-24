import { splitBill } from "@/lib/finance/money-math";

export interface ReceiptImageInput {
  id: string;
  amount: number;
  type: "income" | "expense";
  dateLabel: string;
  timeLabel?: string | null;
  categoryName: string;
  paymentLabel: string;
  currencySymbol: string;
  note?: string;
  splitCount: number;
  isDark?: boolean;
}

export interface ReceiptImageSpec {
  amountText: string;
  metaLine: string;
  referenceText: string;
  splitSummary: string | null;
  palette: {
    canvasBg: string;
    paperBg: string;
    chipBg: string;
    ink: string;
    muted: string;
    divider: string;
    amountColor: string;
    paymentBg: string;
    paymentInk: string;
  };
}

export function buildReceiptImageSpec(input: ReceiptImageInput): ReceiptImageSpec {
  const isIncome = input.type === "income";
  const formattedTotal = Number(input.amount || 0).toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
  const amountText = `${isIncome ? "+" : "-"}${input.currencySymbol}${formattedTotal}`;
  const metaLine = `${isIncome ? "RECEIVED" : "PAID"} · ${input.dateLabel}${
    input.timeLabel ? ` · ${input.timeLabel}` : ""
  }`;
  const referenceText = `REF · INV-${input.id.slice(-8).toUpperCase()}`;

  let splitSummary: string | null = null;
  if (!isIncome && input.splitCount > 1) {
    const shares = splitBill(Number(input.amount || 0), input.splitCount);
    const perPerson = shares[0] ?? input.amount;
    splitSummary = `Split ${input.splitCount} ways · ${input.currencySymbol}${perPerson.toLocaleString()} each`;
  }

  const isDark = Boolean(input.isDark);
  const isCash = input.paymentLabel.toLowerCase() === "cash";

  return {
    amountText,
    metaLine,
    referenceText,
    splitSummary,
    palette: {
      canvasBg: isDark ? "#111110" : "#FAF7F2",
      paperBg: isDark ? "#22201D" : "#FFFDF8",
      chipBg: isDark ? "#2E2B27" : "#F2EEE8",
      ink: isDark ? "#F7F4EE" : "#1B1917",
      muted: isDark ? "#B0A99F" : "#6F6A62",
      divider: isDark ? "rgba(247,244,238,0.16)" : "rgba(27,25,23,0.14)",
      amountColor: isIncome ? (isDark ? "#8AD4A0" : "#167A45") : isDark ? "#F7F4EE" : "#1B1917",
      paymentBg: isCash ? "#8FD1A2" : "#67C7E4",
      paymentInk: "#141210",
    },
  };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export async function generateReceiptPngBlob(input: ReceiptImageInput): Promise<Blob | null> {
  if (typeof document === "undefined") return null;

  const spec = buildReceiptImageSpec(input);
  const width = 640;
  const hasNote = Boolean(input.note?.trim());
  const hasSplit = Boolean(spec.splitSummary);
  const height = 430 + (hasNote ? 42 : 0) + (hasSplit ? 52 : 0);
  const dpr = 2;

  const canvas = document.createElement("canvas");
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.scale(dpr, dpr);

  // Canvas backdrop
  ctx.fillStyle = spec.palette.canvasBg;
  ctx.fillRect(0, 0, width, height);

  // Receipt paper card
  const px = 48;
  const py = 40;
  const pw = width - px * 2;
  const ph = height - py * 2;
  ctx.fillStyle = spec.palette.paperBg;
  drawRoundedRect(ctx, px, py, pw, ph, 28);
  ctx.fill();

  // Brand mark
  ctx.fillStyle = spec.palette.muted;
  ctx.font = "600 13px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.textAlign = "center";
  ctx.fillText("INVICTUS RECEIPT", width / 2, py + 44);

  // Category pill (left)
  ctx.font = "600 15px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  const catText = input.categoryName.slice(0, 22);
  const catW = Math.min(280, Math.max(96, ctx.measureText(catText).width + 32));
  ctx.fillStyle = spec.palette.chipBg;
  drawRoundedRect(ctx, px + 32, py + 70, catW, 34, 17);
  ctx.fill();
  ctx.fillStyle = spec.palette.ink;
  ctx.textAlign = "left";
  ctx.fillText(catText, px + 48, py + 92);

  // Payment pill (right)
  ctx.font = "600 13px ui-monospace, SFMono-Regular, Menlo, monospace";
  const payText = input.paymentLabel.toUpperCase();
  const payW = Math.max(70, ctx.measureText(payText).width + 28);
  ctx.fillStyle = spec.palette.paymentBg;
  drawRoundedRect(ctx, px + pw - 32 - payW, py + 70, payW, 34, 17);
  ctx.fill();
  ctx.fillStyle = spec.palette.paymentInk;
  ctx.textAlign = "center";
  ctx.fillText(payText, px + pw - 32 - payW / 2, py + 92);

  // Dashed divider top
  ctx.strokeStyle = spec.palette.divider;
  ctx.setLineDash([6, 6]);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(px + 32, py + 132);
  ctx.lineTo(px + pw - 32, py + 132);
  ctx.stroke();

  // Meta & Hero amount
  let cursorY = py + 168;
  ctx.fillStyle = spec.palette.muted;
  ctx.font = "600 12px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.textAlign = "center";
  ctx.fillText(spec.metaLine, width / 2, cursorY);

  cursorY += 62;
  ctx.fillStyle = spec.palette.amountColor;
  ctx.font = "800 56px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  ctx.fillText(spec.amountText, width / 2, cursorY);

  if (hasNote && input.note) {
    cursorY += 36;
    ctx.fillStyle = spec.palette.muted;
    ctx.font = "500 16px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    ctx.fillText(`"${input.note.slice(0, 48)}"`, width / 2, cursorY);
  }

  // Dashed divider bottom
  cursorY += 32;
  ctx.beginPath();
  ctx.moveTo(px + 32, cursorY);
  ctx.lineTo(px + pw - 32, cursorY);
  ctx.stroke();
  ctx.setLineDash([]);

  if (hasSplit && spec.splitSummary) {
    cursorY += 22;
    ctx.fillStyle = spec.palette.chipBg;
    drawRoundedRect(ctx, px + 32, cursorY, pw - 64, 38, 19);
    ctx.fill();
    ctx.fillStyle = spec.palette.ink;
    ctx.font = "600 14px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.textAlign = "center";
    ctx.fillText(spec.splitSummary, width / 2, cursorY + 24);
    cursorY += 38;
  }

  // Reference footer
  ctx.fillStyle = spec.palette.muted;
  ctx.font = "500 12px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.textAlign = "center";
  ctx.fillText(spec.referenceText, width / 2, py + ph - 32);

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), "image/png");
  });
}
