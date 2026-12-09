"use client";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Input } from "@/components/ui/input";
import { Field, NativeSelect } from "@/components/field";
import { FormDialog } from "@/components/form-dialog";
import { SubmitButton } from "@/components/submit-button";
import { useAction } from "@/components/use-action";
import { stockAdjustSchema, stockPurchaseSchema } from "@/schemas";
import { todayIST } from "@/lib/time";
import { adjustStock } from "@/actions/catalog";
import { logStockPurchase } from "@/actions/money";
import type { Item } from "@/types/db";

const formSchema = z.object({
  mode: z.enum(["purchase", "damaged", "correction"]),
  qty: z.string().regex(/^-?[1-9]\d*$/, "Whole number, e.g. 12 or -2"),
  amount: z.string().trim().optional(),
  note: z.string().max(200).optional(),
});
type Form = z.infer<typeof formSchema>;

/** Add stock (optionally logging the purchase as an expense) or fix it with a reason. */
export function StockDialog({ item, isAdmin, onClose }: { item: Item; isAdmin: boolean; onClose: () => void }) {
  const { pending, run } = useAction();
  const { register, handleSubmit, watch, formState: { errors } } = useForm<Form>({ resolver: zodResolver(formSchema), defaultValues: { mode: "purchase", qty: "", amount: "", note: "" } });
  const mode = watch("mode");

  const submit = handleSubmit((v) => {
    if (v.mode === "purchase" && v.amount && isAdmin) {
      const p = stockPurchaseSchema.safeParse({ itemId: item.id, qty: v.qty, amount: v.amount, spentOn: todayIST(), note: v.note });
      if (!p.success) return void run(async () => ({ ok: false as const, error: p.error.issues[0].message }));
      return run(() => logStockPurchase(p.data), { success: "Stock added & expense logged", onDone: onClose });
    }
    const delta = v.mode === "damaged" ? `-${Math.abs(Number(v.qty))}` : v.qty;
    const p = stockAdjustSchema.safeParse({ itemId: item.id, delta, reason: v.mode, note: v.note });
    if (!p.success) return void run(async () => ({ ok: false as const, error: p.error.issues[0].message }));
    run(() => adjustStock(p.data), { success: "Stock updated", onDone: onClose });
  });

  return (
    <FormDialog open onOpenChange={(o) => !o && onClose()} title={`Stock · ${item.name}`}>
      <p className="text-sm text-muted-foreground">Current: <b>{item.stock_qty} {item.unit}</b></p>
      <form className="space-y-3" noValidate onSubmit={submit}>
        <Field label="What happened?" htmlFor="s-mode">
          <NativeSelect id="s-mode" {...register("mode")}>
            <option value="purchase">Bought more (purchase)</option>
            <option value="damaged">Damaged / lost</option>
            <option value="correction">Correction (count was wrong)</option>
          </NativeSelect>
        </Field>
        <Field label={mode === "correction" ? "Change (use − to reduce)" : "Quantity"} htmlFor="s-qty" error={errors.qty?.message}><Input id="s-qty" inputMode="numeric" {...register("qty")} /></Field>
        {mode === "purchase" && isAdmin && <Field label="Total paid (₹) – optional" htmlFor="s-amt" hint="Also logs a ‘stock’ expense in one step"><Input id="s-amt" inputMode="decimal" {...register("amount")} /></Field>}
        <Field label="Note" htmlFor="s-note"><Input id="s-note" {...register("note")} /></Field>
        <div className="flex justify-end"><SubmitButton pending={pending}>Update stock</SubmitButton></div>
      </form>
    </FormDialog>
  );
}
