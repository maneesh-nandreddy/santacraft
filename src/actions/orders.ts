"use server";
import { z } from "zod";
import { createServiceClient } from "@/lib/supabase/admin";
import { clientKey } from "@/lib/rate";
import { advanceAmount, parseRupees } from "@/lib/money";
import { normalizeIndianPhone } from "@/lib/phone";
import { todayIST } from "@/lib/time";
import { makePublicOrderSchema, orderStatusSchema, paymentSchema } from "@/schemas";
import type { Settings } from "@/types/db";
import { asStaff, dbErr, done, fail, firstIssue, parse, type Result } from "./_util";

/** PUBLIC: place an order from /order. Runs with the service role after validation + rate limiting. */
export async function placePublicOrder(raw: unknown): Promise<Result<{ token: string }>> {
  try {
    if (typeof raw === "object" && raw && (raw as { website?: string }).website) return fail("Could not place the order. Please try again.");
    const svc = createServiceClient();

    const key = await clientKey("order");
    const { data: allowed } = await svc.rpc("rate_limit_hit", { p_key: key, p_max: 6, p_window_secs: 3600 });
    if (allowed === false) return fail("Too many orders from this device. Please try again in a while or WhatsApp us directly.");

    const { data: s } = await svc.from("settings").select("*").eq("id", 1).single<Settings>();
    if (!s) return fail("Shop is not set up yet");
    const schema = makePublicOrderSchema({
      today: todayIST(), cutoff: s.order_cutoff_date, tiers: s.tiers.map((t) => t.label), allowCustom: s.allow_custom_tier,
    });
    const p = schema.safeParse(raw);
    if (!p.success) return fail(firstIssue(p.error));
    const v = p.data;

    const phone = normalizeIndianPhone(v.buyerPhone)!;
    const { data: phoneOk } = await svc.rpc("rate_limit_hit", { p_key: `phone:${phone}`, p_max: 10, p_window_secs: 86400 });
    if (phoneOk === false) return fail("Too many orders for this number today.");

    const price = v.tier === "custom" ? parseRupees(v.customAmount ?? "")! : s.tiers.find((t) => t.label === v.tier)!.price_paise;
    const advance = advanceAmount(price, s.advance_percent);

    let ambassadorId: string | null = null;
    let commission = 0;
    const code = v.refCode?.trim().toUpperCase();
    if (code) {
      const { data: amb } = await svc.from("ambassadors").select("id,commission_paise").eq("code", code).eq("active", true).is("deleted_at", null).maybeSingle();
      if (amb) { ambassadorId = amb.id; commission = amb.commission_paise; }
    }

    const { data: order, error } = await svc.from("orders").insert({
      buyer_name: v.buyerName, buyer_phone: phone, company: v.company,
      colleague_name: v.colleagueName, likes: v.likes, likes_other: v.likesOther || null, funny_detail: v.funnyDetail || null,
      tier_label: v.tier === "custom" ? "Custom" : v.tier, price_paise: price, advance_paise: advance,
      delivery_date: v.deliveryDate, delivery_type: v.deliveryType, address: v.deliveryType === "delivery" ? v.address || null : null,
      notes: v.notes || null, ref_code: code || null, ambassador_id: ambassadorId, commission_paise: commission,
    }).select("id,public_token").single();
    if (error || !order) return fail("Could not save your order. Please try again.");

    const { error: e2 } = await svc.from("payments").insert([
      { order_id: order.id, kind: "advance", amount_paise: advance },
      { order_id: order.id, kind: "balance", amount_paise: price - advance },
    ]);
    const { error: e3 } = await svc.from("order_events").insert({ order_id: order.id, kind: "status", to_status: "NEW", message: "Order placed" });
    if (e2 || e3) {
      await svc.from("orders").delete().eq("id", order.id);
      return fail("Could not save your order. Please try again.");
    }
    return done({ token: order.public_token });
  } catch (e) {
    console.error(e);
    return fail("Something went wrong. Please try again.");
  }
}

export async function changeOrderStatus(orderId: string, status: string, force = false): Promise<Result<{ shortages?: { name: string; needed: number; available: number }[] }>> {
  const st = orderStatusSchema.safeParse(status);
  if (!st.success || !z.string().uuid().safeParse(orderId).success) return fail("Invalid request");
  return asStaff("staff", async ({ supabase }) => {
    const { data, error } = await supabase.rpc("change_order_status", { p_order: orderId, p_status: st.data, p_force: force });
    if (error) return fail(error.message);
    if (data?.ok === false) return { ok: true, data: { shortages: data.shortages } };
    return done({});
  });
}

