"use client";
import { useState } from "react";
import { AlertTriangle, History, Package, Pencil, Plus, SlidersHorizontal, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/page-header";
import { useAction } from "@/components/use-action";
import { calcMargin, totalCost } from "@/lib/margin";
import { formatINR } from "@/lib/money";
import { isLowStock } from "@/lib/stock";
import { formatDateTimeIST } from "@/lib/time";
import { photoUrl } from "@/lib/photos";
import { cn } from "@/lib/utils";
import { deleteGiftTemplate } from "@/actions/catalog";
import type { GiftTemplate, GiftTemplateItem, Item, StockMovement, Supplier } from "@/types/db";
import { ItemForm } from "./item-form";
import { StockDialog } from "./stock-dialog";
import { TemplateForm } from "./template-form";

type Tab = "items" | "bundles" | "history";

export function ProductsView({ items, suppliers, templates, templateItems, moves, isAdmin }: {
  items: Item[]; suppliers: Pick<Supplier, "id" | "name">[]; templates: GiftTemplate[]; templateItems: GiftTemplateItem[]; moves: StockMovement[]; isAdmin: boolean;
}) {
  const [tab, setTab] = useState<Tab>("items");
  const [q, setQ] = useState("");
  const [itemForm, setItemForm] = useState<Item | "new" | null>(null);
  const [tplForm, setTplForm] = useState<GiftTemplate | "new" | null>(null);
  const [stockFor, setStockFor] = useState<Item | null>(null);
  const { pending, run } = useAction();
  const byId = new Map(items.map((i) => [i.id, i]));
  const shown = items.filter((i) => i.name.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="space-y-4">
      <div role="tablist" className="inline-flex rounded-lg border bg-card p-0.5">
        {([["items", "Items", Package], ["bundles", "Gift bundles", Package], ["history", "Stock history", History]] as const).map(([k, label]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cn("rounded-md px-3 py-1.5 text-sm", tab === k && "bg-primary text-primary-foreground")}>{label}</button>
        ))}
      </div>

      {tab === "items" && (
        <>
          <div className="flex gap-2">
            <Input aria-label="Search items" placeholder="Search items…" value={q} onChange={(e) => setQ(e.target.value)} className="h-9" />
            <Button onClick={() => setItemForm("new")}><Plus /> Item</Button>
          </div>
          {items.length === 0 ? <EmptyState title="No items yet" hint="Add the things you buy: mugs, chocolates, plants, packaging…" /> : (
            <ul className="grid gap-2 sm:grid-cols-2">
              {shown.map((i) => {
                const low = isLowStock(i.stock_qty, i.reorder_level);
                return (
                  <li key={i.id} className="flex gap-3 rounded-xl border bg-card p-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={photoUrl(i.photo_path, `/placeholders/${i.category}.svg`)} alt="" className="size-16 shrink-0 rounded-lg border object-cover" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{i.name}</p>
                      <p className="text-xs text-muted-foreground capitalize">{i.category} · {formatINR(i.cost_paise)} each</p>
                      <p className="mt-1 flex items-center gap-1.5 text-sm">
                        <span className={cn("font-semibold", low && "text-destructive")}>{i.stock_qty} {i.unit}</span>
                        {low && <Badge variant="destructive" className="gap-1"><AlertTriangle className="size-3" /> Low</Badge>}
                      </p>
                    </div>
                    <div className="flex flex-col gap-1">
                      <Button size="icon-sm" variant="outline" aria-label={`Adjust stock of ${i.name}`} onClick={() => setStockFor(i)}><SlidersHorizontal /></Button>
                      <Button size="icon-sm" variant="outline" aria-label={`Edit ${i.name}`} onClick={() => setItemForm(i)}><Pencil /></Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}

      {tab === "bundles" && (
        <>
          <div className="flex justify-end"><Button onClick={() => setTplForm("new")} disabled={items.length === 0}><Plus /> Gift bundle</Button></div>
          {templates.length === 0 ? <EmptyState title="No gift bundles yet" hint={items.length ? "Combine items into a bundle like “Coffee Lover” to see cost, profit and margin." : "Add items first, then combine them into bundles."} /> : (
            <ul className="grid gap-3 sm:grid-cols-2">
              {templates.map((t) => {
                const parts = templateItems.filter((x) => x.template_id === t.id);
                const cost = totalCost(parts.map((p) => ({ qty: p.qty, unitCostPaise: byId.get(p.item_id)?.cost_paise ?? 0 })));
                const m = calcMargin(cost, t.price_paise);
                return (
                  <li key={t.id} className="rounded-xl border bg-card p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div><p className="font-semibold">{t.name}</p>{t.description && <p className="text-xs text-muted-foreground">{t.description}</p>}</div>
                      <div className="flex gap-1">
                        <Button size="icon-sm" variant="outline" aria-label={`Edit ${t.name}`} onClick={() => setTplForm(t)}><Pencil /></Button>
                        <Button size="icon-sm" variant="ghost" aria-label={`Delete ${t.name}`} disabled={pending} onClick={() => { if (confirm(`Delete “${t.name}”?`)) run(() => deleteGiftTemplate(t.id), { success: "Deleted" }); }}><Trash2 /></Button>
                      </div>
                    </div>
                    <p className="mt-2 text-sm text-muted-foreground">{parts.map((p) => `${p.qty}× ${byId.get(p.item_id)?.name ?? "?"}`).join(", ")}</p>
                    <dl className="mt-3 grid grid-cols-4 gap-1 rounded-lg bg-muted/60 p-2 text-center text-sm">
                      <div><dt className="text-[11px] text-muted-foreground">Cost</dt><dd className="font-semibold">{formatINR(m.cost)}</dd></div>
                      <div><dt className="text-[11px] text-muted-foreground">Price</dt><dd className="font-semibold">{formatINR(m.price)}</dd></div>
                      <div><dt className="text-[11px] text-muted-foreground">Profit</dt><dd className={cn("font-semibold", m.profit < 0 ? "text-destructive" : "text-green-700")}>{formatINR(m.profit)}</dd></div>
                      <div><dt className="text-[11px] text-muted-foreground">Margin</dt><dd className="font-semibold">{m.marginPct}%</dd></div>
                    </dl>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}

      {tab === "history" && (
        moves.length === 0 ? <EmptyState title="No stock movements yet" /> : (
          <ul className="divide-y rounded-xl border bg-card">
            {moves.map((m) => (
              <li key={m.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                <span><b>{byId.get(m.item_id)?.name ?? "Item"}</b> <span className="text-muted-foreground">· {m.reason.replaceAll("_", " ")}{m.note ? ` · ${m.note}` : ""}</span></span>
                <span className="shrink-0 text-right"><span className={m.delta < 0 ? "font-semibold text-destructive" : "font-semibold text-green-700"}>{m.delta > 0 ? "+" : ""}{m.delta}</span><span className="block text-xs text-muted-foreground">{formatDateTimeIST(m.created_at)}</span></span>
              </li>
            ))}
          </ul>
        )
      )}

      {itemForm && <ItemForm key={itemForm === "new" ? "new" : itemForm.id} item={itemForm === "new" ? null : itemForm} suppliers={suppliers} onClose={() => setItemForm(null)} canDelete={true} isAdmin={isAdmin} />}
      {tplForm && <TemplateForm key={tplForm === "new" ? "new" : tplForm.id} template={tplForm === "new" ? null : tplForm} parts={tplForm === "new" ? [] : templateItems.filter((x) => x.template_id === tplForm.id)} items={items} onClose={() => setTplForm(null)} />}
      {stockFor && <StockDialog item={stockFor} isAdmin={isAdmin} onClose={() => setStockFor(null)} />}
    </div>
  );
}

