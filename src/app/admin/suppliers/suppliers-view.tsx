"use client";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { MapPin, MessageCircle, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ExternalButton } from "@/components/link-button";
import { Field, NativeSelect } from "@/components/field";
import { FormDialog } from "@/components/form-dialog";
import { EmptyState } from "@/components/page-header";
import { SubmitButton } from "@/components/submit-button";
import { useAction } from "@/components/use-action";
import { buildWhatsAppLink } from "@/lib/whatsapp";
import { supplierSchema, type SupplierInput } from "@/schemas";
import { deleteSupplier, saveSupplier } from "@/actions/catalog";
import type { Supplier } from "@/types/db";

export function SuppliersView({ suppliers }: { suppliers: Supplier[] }) {
  const [editing, setEditing] = useState<Supplier | "new" | null>(null);
  return (
    <div className="space-y-3">
      <div className="flex justify-end"><Button onClick={() => setEditing("new")}><Plus /> Supplier</Button></div>
      {suppliers.length === 0 ? <EmptyState title="No suppliers yet" hint="Keep shop contacts, what they sell and price notes in one place." /> : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {suppliers.map((s) => (
            <li key={s.id} className="rounded-xl border bg-card p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold">{s.name}</p>
                  {s.contact_person && <p className="text-sm text-muted-foreground">{s.contact_person}</p>}
                  {s.rating ? <p className="mt-0.5 flex text-amber-500" aria-label={`${s.rating} out of 5`}>{Array.from({ length: s.rating }, (_, i) => <Star key={i} className="size-3.5 fill-current" />)}</p> : null}
                </div>
                <Button size="icon-sm" variant="outline" aria-label={`Edit ${s.name}`} onClick={() => setEditing(s)}><Pencil /></Button>
              </div>
              {s.location && <p className="mt-2 flex items-center gap-1 text-sm"><MapPin className="size-3.5 text-muted-foreground" />{s.location}</p>}
              {s.sells && <p className="mt-1 text-sm"><span className="text-muted-foreground">Sells:</span> {s.sells}</p>}
              {s.price_notes && <p className="mt-1 text-sm"><span className="text-muted-foreground">Prices:</span> {s.price_notes}</p>}
              {s.phone && <div className="mt-3 flex gap-2"><ExternalButton size="sm" variant="outline" href={buildWhatsAppLink(s.phone, `Hi ${s.contact_person ?? s.name}, `)}><MessageCircle /> WhatsApp</ExternalButton><ExternalButton size="sm" variant="ghost" href={`tel:+91${s.phone}`} target="_self">{s.phone}</ExternalButton></div>}
            </li>
          ))}
        </ul>
      )}
      {editing && <SupplierForm key={editing === "new" ? "new" : editing.id} supplier={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function SupplierForm({ supplier, onClose }: { supplier: Supplier | null; onClose: () => void }) {
  const { pending, run } = useAction();
  const { register, handleSubmit, formState: { errors } } = useForm<SupplierInput>({
    resolver: zodResolver(supplierSchema),
    defaultValues: { name: supplier?.name ?? "", contactPerson: supplier?.contact_person ?? "", phone: supplier?.phone ?? "", location: supplier?.location ?? "", sells: supplier?.sells ?? "", priceNotes: supplier?.price_notes ?? "", rating: supplier?.rating ? String(supplier.rating) : "" },
  });
  return (
    <FormDialog open onOpenChange={(o) => !o && onClose()} title={supplier ? "Edit supplier" : "New supplier"}>
      <form className="space-y-3" noValidate onSubmit={handleSubmit((v) => run(() => saveSupplier(supplier?.id ?? null, v), { success: "Saved", onDone: onClose }))}>
        <Field label="Shop / supplier name" htmlFor="s-name" error={errors.name?.message}><Input id="s-name" {...register("name")} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Contact person" htmlFor="s-cp"><Input id="s-cp" {...register("contactPerson")} /></Field>
          <Field label="Phone" htmlFor="s-ph" error={errors.phone?.message}><Input id="s-ph" type="tel" inputMode="numeric" {...register("phone")} /></Field>
          <Field label="Location" htmlFor="s-loc"><Input id="s-loc" {...register("location")} /></Field>
          <Field label="Rating" htmlFor="s-rt"><NativeSelect id="s-rt" {...register("rating")}><option value="">—</option>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} ★</option>)}</NativeSelect></Field>
        </div>
        <Field label="What they sell" htmlFor="s-sells"><Input id="s-sells" {...register("sells")} /></Field>
        <Field label="Price notes" htmlFor="s-pn"><Textarea id="s-pn" rows={2} {...register("priceNotes")} /></Field>
        <div className="flex items-center justify-between">
          {supplier ? <Button type="button" variant="destructive" size="sm" disabled={pending} onClick={() => { if (confirm("Delete this supplier?")) run(() => deleteSupplier(supplier.id), { success: "Deleted", onDone: onClose }); }}><Trash2 /> Delete</Button> : <span />}
          <SubmitButton pending={pending}>Save</SubmitButton>
        </div>
      </form>
    </FormDialog>
  );
}
