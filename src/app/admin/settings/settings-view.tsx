"use client";
import { useState } from "react";
import { Controller, useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Download, Plus, Trash2 } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Field, NativeSelect } from "@/components/field";
import { SectionCard } from "@/components/section-card";
import { SubmitButton } from "@/components/submit-button";
import { useAction } from "@/components/use-action";
import { paiseToRupees } from "@/lib/money";
import { cn } from "@/lib/utils";
import { settingsSchema, type SettingsInput } from "@/schemas";
import { deleteTemplate, inviteStaff, removeInvite, saveSettings, saveTemplate } from "@/actions/settings";
import type { MessageTemplate, Profile, Settings } from "@/types/db";

export function SettingsView({ settings, templates, invites, team }: { settings: Settings; templates: MessageTemplate[]; invites: { id: string; email: string; role: string }[]; team: Profile[] }) {
  return (
    <div className="space-y-4">
      <BusinessForm settings={settings} />
      <TemplatesEditor templates={templates} />
      <TeamCard invites={invites} team={team} />
      <SectionCard title="Export data (CSV)">
        <div className="flex flex-wrap gap-2">
          {["orders", "items", "expenses", "ideas"].map((k) => (
            <a key={k} href={`/api/export/${k}`} className={cn(buttonVariants({ variant: "outline" }), "capitalize")}><Download /> {k}</a>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}

function BusinessForm({ settings: s }: { settings: Settings }) {
  const { pending, run } = useAction();
  const { register, control, handleSubmit, formState: { errors } } = useForm<SettingsInput>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      businessName: s.business_name, whatsappNumber: s.whatsapp_number, upiId: s.upi_id, payeeName: s.payee_name,
      tiers: s.tiers.map((t) => ({ label: t.label, price: String(paiseToRupees(t.price_paise)) })), allowCustomTier: s.allow_custom_tier,
      advancePercent: String(s.advance_percent), goal: String(paiseToRupees(s.goal_paise)), goalEndDate: s.goal_end_date, orderCutoffDate: s.order_cutoff_date ?? "",
    },
  });
  const tiers = useFieldArray({ control, name: "tiers" });
  return (
    <form noValidate onSubmit={handleSubmit((v) => run(() => saveSettings(v), { success: "Settings saved" }))} className="space-y-4">
      <SectionCard title="Business & payments">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Business name" htmlFor="st-bn" error={errors.businessName?.message}><Input id="st-bn" {...register("businessName")} /></Field>
          <Field label="My WhatsApp number" htmlFor="st-wa" error={errors.whatsappNumber?.message} hint="Buyers' orders arrive here"><Input id="st-wa" type="tel" inputMode="numeric" {...register("whatsappNumber")} /></Field>
          <Field label="UPI ID" htmlFor="st-upi" error={errors.upiId?.message}><Input id="st-upi" {...register("upiId")} placeholder="name@bank" /></Field>
          <Field label="UPI payee name" htmlFor="st-pn" error={errors.payeeName?.message}><Input id="st-pn" {...register("payeeName")} /></Field>
          <Field label="Advance %" htmlFor="st-adv" error={errors.advancePercent?.message}><Input id="st-adv" inputMode="numeric" {...register("advancePercent")} /></Field>
          <Field label="Order cutoff date" htmlFor="st-cut" hint="No deliveries after this date"><Input id="st-cut" type="date" {...register("orderCutoffDate")} /></Field>
        </div>
      </SectionCard>
      <SectionCard title="Gift tiers" actions={<Button type="button" size="sm" variant="outline" onClick={() => tiers.append({ label: "", price: "" })} disabled={tiers.fields.length >= 6}><Plus /> Tier</Button>}>
        <div className="space-y-2">
          {tiers.fields.map((f, i) => (
            <div key={f.id} className="flex items-start gap-2">
              <Field label="Label" htmlFor={`t-l-${i}`} error={errors.tiers?.[i]?.label?.message} className="flex-1"><Input id={`t-l-${i}`} {...register(`tiers.${i}.label`)} /></Field>
              <Field label="Price (₹)" htmlFor={`t-p-${i}`} error={errors.tiers?.[i]?.price?.message} className="w-28"><Input id={`t-p-${i}`} inputMode="decimal" {...register(`tiers.${i}.price`)} /></Field>
              <Button type="button" size="icon" variant="ghost" className="mt-6" aria-label="Remove tier" onClick={() => tiers.remove(i)} disabled={tiers.fields.length <= 1}><Trash2 /></Button>
            </div>
          ))}
        </div>
        <label className="mt-3 flex items-center gap-2 text-sm"><Controller control={control} name="allowCustomTier" render={({ field }) => <Switch checked={field.value} onCheckedChange={field.onChange} />} /> Allow a “Custom” amount</label>
      </SectionCard>
      <SectionCard title="Profit goal">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Goal (₹)" htmlFor="st-goal" error={errors.goal?.message}><Input id="st-goal" inputMode="decimal" {...register("goal")} /></Field>
          <Field label="Goal end date" htmlFor="st-ge" error={errors.goalEndDate?.message}><Input id="st-ge" type="date" {...register("goalEndDate")} /></Field>
        </div>
      </SectionCard>
      <div className="sticky bottom-20 flex justify-end md:bottom-4"><SubmitButton pending={pending} size="lg" className="shadow-lg">Save settings</SubmitButton></div>
    </form>
  );
}

const PLACEHOLDERS = "Placeholders: {buyer} {colleague} {order_no} {amount} {advance} {balance} {upi_id} {business} {status_link}. Gift notes: {colleague} {likes_list} {likes_phrase} {funny_line}";

function TemplatesEditor({ templates }: { templates: MessageTemplate[] }) {
  const [adding, setAdding] = useState<"whatsapp" | "gift_note" | null>(null);
  return (
    <SectionCard title="Message & gift-note templates" actions={
      <div className="flex gap-1"><Button size="sm" variant="outline" onClick={() => setAdding("whatsapp")}><Plus /> WhatsApp</Button><Button size="sm" variant="outline" onClick={() => setAdding("gift_note")}><Plus /> Note</Button></div>
    }>
      <p className="mb-3 text-xs text-muted-foreground">{PLACEHOLDERS}</p>
      <div className="space-y-3">
        {templates.map((t) => <TemplateRow key={t.id} t={t} />)}
        {adding && <TemplateRow key="new" t={{ kind: adding, title: "", body: "" }} onDone={() => setAdding(null)} />}
      </div>
    </SectionCard>
  );
}

function TemplateRow({ t, onDone }: { t: Pick<MessageTemplate, "kind" | "title" | "body"> & { id?: string }; onDone?: () => void }) {
  const { pending, run } = useAction();
  const [title, setTitle] = useState(t.title);
  const [body, setBody] = useState(t.body);
  return (
    <div className="rounded-lg border p-3">
      <div className="mb-2 flex items-center gap-2"><span className="rounded bg-muted px-1.5 py-0.5 text-[10px] uppercase">{t.kind === "whatsapp" ? "WhatsApp" : "Gift note"}</span><Input aria-label="Template title" value={title} onChange={(e) => setTitle(e.target.value)} className="h-8" /></div>
      <Textarea aria-label="Template body" rows={3} value={body} onChange={(e) => setBody(e.target.value)} />
      <div className="mt-2 flex justify-between">
        <SubmitButton pending={pending} type="button" size="sm" onClick={() => run(() => saveTemplate({ id: t.id, kind: t.kind, title, body }), { success: "Template saved", onDone })}>Save</SubmitButton>
        {t.id ? <Button size="sm" variant="ghost" disabled={pending} onClick={() => { if (confirm("Delete template?")) run(() => deleteTemplate(t.id!), { success: "Deleted" }); }}><Trash2 /></Button> : <Button size="sm" variant="ghost" onClick={onDone}>Cancel</Button>}
      </div>
    </div>
  );
}

function TeamCard({ invites, team }: { invites: { id: string; email: string; role: string }[]; team: Profile[] }) {
  const { pending, run } = useAction();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("helper");
  return (
    <SectionCard title="Team">
      <p className="mb-2 text-xs text-muted-foreground">Helpers can manage orders and stock but can&apos;t see profit, money or settings. They sign in with their email via the magic link.</p>
      <ul className="mb-3 divide-y rounded-lg border text-sm">
        {team.map((p) => <li key={p.id} className="flex justify-between px-3 py-2"><span>{p.email}</span><span className="text-muted-foreground">{p.role}</span></li>)}
        {invites.filter((i) => !team.some((p) => p.email === i.email)).map((i) => (
          <li key={i.id} className="flex items-center justify-between px-3 py-2"><span>{i.email} <span className="text-xs text-muted-foreground">(invited)</span></span>
            <span className="flex items-center gap-2 text-muted-foreground">{i.role}<Button size="icon-xs" variant="ghost" aria-label="Remove invite" disabled={pending} onClick={() => run(() => removeInvite(i.id))}><Trash2 /></Button></span></li>
        ))}
      </ul>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); run(() => inviteStaff({ email, role }), { success: "Invited", onDone: () => setEmail("") }); }}>
        <Input aria-label="Invite email" type="email" required placeholder="helper@email.com" value={email} onChange={(e) => setEmail(e.target.value)} />
        <NativeSelect aria-label="Role" value={role} onChange={(e) => setRole(e.target.value)} className="w-28"><option value="helper">Helper</option><option value="admin">Admin</option></NativeSelect>
        <SubmitButton pending={pending}>Invite</SubmitButton>
      </form>
    </SectionCard>
  );
}
