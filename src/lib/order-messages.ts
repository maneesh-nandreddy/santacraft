import { formatINR } from "./money";
import { formatDateIST } from "./time";

export interface OrderMsgInput {
  orderNo: string;
  buyerName: string;
  buyerPhone: string;
  company?: string | null;
  colleagueName: string;
  likes: string[];
  likesOther?: string | null;
  funnyDetail?: string | null;
  tierLabel: string;
  pricePaise: number;
  advancePaise: number;
  deliveryDate: string;
  deliveryType: "delivery" | "pickup";
  address?: string | null;
  notes?: string | null;
  statusUrl?: string;
}

/** The pre-filled text the buyer sends to the seller on WhatsApp. */
export function buildOrderWhatsAppText(o: OrderMsgInput): string {
  const likes = [...o.likes.filter((l) => l !== "Other"), ...(o.likesOther ? [o.likesOther] : [])].join(", ");
  const lines = [
    `🎄 *New Secret Santa order ${o.orderNo}*`,
    "",
    `*Buyer:* ${o.buyerName} (${o.buyerPhone})`,
    o.company ? `*Office:* ${o.company}` : "",
    `*Gift for:* ${o.colleagueName}`,
    `*Loves:* ${likes || "-"}`,
    o.funnyDetail ? `*At work:* ${o.funnyDetail}` : "",
    "",
    `*Gift:* ${o.tierLabel} – ${formatINR(o.pricePaise)}`,
    `*Deliver by:* ${formatDateIST(o.deliveryDate)} (${o.deliveryType === "pickup" ? "pickup" : "delivery"})`,
    o.deliveryType === "delivery" && o.address ? `*Address:* ${o.address}` : "",
    o.notes ? `*Notes:* ${o.notes}` : "",
    "",
    `*Advance to pay now:* ${formatINR(o.advancePaise)} (UPI)`,
    o.statusUrl ? `Track: ${o.statusUrl}` : "",
  ];
  return lines.filter((l, i) => l !== "" || (lines[i - 1] ?? "") !== "").join("\n").trim();
}
