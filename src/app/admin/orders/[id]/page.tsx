import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, MessageCircle } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { getMessageTemplates, getSettings } from "@/lib/data";
import { siteUrl } from "@/lib/env";
import { formatINR } from "@/lib/money";
import { formatDateIST, formatDateTimeIST } from "@/lib/time";
import { buildWhatsAppLink } from "@/lib/whatsapp";
import { STATUS_LABEL, type OrderStatus } from "@/lib/constants";
import { StatusBadge } from "@/components/status-badge";
import { ExternalButton } from "@/components/link-button";
import { SectionCard } from "@/components/section-card";
import type { Ambassador, GiftTemplate, GiftTemplateItem, Item, Order, OrderEvent, OrderItem, Payment } from "@/types/db";
import { StatusControl } from "./status-control";
import { GiftPlan } from "./gift-plan";
import { GiftNote } from "./gift-note";
import { Payments } from "./payments";
import { Photos } from "./photos";
import { WhatsAppPanel } from "./whatsapp-panel";

export const metadata = { title: "Order" };

export default async function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, profile } = await requireStaff();
  const isAdmin = profile.role === "admin";
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();

  const [{ data: order }, { data: lines }, { data: payments }, { data: events }, { data: items }, { data: templates }, { data: tItems }, waTemplates, noteTemplates, settings] = await Promise.all([
    supabase.from("orders").select("*").eq("id", id).is("deleted_at", null).maybeSingle<Order>(),
    supabase.from("order_items").select("*").eq("order_id", id).order("created_at").returns<OrderItem[]>(),
    supabase.from("payments").select("*").eq("order_id", id).order("kind").returns<Payment[]>(),
    supabase.from("order_events").select("*").eq("order_id", id).order("created_at", { ascending: false }).returns<OrderEvent[]>(),
    supabase.from("items").select("*").is("deleted_at", null).order("name").returns<Item[]>(),
    supabase.from("gift_templates").select("*").is("deleted_at", null).order("name").returns<GiftTemplate[]>(),
    supabase.from("gift_template_items").select("*").returns<GiftTemplateItem[]>(),
    getMessageTemplates(supabase, "whatsapp"),
    getMessageTemplates(supabase, "gift_note"),
    isAdmin ? getSettings(supabase) : Promise.resolve(null),
  ]);
  if (!order) notFound();
  const amb = order.ambassador_id && isAdmin
    ? (await supabase.from("ambassadors").select("name,code").eq("id", order.ambassador_id).maybeSingle<Pick<Ambassador, "name" | "code">>()).data
    : null;

  const advance = payments?.find((p) => p.kind === "advance");
  const balance = payments?.find((p) => p.kind === "balance");
  const dueNow = advance && !advance.paid_at ? advance.amount_paise : balance && !balance.paid_at ? balance.amount_paise : 0;
  const paidTotal = (payments ?? []).filter((p) => p.paid_at).reduce((s, p) => s + p.amount_paise, 0);
  const statusUrl = `${siteUrl()}/status/${order.public_token}`;
  const likes = [...order.likes.filter((l) => l !== "Other"), ...(order.likes_other ? [order.likes_other] : [])];

  return (
    <div className="space-y-4">
      <Link href="/admin/orders" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ChevronLeft className="size-4" />Orders</Link>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{order.order_no} <StatusBadge status={order.status} className="align-middle" /></h1>
          <p className="text-sm text-muted-foreground">Placed {formatDateTimeIST(order.created_at)} · deliver by <b>{formatDateIST(order.delivery_date)}</b> ({order.delivery_type})</p>
        </div>
        <StatusControl orderId={order.id} status={order.status as OrderStatus} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <SectionCard title="Buyer & colleague">
          <dl className="grid grid-cols-[7rem_1fr] gap-y-1.5 text-sm">
            <dt className="text-muted-foreground">Buyer</dt><dd>{order.buyer_name}</dd>
            <dt className="text-muted-foreground">WhatsApp</dt>
            <dd className="flex items-center gap-2">{order.buyer_phone}<ExternalButton size="xs" variant="outline" href={buildWhatsAppLink(order.buyer_phone, "")}><MessageCircle />Chat</ExternalButton></dd>
            <dt className="text-muted-foreground">Office</dt><dd>{order.company ?? "—"}</dd>
            <dt className="text-muted-foreground">Gift for</dt><dd className="font-medium">{order.colleague_name}</dd>
            <dt className="text-muted-foreground">Loves</dt><dd>{likes.join(", ") || "—"}</dd>
            <dt className="text-muted-foreground">At work</dt><dd>{order.funny_detail ?? "—"}</dd>
            <dt className="text-muted-foreground">Gift tier</dt><dd>{order.tier_label} · {formatINR(order.price_paise)}</dd>
            {order.address && (<><dt className="text-muted-foreground">Address</dt><dd className="whitespace-pre-line">{order.address}</dd></>)}
            {order.notes && (<><dt className="text-muted-foreground">Notes</dt><dd className="whitespace-pre-line">{order.notes}</dd></>)}
            {order.ref_code && (<><dt className="text-muted-foreground">Referral</dt><dd>{order.ref_code}{amb ? ` (${amb.name})` : ""}</dd></>)}
          </dl>
        </SectionCard>

        <Payments orderId={order.id} payments={payments ?? []} total={order.price_paise} paid={paidTotal} />
      </div>

      <GiftPlan
        orderId={order.id} price={order.price_paise} locked={order.stock_deducted} isAdmin={isAdmin}
        lines={lines ?? []} items={items ?? []} templates={templates ?? []} templateItems={tItems ?? []} templateId={order.gift_template_id}
      />
      <GiftNote orderId={order.id} note={order.gift_note} templates={noteTemplates}
        input={{ colleague: order.colleague_name, buyer: order.buyer_name, likes: order.likes, likesOther: order.likes_other, funnyDetail: order.funny_detail }} />
      <WhatsAppPanel
        templates={waTemplates}
        vars={{
          buyer: order.buyer_name, colleague: order.colleague_name, order_no: order.order_no,
          amount: formatINR(dueNow), advance: formatINR(advance?.amount_paise ?? 0), balance: formatINR(balance?.amount_paise ?? 0),
          upi_id: settings?.upi_id ?? "", business: settings?.business_name ?? "SantaCraft", status_link: statusUrl,
        }}
        phone={order.buyer_phone}
      />
      <Photos orderId={order.id} paths={order.photo_paths} />

      <SectionCard title="Activity">
        <ol className="space-y-2 text-sm">
          {(events ?? []).map((e) => (
            <li key={e.id} className="flex justify-between gap-3">
              <span>{e.kind === "status" ? (e.from_status ? `${STATUS_LABEL[e.from_status as OrderStatus]} → ${STATUS_LABEL[e.to_status as OrderStatus]}` : (e.message ?? STATUS_LABEL[e.to_status as OrderStatus])) : e.message}</span>
              <span className="shrink-0 text-xs text-muted-foreground">{formatDateTimeIST(e.created_at)}</span>
            </li>
          ))}
        </ol>
      </SectionCard>
    </div>
  );
}
