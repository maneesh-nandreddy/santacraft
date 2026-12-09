export const ORDER_STATUSES = ["NEW", "ADVANCE_PAID", "SOURCING", "PACKING", "READY", "DELIVERED", "CANCELLED"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];
export const KANBAN_STATUSES: readonly OrderStatus[] = ORDER_STATUSES.filter((s) => s !== "CANCELLED");

export const STATUS_LABEL: Record<OrderStatus, string> = {
  NEW: "New",
  ADVANCE_PAID: "Advance paid",
  SOURCING: "Sourcing",
  PACKING: "Packing",
  READY: "Ready",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

export const STATUS_COLOR: Record<OrderStatus, string> = {
  NEW: "bg-amber-100 text-amber-900",
  ADVANCE_PAID: "bg-sky-100 text-sky-900",
  SOURCING: "bg-violet-100 text-violet-900",
  PACKING: "bg-orange-100 text-orange-900",
  READY: "bg-emerald-100 text-emerald-900",
  DELIVERED: "bg-green-200 text-green-950",
  CANCELLED: "bg-zinc-200 text-zinc-700",
};

/** Customer-friendly wording for the public status page. */
export const STATUS_PUBLIC: Record<OrderStatus, string> = {
  NEW: "Order received – waiting for advance payment",
  ADVANCE_PAID: "Advance received – we're getting started",
  SOURCING: "Gathering the gift items",
  PACKING: "Packing your gift",
  READY: "Gift is ready for delivery",
  DELIVERED: "Delivered 🎁",
  CANCELLED: "Order cancelled",
};

export const LIKES = ["Coffee", "Tea", "Snacks", "Sweets", "Plants", "Music", "Cricket", "Movies/TV", "Books", "Fitness", "Other"] as const;
export const ITEM_CATEGORIES = ["mug", "ornament", "chocolate", "snack", "plant", "candle", "packaging", "other"] as const;
export const EXPENSE_CATEGORIES = ["stock", "packaging", "delivery", "printing", "marketing", "other"] as const;
export const STOCK_REASONS = ["purchase", "used_in_order", "damaged", "correction", "order_cancelled"] as const;
export const IDEA_STATUSES = ["IDEA", "TRYING", "DONE", "DROPPED"] as const;
export const ROLES = ["admin", "helper"] as const;
export type Role = (typeof ROLES)[number];
