import { notFound } from "next/navigation";
import { Check } from "lucide-react";
import { createServiceClient } from "@/lib/supabase/admin";
import { KANBAN_STATUSES, STATUS_LABEL, STATUS_PUBLIC, type OrderStatus } from "@/lib/constants";
import { formatDateIST, formatDateTimeIST } from "@/lib/time";
import { cn } from "@/lib/utils";

export const metadata = { title: "Order status", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

interface StatusData {
  order_no: string; status: OrderStatus; delivery_date: string; advance_paid: boolean;
  history: { status: OrderStatus; at: string }[];
}

export default async function StatusPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[a-f0-9]{64}$/.test(token)) notFound();
  const { data } = await createServiceClient().rpc("get_order_status", { p_token: token });
  const o = data as StatusData | null;
  if (!o) notFound();

  const cancelled = o.status === "CANCELLED";
  const idx = KANBAN_STATUSES.indexOf(o.status);
  const at = new Map(o.history.map((h) => [h.status, h.at]));

  return (
    <main className="mx-auto w-full max-w-md flex-1 space-y-5 px-4 py-8">
      <div className="text-center">
        <p className="text-sm text-muted-foreground">Order</p>
        <h1 className="text-2xl font-bold">{o.order_no}</h1>
        <p className="mt-2 rounded-xl bg-primary/10 px-3 py-2 text-sm font-medium text-primary">{STATUS_PUBLIC[o.status]}</p>
        {!cancelled && <p className="mt-2 text-xs text-muted-foreground">Delivery by {formatDateIST(o.delivery_date)}</p>}
      </div>
      {!cancelled && (
        <ol className="space-y-0 rounded-2xl border bg-card p-4">
          {KANBAN_STATUSES.map((s, i) => {
            const done = i <= idx;
            return (
              <li key={s} className="flex gap-3">
                <div className="flex flex-col items-center">
                  <span className={cn("grid size-6 place-items-center rounded-full border text-xs", done ? "border-secondary-foreground bg-secondary-foreground text-white" : "bg-muted text-muted-foreground")}>
                    {done ? <Check className="size-3.5" /> : i + 1}
                  </span>
                  {i < KANBAN_STATUSES.length - 1 && <span className={cn("h-8 w-0.5", i < idx ? "bg-secondary-foreground" : "bg-border")} />}
                </div>
                <div className="pb-6">
                  <p className={cn("text-sm font-medium", !done && "text-muted-foreground")}>{STATUS_LABEL[s]}</p>
                  {at.get(s) && <p className="text-xs text-muted-foreground">{formatDateTimeIST(at.get(s)!)}</p>}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </main>
  );
}
