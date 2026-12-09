"use server";
import { z } from "zod";
import { parseRupees } from "@/lib/money";
import { normalizeIndianPhone } from "@/lib/phone";
import { ambassadorSchema, expenseSchema, stockPurchaseSchema } from "@/schemas";
import { asStaff, dbErr, done, fail, parse, type Result } from "./_util";

const uuid = z.string().uuid();

export async function saveExpense(id: string | null, raw: unknown): Promise<Result> {
  const p = parse(expenseSchema, raw);
  if (!p.ok) return fail(p.error);
  const v = p.data;
  return asStaff("admin", async ({ supabase }) => {
    const row = { spent_on: v.spentOn, category: v.category, amount_paise: parseRupees(v.amount)!, note: v.note || null, receipt_path: v.receiptPath || null };
    const q = id ? supabase.from("expenses").update(row).eq("id", id) : supabase.from("expenses").insert(row);
    return dbErr((await q).error) ?? done();
  });
}

export async function deleteExpense(id: string): Promise<Result> {
  if (!uuid.safeParse(id).success) return fail("Invalid request");
  return asStaff("admin", async ({ supabase }) => dbErr((await supabase.from("expenses").update({ deleted_at: new Date().toISOString() }).eq("id", id)).error) ?? done());
}

/** Log an expense AND increase stock in one step. */
export async function logStockPurchase(raw: unknown): Promise<Result> {
  const p = parse(stockPurchaseSchema, raw);
  if (!p.ok) return fail(p.error);
  const v = p.data;
  return asStaff("admin", async ({ supabase }) =>
    dbErr((await supabase.rpc("log_stock_purchase", { p_item: v.itemId, p_qty: Number(v.qty), p_amount_paise: parseRupees(v.amount)!, p_date: v.spentOn, p_note: v.note || null })).error) ?? done());
}

export async function saveAmbassador(id: string | null, raw: unknown): Promise<Result> {
  const p = parse(ambassadorSchema, raw);
  if (!p.ok) return fail(p.error);
  const v = p.data;
  return asStaff("admin", async ({ supabase }) => {
    const row = { name: v.name, phone: v.phone ? normalizeIndianPhone(v.phone) : null, code: v.code, commission_paise: parseRupees(v.commission)!, active: v.active };
    const q = id ? supabase.from("ambassadors").update(row).eq("id", id) : supabase.from("ambassadors").insert(row);
    const { error } = await q;
    if (error?.code === "23505") return fail("That referral code is already taken");
    return dbErr(error) ?? done();
  });
}

export async function deleteAmbassador(id: string): Promise<Result> {
  if (!uuid.safeParse(id).success) return fail("Invalid request");
  return asStaff("admin", async ({ supabase }) => dbErr((await supabase.from("ambassadors").update({ deleted_at: new Date().toISOString(), active: false }).eq("id", id)).error) ?? done());
}
