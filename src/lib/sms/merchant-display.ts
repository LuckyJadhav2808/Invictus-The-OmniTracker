/**
 * Humanizes raw bank SMS merchant strings into crisp, display-ready names
 * matching production finance apps (Copilot / Fold / Walnut).
 */

const CANONICAL_BRANDS: Array<[RegExp, string]> = [
  [/\bswiggy\b/i, "Swiggy"],
  [/\bzomato\b/i, "Zomato"],
  [/\bzepto\b/i, "Zepto"],
  [/\bblinkit\b/i, "Blinkit"],
  [/\binstamart\b/i, "Instamart"],
  [/\bbig\s*basket\b/i, "BigBasket"],
  [/\bd[- ]?mart\b/i, "DMart"],
  [/\b(?:amazon|amzn)\b/i, "Amazon"],
  [/\bflipkart\b/i, "Flipkart"],
  [/\bmyntra\b/i, "Myntra"],
  [/\bmeesho\b/i, "Meesho"],
  [/\bajio\b/i, "AJIO"],
  [/\bstarbucks\b/i, "Starbucks"],
  [/\bdomino['’]?s\b/i, "Domino's"],
  [/\bmcdonald['’]?s\b/i, "McDonald's"],
  [/\bburger\s*king\b/i, "Burger King"],
  [/\bchai\s*point\b/i, "Chai Point"],
  [/\bchaayos\b/i, "Chaayos"],
  [/\buber\b/i, "Uber"],
  [/\bolacabs?\b|\bola\s+india\b/i, "Ola"],
  [/\brapido\b/i, "Rapido"],
  [/\bbookmyshow\b|\bbms\b/i, "BookMyShow"],
  [/\bnetflix\b/i, "Netflix"],
  [/\bspotify\b/i, "Spotify"],
  [/\bhotstar\b/i, "Hotstar"],
  [/\bapollo\s*pharmacy\b/i, "Apollo Pharmacy"],
  [/\bpharmeasy\b/i, "PharmEasy"],
  [/\bnetmeds\b/i, "Netmeds"],
  [/\bcult\.?fit\b/i, "Cult.fit"],
  [/\bphone\s*pe\b/i, "PhonePe"],
  [/\b(?:gpay|google\s*pay)\b/i, "Google Pay"],
  [/\bpaytm\s*qr\d*/i, "Paytm QR"],
  [/\bpaytm\b/i, "Paytm"],
];

const ACRONYMS = new Set([
  "UPI",
  "ATM",
  "KFC",
  "EMI",
  "LIC",
  "HPCL",
  "BPCL",
  "IOCL",
  "IRCTC",
  "HDFC",
  "ICICI",
  "SBI",
  "PNB",
  "BOI",
  "QR",
  "P2P",
  "P2M",
  "TV",
  "AC",
]);

function toSmartTitleCase(text: string): string {
  return text
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => {
      const upper = word.toUpperCase();
      if (ACRONYMS.has(upper)) return upper;
      if (word.length <= 2) return word.toUpperCase() === word && /^[A-Z]+$/.test(word) ? word : word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(" ");
}

export function cleanMerchantDisplayName(raw: string | undefined | null): string {
  if (!raw) return "UPI Payment";

  let cleaned = raw
    .trim()
    // Strip payment rail / prefix noise
    .replace(/^(?:UPI\/(?:P2M|P2P)?\/?|VPS\*|VPA\s+|INFO:?\s*)/i, "")
    // Strip trailing domain extensions
    .replace(/\.(?:com|in|co\.in|net|org)\b/gi, "")
    // Strip order / asterisk suffixes (e.g. "*ORDER 92817")
    .replace(/\*.*$/g, " ")
    // Replace separators with spaces
    .replace(/[_/]+/g, " ")
    // Strip corporate suffixes
    .replace(/\b(?:private\s+limited|pvt\.?\s*ltd\.?|limited|ltd\.?|systems|commerce|online)\b/gi, "")
    // Strip trailing long numeric IDs (order/ref/QR numbers)
    .replace(/\s+\d{4,}$/g, "")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned || /^\d+$/.test(cleaned)) {
    return "UPI Payment";
  }

  for (const [pattern, label] of CANONICAL_BRANDS) {
    if (pattern.test(cleaned)) {
      return label;
    }
  }

  return toSmartTitleCase(cleaned);
}
