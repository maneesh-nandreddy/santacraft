import { requireAdmin } from "@/lib/auth";
import { getProfit } from "@/lib/data";
import { PageHeader } from "@/components/page-header";
import type { Ambassador, Expense, GiftTemplate, Item, Order } from "@/types/db";
import { MoneyView } from "./money-view";

export const metadata = { title: "Money" };

export default async function MoneyPage() {
  const { supabase } = await requireAdmin();
  const [profit, expenses, ambassadors, orders, templates, items] = await Promise.all([
    getProfit(supabase),
    supabase.from("expenses").select("*").is("deleted_at", null).order("spent_on", { ascending: false }).returns<Expense[]>(),
    supabase.from("ambassadors").select("*").is("deleted_at", null).order("name").returns<Ambassador[]>(),
    supabase.from("orders").select("id,order_no,status,ambassador_id,commission_paise,commission_paid").not("ambassador_id", "is", null).is("deleted_at", null).returns<Pick<Order, "id" | "order_no" | "status" | "ambassador_id" | "commission_paise" | "commission_paid">[]>(),
    supabase.from("gift_templates").select("id,name").returns<Pick<GiftTemplate, "id" | "name">[]>(),
    supabase.from("items").select("id,name,unit").is("deleted_at", null).order("name").returns<Pick<Item, "id" | "name" | "unit">[]>(),
  ]);
  return (
    <>
      <PageHeader title="Money" description="Profit, expenses and ambassadors" />
      <MoneyView profit={profit} expenses={expenses.data ?? []} ambassadors={ambassadors.data ?? []} referred={orders.data ?? []} templates={templates.data ?? []} items={items.data ?? []} />
    </>
  );
}
