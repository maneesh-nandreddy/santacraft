import { describe, expect, it } from "vitest";
import { advanceAmount, formatINR, parseRupees, rupeesToPaise } from "@/lib/money";
import { calcMargin, totalCost } from "@/lib/margin";

describe("money", () => {
  it("formats whole rupees with Indian grouping", () => {
    expect(formatINR(129900)).toBe("₹1,299");
    expect(formatINR(12345600)).toBe("₹1,23,456");
    expect(formatINR(0)).toBe("₹0");
  });
  it("shows paise only when present", () => expect(formatINR(4950)).toBe("₹49.50"));
  it("converts rupees to integer paise without float drift", () => {
    expect(rupeesToPaise(19.99)).toBe(1999);
    expect(rupeesToPaise(0.1 + 0.2)).toBe(30);
  });
  it("parses human input", () => {
    expect(parseRupees("₹1,299")).toBe(129900);
    expect(parseRupees("49.5")).toBe(4950);
    expect(parseRupees("abc")).toBeNull();
    expect(parseRupees("1.234")).toBeNull();
  });
  it("advance is 50% rounded to a whole rupee and never above total", () => {
    expect(advanceAmount(34900, 50)).toBe(17500); // 174.5 -> 175
    expect(advanceAmount(29900, 50)).toBe(15000);
    expect(advanceAmount(10000, 100)).toBe(10000);
    expect(advanceAmount(0, 50)).toBe(0);
  });
});

describe("margin", () => {
  it("computes profit and margin %", () => {
    expect(calcMargin(20000, 34900)).toEqual({ cost: 20000, price: 34900, profit: 14900, marginPct: 42.7 });
  });
  it("handles zero price and negative margin", () => {
    expect(calcMargin(100, 0).marginPct).toBe(0);
    expect(calcMargin(500, 400).profit).toBe(-100);
  });
  it("sums line costs", () => expect(totalCost([{ qty: 2, unitCostPaise: 1500 }, { qty: 1, unitCostPaise: 4000 }])).toBe(7000));
});
