"use client";
import { useState } from "react";
import { MessageCircle } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { ExternalButton } from "@/components/link-button";
import { SectionCard } from "@/components/section-card";
import { fillTemplate, buildWhatsAppLink } from "@/lib/whatsapp";
import type { MessageTemplate } from "@/types/db";

export function WhatsAppPanel({ templates, vars, phone }: { templates: MessageTemplate[]; vars: Record<string, string>; phone: string }) {
  const [custom, setCustom] = useState("");
  return (
    <SectionCard title="WhatsApp quick messages">
      <div className="flex flex-wrap gap-2">
        {templates.map((t) => (
          <ExternalButton key={t.id} variant="outline" href={buildWhatsAppLink(phone, fillTemplate(t.body, vars))}><MessageCircle /> {t.title}</ExternalButton>
        ))}
      </div>
      <div className="mt-3 space-y-2">
        <Textarea aria-label="Custom message" rows={2} value={custom} onChange={(e) => setCustom(e.target.value)} placeholder="Or write a custom message…" />
        <ExternalButton href={buildWhatsAppLink(phone, custom)} aria-disabled={!custom.trim()} className={!custom.trim() ? "pointer-events-none opacity-50" : ""}><MessageCircle /> Send custom</ExternalButton>
      </div>
    </SectionCard>
  );
}
