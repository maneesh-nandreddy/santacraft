export interface StockLine {
  itemId: string;
  name?: string;
  qty: number;
}

export interface StockShortage {
  itemId: string;
  name?: string;
  needed: number;
  available: number;
}

/** Items whose stock would go below zero if `lines` were deducted. */
export function findShortages(lines: StockLine[], stock: Record<string, number>): StockShortage[] {
  const needed = new Map<string, StockLine & { qty: number }>();
  for (const l of lines) {
    const cur = needed.get(l.itemId);
    needed.set(l.itemId, { ...l, qty: (cur?.qty ?? 0) + l.qty });
  }
  const out: StockShortage[] = [];
  for (const [itemId, l] of needed) {
    const available = stock[itemId] ?? 0;
    if (l.qty > available) out.push({ itemId, name: l.name, needed: l.qty, available });
  }
  return out;
}

/** New stock levels after deducting (sign = -1) or restoring (sign = +1) lines. */
export function applyStock(lines: StockLine[], stock: Record<string, number>, sign: 1 | -1): Record<string, number> {
  const next = { ...stock };
  for (const l of lines) next[l.itemId] = (next[l.itemId] ?? 0) + sign * l.qty;
  return next;
}

export const isLowStock = (qty: number, reorderLevel: number): boolean => qty <= reorderLevel;

/** Decide stock movement when an order changes status. */
export function stockAction(from: string, to: string): "deduct" | "restore" | null {
  const deducted = (s: string) => s === "PACKING" || s === "READY" || s === "DELIVERED";
  if (!deducted(from) && deducted(to)) return "deduct";
  if (deducted(from) && !deducted(to)) return "restore";
  return null;
}
