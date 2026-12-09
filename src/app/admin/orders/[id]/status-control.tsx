"use client";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/field";
import { useAction } from "@/components/use-action";
import { KANBAN_STATUSES, ORDER_STATUSES, STATUS_LABEL, type OrderStatus } from "@/lib/constants";
import { changeOrderStatus } from "@/actions/orders";

export function StatusControl({ orderId, status }: { orderId: string; status: OrderStatus }) {
  const { pending, run } = useAction();
  const next = KANBAN_STATUSES[KANBAN_STATUSES.indexOf(status) + 1];

  function change(to: OrderStatus) {
    run(async () => {
      let r = await changeOrderStatus(orderId, to, false);
      if (r.ok && r.data?.shortages?.length) {
        const msg = r.data.shortages.map((s) => `• ${s.name}: need ${s.needed}, have ${s.available}`).join("\n");
        if (!window.confirm(`Not enough stock:\n${msg}\n\nMove to ${STATUS_LABEL[to]} anyway? Stock will go negative.`)) return { ok: true as const };
        r = await changeOrderStatus(orderId, to, true);
      }
      return r.ok ? { ok: true as const } : r;
    }, { success: `Moved to ${STATUS_LABEL[to]}` });
  }

  return (
    <div className="flex items-center gap-2">
      <NativeSelect aria-label="Order status" value={status} disabled={pending} onChange={(e) => change(e.target.value as OrderStatus)} className="w-40">
        {ORDER_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
      </NativeSelect>
      {next && status !== "CANCELLED" && <Button disabled={pending} onClick={() => change(next)}>{STATUS_LABEL[next]} <ArrowRight /></Button>}
    </div>
  );
}
