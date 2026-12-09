"use client";
import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Camera, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field, NativeSelect } from "@/components/field";
import { FormDialog } from "@/components/form-dialog";
import { SubmitButton } from "@/components/submit-button";
import { useAction } from "@/components/use-action";
import { ITEM_CATEGORIES } from "@/lib/constants";
import { paiseToRupees } from "@/lib/money";
import { photoUrl, uploadPhoto } from "@/lib/photos";
import { itemSchema, type ItemInput } from "@/schemas";
import { deleteItem, saveItem } from "@/actions/catalog";
import type { Item, Supplier } from "@/types/db";

export function ItemForm({ item, suppliers, onClose }: { item: Item | null; suppliers: Pick<Supplier, "id" | "name">[]; onClose: () => void; canDelete?: boolean; isAdmin?: boolean }) {
  const { pending, run } = useAction();
  const file = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm<ItemInput>({
    resolver: zodResolver(itemSchema),
    defaultValues: {
      name: item?.name ?? "", category: (item?.category ?? "other") as ItemInput["category"], cost: item ? String(paiseToRupees(item.cost_paise)) : "",
      stockQty: String(item?.stock_qty ?? 0), unit: item?.unit ?? "pcs", reorderLevel: String(item?.reorder_level ?? 2),
      supplierId: item?.supplier_id ?? "", notes: item?.notes ?? "", photoPath: item?.photo_path ?? "",
    },
  });
  const photo = watch("photoPath");
  const category = watch("category");

  return (
    <FormDialog open onOpenChange={(o) => !o && onClose()} title={item ? "Edit item" : "New item"}>
      <form className="space-y-3" noValidate onSubmit={handleSubmit((v) => run(() => saveItem(item?.id ?? null, v), { success: "Saved", onDone: onClose }))}>
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photoUrl(photo, `/placeholders/${category}.svg`)} alt="" className="size-16 rounded-lg border object-cover" />
          <input ref={file} type="file" accept="image/*" hidden onChange={async (e) => {
            const f = e.target.files?.[0]; if (!f) return;
            setUploading(true);
            try { setValue("photoPath", await uploadPhoto(f, "items")); } catch (err) { toast.error(err instanceof Error ? err.message : "Upload failed"); } finally { setUploading(false); }
          }} />
          <Button type="button" variant="outline" size="sm" disabled={uploading} onClick={() => file.current?.click()}><Camera /> {uploading ? "Uploading…" : "Photo"}</Button>
        </div>
        <Field label="Name" htmlFor="i-name" error={errors.name?.message}><Input id="i-name" {...register("name")} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Category" htmlFor="i-cat"><NativeSelect id="i-cat" {...register("category")}>{ITEM_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}</NativeSelect></Field>
          <Field label="Cost price (₹)" htmlFor="i-cost" error={errors.cost?.message}><Input id="i-cost" inputMode="decimal" {...register("cost")} /></Field>
          {!item && <Field label="Opening stock" htmlFor="i-stock" error={errors.stockQty?.message}><Input id="i-stock" inputMode="numeric" {...register("stockQty")} /></Field>}
          <Field label="Unit" htmlFor="i-unit" error={errors.unit?.message}><Input id="i-unit" {...register("unit")} /></Field>
          <Field label="Reorder level" htmlFor="i-re" error={errors.reorderLevel?.message} hint="Warn when stock hits this"><Input id="i-re" inputMode="numeric" {...register("reorderLevel")} /></Field>
          <Field label="Supplier" htmlFor="i-sup"><NativeSelect id="i-sup" {...register("supplierId")}><option value="">—</option>{suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</NativeSelect></Field>
        </div>
        <Field label="Notes" htmlFor="i-notes"><Textarea id="i-notes" rows={2} {...register("notes")} /></Field>
        <div className="flex items-center justify-between pt-1">
          {item ? <Button type="button" variant="destructive" size="sm" disabled={pending} onClick={() => { if (confirm(`Delete “${item.name}”?`)) run(() => deleteItem(item.id), { success: "Deleted", onDone: onClose }); }}><Trash2 /> Delete</Button> : <span />}
          <SubmitButton pending={pending}>Save</SubmitButton>
        </div>
      </form>
    </FormDialog>
  );
}
