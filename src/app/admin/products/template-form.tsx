"use client";
import { useState } from "react";
import { Minus, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field, NativeSelect } from "@/components/field";
import { FormDialog } from "@/components/form-dialog";
import { SubmitButton } from "@/components/submit-button";
import { useAction } from "@/components/use-action";
import { calcMargin, totalCost } from "@/lib/margin";
import { formatINR, paiseToRupees, parseRupees } from "@/lib/money";
import { saveGiftTemplate } from "@/actions/catalog";
import type { GiftTemplate, GiftTemplateItem, Item } from "@/types/db";

export function TemplateForm({ template, parts, items, onClose }: { template: GiftTemplate | null; parts: GiftTemplateItem[]; items: Item[]; onClose: () => void }) {
  const { pending, run } = useAction();
  const [name, setName] = useState(template?.name ?? "");
  const [description, setDescription] = useState(template?.description ?? "");
  const [price, setPrice] = useState(template ? String(paiseToRupees(template.price_paise)) : "");
  const [lines, setLines] = useState(parts.map((p) => ({ itemId: p.item_id, qty: p.qty })));
  const byId = new Map(items.map((i) => [i.id, i]));
  const cost = totalCost(lines.map((l) => ({ qty: l.qty, unitCostPaise: byId.get(l.itemId)?.cost_paise ?? 0 })));
  const m = calcMargin(cost, parseRupees(price) ?? 0);

  return (
    <FormDialog open onOpenChange={(o) => !o && onClose()} title={template ? "Edit gift bundle" : "New gift bundle"}>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); run(() => saveGiftTemplate(template?.id ?? null, { name, description, price, items: lines }), { success: "Saved", onDone: onClose }); }}>
        <Field label="Name" htmlFor="t-name"><Input id="t-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Coffee Lover" /></Field>
        <Field label="Description" htmlFor="t-desc"><Textarea id="t-desc" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} /></Field>
        <Field label="Selling price (₹)" htmlFor="t-price"><Input id="t-price" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} /></Field>
        <div>
          <p className="mb-1.5 text-sm font-medium">Items</p>
          <ul className="space-y-1.5">
            {lines.map((l) => (
              <li key={l.itemId} className="flex items-center gap-2 rounded-lg border px-2 py-1.5 text-sm">
                <span className="min-w-0 flex-1 truncate">{byId.get(l.itemId)?.name}</span>
                <Button type="button" size="icon-xs" variant="outline" aria-label="Less" onClick={() => setLines((p) => p.map((x) => x.itemId === l.itemId ? { ...x, qty: Math.max(1, x.qty - 1) } : x))}><Minus /></Button>
                <span className="w-5 text-center">{l.qty}</span>
                <Button type="button" size="icon-xs" variant="outline" aria-label="More" onClick={() => setLines((p) => p.map((x) => x.itemId === l.itemId ? { ...x, qty: x.qty + 1 } : x))}><Plus /></Button>
                <Button type="button" size="icon-xs" variant="ghost" aria-label="Remove" onClick={() => setLines((p) => p.filter((x) => x.itemId !== l.itemId))}><Trash2 /></Button>
              </li>
            ))}
          </ul>
          <NativeSelect aria-label="Add item" className="mt-2" value="" onChange={(e) => { const id = e.target.value; if (id && !lines.some((l) => l.itemId === id)) setLines((p) => [...p, { itemId: id, qty: 1 }]); }}>
            <option value="">+ Add item…</option>
            {items.filter((i) => !lines.some((l) => l.itemId === i.id)).map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
          </NativeSelect>
        </div>
        <p className="rounded-lg bg-muted/60 p-2 text-center text-sm">Cost <b>{formatINR(m.cost)}</b> · Profit <b className={m.profit < 0 ? "text-destructive" : "text-green-700"}>{formatINR(m.profit)}</b> · Margin <b>{m.marginPct}%</b></p>
        <div className="flex justify-end"><SubmitButton pending={pending}>Save bundle</SubmitButton></div>
      </form>
    </FormDialog>
  );
}
