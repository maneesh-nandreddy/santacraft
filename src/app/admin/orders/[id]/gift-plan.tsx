"use client";
import { useMemo, useState } from "react";
import { Lock, Minus, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/field";
import { SectionCard } from "@/components/section-card";
import { useAction } from "@/components/use-action";
import { calcMargin } from "@/lib/margin";
import { formatINR } from "@/lib/money";
import { applyGiftTemplate, saveGiftPlan } from "@/actions/orders";
import type { GiftTemplate, GiftTemplateItem, Item, OrderItem } from "@/types/db";

type Line = { itemId: string; qty: number };

export function GiftPlan({ orderId, price, locked, isAdmin, lines, items, templates, templateItems, templateId }: {
  orderId: string; price: number; locked: boolean; isAdmin: boolean; lines: OrderItem[]; items: Item[];
  templates: GiftTemplate[]; templateItems: GiftTemplateItem[]; templateId: string | null;
}) {
  const { pending, run } = useAction();
  const toLines = (ls: OrderItem[]): Line[] => ls.filter((l) => l.item_id).map((l) => ({ itemId: l.item_id!, qty: l.qty }));
  const [plan, setPlan] = useState<Line[]>(() => toLines(lines));
  const [prev, setPrev] = useState(lines);
  if (prev !== lines) { setPrev(lines); setPlan(toLines(lines)); }
  const [tpl, setTpl] = useState(templateId ?? "");
  const [adding, setAdding] = useState("");

  const byId = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);
  const cost = plan.reduce((s, l) => s + l.qty * (byId.get(l.itemId)?.cost_paise ?? 0), 0);
  const m = calcMargin(cost, price);
  const dirty = JSON.stringify(plan) !== JSON.stringify(toLines(lines));

  const setQty = (id: string, d: number) => setPlan((p) => p.map((l) => (l.itemId === id ? { ...l, qty: Math.max(1, l.qty + d) } : l)));
  const add = (id: string) => { if (!id) return; setPlan((p) => (p.some((l) => l.itemId === id) ? p.map((l) => (l.itemId === id ? { ...l, qty: l.qty + 1 } : l)) : [...p, { itemId: id, qty: 1 }])); setAdding(""); };

  return (
    <SectionCard title="Gift plan" actions={locked ? <span className="flex items-center gap-1 text-xs text-muted-foreground"><Lock className="size-3" /> Stock deducted</span> : null}>
      {!locked && templates.length > 0 && (
        <div className="mb-3 flex gap-2">
          <NativeSelect aria-label="Gift template" value={tpl} onChange={(e) => setTpl(e.target.value)}>
            <option value="">Start from a template…</option>
            {templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </NativeSelect>
          <Button variant="outline" disabled={!tpl || pending} onClick={() => {
            setPlan(templateItems.filter((t) => t.template_id === tpl).map((t) => ({ itemId: t.item_id, qty: t.qty })));
            run(() => applyGiftTemplate(orderId, tpl), { success: "Template applied" });
          }}>Use</Button>
        </div>
      )}

      {plan.length === 0 ? <p className="py-3 text-sm text-muted-foreground">No items yet. Pick a template or add items from your inventory.</p> : (
        <ul className="divide-y rounded-lg border">
          {plan.map((l) => {
            const it = byId.get(l.itemId);
            const short = it && l.qty > it.stock_qty;
            return (
              <li key={l.itemId} className="flex items-center gap-2 px-3 py-2 text-sm">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{it?.name ?? "Removed item"}</p>
                  <p className={short && !locked ? "text-xs text-destructive" : "text-xs text-muted-foreground"}>
                    {it ? `${it.stock_qty} ${it.unit} in stock${short && !locked ? " – not enough!" : ""}` : ""}{isAdmin && it ? ` · ${formatINR(it.cost_paise)} each` : ""}
                  </p>
                </div>
                {locked ? <span>× {l.qty}</span> : (
                  <div className="flex items-center gap-1">
                    <Button size="icon-sm" variant="outline" aria-label="Decrease" onClick={() => setQty(l.itemId, -1)}><Minus /></Button>
                    <span className="w-6 text-center tabular-nums">{l.qty}</span>
                    <Button size="icon-sm" variant="outline" aria-label="Increase" onClick={() => setQty(l.itemId, 1)}><Plus /></Button>
                    <Button size="icon-sm" variant="ghost" aria-label="Remove" onClick={() => setPlan((p) => p.filter((x) => x.itemId !== l.itemId))}><Trash2 /></Button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {!locked && (
        <div className="mt-3 flex flex-wrap gap-2">
          <NativeSelect aria-label="Add item" value={adding} onChange={(e) => add(e.target.value)} className="min-w-44 flex-1">
            <option value="">+ Add item from inventory…</option>
            {items.map((i) => <option key={i.id} value={i.id}>{i.name} ({i.stock_qty} {i.unit})</option>)}
          </NativeSelect>
          <Button disabled={!dirty || pending} onClick={() => run(() => saveGiftPlan({ orderId, items: plan }), { success: "Gift plan saved" })}>Save plan</Button>
        </div>
      )}

      {isAdmin && (
        <dl className="mt-4 grid grid-cols-4 gap-2 rounded-lg bg-muted/60 p-3 text-center text-sm" aria-label="Margin">
          <div><dt className="text-xs text-muted-foreground">Cost</dt><dd className="font-semibold">{formatINR(m.cost)}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Price</dt><dd className="font-semibold">{formatINR(m.price)}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Profit</dt><dd className={m.profit < 0 ? "font-semibold text-destructive" : "font-semibold text-green-700"}>{formatINR(m.profit)}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Margin</dt><dd className="font-semibold">{m.marginPct}%</dd></div>
        </dl>
      )}
    </SectionCard>
  );
}
