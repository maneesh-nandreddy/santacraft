"use server";
import { z } from "zod";
import { parseRupees } from "@/lib/money";
import { normalizeIndianPhone } from "@/lib/phone";
import { settingsSchema, templateSchema } from "@/schemas";
import { asStaff, dbErr, done, fail, parse, type Result } from "./_util";

export async function saveSettings(raw: unknown): Promise<Result> {
  const p = parse(settingsSchema, raw);
  if (!p.ok) return fail(p.error);
  const v = p.data;
  return asStaff("admin", async ({ supabase }) =>
    dbErr((await supabase.from("settings").update({
      business_name: v.businessName, whatsapp_number: normalizeIndianPhone(v.whatsappNumber), upi_id: v.upiId, payee_name: v.payeeName,
      tiers: v.tiers.map((t) => ({ label: t.label, price_paise: parseRupees(t.price)! })), allow_custom_tier: v.allowCustomTier,
      advance_percent: Number(v.advancePercent), goal_paise: parseRupees(v.goal)!, goal_end_date: v.goalEndDate,
      order_cutoff_date: v.orderCutoffDate || null,
    }).eq("id", 1)).error) ?? done());
}

export async function saveTemplate(raw: unknown): Promise<Result> {
  const p = parse(templateSchema, raw);
  if (!p.ok) return fail(p.error);
  const { id, ...row } = p.data;
  return asStaff("admin", async ({ supabase }) => {
    const q = id ? supabase.from("message_templates").update(row).eq("id", id) : supabase.from("message_templates").insert(row);
    return dbErr((await q).error) ?? done();
  });
}

export async function deleteTemplate(id: string): Promise<Result> {
  if (!z.string().uuid().safeParse(id).success) return fail("Invalid request");
  return asStaff("admin", async ({ supabase }) => dbErr((await supabase.from("message_templates").delete().eq("id", id)).error) ?? done());
}

const inviteSchema = z.object({ email: z.string().trim().toLowerCase().email(), role: z.enum(["helper", "admin"]) });
export async function inviteStaff(raw: unknown): Promise<Result> {
  const p = parse(inviteSchema, raw);
  if (!p.ok) return fail(p.error);
  return asStaff("admin", async ({ supabase }) =>
    dbErr((await supabase.from("staff_invites").upsert(p.data, { onConflict: "email" })).error) ?? done());
}

export async function removeInvite(id: string): Promise<Result> {
  if (!z.string().uuid().safeParse(id).success) return fail("Invalid request");
  return asStaff("admin", async ({ supabase }) => dbErr((await supabase.from("staff_invites").delete().eq("id", id)).error) ?? done());
}
