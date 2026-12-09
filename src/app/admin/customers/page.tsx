import { MessageCircle } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { EmptyState, PageHeader } from "@/components/page-header";
import { ExternalButton } from "@/components/link-button";
import { formatINR } from "@/lib/money";
import { formatDateIST } from "@/lib/time";
import { buildWhatsAppLink } from "@/lib/whatsapp";
import type { Customer, Order } from "@/types/db";

export const metadata = { title: "Customers" };

export default async function CustomersPage() {
  const { supabase } = await requireStaff();
  const [{ data: customers }, { data: recips }] = await Promise.all([
    supabase.from("customers").select("*").order("last_order_at", { ascending: false }).returns<Customer[]>(),
    supabase.from("orders").select("buyer_phone,colleague_name,likes,funny_detail,order_no").is("deleted_at", null).order("created_at", { ascending: false }).returns<Pick<Order, "buyer_phone" | "colleague_name" | "likes" | "funny_detail" | "order_no">[]>(),
  ]);
  const byPhone = new Map<string, typeof recips>();
  (recips ?? []).forEach((r) => byPhone.set(r.buyer_phone, [...(byPhone.get(r.buyer_phone) ?? []), r]));

  return (
    <>
      <PageHeader title="Customers" description="Buyers merged by phone number. Open one to reuse past gift ideas." />
      {!customers?.length ? <EmptyState title="No customers yet" hint="Buyers appear here automatically when they place an order." /> : (
        <ul className="space-y-2">
          {customers.map((c) => (
            <li key={c.phone} className="rounded-xl border bg-card">
              <details>
                <summary className="flex cursor-pointer items-center justify-between gap-3 p-3">
                  <span className="min-w-0"><span className="block truncate font-medium">{c.name}</span><span className="block truncate text-xs text-muted-foreground">{c.company ?? "—"} · {c.phone}</span></span>
                  <span className="shrink-0 text-right text-sm"><b>{formatINR(c.total_spent_paise)}</b><span className="block text-xs text-muted-foreground">{c.orders_count} order{c.orders_count === 1 ? "" : "s"} · {formatDateIST(c.last_order_at)}</span></span>
                </summary>
                <div className="border-t p-3 text-sm">
                  <p className="mb-1.5 font-medium">Recipients</p>
                  <ul className="space-y-1">
                    {(byPhone.get(c.phone) ?? []).map((r) => <li key={r.order_no}><b>{r.colleague_name}</b> <span className="text-muted-foreground">· {[...r.likes].join(", ")}{r.funny_detail ? ` · “${r.funny_detail}”` : ""} ({r.order_no})</span></li>)}
                  </ul>
                  <ExternalButton size="sm" variant="outline" className="mt-3" href={buildWhatsAppLink(c.phone, `Hi ${c.name}! `)}><MessageCircle /> WhatsApp</ExternalButton>
                </div>
              </details>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
