"use client";
import { Bar, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatINR } from "@/lib/money";
import { formatDateIST } from "@/lib/time";
import type { ProfitSummary } from "@/lib/profit";

/** Daily revenue & costs (bars) with cumulative profit (line). Values arrive in paise. */
export function ProfitChart({ data }: { data: ProfitSummary["byDay"] }) {
  const rows = data.map((d, i) => ({
    date: d.date, revenue: d.revenue / 100, costs: d.costs / 100,
    cumulative: data.slice(0, i + 1).reduce((s, x) => s + x.profit, 0) / 100,
  }));
  if (rows.length === 0) return <p className="py-10 text-center text-sm text-muted-foreground">No sales yet. The chart appears with your first payment.</p>;
  return (
    <div className="h-64 w-full" role="img" aria-label="Revenue, costs and cumulative profit by day">
      <ResponsiveContainer>
        <ComposedChart data={rows} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="date" tickFormatter={(d) => formatDateIST(d)} fontSize={11} />
          <YAxis fontSize={11} tickFormatter={(v) => `₹${v}`} />
          <Tooltip formatter={(v) => formatINR(Math.round(Number(v) * 100))} labelFormatter={(d) => formatDateIST(String(d), { day: "numeric", month: "long" })} />
          <Legend />
          <Bar dataKey="revenue" name="Revenue" fill="var(--color-chart-2)" radius={[3, 3, 0, 0]} />
          <Bar dataKey="costs" name="Costs" fill="var(--color-chart-3)" radius={[3, 3, 0, 0]} />
          <Line dataKey="cumulative" name="Profit (running)" stroke="var(--color-chart-1)" strokeWidth={2.5} dot={false} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
