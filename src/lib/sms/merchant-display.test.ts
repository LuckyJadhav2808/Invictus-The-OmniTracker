import { describe, it, expect } from "vitest";
import { cleanMerchantDisplayName } from "./merchant-display";

describe("cleanMerchantDisplayName", () => {
  it("maps noisy Indian merchant codes to canonical brand names", () => {
    expect(cleanMerchantDisplayName("SWIGGY*ORDER 92817")).toBe("Swiggy");
    expect(cleanMerchantDisplayName("ZOMATO_ONLINE")).toBe("Zomato");
    expect(cleanMerchantDisplayName("AMZN MKTP IN")).toBe("Amazon");
    expect(cleanMerchantDisplayName("BIGBASKET.COM")).toBe("BigBasket");
    expect(cleanMerchantDisplayName("ZEPTO PRIVATE LIMITED")).toBe("Zepto");
    expect(cleanMerchantDisplayName("D-MART AVENUE")).toBe("DMart");
    expect(cleanMerchantDisplayName("BLINKIT COMMERCE")).toBe("Blinkit");
    expect(cleanMerchantDisplayName("BOOKMYSHOW")).toBe("BookMyShow");
  });

  it("strips noisy payment prefixes, QR suffixes, and trailing order refs", () => {
    expect(cleanMerchantDisplayName("VPS*Starbucks Coffee")).toBe("Starbucks");
    expect(cleanMerchantDisplayName("PAYTMQR281005050101")).toBe("Paytm QR");
    expect(cleanMerchantDisplayName("UPI/P2M/Blue Tokai 482910")).toBe("Blue Tokai");
    expect(cleanMerchantDisplayName("UBER INDIA SYSTEMS PVT LTD")).toBe("Uber");
  });

  it("title-cases unknown merchants while preserving short acronyms", () => {
    expect(cleanMerchantDisplayName("PATEL TEA HOUSE")).toBe("Patel Tea House");
    expect(cleanMerchantDisplayName("ambika chemist")).toBe("Ambika Chemist");
    expect(cleanMerchantDisplayName("KFC KORAMANGALA")).toBe("KFC Koramangala");
    expect(cleanMerchantDisplayName("IRCTC TICKET")).toBe("IRCTC Ticket");
    expect(cleanMerchantDisplayName("HPCL FUEL STATION")).toBe("HPCL Fuel Station");
  });

  it("returns safe fallback for empty or junk strings", () => {
    expect(cleanMerchantDisplayName("")).toBe("UPI Payment");
    expect(cleanMerchantDisplayName("   ")).toBe("UPI Payment");
    expect(cleanMerchantDisplayName("123456789")).toBe("UPI Payment");
  });
});
