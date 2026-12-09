import { requireStaff } from "@/lib/auth";
import { PageHeader } from "@/components/page-header";
import type { GiftTemplate, GiftTemplateItem, Item, StockMovement, Supplier } from "@/types/db";
import { ProductsView } from "./products-view";

export const metadata = { title: "Products" };

export default async function ProductsPage() {
  const { supabase, profile } = await requireStaff();
  const [items, suppliers, templates, tItems, moves] = await Promise.all([
    supabase.from("items").select("*").is("deleted_at", null).order("name").returns<Item[]>(),
    supabase.from("suppliers").select("id,name").is("deleted_at", null).order("name").returns<Pick<Supplier, "id" | "name">[]>(),
    supabase.from("gift_templates").select("*").is("deleted_at", null).order("name").returns<GiftTemplate[]>(),
    supabase.from("gift_template_items").select("*").returns<GiftTemplateItem[]>(),
    supabase.from("stock_movements").select("*").order("created_at", { ascending: false }).limit(40).returns<StockMovement[]>(),
  ]);
  return (
    <>
      <PageHeader title="Products & stock" description="Items, gift bundles and stock history" />
      <ProductsView items={items.data ?? []} suppliers={suppliers.data ?? []} templates={templates.data ?? []} templateItems={tItems.data ?? []} moves={moves.data ?? []} isAdmin={profile.role === "admin"} />
    </>
  );
}
