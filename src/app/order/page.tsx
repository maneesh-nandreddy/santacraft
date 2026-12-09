import Image from "next/image";
import { createServiceClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/env";
import { todayIST } from "@/lib/time";
import type { Settings } from "@/types/db";
import { OrderForm } from "./order-form";

export const metadata = { title: "Order a personalised gift" };
export const dynamic = "force-dynamic";

export default async function OrderPage({ searchParams }: { searchParams: Promise<{ ref?: string }> }) {
  const { ref } = await searchParams;
  let settings: Settings | null = null;
  if (isSupabaseConfigured() && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    const { data } = await createServiceClient().from("settings").select("*").eq("id", 1).single<Settings>();
    settings = data;
  }

  return (
    <main className="mx-auto w-full max-w-xl flex-1 px-4 pb-16">
      <header className="relative -mx-4 mb-5 overflow-hidden bg-gradient-to-b from-primary to-[oklch(0.4_0.17_25)] px-5 pb-8 pt-8 text-center text-primary-foreground">
        <div aria-hidden className="pointer-events-none absolute inset-0 opacity-30 [background-image:radial-gradient(circle,white_1.5px,transparent_1.5px)] [background-size:28px_28px]" />
        <div className="relative flex flex-col items-center">
          <Image src="/icons/icon-192.png" alt="" width={72} height={72} priority className="rounded-2xl shadow-lg" />
          <h1 className="mt-3 text-2xl font-bold">{settings?.business_name ?? "SantaCraft"}</h1>
          <p className="mx-auto mt-1 max-w-sm text-sm text-primary-foreground/90">
            Tell us 3 things about your colleague. We&apos;ll craft a Secret Santa gift that feels like <em>you</em> picked it.
          </p>
        </div>
      </header>

      {settings ? (
        <OrderForm
          ctx={{ today: todayIST(), cutoff: settings.order_cutoff_date, tiers: settings.tiers, allowCustom: settings.allow_custom_tier, advancePercent: settings.advance_percent }}
          defaultRef={ref?.slice(0, 30) ?? ""}
        />
      ) : (
        <div className="rounded-xl border bg-card p-6 text-center text-sm text-muted-foreground">Orders aren&apos;t open yet. Please check back soon! 🎄</div>
      )}
    </main>
  );
}
