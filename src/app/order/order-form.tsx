"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field } from "@/components/field";
import { SubmitButton } from "@/components/submit-button";
import { LIKES } from "@/lib/constants";
import { formatINR } from "@/lib/money";
import { cn } from "@/lib/utils";
import { makePublicOrderSchema, type PublicOrderInput } from "@/schemas";
import { placePublicOrder } from "@/actions/orders";
import type { Tier } from "@/types/db";

interface Ctx { today: string; cutoff: string | null; tiers: Tier[]; allowCustom: boolean; advancePercent: number }

export function OrderForm({ ctx, defaultRef }: { ctx: Ctx; defaultRef: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [formError, setFormError] = useState<string>();
  const schema = makePublicOrderSchema({ today: ctx.today, cutoff: ctx.cutoff, tiers: ctx.tiers.map((t) => t.label), allowCustom: ctx.allowCustom });
  const { register, control, handleSubmit, watch, formState: { errors } } = useForm<PublicOrderInput>({
    resolver: zodResolver(schema),
    defaultValues: {
      buyerName: "", buyerPhone: "", company: "", colleagueName: "", likes: [], likesOther: "", funnyDetail: "",
      tier: ctx.tiers[1]?.label ?? ctx.tiers[0]?.label ?? "", customAmount: "", deliveryDate: "", deliveryType: "delivery",
      address: "", notes: "", refCode: defaultRef, website: "",
    },
  });
  const likes = watch("likes");
  const tier = watch("tier");
  const deliveryType = watch("deliveryType");

  const onSubmit = handleSubmit((values) => {
    setFormError(undefined);
    start(async () => {
      const r = await placePublicOrder(values);
      if (r.ok) router.push(`/order/done/${r.data.token}`);
      else { setFormError(r.error); toast.error(r.error); }
    });
  });

  const tierOptions = [
    ...ctx.tiers.map((t) => ({ value: t.label, title: formatINR(t.price_paise), sub: t.label })),
    ...(ctx.allowCustom ? [{ value: "custom", title: "Custom", sub: "Your budget" }] : []),
  ];

  return (
    <form onSubmit={onSubmit} className="space-y-6" noValidate>
      <Section title="About you">
        <Field label="Your name" htmlFor="buyerName" error={errors.buyerName?.message}>
          <Input id="buyerName" autoComplete="name" {...register("buyerName")} />
        </Field>
        <Field label="Your WhatsApp number" htmlFor="buyerPhone" error={errors.buyerPhone?.message} hint="10-digit Indian mobile number">
          <Input id="buyerPhone" type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="98765 43210" {...register("buyerPhone")} />
        </Field>
        <Field label="Office / company" htmlFor="company" error={errors.company?.message}>
          <Input id="company" autoComplete="organization" {...register("company")} />
        </Field>
      </Section>

      <Section title="About your colleague 🎁">
        <Field label="Colleague's name" htmlFor="colleagueName" error={errors.colleagueName?.message}>
          <Input id="colleagueName" {...register("colleagueName")} />
        </Field>
        <Field label="What do they love?" error={errors.likes?.message as string | undefined}>
          <Controller
            control={control}
            name="likes"
            render={({ field }) => (
              <div className="flex flex-wrap gap-2" role="group" aria-label="What do they love?">
                {LIKES.map((l) => {
                  const on = field.value.includes(l);
                  return (
                    <button key={l} type="button" aria-pressed={on}
                      onClick={() => field.onChange(on ? field.value.filter((x) => x !== l) : [...field.value, l])}
                      className={cn("min-h-9 rounded-full border px-3.5 text-sm transition-colors", on ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-muted")}>
                      {l}
                    </button>
                  );
                })}
              </div>
            )}
          />
        </Field>
        {likes.includes("Other") && (
          <Field label="What else do they love?" htmlFor="likesOther" error={errors.likesOther?.message}>
            <Input id="likesOther" {...register("likesOther")} />
          </Field>
        )}
        <Field label="One funny or sweet thing about them at work" htmlFor="funnyDetail" error={errors.funnyDetail?.message} hint="We'll weave this into the gift note.">
          <Textarea id="funnyDetail" rows={3} placeholder="e.g. Always steals the last biscuit but shares the best memes" {...register("funnyDetail")} />
        </Field>
      </Section>

      <Section title="Pick a gift">
        <Field label="Gift tier" error={errors.tier?.message}>
          <Controller
            control={control}
            name="tier"
            render={({ field }) => (
              <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Gift tier">
                {tierOptions.map((o) => (
                  <button key={o.value} type="button" role="radio" aria-checked={field.value === o.value} onClick={() => field.onChange(o.value)}
                    className={cn("rounded-xl border p-3 text-left transition-colors", field.value === o.value ? "border-primary bg-primary/10 ring-2 ring-primary/40" : "bg-card hover:bg-muted")}>
                    <div className="text-lg font-semibold">{o.title}</div>
                    <div className="text-xs text-muted-foreground">{o.sub}</div>
                  </button>
                ))}
              </div>
            )}
          />
        </Field>
        {tier === "custom" && (
          <Field label="Your budget (₹)" htmlFor="customAmount" error={errors.customAmount?.message}>
            <Input id="customAmount" inputMode="decimal" placeholder="500" {...register("customAmount")} />
          </Field>
        )}
        <p className="text-xs text-muted-foreground">{ctx.advancePercent}% advance via UPI confirms your order; the rest on delivery.</p>
      </Section>

      <Section title="Delivery">
        <Field label="Deliver by" htmlFor="deliveryDate" error={errors.deliveryDate?.message} hint={ctx.cutoff ? `Last delivery date: ${ctx.cutoff}` : undefined}>
          <Input id="deliveryDate" type="date" min={ctx.today} max={ctx.cutoff ?? undefined} {...register("deliveryDate")} />
        </Field>
        <Controller
          control={control}
          name="deliveryType"
          render={({ field }) => (
            <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Delivery or pickup">
              {(["delivery", "pickup"] as const).map((v) => (
                <button key={v} type="button" role="radio" aria-checked={field.value === v} onClick={() => field.onChange(v)}
                  className={cn("rounded-xl border p-2.5 text-sm font-medium", field.value === v ? "border-primary bg-primary/10" : "bg-card hover:bg-muted")}>
                  {v === "delivery" ? "Deliver to me" : "I'll pick up"}
                </button>
              ))}
            </div>
          )}
        />
        {deliveryType === "delivery" && (
          <Field label="Delivery address" htmlFor="address" error={errors.address?.message}>
            <Textarea id="address" rows={2} autoComplete="street-address" {...register("address")} />
          </Field>
        )}
        <Field label="Anything else? (optional)" htmlFor="notes" error={errors.notes?.message}>
          <Textarea id="notes" rows={2} {...register("notes")} />
        </Field>
        <Field label="Referral code (optional)" htmlFor="refCode" error={errors.refCode?.message}>
          <Input id="refCode" autoCapitalize="characters" {...register("refCode")} />
        </Field>
      </Section>

      {/* Honeypot: invisible to people, bots fill it in. */}
      <div aria-hidden className="absolute left-[-9999px] h-0 w-0 overflow-hidden">
        <label>Website<input type="text" tabIndex={-1} autoComplete="off" {...register("website")} /></label>
      </div>

      {formError && <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{formError}</p>}
      <SubmitButton pending={pending} size="lg" className="h-12 w-full text-base">Place order 🎄</SubmitButton>
    </form>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4 rounded-2xl border bg-card p-4 shadow-sm">
      <h2 className="font-semibold">{title}</h2>
      {children}
    </section>
  );
}