export async function recordPayment(raw: unknown): Promise<Result> {
  const p = parse(paymentSchema, raw);
  if (!p.ok) return fail(p.error);
  const v = p.data;
  return asStaff("staff", async ({ supabase }) => {
    const { data: pay, error } = await supabase.from("payments").update({
      amount_paise: parseRupees(v.amount)!,
      upi_ref: v.upiRef || null,
      paid_at: v.paid ? new Date(`${v.paidOn || todayIST()}T12:00:00+05:30`).toISOString() : null,
    }).eq("id", v.paymentId).select("order_id,kind").single();
    if (error || !pay) return fail(error?.message ?? "Payment not found");
    if (v.paid && pay.kind === "advance") {
      const { data: o } = await supabase.from("orders").select("status").eq("id", pay.order_id).single();
      if (o?.status === "NEW") await supabase.rpc("change_order_status", { p_order: pay.order_id, p_status: "ADVANCE_PAID" });
    }
    await supabase.from("order_events").insert({ order_id: pay.order_id, kind: "payment", message: `${pay.kind} payment marked ${v.paid ? "paid" : "unpaid"}` });
    return done();
  });
}

export async function saveGiftNote(orderId: string, note: string): Promise<Result> {
  const p = z.object({ id: z.string().uuid(), note: z.string().max(1500) }).safeParse({ id: orderId, note });
  if (!p.success) return fail("Invalid note");
  return asStaff("staff", async ({ supabase }) => dbErr((await supabase.from("orders").update({ gift_note: p.data.note }).eq("id", p.data.id)).error) ?? done());
}

const planSchema = z.object({
  orderId: z.string().uuid(),
  items: z.array(z.object({ itemId: z.string().uuid(), qty: z.number().int().min(1).max(99) })).max(30),
});

type Db = Parameters<Parameters<typeof asStaff>[1]>[0]["supabase"];
type PlanLine = { itemId: string; qty: number };

/** Replace the gift plan (items from inventory) with cost snapshots. */
async function writePlan(supabase: Db, orderId: string, lines: PlanLine[]): Promise<Result> {
  const { data: o } = await supabase.from("orders").select("stock_deducted").eq("id", orderId).single();
  if (o?.stock_deducted) return fail("Stock is already deducted. Move the order back to Sourcing to change items.");
  const { data: items } = await supabase.from("items").select("id,name,cost_paise").in("id", lines.map((i) => i.itemId));
  const byId = new Map((items ?? []).map((i) => [i.id, i]));
  await supabase.from("order_items").delete().eq("order_id", orderId);
  const rows = lines.filter((i) => byId.has(i.itemId)).map((i) => ({
    order_id: orderId, item_id: i.itemId, name: byId.get(i.itemId)!.name, qty: i.qty, unit_cost_paise: byId.get(i.itemId)!.cost_paise,
  }));
  if (rows.length) {
    const { error } = await supabase.from("order_items").insert(rows);
    if (error) return fail(error.message);
  }
  return done();
}

export async function saveGiftPlan(raw: unknown): Promise<Result> {
  const p = planSchema.safeParse(raw);
  if (!p.success) return fail(firstIssue(p.error));
  return asStaff("staff", ({ supabase }) => writePlan(supabase, p.data.orderId, p.data.items));
}

export async function applyGiftTemplate(orderId: string, templateId: string): Promise<Result> {
  if (!z.string().uuid().safeParse(orderId).success || !z.string().uuid().safeParse(templateId).success) return fail("Invalid request");
  return asStaff("staff", async ({ supabase }) => {
    const { data: rows } = await supabase.from("gift_template_items").select("item_id,qty").eq("template_id", templateId);
    const r = await writePlan(supabase, orderId, (rows ?? []).map((x) => ({ itemId: x.item_id, qty: x.qty })));
    if (!r.ok) return r;
    return dbErr((await supabase.from("orders").update({ gift_template_id: templateId }).eq("id", orderId)).error) ?? done();
  });
}

export async function addOrderPhoto(orderId: string, path: string): Promise<Result> {
  if (!z.string().uuid().safeParse(orderId).success || !/^[\w\-/.]{5,200}$/.test(path)) return fail("Invalid photo");
  return asStaff("staff", async ({ supabase }) => {
    const { data: o } = await supabase.from("orders").select("photo_paths").eq("id", orderId).single();
    return dbErr((await supabase.from("orders").update({ photo_paths: [...(o?.photo_paths ?? []), path] }).eq("id", orderId)).error) ?? done();
  });
}

export async function deleteOrder(orderId: string): Promise<Result> {
  if (!z.string().uuid().safeParse(orderId).success) return fail("Invalid request");
  return asStaff("admin", async ({ supabase }) => {
    await supabase.rpc("change_order_status", { p_order: orderId, p_status: "CANCELLED" }); // restores stock
    return dbErr((await supabase.from("orders").update({ deleted_at: new Date().toISOString() }).eq("id", orderId)).error) ?? done();
  });
}

export async function setCommissionPaid(orderId: string, paid: boolean): Promise<Result> {
  if (!z.string().uuid().safeParse(orderId).success) return fail("Invalid request");
  return asStaff("admin", async ({ supabase }) => dbErr((await supabase.from("orders").update({ commission_paid: paid }).eq("id", orderId)).error) ?? done());
}
