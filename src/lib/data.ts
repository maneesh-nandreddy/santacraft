import "server-only";
import type { Settings, MessageTemplate, Order } from "@/types/db";
import type { createClient } from "@/lib/supabase/server";
import { computeProfit } from "./profit";

type Db = Awaited<ReturnType<typeof createClient>>;

export async function getSettings(db: Db) {
  const { data } = await db.from("settings").select("*").eq("id", 1).single<Settings>();
  return data;
}
export async function getMessageTemplates(db: Db, kind: "whatsapp" | "gift_note") {
  const { data } = await db.from("message_templates").select("*").eq("kind", kind).order("sort").returns<MessageTemplate[]>();
  return data ?? [];
}

export async function getProfit(db: Db) {
  const [o, p, oi, e] = await Promise.all([
    db.from("orders").select("id,status,stock_deducted,commission_paise,delivery_date,gift_template_id").is("deleted_at", null),
    db.from("payments").select("order_id,amount_paise,paid_at"),
    db.from("order_items").select("order_id,qty,unit_cost_paise"),
    db.from("expenses").select("spent_on,category,amount_paise").is("deleted_at", null),
  ]);
  return computeProfit({ orders: o.data ?? [], payments: p.data ?? [], orderItems: oi.data ?? [], expenses: e.data ?? [] });
}

export type OrderRow = Pick<Order, "id" | "order_no" | "status" | "buyer_name" | "buyer_phone" | "company" | "colleague_name" | "tier_label" | "price_paise" | "advance_paise" | "delivery_date" | "created_at"> & { advance_paid: boolean };

/** Orders + whether the advance is paid (for the table and kanban). */
export async function getOrderRows(db: Db): Promise<OrderRow[]> {
  const { data } = await db
    .from("orders")
    .select("id,order_no,status,buyer_name,buyer_phone,company,colleague_name,tier_label,price_paise,advance_paise,delivery_date,created_at,payments(kind,paid_at)")
    .is("deleted_at", null)
    .order("created_at", { ascending: false });
  return (data ?? []).map((r) => {
    const { payments, ...rest } = r as typeof r & { payments: { kind: string; paid_at: string | null }[] };
    return { ...rest, advance_paid: payments.some((p) => p.kind === "advance" && p.paid_at) } as OrderRow;
  });
}
