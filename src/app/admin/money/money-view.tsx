"use client";
import { useState } from "react";
import { Pencil, Plus, Receipt, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/page-header";
import { useAction } from "@/components/use-action";
import { formatINR } from "@/lib/money";
import { formatDateIST } from "@/lib/time";
import { photoUrl } from "@/lib/photos";
import { cn } from "@/lib/utils";
import { deleteAmbassador, deleteExpense } from "@/actions/money";
import { setCommissionPaid } from "@/actions/orders";
import type { ProfitSummary } from "@/lib/profit";
import type { Ambassador, Expense, GiftTemplate, Item, Order } from "@/types/db";
import { AmbassadorForm, ExpenseForm } from "./money-forms";
import { ProfitChart } from "./profit-chart";

type Tab = "profit" | "expenses" | "ambassadors";
type Referred = Pick<Order, "id" | "order_no" | "status" | "ambassador_id" | "commission_paise" | "commission_paid">;

export function MoneyView({ profit, expenses, ambassadors, referred, templates, items }: {
  profit: ProfitSummary; expenses: Expense[]; ambassadors: Ambassador[]; referred: Referred[]; templates: Pick<GiftTemplate, "id" | "name">[]; items: Pick<Item, "id" | "name" | "unit">[];
}) {
  const [tab, setTab] = useState<Tab>("profit");
  const [expForm, setExpForm] = useState<Expense | "new" | null>(null);
  const [ambForm, setAmbForm] = useState<Ambassador | "new" | null>(null);
  const { pending, run } = useAction();
  const tname = new Map(templates.map((t) => [t.id, t.name]));

  return (
    <div className="space-y-4">
      <div role="tablist" className="inline-flex rounded-lg border bg-card p-0.5">
        {([["profit", "Profit"], ["expenses", "Expenses"], ["ambassadors", "Ambassadors"]] as const).map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cn("rounded-md px-3 py-1.5 text-sm", tab === k && "bg-primary text-primary-foreground")}>{l}</button>
        ))}
      </div>

      {tab === "profit" && (
        <>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            <Tile label="Revenue (paid)" v={profit.revenue} />
            <Tile label="Cost of goods" v={-profit.cogs} />
            <Tile label="Commissions" v={-profit.commissions} />
            <Tile label="Other expenses" v={-profit.otherExpenses} />
            <Tile label="Net profit" v={profit.profit} strong />
            <Tile label="Stock bought" v={profit.stockPurchases} muted />
          </div>
          <p className="text-xs text-muted-foreground">Cost of goods = items used in orders that reached Packing. Stock purchases reach profit through cost of goods, so they&apos;re not double counted.</p>
          <section className="rounded-xl border bg-card p-3"><h2 className="mb-2 font-semibold">Over time</h2><ProfitChart data={profit.byDay} /></section>
          <section className="rounded-xl border bg-card p-3">
            <h2 className="mb-2 font-semibold">By gift template</h2>
            {profit.byTemplate.length === 0 ? <p className="text-sm text-muted-foreground">No paid orders yet.</p> : (
              <table className="w-full text-sm"><thead className="text-left text-xs text-muted-foreground"><tr><th className="py-1">Template</th><th>Orders</th><th>Revenue</th><th>COGS</th><th className="text-right">Profit</th></tr></thead>
                <tbody className="divide-y">{profit.byTemplate.map((t) => (
                  <tr key={t.templateId ?? "none"}><td className="py-1.5">{t.templateId ? tname.get(t.templateId) ?? "Deleted template" : "No template / custom"}</td><td>{t.orders}</td><td>{formatINR(t.revenue)}</td><td>{formatINR(t.cogs)}</td><td className="text-right font-medium">{formatINR(t.profit)}</td></tr>
                ))}</tbody></table>
            )}
          </section>
        </>
      )}

      {tab === "expenses" && (
        <>
          <div className="flex justify-end"><Button onClick={() => setExpForm("new")}><Plus /> Expense</Button></div>
          {expenses.length === 0 ? <EmptyState title="No expenses logged" hint="Log packaging, delivery, printing and marketing spends. Stock purchases can add stock in the same step." /> : (
            <ul className="divide-y rounded-xl border bg-card">
              {expenses.map((e) => (
                <li key={e.id} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                  <span className="min-w-0 flex-1"><b className="capitalize">{e.category}</b> <span className="text-muted-foreground">· {e.note ?? "—"}</span><span className="block text-xs text-muted-foreground">{formatDateIST(e.spent_on)}</span></span>
                  {e.receipt_path && <a href={photoUrl(e.receipt_path)} target="_blank" rel="noreferrer" aria-label="Receipt"><Receipt className="size-4 text-muted-foreground" /></a>}
                  <b>{formatINR(e.amount_paise)}</b>
                  <Button size="icon-sm" variant="outline" aria-label="Edit expense" onClick={() => setExpForm(e)}><Pencil /></Button>
                  <Button size="icon-sm" variant="ghost" aria-label="Delete expense" disabled={pending} onClick={() => { if (confirm("Delete this expense?")) run(() => deleteExpense(e.id), { success: "Deleted" }); }}><Trash2 /></Button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {tab === "ambassadors" && (
        <>
          <div className="flex justify-end"><Button onClick={() => setAmbForm("new")}><Plus /> Ambassador</Button></div>
          {ambassadors.length === 0 ? <EmptyState title="No ambassadors yet" hint="Give friends a referral code. Their orders are tracked and commission is calculated for you." /> : (
            <ul className="grid gap-3 sm:grid-cols-2">
              {ambassadors.map((a) => {
                const mine = referred.filter((o) => o.ambassador_id === a.id && o.status !== "CANCELLED");
                const earned = mine.filter((o) => o.status !== "NEW");
                const owed = earned.filter((o) => !o.commission_paid).reduce((s, o) => s + o.commission_paise, 0);
                const paid = earned.filter((o) => o.commission_paid).reduce((s, o) => s + o.commission_paise, 0);
                return (
                  <li key={a.id} className="rounded-xl border bg-card p-4">
                    <div className="flex items-start justify-between">
                      <div><p className="font-semibold">{a.name} {!a.active && <span className="text-xs text-muted-foreground">(inactive)</span>}</p><p className="text-xs text-muted-foreground">Code <b>{a.code}</b> · {formatINR(a.commission_paise)}/order</p></div>
                      <div className="flex gap-1"><Button size="icon-sm" variant="outline" aria-label={`Edit ${a.name}`} onClick={() => setAmbForm(a)}><Pencil /></Button>
                        <Button size="icon-sm" variant="ghost" aria-label={`Delete ${a.name}`} disabled={pending} onClick={() => { if (confirm(`Delete ${a.name}?`)) run(() => deleteAmbassador(a.id), { success: "Deleted" }); }}><Trash2 /></Button></div>
                    </div>
                    <p className="mt-2 text-sm">{mine.length} order{mine.length === 1 ? "" : "s"} referred · owed <b className="text-amber-700">{formatINR(owed)}</b> · paid <b className="text-green-700">{formatINR(paid)}</b></p>
                    {earned.length > 0 && (
                      <ul className="mt-2 space-y-1 text-xs">{earned.map((o) => (
                        <li key={o.id} className="flex items-center justify-between"><span>{o.order_no} · {formatINR(o.commission_paise)}</span>
                          <Button size="xs" variant={o.commission_paid ? "ghost" : "outline"} disabled={pending} onClick={() => run(() => setCommissionPaid(o.id, !o.commission_paid))}>{o.commission_paid ? "Paid ✓ (undo)" : "Mark paid"}</Button></li>
                      ))}</ul>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}

      {expForm && <ExpenseForm key={expForm === "new" ? "new" : expForm.id} expense={expForm === "new" ? null : expForm} items={items} onClose={() => setExpForm(null)} />}
      {ambForm && <AmbassadorForm key={ambForm === "new" ? "new" : ambForm.id} ambassador={ambForm === "new" ? null : ambForm} onClose={() => setAmbForm(null)} />}
    </div>
  );
}

function Tile({ label, v, strong, muted }: { label: string; v: number; strong?: boolean; muted?: boolean }) {
  return (
    <div className={cn("rounded-xl border bg-card p-3", muted && "opacity-70")}>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={cn("text-lg font-semibold", strong && "text-primary", v < 0 && !strong && "text-destructive/80")}>{formatINR(v)}</p>
    </div>
  );
}
