import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";

const KINDS = {
  orders: { table: "orders", cols: "order_no,status,created_at,buyer_name,buyer_phone,company,colleague_name,likes,likes_other,funny_detail,tier_label,price_paise,advance_paise,delivery_date,delivery_type,address,notes,ref_code,gift_note" },
  items: { table: "items", cols: "name,category,cost_paise,stock_qty,unit,reorder_level,notes,created_at" },
  expenses: { table: "expenses", cols: "spent_on,category,amount_paise,note,created_at" },
  ideas: { table: "ideas", cols: "title,details,tags,status,pinned,created_at" },
} as const;

/** RFC 4180 CSV. Leading = + - @ are prefixed with ' so spreadsheets don't run them as formulas. */
function cell(v: unknown): string {
  let s = Array.isArray(v) ? v.join("; ") : v === null || v === undefined ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
}

export async function GET(_req: Request, { params }: { params: Promise<{ kind: string }> }) {
  const { kind } = await params;
  const def = KINDS[kind as keyof typeof KINDS];
  const s = await getSession();
  if (!def || !s.user || s.profile?.role !== "admin") return new NextResponse("Not found", { status: 404 });

  const q = s.supabase.from(def.table).select(def.cols).order("created_at", { ascending: false });
  const { data, error } = await (def.table === "orders" || def.table === "items" || def.table === "expenses" || def.table === "ideas" ? q.is("deleted_at", null) : q);
  if (error) return new NextResponse(error.message, { status: 500 });

  const cols = def.cols.split(",");
  const money = new Set(["price_paise", "advance_paise", "cost_paise", "amount_paise"]);
  const rows = (data as unknown as Record<string, unknown>[]).map((r) => cols.map((c) => cell(money.has(c) ? Number(r[c]) / 100 : r[c])).join(","));
  const header = cols.map((c) => (money.has(c) ? c.replace("_paise", "_rupees") : c)).join(",");
  return new NextResponse("﻿" + [header, ...rows].join("\r\n"), {
    headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="santacraft-${kind}-${new Date().toISOString().slice(0, 10)}.csv"`, "cache-control": "no-store" },
  });
}
