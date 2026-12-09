import type { OrderStatus, Role } from "@/lib/constants";

type Base = { id: string; created_at: string; updated_at: string };
export type Tier = { label: string; price_paise: number };

export type Settings = Base & {
  business_name: string; whatsapp_number: string; upi_id: string; payee_name: string;
  tiers: Tier[]; allow_custom_tier: boolean; advance_percent: number;
  goal_paise: number; goal_end_date: string; order_cutoff_date: string | null;
};
export type MessageTemplate = Base & { kind: "whatsapp" | "gift_note"; title: string; body: string; sort: number };
export type Supplier = Base & {
  name: string; contact_person: string | null; phone: string | null; location: string | null;
  sells: string | null; price_notes: string | null; rating: number | null; deleted_at: string | null;
};
export type Item = Base & {
  name: string; category: string; photo_path: string | null; cost_paise: number; stock_qty: number;
  unit: string; reorder_level: number; supplier_id: string | null; notes: string | null; deleted_at: string | null;
};
export type GiftTemplate = Base & { name: string; description: string | null; price_paise: number; deleted_at: string | null };
export type GiftTemplateItem = Base & { template_id: string; item_id: string; qty: number };
export type Ambassador = Base & {
  name: string; phone: string | null; code: string; commission_paise: number; active: boolean; deleted_at: string | null;
};
export type Order = Base & {
  order_no: string; public_token: string; status: OrderStatus;
  buyer_name: string; buyer_phone: string; company: string | null;
  colleague_name: string; likes: string[]; likes_other: string | null; funny_detail: string | null;
  tier_label: string; price_paise: number; advance_paise: number;
  delivery_date: string; delivery_type: "delivery" | "pickup"; address: string | null; notes: string | null;
  ref_code: string | null; ambassador_id: string | null; commission_paise: number; commission_paid: boolean;
  gift_template_id: string | null; gift_note: string | null; photo_paths: string[];
  stock_deducted: boolean; deleted_at: string | null;
};
export type OrderItem = Base & { order_id: string; item_id: string | null; name: string; qty: number; unit_cost_paise: number };
export type Payment = Base & {
  order_id: string; kind: "advance" | "balance" | "other"; amount_paise: number; upi_ref: string | null; paid_at: string | null;
};
export type OrderEvent = Base & {
  order_id: string; kind: string; from_status: string | null; to_status: string | null; message: string | null; actor: string | null;
};
export type Expense = Base & {
  spent_on: string; category: string; amount_paise: number; note: string | null; receipt_path: string | null; deleted_at: string | null;
};
export type StockMovement = Base & {
  item_id: string; delta: number; reason: string; order_id: string | null; expense_id: string | null; note: string | null;
};
export type Idea = Base & {
  title: string; details: string | null; tags: string[]; status: string; pinned: boolean; deleted_at: string | null;
};
export type Profile = { id: string; email: string; role: Role };
export type Customer = {
  phone: string; name: string; company: string | null; orders_count: number; total_spent_paise: number; last_order_at: string;
};
