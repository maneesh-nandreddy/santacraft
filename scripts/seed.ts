/* Seeds realistic sample data. Usage: npm run db:seed  (add -- --force to wipe existing data first)
   Needs NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY in .env.local */
import { config } from "dotenv";
import { createClient } from "@supabase/supabase-js";

config({ path: ".env.local" });
config();
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) { console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY first."); process.exit(1); }
const db = createClient(url, key, { auth: { persistSession: false } });
const force = process.argv.includes("--force");

const ist = (offsetDays = 0) => new Date(Date.now() + offsetDays * 864e5).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
const ok = <T>(r: { data: T; error: { message: string } | null }, what: string): NonNullable<T> => {
  if (r.error) throw new Error(`${what}: ${r.error.message}`);
  return r.data as NonNullable<T>;
};

async function main() {
  const { count } = await db.from("orders").select("id", { count: "exact", head: true });
  if ((count ?? 0) > 0 && !force) { console.error("Database already has orders. Re-run with --force to wipe and reseed."); process.exit(1); }
  if (force) {
    for (const t of ["order_events", "payments", "order_items", "stock_movements", "orders", "gift_template_items", "gift_templates", "items", "suppliers", "expenses", "ideas", "ambassadors"])
      ok(await db.from(t).delete().not("id", "is", null), `wipe ${t}`);
  }

  ok(await db.from("settings").update({
    business_name: "SantaCraft", whatsapp_number: "9876543210", upi_id: "santacraft@upi", payee_name: "SantaCraft Gifts",
    goal_end_date: `${new Date().getFullYear()}-12-31`, order_cutoff_date: `${new Date().getFullYear()}-12-24`,
  }).eq("id", 1), "settings");

  const suppliers = ok(await db.from("suppliers").insert([
    { name: "Gandhi Bazaar Crafts", contact_person: "Ramesh", phone: "9812345670", location: "Gandhi Bazaar", sells: "Mugs, ornaments, candles", price_notes: "Mugs ₹60 at 50+ pcs", rating: 4 },
    { name: "Fresh Leaf Nursery", contact_person: "Lakshmi", phone: "9823456701", location: "Jayanagar", sells: "Mini plants, pots", price_notes: "Succulents ₹40, bulk ₹35", rating: 5 },
  ]).select("id,name"), "suppliers");
  const sup = (n: string) => suppliers.find((s) => s.name.startsWith(n))!.id;

  const items = ok(await db.from("items").insert([
    { name: "Ceramic mug", category: "mug", cost_paise: 6500, stock_qty: 20, reorder_level: 5, supplier_id: sup("Gandhi") },
    { name: "Filter coffee sachets (5)", category: "snack", cost_paise: 4000, stock_qty: 30, reorder_level: 8, unit: "packs" },
    { name: "Tea blend tin", category: "snack", cost_paise: 7000, stock_qty: 12, reorder_level: 4, unit: "tins" },
    { name: "Dairy milk chocolate", category: "chocolate", cost_paise: 2000, stock_qty: 40, reorder_level: 10 },
    { name: "Mixed cookies jar", category: "snack", cost_paise: 8000, stock_qty: 6, reorder_level: 6, unit: "jars" },
    { name: "Mini succulent", category: "plant", cost_paise: 4000, stock_qty: 14, reorder_level: 4, supplier_id: sup("Fresh") },
    { name: "Glass ornament", category: "ornament", cost_paise: 3500, stock_qty: 25, reorder_level: 6, supplier_id: sup("Gandhi") },
    { name: "Scented candle", category: "candle", cost_paise: 5500, stock_qty: 3, reorder_level: 5, supplier_id: sup("Gandhi") },
    { name: "Gift box", category: "packaging", cost_paise: 3000, stock_qty: 35, reorder_level: 10 },
    { name: "Ribbon & tag set", category: "packaging", cost_paise: 800, stock_qty: 60, reorder_level: 15, unit: "sets" },
  ]).select("*"), "items");
  const it = (n: string) => items.find((i) => i.name.startsWith(n))!;

  const tpls = [
    { name: "Coffee Lover", description: "Mug + filter coffee + chocolate", price_paise: 34900, parts: [["Ceramic mug", 1], ["Filter coffee", 1], ["Dairy milk", 2], ["Gift box", 1], ["Ribbon", 1]] },
    { name: "Snack Jar", description: "Cookies jar + chocolates + tea", price_paise: 29900, parts: [["Mixed cookies", 1], ["Dairy milk", 2], ["Tea blend", 1], ["Gift box", 1], ["Ribbon", 1]] },
    { name: "Plant Gift", description: "Succulent + ornament + candle", price_paise: 39900, parts: [["Mini succulent", 1], ["Glass ornament", 1], ["Scented candle", 1], ["Gift box", 1], ["Ribbon", 1]] },
  ] as const;
  const tmap: Record<string, string> = {};
  for (const t of tpls) {
    const row = ok(await db.from("gift_templates").insert({ name: t.name, description: t.description, price_paise: t.price_paise }).select("id").single(), "template");
    tmap[t.name] = row.id;
    ok(await db.from("gift_template_items").insert(t.parts.map(([n, q]) => ({ template_id: row.id, item_id: it(n).id, qty: q }))), "template items");
  }

  ok(await db.from("ambassadors").insert({ name: "Divya", phone: "9900112233", code: "DIVYA", commission_paise: 3000 }), "ambassador");
  const divya = ok(await db.from("ambassadors").select("id").eq("code", "DIVYA").single(), "amb");

  const plans = [
    { buyer: "Ravi Kumar", phone: "9845012345", co: "Acme Tech", col: "Priya", likes: ["Coffee", "Books"], funny: "names every printer", tier: "Special", price: 34900, status: "NEW", d: 6, tpl: "Coffee Lover" },
    { buyer: "Anita Rao", phone: "9845067890", co: "Acme Tech", col: "Suresh", likes: ["Cricket", "Snacks"], funny: "always has a Kohli stat ready", tier: "Classic", price: 29900, status: "NEW", d: 8, tpl: "Snack Jar" },
    { buyer: "Meera Nair", phone: "9900011122", co: "BrightBank", col: "Kavya", likes: ["Plants"], funny: "has 14 plants on her desk", tier: "Premium", price: 39900, status: "ADVANCE_PAID", d: 7, tpl: "Plant Gift" },
    { buyer: "Karthik S", phone: "9988776655", co: "BrightBank", col: "Mohan", likes: ["Tea", "Movies/TV"], funny: "quotes dialogues in standups", tier: "Classic", price: 29900, status: "SOURCING", d: 5, tpl: "Snack Jar" },
    { buyer: "Ravi Kumar", phone: "9845012345", co: "Acme Tech", col: "Deepa", likes: ["Coffee"], funny: "third coffee by 10am", tier: "Special", price: 34900, status: "PACKING", d: 3, tpl: "Coffee Lover" },
    { buyer: "Sneha P", phone: "9012345678", co: "Zenith Labs", col: "Arjun", likes: ["Music", "Fitness"], funny: "hums during code reviews", tier: "Classic", price: 29900, status: "READY", d: 1, tpl: "Snack Jar", ref: "DIVYA" },
    { buyer: "Vikram J", phone: "9123456780", co: "Zenith Labs", col: "Nisha", likes: ["Plants", "Books"], funny: "runs the office book club", tier: "Premium", price: 39900, status: "DELIVERED", d: -1, tpl: "Plant Gift" },
    { buyer: "Pooja M", phone: "9345678901", co: "Acme Tech", col: "Rahul", likes: ["Snacks"], funny: "eats lunch at 11", tier: "Classic", price: 29900, status: "CANCELLED", d: 4, tpl: "Snack Jar" },
  ];

  const ORDER = ["NEW", "ADVANCE_PAID", "SOURCING", "PACKING", "READY", "DELIVERED"];
  for (const p of plans) {
    const adv = Math.round(p.price / 2 / 100) * 100;
    const o = ok(await db.from("orders").insert({
      buyer_name: p.buyer, buyer_phone: p.phone, company: p.co, colleague_name: p.col, likes: p.likes, funny_detail: p.funny,
      tier_label: p.tier, price_paise: p.price, advance_paise: adv, delivery_date: ist(p.d), delivery_type: "delivery", address: "12, MG Road, Bengaluru",
      ref_code: p.ref ?? null, ambassador_id: p.ref ? divya.id : null, commission_paise: p.ref ? 3000 : 0, gift_template_id: tmap[p.tpl],
      gift_note: p.status === "DELIVERED" ? `Dear ${p.col}, Merry Christmas from your Secret Santa 🎅` : null,
    }).select("id").single(), "order");
    const parts = tpls.find((t) => t.name === p.tpl)!.parts;
    ok(await db.from("order_items").insert(parts.map(([n, q]) => ({ order_id: o.id, item_id: it(n).id, name: it(n).name, qty: q, unit_cost_paise: it(n).cost_paise }))), "order items");
    const idx = ORDER.indexOf(p.status);
    const advPaid = idx >= 1 || p.status === "CANCELLED";
    ok(await db.from("payments").insert([
      { order_id: o.id, kind: "advance", amount_paise: adv, paid_at: advPaid ? new Date(Date.now() - 2 * 864e5).toISOString() : null, upi_ref: advPaid ? "4" + Math.random().toString().slice(2, 13) : null },
      { order_id: o.id, kind: "balance", amount_paise: p.price - adv, paid_at: p.status === "DELIVERED" ? new Date().toISOString() : null },
    ]), "payments");
    ok(await db.from("order_events").insert({ order_id: o.id, kind: "status", to_status: "NEW", message: "Order placed" }), "event");
    // Walk through the real status function so stock + activity log behave exactly like production.
    const target = p.status === "CANCELLED" ? "SOURCING" : p.status;
    for (const s of ORDER.slice(1, ORDER.indexOf(target) + 1)) ok(await db.rpc("change_order_status", { p_order: o.id, p_status: s, p_force: true }), `status ${s}`);
    if (p.status === "CANCELLED") ok(await db.rpc("change_order_status", { p_order: o.id, p_status: "CANCELLED", p_force: true }), "cancel");
  }

  ok(await db.from("expenses").insert([
    { spent_on: ist(-12), category: "stock", amount_paise: 180000, note: "Mugs, ornaments, candles from Gandhi Bazaar" },
    { spent_on: ist(-10), category: "stock", amount_paise: 56000, note: "Succulents" },
    { spent_on: ist(-6), category: "packaging", amount_paise: 24000, note: "Boxes and ribbon" },
    { spent_on: ist(-3), category: "delivery", amount_paise: 12000, note: "Auto charges" },
    { spent_on: ist(-2), category: "marketing", amount_paise: 5000, note: "Printed flyers" },
  ]), "expenses");

  ok(await db.from("ideas").insert([
    { title: "Handwritten tags with a joke per colleague", details: "Use the funny detail from the order form", tags: ["packaging"], status: "TRYING", pinned: true },
    { title: "New Year 'fresh start' bundle", tags: ["bundle", "jan"], status: "IDEA" },
    { title: "Bulk discount for 5+ gifts in one office", tags: ["pricing"], status: "IDEA" },
    { title: "Photo card with team picture", tags: ["add-on"], status: "DROPPED" },
  ]), "ideas");

  console.log("Seeded: 10 items, 3 gift bundles, 2 suppliers, 8 orders, 5 expenses, 4 ideas, 1 ambassador.");
}
main().catch((e) => { console.error(e.message ?? e); process.exit(1); });
