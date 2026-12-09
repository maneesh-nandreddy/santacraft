import { z } from "zod";
import { EXPENSE_CATEGORIES, IDEA_STATUSES, ITEM_CATEGORIES, LIKES, ORDER_STATUSES, STOCK_REASONS } from "@/lib/constants";
import { normalizeIndianPhone } from "@/lib/phone";
import { parseRupees } from "@/lib/money";

const text = (max = 200) => z.string().trim().max(max);
const optText = (max = 500) => z.string().trim().max(max).optional().or(z.literal(""));
export const dateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date");
/** Rupee amount typed by a human, kept as a string in forms; convert with parseRupees(). */
export const rupeeStr = z.string().trim().refine((v) => parseRupees(v) !== null, "Enter an amount like 299 or 49.50");
const phone10 = z.string().trim().refine((v) => normalizeIndianPhone(v) !== null, "Enter a valid 10-digit Indian mobile number");
const intStr = z.string().trim().regex(/^-?\d+$/, "Whole number");

/** Public order form. `ctx` carries server settings so client + server share the same rules. */
export function makePublicOrderSchema(ctx: { today: string; cutoff: string | null; tiers: string[]; allowCustom: boolean }) {
  return z
    .object({
      buyerName: text(80).min(2, "Your name please"),
      buyerPhone: phone10,
      company: text(80).min(1, "Office / company name"),
      colleagueName: text(80).min(2, "Colleague's name"),
      likes: z.array(z.enum(LIKES)).min(1, "Pick at least one"),
      likesOther: optText(100),
      funnyDetail: optText(300),
      tier: z.string().min(1, "Choose a gift"),
      customAmount: z.string().trim().optional().or(z.literal("")),
      deliveryDate: dateStr,
      deliveryType: z.enum(["delivery", "pickup"]),
      address: optText(400),
      notes: optText(400),
      refCode: z.string().trim().max(30).optional().or(z.literal("")),
      website: z.string().max(0).optional().or(z.literal("")), // honeypot – must stay empty
    })
    .superRefine((v, c) => {
      if (v.deliveryDate < ctx.today) c.addIssue({ code: "custom", path: ["deliveryDate"], message: "Delivery date can't be in the past" });
      if (ctx.cutoff && v.deliveryDate > ctx.cutoff) c.addIssue({ code: "custom", path: ["deliveryDate"], message: "Sorry, we can't deliver after the cutoff date" });
      if (v.deliveryType === "delivery" && !v.address) c.addIssue({ code: "custom", path: ["address"], message: "Delivery address needed (or choose pickup)" });
      if (v.tier === "custom") {
        const p = ctx.allowCustom ? parseRupees(v.customAmount ?? "") : null;
        if (p === null || p < 10000) c.addIssue({ code: "custom", path: ["customAmount"], message: "Enter a custom amount (₹100 or more)" });
      } else if (!ctx.tiers.includes(v.tier)) c.addIssue({ code: "custom", path: ["tier"], message: "Choose a gift" });
      if (v.likes.includes("Other") && !v.likesOther) c.addIssue({ code: "custom", path: ["likesOther"], message: "Tell us what else they love" });
    });
}
export type PublicOrderInput = z.infer<ReturnType<typeof makePublicOrderSchema>>;

export const itemSchema = z.object({
  name: text(100).min(1, "Name required"),
  category: z.enum(ITEM_CATEGORIES),
  cost: rupeeStr,
  stockQty: intStr,
  unit: text(20).min(1),
  reorderLevel: intStr,
  supplierId: z.string().optional().or(z.literal("")),
  notes: optText(500),
  photoPath: z.string().optional().or(z.literal("")),
});
export type ItemInput = z.infer<typeof itemSchema>;

