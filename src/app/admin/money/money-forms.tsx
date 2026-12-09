"use client";
import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Camera } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Field, NativeSelect } from "@/components/field";
import { FormDialog } from "@/components/form-dialog";
import { SubmitButton } from "@/components/submit-button";
import { useAction } from "@/components/use-action";
import { EXPENSE_CATEGORIES } from "@/lib/constants";
import { paiseToRupees } from "@/lib/money";
import { uploadPhoto } from "@/lib/photos";
import { todayIST } from "@/lib/time";
import { ambassadorSchema, expenseSchema, type AmbassadorInput, type ExpenseInput } from "@/schemas";
import { saveAmbassador, saveExpense, logStockPurchase } from "@/actions/money";
import type { Ambassador, Expense, Item } from "@/types/db";

export function ExpenseForm({ expense, items, onClose }: { expense: Expense | null; items: Pick<Item, "id" | "name" | "unit">[]; onClose: () => void }) {
  const { pending, run } = useAction();
  const file = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [itemId, setItemId] = useState("");
  const [qty, setQty] = useState("");
  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm<ExpenseInput>({
    resolver: zodResolver(expenseSchema),
    defaultValues: { spentOn: expense?.spent_on ?? todayIST(), category: (expense?.category ?? "stock") as ExpenseInput["category"], amount: expense ? String(paiseToRupees(expense.amount_paise)) : "", note: expense?.note ?? "", receiptPath: expense?.receipt_path ?? "" },
  });
  const category = watch("category");
  const receipt = watch("receiptPath");

  const submit = handleSubmit((v) => {
    if (!expense && v.category === "stock" && itemId) {
      return run(() => logStockPurchase({ itemId, qty, amount: v.amount, spentOn: v.spentOn, note: v.note }), { success: "Expense logged & stock increased", onDone: onClose });
    }
    run(() => saveExpense(expense?.id ?? null, v), { success: "Saved", onDone: onClose });
  });

  return (
    <FormDialog open onOpenChange={(o) => !o && onClose()} title={expense ? "Edit expense" : "New expense"}>
      <form className="space-y-3" noValidate onSubmit={submit}>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Date" htmlFor="e-date" error={errors.spentOn?.message}><Input id="e-date" type="date" max={todayIST()} {...register("spentOn")} /></Field>
          <Field label="Amount (₹)" htmlFor="e-amt" error={errors.amount?.message}><Input id="e-amt" inputMode="decimal" {...register("amount")} /></Field>
        </div>
        <Field label="Category" htmlFor="e-cat"><NativeSelect id="e-cat" {...register("category")}>{EXPENSE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}</NativeSelect></Field>
        {!expense && category === "stock" && (
          <div className="grid grid-cols-[1fr_5rem] gap-2 rounded-lg bg-muted/60 p-3">
            <Field label="Also add to stock of (optional)" htmlFor="e-item" className="col-span-2"><NativeSelect id="e-item" value={itemId} onChange={(e) => setItemId(e.target.value)}><option value="">— just log the expense —</option>{items.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}</NativeSelect></Field>
            {itemId && <Field label="Quantity bought" htmlFor="e-qty" className="col-span-2"><Input id="e-qty" inputMode="numeric" value={qty} onChange={(e) => setQty(e.target.value)} /></Field>}
          </div>
        )}
        <Field label="Note" htmlFor="e-note"><Input id="e-note" {...register("note")} /></Field>
        <div className="flex items-center gap-2">
          <input ref={file} type="file" accept="image/*" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; setUploading(true); try { setValue("receiptPath", await uploadPhoto(f, "receipts")); toast.success("Receipt attached"); } catch (err) { toast.error(err instanceof Error ? err.message : "Upload failed"); } finally { setUploading(false); } }} />
          <Button type="button" variant="outline" size="sm" disabled={uploading} onClick={() => file.current?.click()}><Camera /> {receipt ? "Replace receipt" : "Receipt photo"}</Button>
          {receipt && <span className="text-xs text-green-700">Attached ✓</span>}
        </div>
        <div className="flex justify-end"><SubmitButton pending={pending}>Save</SubmitButton></div>
      </form>
    </FormDialog>
  );
}

export function AmbassadorForm({ ambassador, onClose }: { ambassador: Ambassador | null; onClose: () => void }) {
  const { pending, run } = useAction();
  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm<AmbassadorInput>({
    resolver: zodResolver(ambassadorSchema),
    defaultValues: { name: ambassador?.name ?? "", phone: ambassador?.phone ?? "", code: ambassador?.code ?? "", commission: String(paiseToRupees(ambassador?.commission_paise ?? 3000)), active: ambassador?.active ?? true },
  });
  return (
    <FormDialog open onOpenChange={(o) => !o && onClose()} title={ambassador ? "Edit ambassador" : "New ambassador"}>
      <form className="space-y-3" noValidate onSubmit={handleSubmit((v) => run(() => saveAmbassador(ambassador?.id ?? null, v), { success: "Saved", onDone: onClose }))}>
        <Field label="Name" htmlFor="a-name" error={errors.name?.message}><Input id="a-name" {...register("name")} /></Field>
        <Field label="Phone" htmlFor="a-ph" error={errors.phone?.message}><Input id="a-ph" type="tel" inputMode="numeric" {...register("phone")} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Referral code" htmlFor="a-code" error={errors.code?.message} hint="Link: /order?ref=CODE"><Input id="a-code" autoCapitalize="characters" {...register("code")} /></Field>
          <Field label="Commission / order (₹)" htmlFor="a-com" error={errors.commission?.message}><Input id="a-com" inputMode="decimal" {...register("commission")} /></Field>
        </div>
        <label className="flex items-center gap-2 text-sm"><Switch checked={watch("active")} onCheckedChange={(c) => setValue("active", c)} /> Active</label>
        <div className="flex justify-end"><SubmitButton pending={pending}>Save</SubmitButton></div>
      </form>
    </FormDialog>
  );
}
