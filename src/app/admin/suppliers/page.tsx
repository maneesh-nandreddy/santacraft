import { requireStaff } from "@/lib/auth";
import { PageHeader } from "@/components/page-header";
import type { Supplier } from "@/types/db";
import { SuppliersView } from "./suppliers-view";

export const metadata = { title: "Suppliers" };

export default async function SuppliersPage() {
  const { supabase } = await requireStaff();
  const { data } = await supabase.from("suppliers").select("*").is("deleted_at", null).order("name").returns<Supplier[]>();
  return (<><PageHeader title="Suppliers" /><SuppliersView suppliers={data ?? []} /></>);
}
