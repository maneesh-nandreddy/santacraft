import { describe, expect, it } from "vitest";
import { computeProfit } from "@/lib/profit";

describe("computeProfit", () => {
  const base = {
    orders: [
      { id: "o1", status: "DELIVERED", stock_deducted: true, commission_paise: 3000, delivery_date: "2026-12-20", gift_template_id: "t1" },
      { id: "o2", status: "NEW", stock_deducted: false, commission_paise: 3000, delivery_date: "2026-12-21", gift_template_id: null },
      { id: "o3", status: "CANCELLED", stock_deducted: false, commission_paise: 0, delivery_date: "2026-12-22", gift_template_id: null },
    ],
    payments: [
      { order_id: "o1", amount_paise: 17500, paid_at: "2026-12-10T05:00:00Z" },
      { order_id: "o1", amount_paise: 17400, paid_at: "2026-12-20T05:00:00Z" },
      { order_id: "o2", amount_paise: 15000, paid_at: null },
    ],
    orderItems: [
      { order_id: "o1", qty: 2, unit_cost_paise: 5000 },
      { order_id: "o2", qty: 1, unit_cost_paise: 9999 }, // not packed => not counted
    ],
    expenses: [
      { spent_on: "2026-12-05", category: "stock", amount_paise: 50000 },
      { spent_on: "2026-12-06", category: "delivery", amount_paise: 2000 },
    ],
  };
  it("revenue = paid only; costs exclude unpacked orders and stock purchases", () => {
    const r = computeProfit(base);
    expect(r.revenue).toBe(34900);
    expect(r.cogs).toBe(10000);
    expect(r.commissions).toBe(3000); // NEW order commission not counted
    expect(r.otherExpenses).toBe(2000);
    expect(r.stockPurchases).toBe(50000);
    expect(r.profit).toBe(34900 - 10000 - 3000 - 2000);
  });
  it("groups by day (IST) and template", () => {
    const r = computeProfit(base);
    expect(r.byDay.map((d) => d.date)).toEqual(["2026-12-06", "2026-12-10", "2026-12-20"]);
    expect(r.byDay.reduce((s, d) => s + d.profit, 0)).toBe(r.profit);
    expect(r.byTemplate).toEqual([{ templateId: "t1", orders: 1, revenue: 34900, cogs: 10000, profit: 24900 }]);
  });
});
