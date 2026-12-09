import Link from "next/link";
import { AlertTriangle, CalendarCheck, Clock, Target } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { getOrderRows, getProfit, getSettings, type OrderRow } from "@/lib/data";
import { KANBAN_STATUSES, STATUS_LABEL } from "@/lib/constants";
import { formatINR } from "@/lib/money";
import { daysBetween, formatDateIST, todayIST } from "@/lib/time";
import { isLowStock } from "@/lib/stock";
import { PageHeader, EmptyState } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { LinkButton } from "@/components/link-button";
import { Progress } from "@/components/ui/progress";
import type { Item } from "@/types/db";

export const metadata = { title: "Dashboard" };

export default async function Dashboard() {
  const { supabase, profile } = await requireStaff();
  const isAdmin = profile.role === "admin";
  const today = todayIST();
  const [orders, { data: items }, settings, profit] = await Promise.all([
    getOrderRows(supabase),
    supabase.from("items").select("id,name,stock_qty,reorder_level,unit").is("deleted_at", null).returns<Pick<Item, "id" | "name" | "stock_qty" | "reorder_level" | "unit">[]>(),
    isAdmin ? getSettings(supabase) : Promise.resolve(null),
    isAdmin ? getProfit(supabase) : Promise.resolve(null),
  ]);

  const active = orders.filter((o) => o.status !== "DELIVERED" && o.status !== "CANCELLED");
  const todays = active.filter((o) => o.delivery_date === today);
  const waiting = orders.filter((o) => o.status === "NEW");
  const low = (items ?? []).filter((i) => isLowStock(i.stock_qty, i.reorder_level)).sort((a, b) => a.stock_qty - b.stock_qty);
  const counts = Object.fromEntries([...KANBAN_STATUSES, "CANCELLED"].map((s) => [s, orders.filter((o) => o.status === s).length]));

  return (
    <>
      <PageHeader title="Dashboard" description={formatDateIST(today, { weekday: "long", day: "numeric", month: "long" })} actions={<LinkButton href="/order" variant="outline" size="sm">View order page</LinkButton>} />

      {isAdmin && settings && profit && (() => {
        const pct = Math.min(100, Math.max(0, Math.round((profit.profit / settings.goal_paise) * 100)));
        const left = daysBetween(today, settings.goal_end_date);
        return (
          <section className="mb-5 rounded-2xl border bg-gradient-to-br from-primary to-[oklch(0.4_0.17_25)] p-5 text-primary-foreground shadow-sm" aria-label="Profit goal">
            <div className="flex items-center gap-2 text-sm font-medium opacity-90"><Target className="size-4" /> Profit goal</div>
            <p className="mt-1 text-3xl font-bold">{formatINR(profit.profit)} <span className="text-base font-normal opacity-80">of {formatINR(settings.goal_paise)}</span></p>
            <Progress value={pct} className="mt-3 [&_[data-slot=progress-track]]:bg-white/25 [&_[data-slot=progress-indicator]]:bg-[#f2b632]" />
            <p className="mt-2 text-xs opacity-90">
              {pct >= 100 ? "Goal reached! 🎉" : `${pct}% there`} · {left >= 0 ? `${left} day${left === 1 ? "" : "s"} left (till ${formatDateIST(settings.goal_end_date)})` : "Goal period ended"}
            </p>
          </section>
        );
      })()}

      {isAdmin && profit && (
        <div className="mb-5 grid grid-cols-3 gap-2 sm:gap-3">
          <Stat label="Revenue" value={formatINR(profit.revenue)} />
          <Stat label="Costs" value={formatINR(profit.cogs + profit.commissions + profit.otherExpenses)} />
          <Stat label="Profit" value={formatINR(profit.profit)} strong />
        </div>
      )}

      <div className="mb-5 flex gap-2 overflow-x-auto pb-1" aria-label="Orders by status">
        {[...KANBAN_STATUSES, "CANCELLED" as const].map((s) => (
          <Link key={s} href={`/admin/orders?status=${s}`} className="min-w-24 flex-1 rounded-xl border bg-card px-3 py-2 text-center">
            <div className="text-xl font-semibold">{counts[s]}</div>
            <div className="text-[11px] text-muted-foreground">{STATUS_LABEL[s]}</div>
          </Link>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Today's deliveries" icon={<CalendarCheck className="size-4" />} count={todays.length}>
          {todays.length === 0 ? <Quiet>Nothing to deliver today.</Quiet> : todays.map((o) => <OrderLine key={o.id} o={o} />)}
        </Panel>
        <Panel title="Waiting for advance" icon={<Clock className="size-4" />} count={waiting.length}>
          {waiting.length === 0 ? <Quiet>No unpaid new orders. 🎉</Quiet> : waiting.slice(0, 8).map((o) => <OrderLine key={o.id} o={o} showAdvance />)}
        </Panel>
        <Panel title="Low stock" icon={<AlertTriangle className="size-4" />} count={low.length}>
          {low.length === 0 ? <Quiet>All items well stocked.</Quiet> : low.slice(0, 8).map((i) => (
            <Link key={i.id} href="/admin/products" className="flex items-center justify-between px-4 py-2.5 text-sm">
              <span>{i.name}</span><span className={i.stock_qty <= 0 ? "font-semibold text-destructive" : "text-amber-700"}>{i.stock_qty} {i.unit} left</span>
            </Link>
          ))}
        </Panel>
      </div>

      {orders.length === 0 && (
        <div className="mt-5"><EmptyState title="No orders yet" hint="Share your order page on WhatsApp to get started."><LinkButton href="/order" size="sm">Open order page</LinkButton></EmptyState></div>
      )}
    </>
  );
}

function Stat({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="rounded-xl border bg-card p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={strong ? "text-lg font-bold text-primary" : "text-lg font-semibold"}>{value}</p>
    </div>
  );
}
function Panel({ title, icon, count, children }: { title: string; icon: React.ReactNode; count: number; children: React.ReactNode }) {
  return (
    <section className="overflow-hidden rounded-xl border bg-card">
      <h2 className="flex items-center gap-2 border-b px-4 py-2.5 text-sm font-semibold">{icon}{title}<span className="ml-auto rounded-full bg-muted px-2 text-xs">{count}</span></h2>
      <div className="divide-y">{children}</div>
    </section>
  );
}
const Quiet = ({ children }: { children: React.ReactNode }) => <p className="px-4 py-5 text-center text-sm text-muted-foreground">{children}</p>;

function OrderLine({ o, showAdvance }: { o: OrderRow; showAdvance?: boolean }) {
  return (
    <Link href={`/admin/orders/${o.id}`} className="flex items-center justify-between gap-2 px-4 py-2.5 text-sm">
      <span className="min-w-0"><span className="font-medium">{o.order_no}</span> <span className="text-muted-foreground">· {o.colleague_name}</span>
        <span className="block truncate text-xs text-muted-foreground">by {o.buyer_name} · {formatDateIST(o.delivery_date)}</span></span>
      {showAdvance ? <span className="shrink-0 text-xs font-medium">{formatINR(o.advance_paise)}</span> : <StatusBadge status={o.status} />}
    </Link>
  );
}
