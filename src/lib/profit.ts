import { todayIST } from "./time";

export interface ProfitInput {
  orders: { id: string; status: string; stock_deducted: boolean; commission_paise: number; delivery_date: string; gift_template_id: string | null }[];
  payments: { order_id: string; amount_paise: number; paid_at: string | null }[];
  orderItems: { order_id: string; qty: number; unit_cost_paise: number }[];
  expenses: { spent_on: string; category: string; amount_paise: number }[];
}

export interface ProfitSummary {
  revenue: number;
  cogs: number;
  commissions: number;
  otherExpenses: number;
  /** Stock purchases are tracked separately: their cost reaches the P&L through cost of goods when used. */
  stockPurchases: number;
  profit: number;
  byDay: { date: string; revenue: number; costs: number; profit: number }[];
  byTemplate: { templateId: string | null; orders: number; revenue: number; cogs: number; profit: number }[];
}

const istDate = (iso: string) => todayIST(new Date(iso));
const COMMISSION_STATUSES = new Set(["ADVANCE_PAID", "SOURCING", "PACKING", "READY", "DELIVERED"]);

/**
 * Net profit = paid revenue − cost of goods (items used in packed orders) − ambassador commissions − non-stock expenses.
 * Pure function so it can be unit-tested.
 */
export function computeProfit(inp: ProfitInput): ProfitSummary {
  const orderById = new Map(inp.orders.map((o) => [o.id, o]));
  const day = new Map<string, { revenue: number; costs: number }>();
  const bump = (d: string, k: "revenue" | "costs", n: number) => {
    const cur = day.get(d) ?? { revenue: 0, costs: 0 };
    cur[k] += n;
    day.set(d, cur);
  };
  const tmpl = new Map<string | null, { orders: Set<string>; revenue: number; cogs: number }>();
  const tm = (id: string | null) => {
    let t = tmpl.get(id);
    if (!t) tmpl.set(id, (t = { orders: new Set(), revenue: 0, cogs: 0 }));
    return t;
  };

  let revenue = 0;
  for (const p of inp.payments) {
    if (!p.paid_at || !orderById.has(p.order_id)) continue;
    revenue += p.amount_paise;
    bump(istDate(p.paid_at), "revenue", p.amount_paise);
    const t = tm(orderById.get(p.order_id)!.gift_template_id);
    t.revenue += p.amount_paise;
    t.orders.add(p.order_id);
  }

  let cogs = 0;
  for (const it of inp.orderItems) {
    const o = orderById.get(it.order_id);
    if (!o || !o.stock_deducted) continue;
    const c = it.qty * it.unit_cost_paise;
    cogs += c;
    bump(o.delivery_date, "costs", c);
    tm(o.gift_template_id).cogs += c;
  }

  let commissions = 0;
  for (const o of inp.orders) {
    if (!COMMISSION_STATUSES.has(o.status)) continue;
    commissions += o.commission_paise;
    bump(o.delivery_date, "costs", o.commission_paise);
  }

  let otherExpenses = 0;
  let stockPurchases = 0;
  for (const e of inp.expenses) {
    if (e.category === "stock") { stockPurchases += e.amount_paise; continue; }
    otherExpenses += e.amount_paise;
    bump(e.spent_on, "costs", e.amount_paise);
  }

  return {
    revenue, cogs, commissions, otherExpenses, stockPurchases,
    profit: revenue - cogs - commissions - otherExpenses,
    byDay: [...day].sort(([a], [b]) => a.localeCompare(b)).map(([date, v]) => ({ date, revenue: v.revenue, costs: v.costs, profit: v.revenue - v.costs })),
    byTemplate: [...tmpl].map(([templateId, t]) => ({ templateId, orders: t.orders.size, revenue: t.revenue, cogs: t.cogs, profit: t.revenue - t.cogs })),
  };
}
