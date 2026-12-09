"use server";
import { z } from "zod";
import { parseRupees } from "@/lib/money";
import { normalizeIndianPhone } from "@/lib/phone";
import { giftTemplateSchema, itemSchema, stockAdjustSchema, supplierSchema } from "@/schemas";
import { asStaff, dbErr, done, fail, parse, type Result } from "./_util";

const uuid = z.string().uuid();

export async function saveItem(id: string | null, raw: unknown): Promise<Result> {
  const p = parse(itemSchema, raw);
  if (!p.ok) return fail(p.error);
  const v = p.data;
  return asStaff("staff", async ({ supabase, userId }) => {
    const row = {
      name: v.name, category: v.category, cost_paise: parseRupees(v.cost)!, unit: v.unit,
      reorder_level: Number(v.reorderLevel), supplier_id: v.supplierId || null, notes: v.notes || null,
      photo_path: v.photoPath || null,
    };
    if (id) return dbErr((await supabase.from("items").update(row).eq("id", id)).error) ?? done();
    const { data, error } = await supabase.from("items").insert({ ...row, stock_qty: Number(v.stockQty) }).select("id").single();
    if (error) return fail(error.message);
    if (Number(v.stockQty) !== 0)
      await supabase.from("stock_movements").insert({ item_id: data.id, delta: Number(v.stockQty), reason: "correction", note: "Opening stock", actor: userId });
    return done();
  });
}

export async function deleteItem(id: string): Promise<Result> {
  if (!uuid.safeParse(id).success) return fail("Invalid request");
  return asStaff("staff", async ({ supabase }) => dbErr((await supabase.from("items").update({ deleted_at: new Date().toISOString() }).eq("id", id)).error) ?? done());
}

export async function adjustStock(raw: unknown): Promise<Result> {
  const p = parse(stockAdjustSchema, raw);
  if (!p.ok) return fail(p.error);
  return asStaff("staff", async ({ supabase }) =>
    dbErr((await supabase.rpc("adjust_stock", { p_item: p.data.itemId, p_delta: Number(p.data.delta), p_reason: p.data.reason, p_note: p.data.note || null })).error) ?? done());
}

export async function saveGiftTemplate(id: string | null, raw: unknown): Promise<Result> {
  const p = parse(giftTemplateSchema, raw);
  if (!p.ok) return fail(p.error);
  const v = p.data;
  return asStaff("staff", async ({ supabase }) => {
    const row = { name: v.name, description: v.description || null, price_paise: parseRupees(v.price)! };
    let tid = id;
    if (tid) {
      const { error } = await supabase.from("gift_templates").update(row).eq("id", tid);
      if (error) return fail(error.message);
      await supabase.from("gift_template_items").delete().eq("template_id", tid);
    } else {
      const { data, error } = await supabase.from("gift_templates").insert(row).select("id").single();
      if (error) return fail(error.message);
      tid = data.id;
    }
    const merged = new Map<string, number>();
    v.items.forEach((i) => merged.set(i.itemId, (merged.get(i.itemId) ?? 0) + i.qty));
    const { error } = await supabase.from("gift_template_items").insert([...merged].map(([item_id, qty]) => ({ template_id: tid!, item_id, qty })));
    return dbErr(error) ?? done();
  });
}

export async function deleteGiftTemplate(id: string): Promise<Result> {
  if (!uuid.safeParse(id).success) return fail("Invalid request");
  return asStaff("staff", async ({ supabase }) => dbErr((await supabase.from("gift_templates").update({ deleted_at: new Date().toISOString() }).eq("id", id)).error) ?? done());
}

export async function saveSupplier(id: string | null, raw: unknown): Promise<Result> {
  const p = parse(supplierSchema, raw);
  if (!p.ok) return fail(p.error);
  const v = p.data;
  return asStaff("staff", async ({ supabase }) => {
    const row = {
      name: v.name, contact_person: v.contactPerson || null, phone: v.phone ? normalizeIndianPhone(v.phone) : null,
      location: v.location || null, sells: v.sells || null, price_notes: v.priceNotes || null, rating: v.rating ? Number(v.rating) || null : null,
    };
    const q = id ? supabase.from("suppliers").update(row).eq("id", id) : supabase.from("suppliers").insert(row);
    return dbErr((await q).error) ?? done();
  });
}

export async function deleteSupplier(id: string): Promise<Result> {
  if (!uuid.safeParse(id).success) return fail("Invalid request");
  return asStaff("staff", async ({ supabase }) => dbErr((await supabase.from("suppliers").update({ deleted_at: new Date().toISOString() }).eq("id", id)).error) ?? done());
}
