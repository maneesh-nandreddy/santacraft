export interface Margin {
  cost: number;
  price: number;
  profit: number;
  /** Margin as % of price, 1 decimal. 0 when price is 0. */
  marginPct: number;
}

export function calcMargin(costPaise: number, pricePaise: number): Margin {
  const profit = pricePaise - costPaise;
  const marginPct = pricePaise > 0 ? Math.round((profit / pricePaise) * 1000) / 10 : 0;
  return { cost: costPaise, price: pricePaise, profit, marginPct };
}

export interface CostLine {
  qty: number;
  unitCostPaise: number;
}
export const totalCost = (lines: CostLine[]): number =>
  lines.reduce((s, l) => s + l.qty * l.unitCostPaise, 0);
