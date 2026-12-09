import { requireStaff } from "@/lib/auth";
import { getOrderRows } from "@/lib/data";
import { PageHeader } from "@/components/page-header";
import { OrdersView } from "./orders-view";

export const metadata = { title: "Orders" };

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ status?: string; view?: string }> }) {
  const { supabase } = await requireStaff();
  const sp = await searchParams;
  const rows = await getOrderRows(supabase);
  return (
    <>
      <PageHeader title="Orders" description={`${rows.length} total`} />
      <OrdersView rows={rows} initialStatus={sp.status ?? ""} initialView={sp.view === "table" ? "table" : "board"} />
    </>
  );
}
