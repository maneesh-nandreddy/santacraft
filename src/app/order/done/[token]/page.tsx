import { notFound } from "next/navigation";
import Link from "next/link";
import QRCode from "qrcode";
import { CheckCircle2, Copy } from "lucide-react";
import { createServiceClient } from "@/lib/supabase/admin";
import { siteUrl } from "@/lib/env";
import { formatINR } from "@/lib/money";
import { formatDateIST } from "@/lib/time";
import { buildUpiLink } from "@/lib/upi";
import { buildWhatsAppLink } from "@/lib/whatsapp";
import { toWaNumber } from "@/lib/phone";
import { buildOrderWhatsAppText } from "@/lib/order-messages";
import { ExternalButton, LinkButton } from "@/components/link-button";
import { CopyButton } from "@/components/copy-button";
import type { Order, Settings } from "@/types/db";

export const metadata = { title: "Order placed", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function OrderDone({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const svc = createServiceClient();
  const [{ data: order }, { data: s }] = await Promise.all([
    svc.from("orders").select("*").eq("public_token", token).is("deleted_at", null).maybeSingle<Order>(),
    svc.from("settings").select("*").eq("id", 1).single<Settings>(),
  ]);
  if (!order || !s) notFound();

  const statusUrl = `${siteUrl()}/status/${order.public_token}`;
  const upi = buildUpiLink({ upiId: s.upi_id, payeeName: s.payee_name, amountPaise: order.advance_paise, orderNo: order.order_no });
  const qr = await QRCode.toDataURL(upi, { margin: 1, width: 320, color: { dark: "#2a1a17", light: "#ffffff" } });
  const wa = buildWhatsAppLink(
    toWaNumber(s.whatsapp_number),
    buildOrderWhatsAppText({
      orderNo: order.order_no, buyerName: order.buyer_name, buyerPhone: order.buyer_phone, company: order.company,
      colleagueName: order.colleague_name, likes: order.likes, likesOther: order.likes_other, funnyDetail: order.funny_detail,
      tierLabel: order.tier_label, pricePaise: order.price_paise, advancePaise: order.advance_paise,
      deliveryDate: order.delivery_date, deliveryType: order.delivery_type, address: order.address, notes: order.notes, statusUrl,
    }),
  );

  return (
    <main className="mx-auto w-full max-w-xl flex-1 space-y-5 px-4 py-8">
      <div className="text-center">
        <CheckCircle2 className="mx-auto size-12 text-secondary-foreground" aria-hidden />
        <h1 className="mt-2 text-2xl font-bold">Order {order.order_no} placed!</h1>
        <p className="text-sm text-muted-foreground">Two quick steps to confirm it:</p>
      </div>

      <section className="rounded-2xl border bg-card p-5 shadow-sm">
        <h2 className="font-semibold">1. Pay the {s.advance_percent}% advance</h2>
        <p className="mt-1 text-3xl font-bold text-primary">{formatINR(order.advance_paise)}</p>
        <p className="text-xs text-muted-foreground">of {formatINR(order.price_paise)} · balance on delivery</p>
        <div className="mt-4 flex flex-col items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qr} alt={`UPI QR code to pay ${formatINR(order.advance_paise)}`} width={200} height={200} className="rounded-xl border bg-white p-2" />
          <ExternalButton href={upi} size="lg" variant="outline" className="h-11 w-full sm:hidden" target="_self">Open UPI app</ExternalButton>
          <p className="text-xs text-muted-foreground">Scan with any UPI app, or pay to <span className="font-medium">{s.upi_id}</span> with note <span className="font-medium">{order.order_no}</span></p>
          <CopyButton text={s.upi_id} label="Copy UPI ID" />
        </div>
      </section>

      <section className="rounded-2xl border bg-card p-5 shadow-sm">
        <h2 className="font-semibold">2. Send the order on WhatsApp</h2>
        <p className="mb-3 text-sm text-muted-foreground">Everything is pre-filled. Just press send.</p>
        <ExternalButton href={wa} size="lg" className="h-12 w-full bg-[#1f8f4e] text-base text-white hover:bg-[#187a42]">Send order on WhatsApp</ExternalButton>
      </section>

      <section className="rounded-2xl border bg-card p-5 text-sm shadow-sm">
        <h2 className="mb-2 font-semibold">Order summary</h2>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5">
          <dt className="text-muted-foreground">Gift for</dt><dd>{order.colleague_name}</dd>
          <dt className="text-muted-foreground">Gift</dt><dd>{order.tier_label} · {formatINR(order.price_paise)}</dd>
          <dt className="text-muted-foreground">Deliver by</dt><dd>{formatDateIST(order.delivery_date)} ({order.delivery_type})</dd>
        </dl>
        <LinkButton href={`/status/${order.public_token}`} variant="secondary" className="mt-4 w-full">Track this order</LinkButton>
        <p className="mt-2 flex items-center justify-center gap-1 text-xs text-muted-foreground"><Copy className="size-3" /> Save this page – it&apos;s your private status link.</p>
      </section>
      <p className="text-center text-xs text-muted-foreground"><Link href="/order" className="underline">Place another order</Link></p>
    </main>
  );
}
