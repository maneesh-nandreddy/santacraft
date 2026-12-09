import { describe, expect, it } from "vitest";
import { applyStock, findShortages, isLowStock, stockAction } from "@/lib/stock";

describe("stock", () => {
  const stock = { a: 5, b: 1 };
  it("finds shortages, merging duplicate lines", () => {
    const s = findShortages([{ itemId: "a", qty: 3 }, { itemId: "a", qty: 3 }, { itemId: "b", qty: 1 }], stock);
    expect(s).toEqual([{ itemId: "a", name: undefined, needed: 6, available: 5 }]);
  });
  it("no shortage when enough", () => expect(findShortages([{ itemId: "a", qty: 5 }], stock)).toEqual([]));
  it("unknown items count as zero stock", () => expect(findShortages([{ itemId: "zzz", qty: 1 }], stock)).toHaveLength(1));
  it("deducts and restores symmetrically", () => {
    const lines = [{ itemId: "a", qty: 2 }];
    const after = applyStock(lines, stock, -1);
    expect(after.a).toBe(3);
    expect(applyStock(lines, after, 1)).toEqual(stock);
    expect(stock.a).toBe(5); // input untouched
  });
  it("low stock at or below reorder level", () => {
    expect(isLowStock(2, 2)).toBe(true);
    expect(isLowStock(3, 2)).toBe(false);
  });
  it("deducts on reaching PACKING, restores on cancel or step back, nothing in between", () => {
    expect(stockAction("SOURCING", "PACKING")).toBe("deduct");
    expect(stockAction("NEW", "DELIVERED")).toBe("deduct");
    expect(stockAction("PACKING", "READY")).toBeNull();
    expect(stockAction("PACKING", "CANCELLED")).toBe("restore");
    expect(stockAction("READY", "SOURCING")).toBe("restore");
    expect(stockAction("NEW", "CANCELLED")).toBeNull();
  });
});