export const giftTemplateSchema = z.object({
  name: text(80).min(1, "Name required"),
  description: optText(300),
  price: rupeeStr,
  items: z.array(z.object({ itemId: z.string().uuid(), qty: z.number().int().min(1).max(99) })).min(1, "Add at least one item"),
});
export type GiftTemplateInput = z.infer<typeof giftTemplateSchema>;

export const supplierSchema = z.object({
  name: text(100).min(1, "Name required"),
  contactPerson: optText(100),
  phone: z.string().trim().optional().or(z.literal("")).refine((v) => !v || normalizeIndianPhone(v) !== null, "10-digit number"),
  location: optText(100),
  sells: optText(300),
  priceNotes: optText(500),
  rating: z.string().regex(/^[0-5]?$/).optional(),
});
export type SupplierInput = z.infer<typeof supplierSchema>;

export const expenseSchema = z.object({
  spentOn: dateStr,
  category: z.enum(EXPENSE_CATEGORIES),
  amount: rupeeStr,
  note: optText(300),
  receiptPath: z.string().optional().or(z.literal("")),
});
export type ExpenseInput = z.infer<typeof expenseSchema>;

export const stockPurchaseSchema = z.object({
  itemId: z.string().uuid("Pick an item"),
  qty: z.string().regex(/^[1-9]\d*$/, "Whole number"),
  amount: rupeeStr,
  spentOn: dateStr,
  note: optText(200),
});
export type StockPurchaseInput = z.infer<typeof stockPurchaseSchema>;

export const stockAdjustSchema = z.object({
  itemId: z.string().uuid(),
  delta: z.string().regex(/^-?[1-9]\d*$/, "Non-zero whole number"),
  reason: z.enum(STOCK_REASONS.filter((r) => r !== "used_in_order" && r !== "order_cancelled") as ["purchase", "damaged", "correction"]),
  note: optText(200),
});

export const ambassadorSchema = z.object({
  name: text(80).min(1, "Name required"),
  phone: z.string().trim().optional().or(z.literal("")).refine((v) => !v || normalizeIndianPhone(v) !== null, "10-digit number"),
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{3,20}$/, "3-20 letters/numbers"),
  commission: rupeeStr,
  active: z.boolean(),
});
export type AmbassadorInput = z.infer<typeof ambassadorSchema>;

export const ideaSchema = z.object({
  title: text(150).min(1, "Write something"),
  details: optText(2000),
  tags: z.string().max(200).optional().or(z.literal("")), // comma separated
  status: z.enum(IDEA_STATUSES),
  pinned: z.boolean(),
});
export type IdeaInput = z.infer<typeof ideaSchema>;

export const paymentSchema = z.object({
  paymentId: z.string().uuid(),
  paid: z.boolean(),
  amount: rupeeStr,
  upiRef: optText(60),
  paidOn: dateStr.optional().or(z.literal("")),
});
export type PaymentInput = z.infer<typeof paymentSchema>;

export const orderStatusSchema = z.enum(ORDER_STATUSES);

export const settingsSchema = z.object({
  businessName: text(80).min(1),
  whatsappNumber: phone10,
  upiId: z.string().trim().regex(/^[\w.\-]{2,}@[\w.\-]{2,}$/, "Looks like name@bank"),
  payeeName: text(80).min(1),
  tiers: z.array(z.object({ label: text(40).min(1), price: rupeeStr })).min(1).max(6),
  allowCustomTier: z.boolean(),
  advancePercent: z.string().regex(/^\d{1,3}$/).refine((v) => Number(v) <= 100, "0-100"),
  goal: rupeeStr,
  goalEndDate: dateStr,
  orderCutoffDate: dateStr.optional().or(z.literal("")),
});
export type SettingsInput = z.infer<typeof settingsSchema>;

export const templateSchema = z.object({ id: z.string().uuid().optional(), kind: z.enum(["whatsapp", "gift_note"]), title: text(60).min(1), body: text(1000).min(1) });
export type TemplateInput = z.infer<typeof templateSchema>;
