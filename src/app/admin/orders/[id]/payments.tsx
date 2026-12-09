"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/field";
import { SectionCard } from "@/components/section-card";
import { useAction } from "@/components/use-action";
import { formatINR, paiseToRupees } from "@/lib/money";
import { todayIST } from "@/lib/time";
import { recordPayment } from "@/actions/orders";
import type { Payment } from "@/types/db";

export function Payments({ orderId, payments, total, paid }: { orderId: string; payments: Payment[]; total: number; paid: number }) {
  void orderId;
  return (
    <SectionCard title="Payments" actions={<span className="text-sm text-muted-foreground">{formatINR(paid)} of {formatINR(total)} paid</span>}>
      <div className="space-y-3">{payments.map((p) => <PaymentRow key={p.id} p={p} />)}</div>
    </SectionCard>
  );
}

function PaymentRow({ p }: { p: Payment }) {
  const { pending, run } = useAction();
  const [amount, setAmount] = useState(String(paiseToRupees(p.amount_paise)));
  const [ref, setRef] = useState(p.upi_ref ?? "");
  const [date, setDate] = useState(p.paid_at ? todayIST(new Date(p.paid_at)) : todayIST());
  const paid = Boolean(p.paid_at);

  const save = (markPaid: boolean) =>
    run(() => recordPayment({ paymentId: p.id, paid: markPaid, amount, upiRef: ref, paidOn: date }), { success: markPaid ? "Marked paid" : "Saved" });

  return (
    <div className="rounded-lg border p-3">
      <div className="mb-2 flex items-center justify-between">
        <span className="font-medium capitalize">{p.kind}</span>
        <span className={paid ? "text-sm font-medium text-green-700" : "text-sm text-amber-700"}>{paid ? "Paid" : "Unpaid"}</span>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Field label="Amount (₹)" htmlFor={`a-${p.id}`}><Input id={`a-${p.id}`} inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
        <Field label="Payment date" htmlFor={`d-${p.id}`}><Input id={`d-${p.id}`} type="date" value={date} max={todayIST()} onChange={(e) => setDate(e.target.value)} /></Field>
        <Field label="UPI reference" htmlFor={`r-${p.id}`} className="col-span-2"><Input id={`r-${p.id}`} value={ref} onChange={(e) => setRef(e.target.value)} placeholder="12-digit UTR (optional)" /></Field>
      </div>
      <div className="mt-3 flex gap-2">
        {paid ? (
          <>
            <Button size="sm" variant="outline" disabled={pending} onClick={() => save(true)}>Save changes</Button>
            <Button size="sm" variant="ghost" disabled={pending} onClick={() => save(false)}>Mark unpaid</Button>
          </>
        ) : (
          <Button size="sm" disabled={pending} onClick={() => save(true)}>Mark as paid</Button>
        )}
      </div>
    </div>
  );
}
